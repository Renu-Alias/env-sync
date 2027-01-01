# env-sync

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Zero-config dotenv checker — a git pre-commit hook that keeps your `.env` and `.env.example` in sync, automatically.

> **Status:** feature-complete as of v1.2.1. The defined scope (Node/Husky, Python/pre-commit, Lefthook, multi-file, ignore rules, optional JSON config) is implemented and tested on Windows and Linux.

## What it does

env-sync runs as a git pre-commit hook. Every time you commit, it compares the variable names in your local `.env` file against your `.env.example` template. If you've added a new variable locally but forgot to add a placeholder to `.env.example`, it blocks the commit and offers to fix it for you — interactively, right in your terminal.

It never reads or exposes actual secret values — only variable names are ever compared.

## Why

Teams that use `.env` / `.env.example` conventions rely on developers remembering to update the template every time they add a new environment variable. In practice, people forget. That leads to broken setups for teammates, silent bugs, and "wait, what variable am I even missing?" debugging sessions. env-sync removes the need to remember — it catches the mismatch before the commit even happens.

## Example

```
$ git commit -m "add stripe integration"

⚠️  1 variable found in .env but missing from .env.example:
   - STRIPE_SECRET_KEY

Add missing variables to .env.example now? (Y/n): Y
✅ .env.example updated and staged.
Commit proceeding...
```

## Installation

env-sync is published as **`env-sync-cli`** on npm and PyPI; the command it installs is **`env-sync`**. It is a plain CLI, so it works with any git hook runner. Installation is documented for Node.js (Husky), Python (pre-commit), and Lefthook; see [`examples/`](https://github.com/Renu-Alias/env-sync/tree/main/examples) for complete example projects.

> An unrelated package already owns the name `env-sync` on npm. Install `env-sync-cli` first (or run `npx env-sync-cli`); a bare `npx env-sync` before installation resolves that unrelated package.

### Node.js projects (via Husky)

```
npm install --save-dev husky env-sync-cli
npx husky init
```

Then add this line to the generated `.husky/pre-commit` file (replacing its sample contents):

```
npx env-sync
```

> Git runs hooks with stdin detached, so env-sync asks its question directly on your terminal. Where there is no terminal (GUI git clients, CI), it blocks the commit instead; use `npx env-sync --yes` to apply the fix without asking.

> Husky v9 removed `husky add`; `husky init` creates the hook file. On Windows, keep the hook file UTF-8 **without** a BOM.

### Python projects (via pre-commit framework)

Add the hook to `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: https://github.com/Renu-Alias/env-sync
    rev: v1.2.1
    hooks:
      - id: env-sync
```

Then run `pre-commit install`. The hook installs env-sync from the pinned repository revision, so no separate `pip install` is needed for the hook itself.

To run the CLI manually, install the package:

```
pip install env-sync-cli
```

> The `pre-commit` framework runs hooks without an interactive terminal, so the bundled hook passes `--yes` to apply the fix non-interactively. Without `--yes`, env-sync reports the drift, declines the fix cleanly, and blocks the commit.

### Lefthook projects

```
npm install --save-dev env-sync-cli
```

Add env-sync to `lefthook.yml`:

```yaml
pre-commit:
  commands:
    env-sync:
      run: npx env-sync --yes
```

Then run `lefthook install`. Lefthook also runs hook commands without a terminal, so pass `--yes`. Use `env-sync --yes` instead of `npx env-sync --yes` if env-sync is installed globally or with pip.

### Any other hook runner

env-sync is framework-agnostic: configure your runner to execute `npx env-sync --yes` (Node install) or `env-sync --yes` (global/Python install). Without a local install, `npx env-sync-cli --yes` fetches the package and runs the same binary. See [`examples/`](https://github.com/Renu-Alias/env-sync/tree/main/examples) for Husky, pre-commit, and Lefthook projects.

### From a local checkout (development)

```
npm install --save-dev /path/to/env-sync
```

```
pip install -e /path/to/env-sync
```

To build the Python wheel and sdist locally:

```
cd /path/to/env-sync
python -m build --outdir dist-python
pip install dist-python/*.whl
```

## How it works

- Reads `.env` and `.env.example`, ignoring blank lines and `#` comments
- Extracts variable names only (everything before the `=`)
- Compares the two lists
- If `.env` has a variable missing from `.env.example` → blocks the commit and prompts to fix it
- If you confirm, appends the missing variable (name only, no value) to `.env.example`, stages it, and lets the commit continue

## Features

- Zero configuration — works out of the box once installed
- Compares variable names only — never touches or exposes secret values
- Interactive y/n prompts instead of a silent failure
- Handles comments, blank lines, and malformed lines gracefully
- Lightweight — runs instantly, no server or infra required
- `--reverse` mode to detect stale variables in `.env.example`
- `--files` mode to check multiple env files (`.env.local`, `.env.production`, …)
- `--ignore` / `.env-syncignore` escape hatch for intentionally-untemplated variables
- Optional `env-sync.config.json` for custom file pairs and ignore patterns, with zero-config as the default
- `--yes` non-interactive auto-fix for CI and `pre-commit` hooks

## CLI

```
env-sync [options]
```

| Flag              | Description                                                                     |
| ----------------- | ------------------------------------------------------------------------------- |
| `--help`          | Show usage instructions                                                         |
| `--version`       | Show the installed version                                                      |
| `--dry-run`       | Preview the changes that would be applied, without making them                  |
| `--reverse`       | Check `.env.example` for variables missing from `.env`, offering to remove them |
| `--files <list>`  | Comma-separated env files to check, each paired with `<file>.example`           |
| `--ignore <list>` | Comma-separated variable names/globs to exclude from the check                  |
| `--yes`, `-y`     | Apply the fix without prompting (for non-interactive use)                       |

Both `--flag value` and `--flag=value` forms are accepted for `--files` and `--ignore`.

When neither stdin nor a terminal is available (CI, `pre-commit`, or a GUI git client), env-sync reports the drift, declines the fix with a hint instead of crashing, and exits `1`. Pass `--yes` to apply the fix without prompting.

Settings normally supplied as flags can also live in an optional [`env-sync.config.json`](#optional-config-file). Command-line flags always take precedence.

## Reverse drift detection

By default env-sync only detects variables in `.env` that are missing from `.env.example`. With `--reverse` it checks the other direction — variables in `.env.example` that no longer exist in `.env` — and offers to remove the stale placeholders from the template:

```
$ env-sync --reverse

⚠️  1 variable found in .env.example but missing from .env:
   - STALE_FEATURE_FLAG

Remove unused variables from .env.example now? (Y/n): Y
✅ .env.example updated and staged.
Commit proceeding...
```

Comments, blank lines, and kept variables are preserved; only the matched variable lines are removed. Use `--dry-run` to preview removals.

## Multiple env files

By default, env-sync checks the first existing file of `.env`, `.env.local`, `.env.production` against `.env.example`. To check several files in one run, pass `--files`:

```
env-sync --files .env,.env.local,.env.production
```

Each file is paired with its own template by appending `.example`:

| Env file          | Template                  |
| ----------------- | ------------------------- |
| `.env`            | `.env.example`            |
| `.env.local`      | `.env.local.example`      |
| `.env.production` | `.env.production.example` |

There is no fallback to `.env.example` and no cross-file merging, so conflicting variables between pairs are impossible by design. Listed files that don't exist are skipped; if none exist, env-sync exits `0` (nothing to check). Drift across all pairs is reported in one prompt, and a confirmed fix updates and stages every affected template.

## Ignore list

For variables that are intentionally machine-local and should never be templated, use `--ignore` or a `.env-syncignore` file in your project root:

```
env-sync --ignore "LOCAL_DEBUG,TEMP_*"
```

`.env-syncignore` format — one pattern per line, `#` comments and blank lines skipped:

```
# machine-local variables that never belong in .env.example
LOCAL_DEBUG
TEMP_*
SERVICE?_CODE
```

Patterns support `*` (any run of characters) and `?` (single character) wildcards and are matched case-sensitively against the full variable name. CLI patterns and file patterns are merged (de-duplicated). Ignored variables are excluded from both the forward and reverse checks.

As with git's `.gitignore`, `.env-syncignore` files are discovered from the current directory **upward**, so a root-level ignore file applies even when the hook runs from a nested directory. Patterns from nearer directories are read first.

**Trade-off:** ignoring a variable means teammates will never see it in `.env.example` — use this only for variables that are genuinely local/optional, not for shared configuration. An ignored variable that _is_ needed on other machines will silently fail their setup.

## Optional config file

Zero configuration remains the default. Teams that need stable multi-file or ignore settings can commit an `env-sync.config.json` at the project root (it is discovered from the current directory upward, nearest file wins):

```json
{
  "files": [".env", ".env.local"],
  "ignore": ["LOCAL_*", "TEMP_?"]
}
```

| Key      | Type       | Meaning                                                                         |
| -------- | ---------- | ------------------------------------------------------------------------------- |
| `files`  | `string[]` | Env files to check, each paired with `<file>.example`.                          |
| `ignore` | `string[]` | Variable names/globs to exclude (merged with `.env-syncignore` and `--ignore`). |

Both keys are optional; `{}` behaves exactly like no config file. Unknown keys and wrong types are rejected with exit code `4` instead of being silently ignored. If both the config and a CLI flag set `files`, the CLI flag wins; ignore patterns from the config, `.env-syncignore`, and `--ignore` are merged.

## Exit Codes

| Code | Meaning                                                                                    |
| ---- | ------------------------------------------------------------------------------------------ |
| `0`  | No missing variables, the fix was applied and staged, or `.env` not found (commit allowed) |
| `1`  | Missing variables found and the user declined to fix (commit is blocked)                   |
| `2`  | `--dry-run` found missing variables; nothing was changed                                   |
| `3`  | A git error occurred (git not installed, not in a git repo, or staging failed)             |
| `4`  | `env-sync.config.json` is invalid (bad JSON, unknown key, or wrong type)                   |

## Files checked

By default env-sync looks for the first existing file in this order: `.env`, `.env.local`, `.env.production`, and compares it against `.env.example`. The multi-file table above shows how `--files` or a config `files` list changes that pairing. If the selected env file doesn't exist, it exits `0` (nothing to check). If the template doesn't exist, missing variables are appended to a newly created file.

## Troubleshooting

**"Git is not installed or not found in PATH."**
Install git and ensure `git` is on your `PATH`, then re-run.

**"Not inside a git repository."**
env-sync must be run from within a git working tree (where `.git` exists). Run it from your project root.

**"Failed to write file: ..."**
The `.env.example` (or its directory) is read-only. Make it writable, then re-run.

**"Invalid env-sync config: ..."**
`env-sync.config.json` contains invalid JSON, an unknown key, or a value of the wrong type. Fix the file — see [Optional config file](#optional-config-file) — or delete it to return to zero-config behavior.

**The hook never runs.**
Confirm env-sync is registered in your `.husky/pre-commit` (or equivalent) and that Husky is installed/initialized. On Windows, ensure the hook file is UTF-8 **without** a BOM so the shell can parse it.

**The commit was blocked but I don't want to fix it now.**
Decline the prompt (`n`) and the commit stays blocked. Resolve the drift manually, or run `git commit --no-verify` to bypass the hook (not recommended for team enforcement).

## Limitations

- Checks variable names only, not values or formats — by design, for security
- Only useful for teams already using the `.env` / `.env.example` convention
- Runs locally as a git hook; it is not a server-side or production safeguard
- Multi-line values: continuation lines of quoted values and PEM blocks are skipped, so their content is never mistaken for a variable name. Other unquoted multi-line values are not valid `.env` syntax and are not recognized
- Duplicate keys: a name defined several times is reported, and added to the template, once
- Symlinks, special characters (e.g. `VAR_NAME-1`, `FOO.BAR`), and Unicode variable names are fully supported in both implementations

## `--no-verify` behavior

By default, when a commit is blocked because variables are missing from `.env.example`, you can bypass the hook with `git commit --no-verify`. This is standard git behavior and is intentionally allowed.

Why it's allowed:

- env-sync is a **local safeguard** that exists to catch drift at commit time and offer a one-key fix.
- Blocking tools that cannot be bypassed (`core.hooksPath`, wrapper scripts, etc.) are a policy decision teams make themselves — see the security notes below.

For a read-only audit of the current working tree, `env-sync --dry-run` reports what it would change without touching any files.

## Security

- env-sync **never** reads, stores, prints, or logs secret _values_ — only variable names are parsed and compared.
- The interactive fix appends just `VAR=` placeholders (name only) to `.env.example`; values are never written.
- The `.env.example` file it creates may contain placeholders only because values come from variable names, not from `.env`.
- Issues should be reported per [`SECURITY.md`](https://github.com/Renu-Alias/env-sync/blob/main/Docs/SECURITY.md).

## Performance

Verified benchmarks (both Node.js and Python implementations):

- Parser: under 100ms for 100 variables; correctly handles 1000+ variables
- Diff: under 50ms for 500 variables
- End-to-end CLI: well under the sub-second budget for typical and large `.env` files
- No memory or file-descriptor leaks across repeated parse / diff / write cycles (500/200/100 cycles respectively)

## Contributing

See [`CONTRIBUTING.md`](https://github.com/Renu-Alias/env-sync/blob/main/Docs/CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](https://github.com/Renu-Alias/env-sync/blob/main/Docs/CODE_OF_CONDUCT.md). Security issues should be reported per [`SECURITY.md`](https://github.com/Renu-Alias/env-sync/blob/main/Docs/SECURITY.md). See [`CHANGELOG.md`](https://github.com/Renu-Alias/env-sync/blob/main/Docs/CHANGELOG.md) for the change log.

## Tech stack

env-sync ships implementations for two ecosystems:

**Node.js + Husky** (primary):

- The primary audience for `.env`/`.env.example` conventions skews heavily toward JS/TS and full-stack web projects, where Husky is already the de facto standard for git hooks.
- Many Node repos already have Husky installed (often for `lint-staged`), so adding env-sync is typically a single extra line in an existing `.husky/pre-commit` file.
- Installing from a local checkout slots directly into an existing `package.json` and `devDependencies` workflow.
- The CLI is runner-agnostic, so Lefthook and other Node-friendly hook managers can call `npx env-sync --yes` without extra integration code.

**Python + pre-commit** (secondary):

- For teams already using the `pre-commit` framework, env-sync provides a drop-in hook.
- Installing `env-sync-cli` from PyPI (`pip install env-sync-cli`) adds no runtime dependencies.
- Same core algorithm and identical behavior as the Node.js version.

Both implementations share the same algorithm and produce identical output for the same `.env` pairs.

## Website

A single-page site lives in [`website/`](https://github.com/Renu-Alias/env-sync/tree/main/website). It explains the hook, shows copy-paste install commands for each ecosystem, links to npm, PyPI, GitHub, the docs, the changelog, and the examples, and displays the latest npm version. It is a static React + TypeScript + Vite app with no backend or database:

```
cd website
npm install
npm run dev     # local development
npm run build   # static output in website/dist/
```

Deploy `website/dist/` to any static host (Cloudflare Pages, Netlify, Vercel, GitHub Pages).

## Testing

### Node.js

```
npm test          # vitest
npm run lint      # ESLint
npm run typecheck # TypeScript
```

### Python

```
python -m pytest tests/          # pytest
python -m ruff check env_sync tests  # linter
python -m black --check env_sync tests  # formatter
python -m mypy env_sync         # type checker
```

- Unit tests cover the diffing logic against various `.env` / `.env.example` pairs (missing vars, extra vars, empty files, malformed lines, comments)
- Parity testing: identical test cases run on both Node.js and Python implementations
- Manual end-to-end testing: add a variable, attempt a commit, confirm it blocks and prompts correctly, confirm the fix is applied and staged
