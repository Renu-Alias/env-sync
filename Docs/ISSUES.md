# ISSUES.md — Documented Development Issues

A running log of issues encountered during env-sync development, their root cause, and how each was resolved. Kept as a reference to avoid repeating mistakes and to explain non-obvious behavior.

---

## Issue 1: Pre-commit ESLint error — unused `fs` import

**Status:** Resolved
**Area:** `.husky/pre-commit` (lint-staged → ESLint) / `test/integration/fixtures.test.ts`

### Symptom

The Husky pre-commit hook failed because ESLint flagged:

```
D:\env-sync\test\integration\fixtures.test.ts
2:13 error 'fs' is defined but never used @typescript-eslint/no-unused-vars
```

### Root Cause

Two things combined to make this confusing:

1. **The import was genuinely unused.** `test/integration/fixtures.test.ts` (an integration test that loads `fixtures/` through `parser.ts`) never used `node:fs` directly — file I/O is handled inside `src/parser.ts`.
2. **The working tree and the git index disagreed.** The unused `fs` import had already been removed from the _working tree_ file, but the _staged (index) copy_ of the file still contained it. The pre-commit hook runs `npx.cmd lint-staged`, and lint-staged lints the **staged** content — not the working tree. So `npx eslint .` passed while the hook still failed.

### Resolution

- Confirmed `fs` was not needed (no direct `fs.*` usage in the file).
- Removed the unused `import * as fs from "node:fs";` line.
- Ran `git add test/integration/fixtures.test.ts` so the index matched the corrected working tree.
- Verified by running `npx.cmd lint-staged` (the exact pre-commit command) and `npm run lint` — both clean.
- **No ESLint configuration was modified**, and no unrelated files were touched.

### Lesson

When a linting failure "mysteriously" persists after a fix, check whether the **staged/index** copy of the file still contains the offending code. lint-staged processes staged content, so staged files must be re-added after edits.

---

## Issue 2: `process.chdir()` is not supported in vitest workers

**Status:** Resolved
**Area:** `test/git.test.ts` / vitest

### Symptom

Tests failed with:

```
TypeError: process.chdir() is not supported in workers
ERR_WORKER_UNSUPPORTED_OPERATION
```

### Root Cause

Vitest runs test files in worker threads (or worker-like contexts), and `process.chdir()` is unavailable there. An early draft of the git tests used `process.chdir(repoDir)` to switch into a temporary git repository.

### Resolution

Refactored the git functions to accept an optional `cwd` parameter instead of relying on the process working directory:

- `isInsideGitRepo(cwd?)`
- `stageFile(filePath, cwd?)`

Tests now pass the temp repo directory explicitly (e.g. `stageFile("testfile.txt", repoDir)`), with no `process.chdir` calls required.

### Lesson

For functions that shell out to `git` (or anything cwd-dependent), accept an optional `cwd` argument. It keeps the functions testable and avoids mutating global process state.

---

## Issue 3: CLI wasn't runnable — `bin/env-sync` imported TypeScript and `dist/cli.js` never invoked `main()`

**Status:** Resolved
**Area:** `bin/env-sync`, `src/cli.ts`

### Symptom

Running `node D:\env-sync\bin\env-sync --version` failed with:

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'D:\env-sync\src\cli.js'
```

Separately, running the compiled output `node dist/cli.js` produced **no output** and exited `0` immediately.

### Root Cause

Two problems:

1. `bin/env-sync` imported `../src/cli.js` — the TypeScript **source** file. Node cannot execute TypeScript files directly; only the compiled `dist/` output is runnable.
2. `src/cli.ts` defined `main()` but **nothing ever called it**. The compiled `dist/cli.js` merely defined the function, so executing it did nothing.

This surfaced as Issue 5 below: the "not in a git repo" CLI test returned `0` (do-nothing exit) instead of the expected git error exit code `3`.

### Resolution

- Updated `bin/env-sync` to import and call `main` from `../dist/cli.js` (the compiled output the bin script actually runs).
- Added a self-invocation guard to `src/cli.ts` so the compiled `dist/cli.js` also works when run directly (`node dist/cli.js`):
  ```ts
  const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
  if (isMain) {
    main();
  }
  ```
  The guard ensures `main()` only auto-runs when `cli.js` is the entry point, not when it is imported by `bin/env-sync` (which calls `main()` itself).

### Lesson

For a `bin` script that runs compiled output, point the bin wrapper at the **compiled** file, and make the compiled entry point self-executable via an `import.meta.url === process.argv[1]` guard. Verify the compiled output actually runs end-to-end, not just the source.

---

## Issue 4: `--version` failed when run outside the project root

**Status:** Resolved
**Area:** `src/cli.ts`

### Symptom

`env-sync --version` exited `1` (crash) when the command was run from a directory other than the project root.

### Root Cause

The `--version` handler resolved `package.json` relative to the current working directory:

```ts
fs.readFileSync(path.resolve("package.json"), "utf-8");
```

When invoked from any other directory (e.g. inside a user's repo), `package.json` doesn't exist there and the read throws, crashing with exit code `1`.

### Resolution

Resolved `package.json` relative to the **module** location instead of the cwd:

```ts
const pkgRoot = path.dirname(fileURLToPath(import.meta.url));
const pkg = JSON.parse(
  fs.readFileSync(path.resolve(pkgRoot, "..", "package.json"), "utf-8"),
);
```

`dist/cli.js` lives one level below `package.json`, so `..` from the module's directory finds the package manifest. Added `fileURLToPath` import from `node:url`.

### Lesson

Version lookup (and any resource lookup) must be relative to the **module**, not the process working directory, since CLI tools run from arbitrary directories.

---

## Issue 5: CLI "not in a git repo" test returned exit `0` instead of `3`

**Status:** Resolved (manifests as the symptom of Issue 3)
**Area:** `test/cli.test.ts`, `src/cli.ts`

### Symptom

The test `exits with git error when not in a git repo` failed:

```
expected +0 to be 3
```

### Root Cause

This was a direct symptom of **Issue 3**: because `dist/cli.js` never invoked `main()`, running the CLI produced no output and exited `0` — so the `isInsideGitRepo()` / `isGitInstalled()` checks (which would have emitted the git error and exited `3`) never ran.

### Resolution

Fixed by resolving Issue 3 (self-invocation guard + bin wrapper pointing at `dist`). After the fix, running the CLI outside a git repo correctly prints `Error: Not inside a git repository…` and exits with code `3`.

### Lesson

A test that "passes" with exit code `0` when it should report an error is often a sign the program never actually executed its logic.

---

## Issue 6: Pre-commit hook blocked every commit — `npx --no-install env-sync` canceled with "missing packages"

**Status:** Resolved
**Area:** `.husky/pre-commit`

### Symptom

Committing failed at the pre-commit step:

```
npm error npx canceled due to missing packages and no YES option: ["env-sync@1.0.1"]
```

The hook aborted before the commit could be created, on every attempt where `env-sync` could not be resolved in the working directory.

### Root Cause

The pre-commit hook invoked the tool through `npx` as a **package name**:

```
npx --no-install env-sync
```

`npx --no-install` resolves `env-sync` from the **local** `node_modules/.bin` and refuses to download anything. `env-sync` is this project's own binary, and its `bin` is **not** linked into `node_modules/.bin` (a package does not link its own `bin` into its own `node_modules`). Whenever `env-sync` couldn't resolve locally — fresh clone, monorepo, or any directory where the package isn't installed — `npx --no-install` cancelled with the error above and **blocked the commit**.

So resolving the project's own CLI by npm package name via `npx` was inherently fragile.

### Resolution

Invoke the tool's bin script **directly by path** instead of resolving it by package name:

```
node bin/env-sync
```

`bin/env-sync` is the project's own entry point (`import { main } from "../dist/cli.js"`). Calling it with `node` is deterministic: it always runs **this** project's tool and does not depend on `env-sync` being resolvable as a package name or being present in `node_modules/.bin`. (Husky runs the hook from the repository root, so the relative `bin/env-sync` path resolves correctly.) The compiled `dist/cli.js` must exist, so ensure `npm run build` has run (`prepare`/build step).

### Lesson

When a hook needs to run the project's **own** binary, prefer invoking the bin script directly (`node <path-to-bin>`) over `npx <package-name>`. `npx` resolves by package name and fails whenever that name isn't linked in `node_modules/.bin`. Reserve `npx` for genuine third-party CLI dependencies that are actually installed and linked (e.g. `lint-staged`).

---

## Issue 7: Pre-commit hook crashes on fresh clone — `dist/cli.js` missing because `prepare` only ran `husky`

**Status:** Resolved
**Area:** `package.json` (`prepare` script), `.husky/pre-commit`, `bin/env-sync`

### Symptom

After a fresh `git clone` + `npm install`, every commit failed at the pre-commit hook:

```
node:internal/modules/cjs/loader:1091
  throw err;
  ^
Error: Cannot find module 'D:\env-sync\dist\cli.js'
```

### Root Cause

The pre-commit hook runs `node bin/env-sync`, which imports from `../dist/cli.js`. But `dist/` is in `.gitignore` — it is never committed and must be built locally.

The `prepare` script (which runs automatically after `npm install`) was:

```json
"prepare": "husky"
```

It set up the Husky hooks but never built the project. So on a fresh clone, `dist/` did not exist and `node bin/env-sync` crashed, **blocking every commit**.

### Resolution

Updated `prepare` to build after setting up hooks:

```json
"prepare": "husky && npm run build"
```

Now `npm install` → `prepare` → `husky` (install hooks) → `npm run build` (compile TypeScript into `dist/`). The pre-commit hook's `node bin/env-sync` can always find `dist/cli.js`.

### Lesson

When a project's `bin` script imports from `dist/`, the `prepare` script must also build the project — not just set up tooling. Otherwise every fresh clone is broken out of the box. If `dist/` is gitignored (which it should be), the build is a hard prerequisite for the pre-commit hook to function.

---

## Issue 8: `dist/` collision between Node.js and Python builds

**Status:** Resolved
**Area:** `dist/` directory, `python -m build`, `tsc`

### Symptom

Both ecosystems write to the same `dist/` directory. Running the Python build removed `dist/cli.js`, so the pre-commit hook (`node bin/env-sync`, which imports `../dist/cli.js`) crashed on the next commit — the same failure surface as Issue 7.

### Root Cause

Both toolchains default to `dist/` as their build output directory. Nothing kept them apart.

### Resolution

- Python package now builds explicitly into `dist-python/`:
  ```
  python -m build --outdir dist-python
  ```
  Node.js output (`dist/`, produced by `tsc`) is untouched. `dist-python/` and `build/` added to `.gitignore`.

### Lesson

When a single repository builds for multiple ecosystems, each toolchain's default output directory must be disambiguated explicitly. TypeScript (`dist/`) and setuptools/build (`dist/`) both default to `dist/`; pick one owning `dist/` and redirect the others with explicit flags.

---

## Issue 9: A successful commit looks like a failed commit in PowerShell

**Status:** Not a bug — a shell rendering artifact
**Area:** `.husky/pre-commit`, `lint-staged`, PowerShell

### Symptom

`git commit` appears to fail. The terminal fills with red output:

```
git : [STARTED] Backing up original state...
At line:1 char:1
+ git commit -m "..."
+ ~~~~~~~~~~~~~~~~~~~~~~~~~~~~
    + CategoryInfo          : NotSpecified: (git : [ST...String) [], RemoteException
    + FullyQualifiedErrorId : NativeCommandError
```

followed by lint-staged's `[STARTED]` / `[COMPLETED]` progress lines and `.env file not found — nothing to check.`

### Root Cause

PowerShell treats **any** stderr output from a native command as an error record (`NativeCommandError`) and renders it in red — regardless of the command's exit code. Both hook steps log to stderr:

- `npx --no-install lint-staged` reports every task as `[STARTED]` / `[COMPLETED]` on stderr.
- `node bin/env-sync` prints its result to stderr in some paths.

So a fully successful commit produces a wall of red text. Check the real result with `git log --oneline -1`, or suppress stderr:

```powershell
git commit -m "..." 2>$null
```

### Related: `sh` is not on the interactive PATH

Running the hook by hand from PowerShell fails:

```
sh : The term 'sh' is not recognized as the name of a cmdlet, function, script file, or operable program.
```

This does **not** affect `git commit`. Git for Windows ships `C:\Program Files\Git\usr\bin\sh.exe` and prepends it to `PATH` when it executes hooks, so husky's `sh -e .husky/pre-commit` always resolves. `sh` is absent only from an interactive shell's `PATH`.

### Genuine blockages

These do actually prevent a commit — match the message against the table before assuming a shell artifact:

| Symptom                                                                   | Cause                                                | Fix                                          |
| ------------------------------------------------------------------------- | ---------------------------------------------------- | -------------------------------------------- |
| `husky - pre-commit script failed (code 127)` + `command not found`       | `sh` unavailable — Git for Windows missing or broken | Reinstall Git for Windows                    |
| `npx canceled due to missing packages and no YES option: ["lint-staged"]` | `node_modules` not installed (see Issue 6)           | `npm install`                                |
| `Cannot find module '...\dist\cli.js'`                                    | `dist/` not built (see Issue 7)                      | `npm run build`                              |
| `husky - pre-commit script failed (code 1)` + a diff report               | eslint/prettier found a genuinely fixable issue      | Fix the reported issue, or `npx lint-staged` |

### Lesson

On Windows, a red PowerShell block around a native command says nothing about success or failure. Confirm the outcome with `git log --oneline -1` (or `$LASTEXITCODE`) instead of reading the color, and use the table above to tell a rendering artifact apart from a real hook failure.

---

## Issue 10: Python hook crashed with `EOFError` under the pre-commit framework

**Status:** Resolved
**Area:** `env_sync/prompt.py`, `src/prompt.ts`, `env_sync/cli.py`, `src/cli.ts`, `.pre-commit-hooks.yaml`

### Symptom

Running the Python hook through the `pre-commit` framework, the hook reported a traceback instead of the drift prompt:

```
Add missing variables to .env.example now? (Y/n): Traceback (most recent call last):
  ...
  File ".../env_sync/prompt.py", line 53, in prompt_confirm
    return normalize_answer(input(question))
                            ~~~~~^^^^^^^^
EOFError: EOF when reading a line
```

The Node.js prompt had the related problem that `readline.question` never resolves when stdin closes, so the hook could hang indefinitely.

### Root Cause

The `pre-commit` framework (like most CI systems) runs hooks **without an interactive terminal** — stdin is closed or redirected from `/dev/null`. The interactive fix flow always called `input()` / `readline.question()`, so it either raised `EOFError` or waited forever for an answer that could never arrive. This path had never been exercised because pre-commit itself was not installed during earlier development.

### Resolution

- **Closed stdin now declines cleanly.** Python catches `EOFError`/`OSError` and returns `"no"`; Node.js listens for the readline `close` event and resolves `"no"` if no answer was given. Both print `No interactive terminal available — run env-sync again manually to apply the fix.` and exit `1` (commit blocked) instead of crashing or hanging.
- **Added `--yes` / `-y`** to both CLIs to apply the fix without prompting.
- **The bundled `.pre-commit-hooks.yaml` passes `--yes`**, so the framework auto-fixes the template, stages it, and fails the commit once for review; re-running the commit passes.
- Added Node.js and Python tests for both paths (auto-fix and clean decline on closed stdin), plus Python prompt unit tests.
- Documented the behavior and the `args: [--yes]` hook setup in the README.

### Lesson

Any prompt-based CLI must assume stdin can be closed or non-interactive — especially when distributed as a hook framework integration. Always test the real framework runner, not just a direct CLI invocation; frameworks routinely redirect stdin, and an untested `input()` call is a crash (or a hang) waiting to happen. Provide an explicit non-interactive flag for those environments.
