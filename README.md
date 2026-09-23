# env-sync

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](https://opensource.org/licenses/MIT)

Zero-config dotenv checker — a git pre-commit hook that keeps your `.env` and `.env.example` in sync, automatically.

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

env-sync is available for both Node.js (Husky) and Python (pre-commit) projects. It is **not published to npm or PyPI** — install it from a local checkout of this repository.

### Node.js projects (via Husky)

```
npm install --save-dev husky
npm install --save-dev /path/to/env-sync
npx husky install
npx husky add .husky/pre-commit "npx env-sync"
```

### Python projects (via pre-commit framework)

Install the Python package from a local checkout:

```
pip install /path/to/env-sync/dist-python/*.whl
```

Or install editable for development:

```
pip install -e /path/to/env-sync
```

Then add a local hook definition to `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: local
    hooks:
      - id: env-sync
        name: env-sync
        entry: env-sync
        language: python
        pass_filenames: false
```

Then run:

```
pre-commit install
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
- `--ci` mode for non-interactive enforcement in CI pipelines
- `--reverse` mode to detect stale variables in `.env.example`
- `--files` mode to check multiple env files (`.env.local`, `.env.production`, …)
- `--ignore` / `.env-syncignore` escape hatch for intentionally-untemplated variables

## CLI

```
env-sync [options]
```

| Flag              | Description                                                                             |
| ----------------- | --------------------------------------------------------------------------------------- |
| `--help`          | Show usage instructions                                                                 |
| `--version`       | Show the installed version                                                              |
| `--dry-run`       | Preview the changes that would be applied, without making them                          |
| `--ci`            | Non-interactive check: report drift and exit `1` (no prompt, no changes, no git needed) |
| `--reverse`       | Check `.env.example` for variables missing from `.env`, offering to remove them         |
| `--files <list>`  | Comma-separated env files to check, each paired with `<file>.example`                   |
| `--ignore <list>` | Comma-separated variable names/globs to exclude from the check                          |

Both `--flag value` and `--flag=value` forms are accepted for `--files` and `--ignore`.

## CI mode

`--ci` runs the same check non-interactively: it prints the drift report and exits `1` if anything is missing, or `0` if the files are in sync. It never prompts, never modifies files, and does not require git — so it works anywhere in a pipeline:

```yaml
# .github/workflows/env-sync.yml (run after npm ci in a repo that has env-sync installed)
name: env-sync
on: [push, pull_request]
jobs:
  check:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
      - run: npm ci
      - run: npx env-sync --ci
```

Combine with `--reverse`, `--files`, or `--ignore` as needed. This is the recommended way to get **hard enforcement** beyond local hooks — see [`--no-verify` behavior](#no-verify-behavior) below.

Ready-to-copy template files for GitHub Actions, GitLab CI, and CircleCI are in the [`examples/`](examples/) directory:

- [`examples/github-actions.yml`](examples/github-actions.yml)
- [`examples/gitlab-ci.yml`](examples/gitlab-ci.yml)
- [`examples/circleci-config.yml`](examples/circleci-config.yml)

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

## Exit Codes

| Code | Meaning                                                                              |
| ---- | ------------------------------------------------------------------------------------ |
| `0`  | No missing variables (commit allowed), or `.env` not found (nothing to check)        |
| `1`  | Missing variables found and the user declined to fix (commit is blocked)             |
| `2`  | Missing variables found and the fix was applied / dry-run previewed (commit allowed) |
| `3`  | A git error occurred (git not installed, not in a git repo, or staging failed)       |

## Files checked

env-sync looks for the first existing file in this order: `.env`, `.env.local`, `.env.production`. It always compares against `.env.example`. If `.env` doesn't exist, it exits `0` (nothing to check). If `.env.example` doesn't exist, missing variables are appended to a newly created file.

## Troubleshooting

**"Git is not installed or not found in PATH."**
Install git and ensure `git` is on your `PATH`, then re-run.

**"Not inside a git repository."**
env-sync must be run from within a git working tree (where `.git` exists). Run it from your project root.

**"Failed to write file: ..."**
The `.env.example` (or its directory) is read-only. Make it writable, then re-run.

**The hook never runs.**
Confirm env-sync is registered in your `.husky/pre-commit` (or equivalent) and that Husky is installed/initialized. On Windows, ensure the hook file is UTF-8 **without** a BOM so the shell can parse it.

**The commit was blocked but I don't want to fix it now.**
Decline the prompt (`n`) and the commit stays blocked. Resolve the drift manually, or run `git commit --no-verify` to bypass the hook (not recommended for team enforcement).

## Limitations

- Checks variable names only, not values or formats — by design, for security
- Only useful for teams already using the `.env` / `.env.example` convention
- Runs locally as a git hook; it's not a CI or production safeguard (though it could be adapted into one)
- Multi-line quoted values: env-sync only needs variable names, so it works regardless of value format; it never needs to parse full `.env` value syntax
- Duplicate keys: both occurrences are kept; drift detection is per name, matching the Node and Python implementations identically
- Symlinks, special characters (e.g. `VAR_NAME-1`, `FOO.BAR`), and Unicode variable names are fully supported in both implementations

## `--no-verify` behavior

By default, when a commit is blocked because variables are missing from `.env.example`, you can bypass the hook with `git commit --no-verify`. This is standard git behavior and is intentionally allowed.

Why it's allowed:

- env-sync is a **local safeguard**, not a CI gate. It exists to catch drift at commit time and offer a one-key fix.
- Blocking tools that cannot be bypassed (`core.hooksPath`, wrapper scripts, etc.) are a policy decision teams make themselves — see the security notes below.

When a team wants **hard enforcement**, the recommended approach is to run the check in CI (e.g. with `--dry-run` or the Python hook) so a `--no-verify` commit still gets caught at merge time. Teams choosing to forbid `--no-verify` can use git's server-side rules (branch protection, CI required checks).

## Security

- env-sync **never** reads, stores, prints, or logs secret _values_ — only variable names are parsed and compared.
- The interactive fix appends just `VAR=` placeholders (name only) to `.env.example`; values are never written.
- The `.env.example` file it creates may contain placeholders only because values come from variable names, not from `.env`.
- Issues should be reported per [`SECURITY.md`](SECURITY.md).

## Performance

Verified benchmarks (both Node.js and Python implementations):

- Parser: under 100ms for 100 variables; correctly handles 1000+ variables
- Diff: under 50ms for 500 variables
- End-to-end CLI: well under the sub-second budget for typical and large `.env` files
- No memory or file-descriptor leaks across repeated parse / diff / write cycles (500/200/100 cycles respectively)

## Contributing

See [`CONTRIBUTING.md`](CONTRIBUTING.md) and [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md). Security issues should be reported per [`SECURITY.md`](SECURITY.md). See [`CHANGELOG.md`](CHANGELOG.md) for the change log.

## Tech stack

env-sync ships implementations for two ecosystems:

**Node.js + Husky** (primary):

- The primary audience for `.env`/`.env.example` conventions skews heavily toward JS/TS and full-stack web projects, where Husky is already the de facto standard for git hooks.
- Many Node repos already have Husky installed (often for `lint-staged`), so adding env-sync is typically a single extra line in an existing `.husky/pre-commit` file.
- Installing from a local checkout slots directly into an existing `package.json` and `devDependencies` workflow.

**Python + pre-commit** (secondary):

- For teams already using the `pre-commit` framework, env-sync provides a drop-in hook.
- Installing from a local wheel (`pip install dist-python/*.whl`) adds no runtime dependencies.
- Same core algorithm and identical behavior as the Node.js version.

Both implementations share the same algorithm and produce identical output for the same `.env` pairs.

## Testing

### Node.js

```
npm test          # 169 tests (vitest)
npm run lint      # ESLint
npm run typecheck # TypeScript
```

### Python

```
python -m pytest tests/          # 129 tests (pytest)
python -m ruff check env_sync tests  # linter
python -m black --check env_sync tests  # formatter
python -m mypy env_sync         # type checker
```

- Unit tests cover the diffing logic against various `.env` / `.env.example` pairs (missing vars, extra vars, empty files, malformed lines, comments)
- Parity testing: identical test cases run on both Node.js and Python implementations
- Manual end-to-end testing: add a variable, attempt a commit, confirm it blocks and prompts correctly, confirm the fix is applied and staged
