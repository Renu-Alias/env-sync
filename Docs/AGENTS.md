# AGENTS.md

## Current State

Phases 0–2 complete. Node.js + Python implementations both functional. Currently at Phase 2 (Python / pre-commit support) complete, moving toward Phase 3 (Hardening).

## Key Documentation

- `README.md` — project overview, installation, features
- `Docs/PRD.md` — requirements, functional/non-functional specs, user stories
- `Docs/Roadmap.md` — phased development plan (Phase 2 complete)
- `Docs/Tech Stack.md` — rationale for Node.js + Husky + Python + pre-commit
- `Docs/TODO.md` — comprehensive task list with checkoff status
- `Docs/ISSUES.md` — documented development issues and resolutions

## Build / Test / Lint Commands

### Node.js

```bash
npm run build          # TypeScript → dist/
npm test               # vitest run (107 tests)
npm run lint           # eslint .
npm run typecheck      # tsc --noEmit
```

### Python

```bash
python -m pytest tests/                        # 66 tests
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
  utils.py             # appendVariablesToEnvExample
  errors.py            # custom exception classes
  constants.py         # exit codes, messages, defaults
  py.typed             # PEP 561 marker

src/                   # TypeScript source (Node.js)
tests/                 # Python tests (pytest)
test/                  # TypeScript tests (vitest)

pyproject.toml         # Python project config
tox.ini                # multi-version testing
.pre-commit-hooks.yaml # pre-commit hook definition
```

## Notes

- Python `requires-python >= 3.10` (mypy requirement)
- CLI tests run as subprocess; coverage measurement limited for `cli.py`
- Windows: CLI handles cp1252 encoding via UTF-8 reconfiguration in `main()`
- Both implementations use identical algorithm and produce identical behavior
