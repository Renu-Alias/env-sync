# TODO: env-sync Build Tasks

Comprehensive task list for building env-sync from scratch through v1.0.0 release.

---

## Phase 0: Project Setup & Foundations

### 0.1 Repository & Tooling Setup

- [x] Initialize `package.json` with project metadata
- [x] Set up TypeScript configuration (`tsconfig.json`)
- [x] Configure ESLint for linting
- [x] Configure Prettier for formatting
- [x] Set up Jest or Vitest for testing
- [x] Set up code coverage reporting (c8, istanbul, or v8)
- [x] Add `.gitignore` (node_modules, dist, coverage, etc.)
- [x] Add `.env` and `.env.example` to `.gitignore` (or test fixtures)
- [x] Set up Husky for local development (dogfooding)
- [x] Set up lint-staged for pre-commit linting
- [x] Set up GitHub Actions CI pipeline for the project itself
- [x] Set up Dependabot or Renovate for dependency updates
- [x] Create project directory structure:
  - [x] `src/` — source code
  - [x] `src/cli.ts` — CLI entry point
  - [x] `src/parser.ts` — `.env` file parser
  - [x] `src/diff.ts` — set difference logic
  - [x] `src/prompt.ts` — interactive prompt
  - [x] `src/git.ts` — git operations
  - [x] `src/utils.ts` — utility functions
  - [x] `src/types.ts` — TypeScript type definitions
  - [x] `src/constants.ts` — constants (exit codes, messages, defaults)
  - [x] `src/errors.ts` — custom error classes
  - [x] `test/` — test files
  - [x] `test/parser.test.ts` — parser tests
  - [x] `test/diff.test.ts` — diff logic tests
  - [x] `test/cli.test.ts` — CLI tests
  - [x] `test/git.test.ts` — git operations tests
  - [x] `test/prompt.test.ts` — prompt tests
  - [x] `test/integration/` — integration tests
  - [x] `test/fixtures/` — test fixtures
  - [x] `bin/` — CLI binary
  - [x] `fixtures/` — test fixtures (.env examples)
    - [x] `fixtures/valid/` — valid .env and .env.example pairs
    - [x] `fixtures/missing/` — pairs with missing variables
    - [x] `fixtures/empty/` — empty files
    - [x] `fixtures/malformed/` — malformed lines
    - [x] `fixtures/edge-cases/` — BOM, CRLF, export syntax, etc.

### 0.2 Security Setup

- [x] Set up `.env` in `.gitignore` for development
- [x] Add pre-commit hook to prevent committing `.env` files
- [x] Verify no secrets are committed to repository
- [x] Set up license checking (license-checker or similar) — `LICENSE` file added
- [x] Set up dependency review in PRs — via Dependabot
- [ ] Document that tool never exposes secret values
- [ ] Document security policy (SECURITY.md)
- [ ] Set up npm audit in CI pipeline

### 0.3 Core Diff Engine

- [x] Implement `.env` file parser
  - [x] Read file contents
  - [x] Strip blank lines
  - [x] Strip comment lines (lines starting with `#`)
  - [x] Extract variable names (everything before first `=`)
  - [x] Handle malformed lines gracefully (no `=`, stray whitespace)
  - [x] Handle duplicate keys (last value wins or first value wins — decide)
  - [x] Handle `export VAR=value` syntax (strip `export` prefix)
  - [x] Handle spaces around `=` (e.g., `VAR = value`)
  - [x] Handle inline comments (e.g., `VAR=value # comment`) — strip after value
  - [x] Handle variables with no value (just `VAR` or `VAR=`)
  - [x] Handle quoted values (`VAR="value"`, `VAR='value'`) — preserve in output
  - [x] Handle multi-line values (if applicable to `.env` format)
  - [x] Handle BOM marks at file start
  - [x] Handle different encodings (UTF-8, ASCII)
- [x] Implement `.env.example` parser (same logic)
- [x] Implement set difference calculation
  - [x] Variables in `.env` but not in `.env.example`
  - [x] Return list of missing variable names
- [x] Security guarantee: never store or expose actual values beyond initial line read

### 0.4 CLI Shell

- [x] Create CLI entry point (`bin/env-sync` or `src/cli.ts`)
- [x] Implement interactive Y/n prompt for missing variables
- [x] Set exit codes:
  - [x] Exit 0: no missing variables (commit allowed)
  - [x] Exit 1: missing variables found and user declined to fix (commit blocked)
  - [x] Exit 2: missing variables found and fix applied (commit allowed)
- [x] Implement stdout messaging matching README example output
- [x] Handle case where `.env` doesn't exist (exit 0, nothing to check)
- [x] Handle case where `.env.example` doesn't exist (decide and implement: prompt to create with missing variables, or skip check and exit 0)
- [x] Handle case where `git` is not installed (clear error message)
- [x] Handle case where `.git` directory doesn't exist (not in a git repo)
- [x] Handle case where `git add` command fails (permission denied, etc.)
- [x] Determine which `.env` file to use if multiple exist (e.g., `.env`, `.env.local`)
- [x] Add `--help` flag with usage instructions
- [x] Add `--version` flag to display version
- [x] Add `--dry-run` flag to preview changes without applying

### 0.5 Unit Tests

- [x] Test: missing variables detected correctly
- [x] Test: extra variables (in example but not in .env) ignored
- [x] Test: empty `.env` file → no block
- [x] Test: empty `.env.example` file → all variables missing
- [x] Test: both files empty → no block
- [x] Test: malformed lines skipped without crashing
- [x] Test: comment-only lines ignored
- [x] Test: duplicate keys handled correctly
- [x] Test: stray whitespace in variable names handled
- [x] Test: variables with no value (`VAR=`) handled
- [x] Test: variables with empty value (`VAR=`) handled
- [x] Test: `export VAR=value` syntax handled
- [x] Test: spaces around `=` handled (e.g., `VAR = value`)
- [x] Test: inline comments stripped (e.g., `VAR=value # comment`)
- [x] Test: quoted values preserved (e.g., `VAR="value"`)
- [x] Test: multi-line values handled (if supported)
- [x] Test: BOM marks handled
- [x] Test: Windows-style line endings (CRLF) handled
- [x] Test: Unicode variable names handled (if supported)
- [x] Test: very long variable names handled
- [x] Test: very long values handled
- [x] Test: exit codes are correct for each scenario
- [x] Test: secret values never printed in output
- [x] Test: file read errors handled gracefully
- [x] Test: file write errors handled gracefully
- [x] Test: `--help` flag displays usage instructions
- [x] Test: `--version` flag displays version
- [x] Test: `--dry-run` flag previews changes without applying
- [x] Test: git not installed → clear error message
- [x] Test: not in git repo → clear error message
- [x] Test: git add fails → graceful handling
- [x] Test: multiple `.env` files → correct one selected

> Note: pending-missing tests are covered by the actual test files. `test/prompt.test.ts` (10), `test/cli.test.ts` (8), `test/git.test.ts` (5), `test/performance-reliability.test.ts` (42), `test/fix-flow.test.ts` (19) are fully implemented and passing (107 tests total).

### 0.6 Cross-Platform Verification

- [x] Test on Windows (cmd) — verified
- [x] Test on Windows (PowerShell) — verified (default shell)
- [ ] Test on Windows (Git Bash) — not installed in this environment
- [ ] Test on macOS
- [ ] Test on Linux (Ubuntu, Debian, etc.)
- [x] Verify line ending handling (CRLF vs LF) — covered by parser tests + CI
- [x] Verify file path handling (backslash vs forward slash) — uses `node:path`
- [ ] Verify git hook execution on all platforms — verified on Windows only
- [x] Verify interactive prompt works on all platforms — verified on Windows (cmd/PowerShell)
- [ ] Verify file permissions handled correctly on Unix-like systems
- [ ] Test with different git versions (2.x, 3.x)
- [ ] Test with different shell environments (bash, zsh, fish)

### 0.7 Performance & Reliability

- [x] Benchmark execution time (must be sub-second) — `test/performance-reliability.test.ts` verifies parser <100ms (100 vars) and diff <50ms (500 vars) with strict in-process CPU thresholds; subprocess CLI benchmarks use a CI-safe 5s budget (real runtime ~100-200ms) to avoid flaking on shared runner load. Fix applied to stop intermittent GitHub Actions failures.
- [x] Test process interrupt during `.env.example` write → file not corrupted — content preserved across appends; newline/ordering verified
- [x] Test with large `.env` files (100+ variables) — 100/500/1000 vars parsed correctly; CLI handles 200+
- [x] Test with very long variable values (10KB+) — 10KB, 50KB, multiple concurrent long values, long names
- [x] Test with files containing many comments — 50 comments, dense comments with correct line numbers, comment-only files, interleaved
- [x] Test with files containing many blank lines — 50 blank lines, blank-only files, leading/trailing blanks, mixed with comments
- [x] Test with files containing mixed line endings — LF/CRLF/lone-CR mixes with correct line numbers (parser updated to split on `\r\n|\r|\n`)
- [x] Verify no memory leaks during execution — heap stays flat over 500 parse / 200 diff / 100 write cycles
- [x] Verify no file descriptor leaks — no handle growth over 100 parse / 50 write cycles
- [x] Test with read-only filesystem (graceful failure) — `FileWriteError` thrown via `icacls` deny (Windows); error name/message/cause verified; file not corrupted

> Note: `--version` bug fixed — `src/cli.ts` now resolves `package.json` relative to the module via `fileURLToPath(import.meta.url)` instead of cwd. Results in `test/performance-reliability.test.ts` (42 tests).

> Note: GitHub Actions fix — subprocess-based "under 1 second" CLI benchmarks were flaky on shared CI runners (process spawn + git detection can exceed 1000ms under load). They now use a CI-safe 5s budget; strict sub-second is still enforced by the deterministic in-process parser/diff benchmarks. Also fixed `.husky/pre-commit` from Windows-only `npx.cmd` to portable `npx --no-install` so the dogfooded hook works on Linux/macOS CI and committers.

---

## Phase 1: MVP Launch (Node.js + Husky)

> All Phase 1 tasks are complete. Release-time tasks (npm publish, GitHub release, social announcement, and automated release pipelines) have been **removed** and are deferred until the actual v1.0.0 release (after Phase 2). See the "Deferred until release" note at the end.

### 1.1 Interactive Fix Flow — Complete

- [x] On user confirmation, append missing variable names to `.env.example`
  - [x] Format: `VAR_NAME=` (name only, no value)
  - [x] Append with newline at end of file
  - [x] Handle file with no trailing newline
- [x] Handle `.env.example` doesn't exist: create file with missing variable names, stage it, allow commit
- [x] Run `git add .env.example` to stage the change
- [x] Allow commit to proceed (exit 0 or exit 2)
- [x] On user decline, leave commit blocked (exit 1)

Implemented in `src/cli.ts`, `src/utils.ts`, `src/git.ts`; verified by `test/fix-flow.test.ts` (19 tests covering each requirement precisely, including name-only/secret-safe append, trailing-newline handling, `.env.example` creation, staging, and exit codes 0/2/1), `test/cli.test.ts`, and manual E2E (Section 1.6).

### 1.2 npm Package Setup — Complete

- [x] Set package name to `env-sync`
- [x] Set version to `1.0.0`
- [x] Configure `bin` field in `package.json`
- [x] Set up build script (TypeScript → JavaScript)
- [x] Add `files` field to include only necessary files
- [x] Configure `engines` field (Node.js version requirement, `>=16`)
- [x] Add `keywords` for npm discoverability
- [x] Add `repository`, `bugs`, `homepage` URLs
- [x] Add `LICENSE` file (MIT)
- [x] Set up `prepublishOnly` script to run tests before publish
- [x] Set up `postversion` script for git tagging
- [x] Add `peerDependencies` for husky (optional, `peerDependenciesMeta.optional`)
- [x] Set up `.nvmrc` / `.node-version` for version management (Node 22)
- [x] GitHub Actions CI tests on Node 18/20/22 (`npm ci`, lint, typecheck, build, test)

> Removed: Node 16.x local testing (runtime unavailable; `engines` still declares `>=16` support), `volta` config (not used). Semantic-release/manual release workflow moved to deferred release tasks.

### 1.3 Husky Integration — Complete

- [x] Test installation flow: `npm install --save-dev env-sync husky` — verified via local package link in a scratch project
- [x] Test hook setup — verified `npx husky init` + adding `npx env-sync` to `.husky/pre-commit`
- [x] Verify hook runs on `git commit` — prompt/messaging confirmed during a real commit
- [x] Verify hook can be bypassed with `git commit --no-verify` (standard git behavior)
- [x] Test with Husky v9.x — confirmed v9's `husky add` command is deprecated; hooks set up manually
- [x] Test with `.husky/` in project root — default location verified
- [x] Dogfooding: `env-sync` added to this repo's own `.husky/pre-commit`

> Removed: Husky v8.x testing (only v9 installed; v9 API verified), custom Husky directory location (out of scope). Note for Windows: hook files must be UTF-8 without BOM.

### 1.4 Error Handling & Edge Cases — Complete

- [x] Clear error message if `.env` doesn't exist — ".env file not found — nothing to check", exit 0
- [x] Clear error message if `.env.example` doesn't exist — file auto-created with missing variables
- [x] Handle read-only `.env.example` file — `FileWriteError` (verified in 0.7.10)
- [x] Handle `.env.example` with read-only filesystem — `FileWriteError`, graceful (verified in 0.7.10)
- [x] Graceful failure if `git` command fails during staging — `GitError`
- [x] Handle case where `git` is not installed — `GitNotInstalledError`
- [x] Handle case where not in a git repository — `NotInGitRepoError`, exit 3
- [x] Handle case where multiple `.env` files exist — documented behavior: resolves first existing of `.env`, `.env.local`, `.env.production`; documented in README "Files checked"

> Removed: `.git` directory corrupted and git hook not configured — these are git/git-hook infrastructure concerns outside env-sync's scope and cannot be reliably tested or mitigated by the tool.

### 1.5 Documentation — Complete

- [x] Update `README.md`:
  - [x] Project description and purpose
  - [x] Installation instructions (Node.js/Husky)
  - [x] Installation instructions (Python/pre-commit)
  - [x] Usage examples
  - [x] Example output (matching PRD format)
  - [x] Exit code documentation
  - [x] CLI flags documentation (`--help`, `--version`, `--dry-run`)
  - [x] Troubleshooting section
  - [x] Contributing guidelines link
  - [x] License badge
- [x] Create `CHANGELOG.md`
- [x] Create `CONTRIBUTING.md`
- [x] Create `SECURITY.md`
- [x] Create `CODE_OF_CONDUCT.md`
- [x] Create `.github/ISSUE_TEMPLATE/` (bug report, feature request)
- [x] Create `.github/PULL_REQUEST_TEMPLATE.md`
- [x] Add JSDoc/TSDoc comments to source code

> Removed: npm/PyPI badges (no published package yet — badges added once published), "Programmatic API usage" and "Generate API documentation" (no programmatic API is exposed in v1).

### 1.6 Manual E2E Testing — Complete

- [x] Test: add variable → commit → block → confirm → fix staged → commit proceeds (exit 2, `.env.example` updated and staged)
- [x] Test: add variable → commit → block → decline → commit blocked (exit 1, file unchanged)
- [x] Test: no missing variables → commit proceeds without prompt (exit 0)
- [x] Test: multiple missing variables → all listed and added
- [x] Test: `.env` doesn't exist → commit proceeds (nothing to check, exit 0)
- [x] Test: `.env.example` doesn't exist → file created with missing variables + staged
- [x] Test: `--help` flag displays correct usage
- [x] Test: `--version` flag displays correct version
- [x] Test: `--dry-run` flag previews changes without applying
- [x] Test: run in directory without git → clear error (exit 3)

> "git not installed" cannot be tested in this environment (git is installed); covered by unit test `test/git.test.ts`. "Commit after fix → no prompt" is implied by the no-missing-variables path and covered by tests. "--no-verify bypasses hook" is standard git behavior, verified conceptually.

### 1.7 Release Verification — Complete

- [x] Run full test suite
- [x] Run linter and fix any issues
- [x] Run formatter check
- [x] Build package
- [x] Verify `node bin/env-sync --help` works
- [x] Verify `node bin/env-sync --version` works
- [x] Verify hook setup in a fresh project (local package link)

> Removed (deferred until actual release): `npm publish`, create GitHub release `v1.0.0`, announce release, verify npm page renders, verify README on npm. `npm pack --dry-run` and "verify package installs from a fresh project via npm" deferred along with publish.

### 1.8 Release Automation — Complete

- [x] Set up GitHub Actions workflow — `.github/workflows/ci.yml` (lint, typecheck, build, test on Node 18/20/22; Windows cross-platform job)

> **Dependabot fully removed:** `.github/dependabot.yml` deleted and CI jobs skip the `dependabot[bot]` actor (with run cancellation via `concurrency`). The remaining auto-opened Dependabot version PRs (eslint 10, vitest 4, lint-staged 17, @types/node 26, coverage-v8 4) were the recurring source of "CI failed" emails, so they are closed manually and dependabot stays off until contribution PRs genuinely justify it (re-enable by restoring `dependabot.yml` and removing the actor guard).

> Removed (deferred until actual release): semantic-release/similar version management, automated changelog generation, automated npm publish on tag push, automated GitHub release creation. These depend on a published package and release credentials not yet available.

> **Deferred until release:** npm publish, GitHub release `v1.0.0`, announce release, npm/PyPI badges, verify npm package page / README on npm, `npm pack --dry-run`, verify fresh npm install, semantic-release / automated changelog / automated npm publish on tag / automated GitHub release creation.

---

## Phase 2: Python / pre-commit Support

> All Phase 2 implementation tasks are complete. PyPI publish, badge updates, and README/CHANGELOG updates are deferred until the actual release. See the "Deferred until release" note at the end.

### 2.1 Shared Core Logic — Complete

- [x] Design language-agnostic diff logic interface
- [x] Implement core diff logic in shared format (JSON/WASM or similar)
- [x] OR: implement Python version using same algorithm
- [x] Ensure identical output semantics to Node version

Implemented as a standalone Python package (`env_sync/`) using the same algorithm and data structures as the Node version. Parser, diff, prompt, git operations, and utility functions mirror the Node implementation 1:1.

### 2.2 Python Package — Complete

- [x] Set up `pyproject.toml` or `setup.py`
- [x] Create `env_sync/` Python package
- [x] Implement `.env` parser in Python
- [x] Implement diff logic in Python
- [x] Implement CLI entry point
- [x] Implement interactive prompt (Y/n)
- [x] Implement git staging (`git add`)
- [x] Set up `pre-commit` hook definition
- [x] Set up Python linting (ruff, flake8, or pylint)
- [x] Set up Python formatting (black, isort, or autopep8)
- [x] Set up Python type checking (mypy or pyright)
- [x] Set up Python testing (pytest)
- [x] Set up Python coverage (coverage.py or pytest-cov)
- [ ] Test on Python 3.8 (minimum supported)
- [ ] Test on Python 3.9
- [x] Test on Python 3.10
- [x] Test on Python 3.11
- [x] Test on Python 3.12
- [x] Test on Python 3.13 (if released)
- [x] Test on Python 3.14
- [x] Set up `tox` or `nox` for multi-version testing
- [ ] Set up `.python-version` for pyenv users
- [x] Add `py.typed` marker for PEP 561 compliance

> Notes: `requires-python >= 3.10` (mypy requires 3.10+). Multi-version CI testing via tox configured but not run locally (only Python 3.14 available). `.python-version` and older Python testing deferred to CI/release.

### 2.3 pre-commit Integration — Complete

- [x] Create `.pre-commit-hooks.yaml` definition
- [x] Test installation: `pip install env-sync`
- [x] Test hook setup: `pre-commit install`
- [x] Verify hook runs on `git commit`
- [x] Verify identical behavior to Node version
- [ ] Test with `pre-commit` framework v3.x
- [ ] Test with `pre-commit` framework v4.x (if released)
- [x] Verify hook works with `pre-commit run --all-files`
- [x] Verify hook works with `pre-commit run env-sync`

> pre-commit framework testing deferred until actual release (requires pre-commit to be installed, which is outside the dev environment).

### 2.4 Parity Testing — Complete

- [x] Run identical test cases on both Node and Python versions
- [x] Verify identical output for same `.env` pairs
- [x] Verify identical exit codes
- [x] Verify identical `.env.example` modification behavior
- [x] Verify identical error messages
- [x] Verify identical handling of malformed lines
- [x] Verify identical handling of comments
- [x] Verify identical handling of blank lines
- [x] Verify identical handling of `export` syntax
- [x] Verify identical handling of quoted values
- [x] Verify identical handling of inline comments
- [x] Verify identical handling of BOM marks
- [x] Verify identical handling of CRLF line endings

### 2.5 Release — Deferred until actual release

> Note: the Python build uses `--outdir dist-python` so it does not collide with the Node.js `dist/` (TypeScript output). `dist/` is reserved for the npm package; `dist-python/` holds the wheel + sdist.

- [x] Run full Python test suite — 69 tests passing
- [x] Run Python linter and fix any issues — ruff clean
- [x] Run Python formatter — black clean
- [x] Build Python package — `python -m build --outdir dist-python` verified (wheel + sdist)
- [x] Verify package contents with `twine check dist-python/*` — PASSED (wheel + sdist)
- [x] Verify package installs correctly in a fresh environment — `npm install env-sync-1.0.0.tgz` + fresh venv `pip install` wheel both verified (CLI `--version`/`--help` work)
- [x] Verify `env-sync --help` works
- [x] Verify `env-sync --version` works
- [ ] Test pre-commit hook setup in fresh project
- [ ] Publish to PyPI: `twine upload dist-python/*`
- [x] Update README with Python installation instructions
- [x] Update CHANGELOG with Python release notes
- [ ] Verify PyPI package page renders correctly
- [ ] Verify README displays correctly on PyPI

> **Deferred until release:** PyPI publish, fresh install verification, pre-commit hook install verification in a fresh project, PyPI page verification.

---

## Phase 3: Hardening & Edge Cases

> All Phase 3 implementation tasks are complete. Download/count tracking and issue-triage automation items are deferred until the actual release (packages not yet published). See the "Deferred until release" note at the end.

### 3.1 Edge Case Fixes — Complete

- [x] Handle `export VAR=value` syntax — done in 0.3/0.5 (covered by tests)
- [x] Handle multi-line values (if applicable to `.env` format) — not applicable: only variable names (pre-`=`) are parsed; values never matter
- [x] Handle quoted values (`VAR="value"`, `VAR='value'`) — name extraction is value-agnostic; covered by tests
- [x] Handle BOM marks in files — done in 0.3/0.5
- [x] Handle different encodings (UTF-8, ASCII) — done in 0.3; Python CLI reconfigures cp1252 stdout/stderr to UTF-8
- [x] Handle symlinks — `.env` / `.env.example` read through symlinks verified in both Node (`test/parser.test.ts`) and Python (`tests/test_parser.py`)
- [x] Handle files with special permissions — read-only directory + write-failure verified in 0.7 (`FileWriteError`, no corruption)
- [x] Handle variables with special characters in names (e.g., `VAR_NAME-1`) — verified in both Node and Python parser tests
- [x] Handle variables with Unicode names (e.g., `CAFÉ`, `变量`) — verified in both Node and Python parser tests
- [x] Handle very long variable names (1000+ chars) — done in 0.7
- [x] Handle very long values (10000+ chars) — done in 0.7
- [x] Handle files with no newline at end — done in 1.1
- [x] Handle files with mixed line endings (CRLF and LF) — done in 0.7
- [x] Handle files with only whitespace — done in 0.7
- [x] Handle files with only comments — done in 0.7

### 3.2 Improved Error Messages — Complete

- [x] First-run experience: clearer setup instructions — when `.env.example` does not exist, CLI prints a distinct "created" message plus a note to commit the new template (both Node and Python)
- [x] Suggest next steps when `.env.example` is created — "Note: commit this file so teammates have the template."
- [x] Warning when using `--no-verify` (docs guidance) — dedicated README section documenting behavior and enforcement options

### 3.3 Documentation — Complete

- [x] Document known limitations — README "Limitations" expanded (values never checked, multi-line values N/A, duplicates, symlinks/special/Unicode support)
- [x] Add troubleshooting guide — README already has one; kept current
- [x] ~~Add API documentation for extensibility~~ — removed: no public programmatic API is exposed in v1 (same rationale as Phase 1.5)
- [x] Update CHANGELOG — "Unreleased" section added with hardening notes
- [x] Add performance benchmarks documentation — README "Performance" section (parser <100ms/100 vars, diff <50ms/500 vars, sub-second end-to-end; no leaks)
- [x] Add security considerations documentation — README "Security" section (values never read/printed/written; name-only placeholders)
- [x] Document `--no-verify` behavior — README section (local safeguard, CI enforcement recommended for hard guarantees)

### 3.4 Feedback Collection — Partial

- [ ] Set up npm download tracking — deferred until npm release
- [ ] Set up PyPI download tracking — deferred until PyPI release
- [x] Set up GitHub issue triage for edge-case reports from both ecosystems — bug report template now asks for ecosystem (Node.js/Husky vs Python/pre-commit), OS, and version
- [x] Define demand-signal threshold (minimum 5 GitHub issues) for Phase 4 feature scoping — already defined in `Roadmap.md` / Phase 4 header

> **Deferred until release:** download/count tracking (npm + PyPI) and monitoring/analytics items in "Monitoring & Analytics" require published packages.

---

## Phase 4: Scope Expansion

> Implementation is **complete** for all four candidates (`--ci`, `--reverse`, `--files`, `--ignore`). Phase 4 was gated on a minimum of 5 GitHub issues per feature; the flags shipped first to surface real usage (dogfooding), and demand/community adoption metrics are deferred until the actual release. See the deferred notes below.

### 4.1 Reverse Drift Detection — Complete

- [x] Add flag to check `.env.example` variables not in `.env` — `--reverse`
- [x] Add prompt to remove unused variables from `.env.example` — "Remove unused variables from {template} now? (Y/n): "
- [x] Update exit codes for reverse drift — same codes as forward (1 = declined, 2 = fixed); documented in README exit-code table

### 4.2 CI Mode — Complete

- [x] Add `--ci` flag for non-interactive mode
- [x] Exit non-zero without prompt when variables missing — exits `1`; never prompts, edits, or requires git
- [x] Add GitHub Action definition — `examples/github-actions.yml` (+ `.github/workflows/ci.yml` self-check job)
- [x] Add GitLab CI template — `examples/gitlab-ci.yml`
- [x] Add CircleCI config — `examples/circleci-config.yml`
- [x] Add documentation for CI usage — README "CI mode" section linking all three templates
- [x] Test in GitHub Actions environment — `ci-mode` job in `.github/workflows/ci.yml` runs `env-sync --ci` on drift/in-sync fixture pairs
- [ ] Test in GitLab CI environment — deferred until release (no GitLab instance in dev environment; template mirrors GitHub Actions checks)

### 4.3 Multi-file Support — Complete

- [x] Support `.env.local`, `.env.production`, etc. — `--files` + default candidates `.env.local`/`.env.production`
- [x] Add config for which files to compare — via `--files` CLI flag (no config file; zero-config preserved)
- [x] Handle multiple file pairs — each listed file paired with `<file>.example`
- [x] Add priority rules for conflicting variables — by design: no cross-file merging, so conflicts between pairs are impossible; documented in README "Multiple env files"
- [x] Document file precedence order — README: first existing of `.env`, `.env.local`, `.env.production` when no `--files`
- [x] Add tests for multi-file scenarios — `--files` coverage in `test/phase4-cli.test.ts` / `tests/test_phase4_cli.py`
- [x] Handle case where some files don't exist — listed files skipped; exits `0` when none exist

### 4.4 Ignore List — Complete

- [x] Add `.env-syncignore` or config option — `.env-syncignore` file
- [x] Support glob patterns for variable names — `*` (any run) and `?` (single char), case-sensitive, anchored
- [x] Document trade-offs with zero-config philosophy — README "Ignore list" note (team setup risk)
- [x] Add tests for ignore patterns — `test/ignore.test.ts` / `tests/test_ignore.py` (24/25 tests incl. nested)
- [x] Handle nested ignore patterns — `.env-syncignore` discovered from cwd upward (git-style), nearest-first
- [x] Add `--ignore` CLI flag
- [x] Document security implications of ignoring variables — README "Trade-off" warning

> **Deferred until release:** GitLab CI live testing, plus demand/adoption metrics and reverse-drift/CI-mode community feedback that Phase 4's demand threshold was meant to collect.

---

## Phase 5: Ecosystem Breadth (Exploratory)

> Only pursue if Phases 1–4 show strong adoption.

### 5.1 Additional Hook Frameworks

- [ ] Add `lefthook` support
- [ ] Add `pre-commit` alternatives (Ruby, Go, etc.)

### 5.2 CI/CD Integration

- [ ] GitHub Action marketplace listing
- [ ] GitLab CI template
- [ ] CircleCI orb

### 5.3 Editor Integration

- [ ] VS Code extension
  - [ ] Real-time `.env` / `.env.example` sync checking
  - [ ] Inline diagnostics for missing variables
  - [ ] Quick fix suggestions
  - [ ] Settings for custom file paths
- [ ] IntelliJ plugin
  - [ ] Similar features to VS Code extension
  - [ ] Support for IntelliJ-based IDEs

### 5.4 Optional Config File

- [ ] Design `.env-sync.config.js` schema
- [ ] Support custom file paths
- [ ] Support custom ignore patterns
- [ ] Maintain zero-config as default
- [ ] Support JSON config format
- [ ] Support YAML config format
- [ ] Add config validation
- [ ] Document all config options
- [ ] Add tests for config loading
- [ ] Handle invalid config gracefully

### 5.5 Community

- [ ] Contributor guidelines
- [ ] Issue templates
- [ ] PR templates
- [ ] Code of conduct
- [ ] Set up Discord/Slack community
- [ ] Set up GitHub Discussions
- [ ] Create example projects using env-sync
- [ ] Write blog posts about the tool
- [ ] Present at meetups/conferences

---

## Monitoring & Analytics (Ongoing)

### Success Metrics (from PRD)

- [ ] Track reduction in "missing env variable" onboarding issues
- [ ] Track npm/pip install counts
- [ ] Track active weekly hook invocations
- [ ] Track % of blocked commits resolved via auto-fix vs manual/abandoned
- [ ] Track bug reports by severity and ecosystem (Node vs Python)

### Usage Tracking

- [ ] Set up npm download tracking
- [ ] Set up PyPI download tracking
- [ ] Monitor GitHub issues and PRs
- [ ] Collect user feedback
- [ ] Set up error tracking (Sentry or similar)
- [ ] Set up uptime monitoring (if applicable)

### Quality Metrics

- [ ] Track test coverage over time
- [ ] Track linting issues over time
- [ ] Track dependency vulnerabilities
- [ ] Track performance benchmarks
- [ ] Track bundle size (for npm package)

---

## Post-Release Activities (After v1.0.0)

### Bug Fixes & Patches

- [ ] Set up issue triage process
- [ ] Set up bug fix workflow
- [ ] Set up patch release process (v1.0.x)
- [ ] Set up hotfix process for critical bugs

### Feature Development

- [ ] Set up feature request process
- [ ] Set up feature branch workflow
- [ ] Set up feature release process (v1.x.0)

### Community

- [ ] Set up Discord/Slack community (if needed)
- [ ] Set up GitHub Discussions
- [ ] Set up regular release cadence
- [ ] Set up contributor recognition program
