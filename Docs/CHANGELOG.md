# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.0.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Single-page React website under `website/` with install instructions, feature and FAQ sections, and links to npm, PyPI, GitHub, the docs, the changelog, and the examples. It shows the latest npm version when published and is fully static.
- GitHub Actions workflow running the Node.js, Python, and website checks.

### Changed

- **Exit codes:** a successfully applied fix now exits `0` instead of `2`. Git aborts a commit on any non-zero hook status, so the commit was blocked even though env-sync reported "Commit proceeding...". Exit code `2` now only means that `--dry-run` found drift.
- `--dry-run` no longer asks for confirmation before printing its preview.
- A variable defined several times is reported and added to the template once.

### Security

- Continuation lines of multi-line values (such as private keys) are no longer parsed as variables. Previously a base64 line ending in `=` could be written to `.env.example` and staged.
- Node.js: file names are no longer passed through a shell when staging.

### Fixed

- The confirmation prompt now works during `git commit`: git detaches stdin from hooks, so the answer is read from the terminal.
- Line endings of an existing template are preserved when adding variables.
- Python: a UTF-8 BOM no longer causes the first variable to be reported as missing.
- Python: a `.env` containing non-UTF-8 bytes is checked instead of silently skipped.
- Python: templates outside the current directory (`--files ../.env`) are staged correctly.

## [1.2.1] - 2026-12-12

### Changed

- Published package names are now `env-sync-cli` on npm and PyPI (`env-sync` was already taken on npm). The installed command remains `env-sync`.
- The npm package now ships only `dist/`, `bin/`, and `.pre-commit-hooks.yaml`, and declares repository, homepage, bugs, and publish configuration metadata.
- Minimum Node.js version is now 22 (the version this release is tested on). Python metadata declares Production/Stable and links to the repository.

### Fixed

- The npm tarball no longer omits the compiled `dist/` directory, which previously made the packed CLI fail with `ERR_MODULE_NOT_FOUND`.

## [1.2.0] - 2026-12-12

### Added — Ecosystem breadth (Phase 5)

- Optional `env-sync.config.json` with `files` and `ignore` keys, discovered from the current directory upward. Zero-config remains the default; `{}` behaves like no config file.
- Config `files` overrides the default `.env` candidate list, and `ignore` patterns are merged with `.env-syncignore` and `--ignore`. `--files` on the command line overrides config `files`.
- Lefthook documentation and a complete `examples/lefthook` project (`npx env-sync --yes`), plus framework-agnostic runner guidance for Ruby/Go projects, plain git hooks, and CI scripts.
- Example projects: `examples/node-husky`, `examples/python-pre-commit`, and `examples/lefthook`.
- Strict config validation with a dedicated exit code `4` for invalid JSON, unknown options, and wrong value types.

### Changed

- Both CLIs mention the optional config filename in `--help`.

## [1.1.0] - 2026-12-12

### Added — Scope expansion (Phase 4)

- `--reverse` flag: detect stale variables in `.env.example` that are missing from `.env`, with a prompt to remove them.
- `--files <list>` flag: check multiple env files in one run, each paired with `<file>.example`.
- `--ignore <list>` flag and `.env-syncignore` file: escape hatch for intentionally-untemplated variables, with `*`/`?` glob patterns.
- `.env-syncignore` ancestor discovery: ignore files are found from the current directory upward, git-style, so a root ignore file applies in nested directories.

### Added — Non-interactive hooks

- `--yes` / `-y` flag: apply the detected fix without prompting, for CI and `pre-commit`.
- The bundled `.pre-commit-hooks.yaml` now passes `--yes`, since the `pre-commit` framework runs hooks without an interactive terminal.

### Fixed

- Running without a usable stdin (e.g. under `pre-commit`, CI, or a closed pipe) no longer crashes with an `EOFError` traceback (Python) or hangs (Node.js). env-sync now declines cleanly, prints a hint, and exits `1`; use `--yes` to apply the fix non-interactively.

### Removed

- `--ci` flag and its non-interactive drift check.
- CI usage templates (`examples/`: GitHub Actions, GitLab CI, CircleCI) and the GitHub Actions workflow.
- Publish-only package metadata (`files`, `repository`, `bugs`, `homepage` in `package.json`; `[project.urls]` in `pyproject.toml`).

### Added — Hardening & edge cases

- Edge-case test coverage for special characters and Unicode in variable names (both Node.js and Python).
- Symlinked `.env` / `.env.example` reading verified (both implementations).
- New first-run messaging: when `.env.example` does not exist, the CLI now prints a distinct "created" message with a note to commit the new template file, instead of the generic "updated" message.
- `appendVariablesToEnvExample` / `append_variables_to_env_example` now return whether the file was created (used for the first-run message).

## [1.0.0] - 2026-09-04

### Added — Python / pre-commit support

- Full Python package (`env-sync`) with identical algorithm and behavior to the Node.js version.
- `pyproject.toml` with modern Python packaging (setuptools, PEP 621 metadata).
- Python `.env` parser, diff engine, interactive prompt, git operations, and CLI — all mirroring the Node.js implementation.
- `.pre-commit-hooks.yaml` for integration with the `pre-commit` framework.
- `py.typed` marker for PEP 561 type-checking compliance.
- `tox.ini` for multi-version testing (Python 3.10–3.14).
- 66 Python tests across 7 test files (parser, diff, git, prompt, utils, CLI, fix-flow).
- Linting (ruff), formatting (black), type checking (mypy), and coverage (pytest-cov) configured.
- README updated with Python installation instructions and dual-ecosystem tech stack description.

### Added — Initial release

- Initial release of `env-sync`: a zero-config git pre-commit hook that keeps `.env` and `.env.example` in sync.
- `.env` / `.env.example` parser that extracts variable names only (never values).
- Set-difference logic to detect variables present in `.env` but missing from `.env.example`.
- Interactive Y/n prompt to auto-fix the drift, and automatic `git add .env.example` staging.
- `--help`, `--version`, and `--dry-run` CLI flags.
- Custom error classes (`FileReadError`, `FileWriteError`, `GitError`, `NotInGitRepoError`, `GitNotInstalledError`).
- Robust parsing: handles blank lines, comments, `export` syntax, spaces around `=`, quoted values, BOM marks, and all line-ending styles (LF, CRLF, CR).
- Cross-platform git integration via `git rev-parse` / `git add`.
- Husky + lint-staged integration.

### Performance & Reliability

- Sub-second execution verified for typical and large (1000-variable) files.
- Verified no memory leaks or file descriptor leaks over repeated parse/diff/write cycles.
- Verified graceful failure on read-only filesystems and partial-write safety on `.env.example`.
- Tested with large files (100–1000 variables), very long values (10KB+), dense comments, blank lines, and mixed line endings.

### Fixed

- `--version` now resolves `package.json` relative to the installed module rather than the current working directory (previously failed when run outside the package directory).
- Parser now correctly splits on lone `\r` (old Mac) line endings in addition to `\n` and `\r\n`.
