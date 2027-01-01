# AGENTS.md

## Current State

Phases 0–5 (in-repo scope) complete and released as v1.2.1. The published package name is `env-sync-cli` on npm and PyPI; the installed command remains `env-sync`. Phases 1–4 delivered the Node.js + Husky and Python + pre-commit implementations, Phase 3 hardening, and the full Phase 4 scope expansion (`--reverse`, `--files`, `--ignore` + `.env-syncignore`, multi-file pairs). Phase 5 added the optional JSON config file (`env-sync.config.json`), Lefthook/framework-agnostic runner docs, and example projects; editor integrations and community outreach remain out of scope for this repository. Install with `npm install --save-dev env-sync-cli` or `pip install env-sync-cli`, or from a local checkout for development. Pre-commit integration is verified end-to-end with pre-commit 3.8.0 and 4.7.0; the bundled hook passes `--yes` because hook frameworks run without a terminal. Both implementations are verified on Windows (cmd/PowerShell/Git Bash) and Linux (WSL2 Ubuntu).

## Key Documentation

- `README.md` — project overview, installation, features
- `Docs/PRD.md` — requirements, functional/non-functional specs, user stories
- `Docs/Roadmap.md` — phased development plan (Phases 0–5 in-repo complete)
- `Docs/Tech Stack.md` — rationale for Node.js + Husky + Python + pre-commit
- `Docs/TODO.md` — comprehensive task list with checkoff status
- `Docs/ISSUES.md` — documented development issues and resolutions

## Build / Test / Lint Commands

### Node.js

```bash
npm run build          # TypeScript → dist/
npm test               # vitest run (185 tests)
npm run lint           # eslint .
npm run typecheck      # tsc --noEmit
```

### Python

```bash
python -m pytest tests/                        # 147 tests
python -m ruff check env_sync tests            # linter
python -m black --check env_sync tests         # formatter
python -m mypy env_sync                        # type checker
python -m env_sync.cli --help                  # CLI
python -m env_sync.cli --version               # version
python -m pip install -e .                     # editable install
```

## Project Structure

```
env_sync/              # Python package (src)
  __init__.py          # version from metadata
  parser.py            # .env file parser
  diff.py              # set difference logic
  cli.py               # CLI entry point
  git.py               # git operations
  prompt.py            # interactive prompt
  ignore.py            # ignore-pattern loading and glob matching
  config.py            # optional env-sync.config.json loading/validation
  utils.py             # appendVariablesToEnvExample
  errors.py            # custom exception classes
  constants.py         # exit codes, messages, defaults
  py.typed             # PEP 561 marker

src/                   # TypeScript source (Node.js)
tests/                 # Python tests (pytest)
test/                  # TypeScript tests (vitest)
examples/              # Husky, pre-commit, and Lefthook example projects

pyproject.toml         # Python project config
tox.ini                # multi-version testing
.pre-commit-hooks.yaml # pre-commit hook definition
```

## Notes

- Python `requires-python >= 3.10` (mypy requirement)
- CLI tests run as subprocess; coverage measurement limited for `cli.py`
- Windows: CLI handles cp1252 encoding via UTF-8 reconfiguration in `main()`
- Both implementations use identical algorithm and produce identical behavior
- Git hooks run with stdin detached, so the prompt falls back to the controlling terminal; without one (pre-commit, CI, closed pipe) it declines the fix cleanly and exits 1; `--yes`/`-y` applies it non-interactively (used by `.pre-commit-hooks.yaml`)
- `env-sync.config.json` is optional and discovered upward; supports only `files` and `ignore`; invalid config exits `4`. Both language implementations validate identically
- npm package name is `env-sync-cli` (not `env-sync`, which is an unrelated npm package); the binary is still `env-sync`. `package.json` uses a `files` allowlist so `dist/` is included in the published tarball
- `appendVariablesToEnvExample` / `append_variables_to_env_example` return whether the file was created (drives the first-run "created" message)
- README documents `--no-verify` behavior, security notes, performance benchmarks, and known limitations
