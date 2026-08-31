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
**Area:** `bin/env-sync`, `src/cli.ts`, package publishing

### Symptom

Running `node D:\env-sync\bin\env-sync --version` failed with:

```
Error [ERR_MODULE_NOT_FOUND]: Cannot find module 'D:\env-sync\src\cli.js'
```

Separately, running the compiled output `node dist/cli.js` produced **no output** and exited `0` immediately.

### Root Cause

Two problems:

1. `bin/env-sync` imported `../src/cli.js` — the TypeScript **source** file. Node cannot execute TypeScript files directly, and `src/` is not shipped in the published package anyway (`files: ["dist", "bin"]`).
2. `src/cli.ts` defined `main()` but **nothing ever called it**. The compiled `dist/cli.js` merely defined the function, so executing it did nothing.

This surfaced as Issue 5 below: the "not in a git repo" CLI test returned `0` (do-nothing exit) instead of the expected git error exit code `3`.

### Resolution

- Updated `bin/env-sync` to import and call `main` from `../dist/cli.js` (the compiled output that is actually shipped).
- Added a self-invocation guard to `src/cli.ts` so the compiled `dist/cli.js` also works when run directly (`node dist/cli.js`):
  ```ts
  const isMain = import.meta.url === pathToFileURL(process.argv[1] ?? "").href;
  if (isMain) {
    main();
  }
  ```
  The guard ensures `main()` only auto-runs when `cli.js` is the entry point, not when it is imported by `bin/env-sync` (which calls `main()` itself).

### Lesson

For a `bin` script shipped with compiled output, point the bin wrapper at the **compiled** file, and make the compiled entry point self-executable via an `import.meta.url === process.argv[1]` guard. Verify the compiled output actually runs end-to-end, not just the source.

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
