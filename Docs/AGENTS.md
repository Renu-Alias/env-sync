# AGENTS.md

## Current State

Phases 0–4 complete. Phases 1–4 delivered the Node.js + Husky and Python + pre-commit implementations, Phase 3 hardening, and the full Phase 4 scope expansion (`--reverse`, `--ci`, `--files`, `--ignore` + `.env-syncignore`, multi-file pairs, CI templates in `examples/`). Now at Phase 5 (Ecosystem Breadth) — explicitly exploratory and gated on strong sustained adoption from Phases 1–4. Phase 4's demand-gate (min. 5 GitHub issues per feature) still applies to any future candidates; adoption validation continues via GitHub issues. The project is **not deployed** — no npm/PyPI release, no download-tracking, install from a local checkout.

## Key Documentation

- `README.md` — project overview, installation, features
- `Docs/PRD.md` — requirements, functional/non-functional specs, user stories
- `Docs/Roadmap.md` — phased development plan (Phases 0–4 complete)
- `Docs/Tech Stack.md` — rationale for Node.js + Husky + Python + pre-commit
- `Docs/TODO.md` — comprehensive task list with checkoff status
- `Docs/ISSUES.md` — documented development issues and resolutions

## Build / Test / Lint Commands

### Node.js

```bash
npm run build          # TypeScript → dist/
npm test               # vitest run (169 tests)
npm run lint           # eslint .
npm run typecheck      # tsc --noEmit
```

### Python

```bash
python -m pytest tests/                        # 129 tests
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
- `appendVariablesToEnvExample` / `append_variables_to_env_example` return whether the file was created (drives the first-run "created" message)
- README documents `--no-verify` behavior, security notes, performance benchmarks, and known limitations
