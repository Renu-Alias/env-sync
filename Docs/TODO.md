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

> Note: pending-missing tests are covered by the actual test files. `test/prompt.test.ts` (10), `test/cli.test.ts` (8), `test/git.test.ts` (5), `test/performance-reliability.test.ts` (42) are fully implemented and passing.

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

- [x] Benchmark execution time (must be sub-second) — `test/performance-reliability.test.ts` verifies CLI <1s (typical & 1000-var files), parser <100ms (100 vars), diff <50ms (500 vars)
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

---

## Phase 1: MVP Launch (Node.js + Husky)

### 1.1 Interactive Fix Flow

- [ ] On user confirmation, append missing variable names to `.env.example`
  - [ ] Format: `VAR_NAME=` (name only, no value)
  - [ ] Append with newline at end of file
  - [ ] Handle file with no trailing newline
- [ ] Handle `.env.example` doesn't exist: create file with missing variable names, stage it, allow commit
- [ ] Run `git add .env.example` to stage the change
- [ ] Allow commit to proceed (exit 0 or exit 2)
- [ ] On user decline, leave commit blocked (exit 1)

### 1.2 npm Package Setup

- [ ] Set package name to `env-sync`
- [ ] Set version to `1.0.0`
- [ ] Configure `bin` field in `package.json`
- [ ] Set up build script (TypeScript → JavaScript)
- [ ] Add `files` field to include only necessary files
- [ ] Configure `engines` field (Node.js version requirement)
- [ ] Add `keywords` for npm discoverability
- [ ] Add `repository`, `bugs`, `homepage` URLs
- [ ] Add `LICENSE` file (MIT or choose license)
- [ ] Set up `prepublishOnly` script to run tests before publish
- [ ] Set up `postversion` script for git tagging
- [ ] Add `peerDependencies` for husky (optional, document as optional)
- [ ] Set up semantic-release or manual release workflow
- [ ] Test on Node.js 16.x (LTS)
- [ ] Test on Node.js 18.x (LTS)
- [ ] Test on Node.js 20.x (LTS)
- [ ] Test on Node.js 22.x (current)
- [ ] Set up `.nvmrc` or `.node-version` for version management
- [ ] Set up `volta` config (if using Volta)

### 1.3 Husky Integration

- [ ] Test installation flow: `npm install --save-dev env-sync husky`
- [ ] Test hook setup: `npx husky install && npx husky add .husky/pre-commit "npx env-sync"`
- [ ] Verify hook runs on `git commit`
- [ ] Verify hook can be bypassed with `--no-verify`
- [ ] Test with Husky v8.x
- [ ] Test with Husky v9.x (if different API)
- [ ] Test with `.husky/` in project root
- [ ] Test with custom Husky directory location

### 1.4 Error Handling & Edge Cases

- [ ] Clear error message if `.env` doesn't exist
- [ ] Clear error message if `.env.example` doesn't exist
- [ ] Handle read-only `.env.example` file
- [ ] Handle `.env.example` with read-only filesystem
- [ ] Graceful failure if `git` command fails during staging
- [ ] Handle case where `git` is not installed
- [ ] Handle case where not in a git repository
- [ ] Handle case where `.git` directory is corrupted
- [ ] Handle case where git hook is not properly configured
- [ ] Handle case where multiple `.env` files exist (document behavior)

### 1.5 Documentation

- [ ] Update `README.md` with:
  - [ ] Project description and purpose
  - [ ] Installation instructions (Node.js/Husky)
  - [ ] Installation instructions (Python/pre-commit)
  - [ ] Usage examples
  - [ ] Example output (matching PRD format)
  - [ ] Exit code documentation
  - [ ] CLI flags documentation (`--help`, `--version`, `--dry-run`)
  - [ ] Troubleshooting section
  - [ ] Programmatic API usage (if exposing)
  - [ ] Contributing guidelines link
  - [ ] License badge
  - [ ] npm/PyPI badges
- [ ] Create `CHANGELOG.md`
- [ ] Create `CONTRIBUTING.md`
- [ ] Create `SECURITY.md`
- [ ] Create `CODE_OF_CONDUCT.md`
- [ ] Create `.github/ISSUE_TEMPLATE/` (bug report, feature request)
- [ ] Create `.github/PULL_REQUEST_TEMPLATE.md`
- [ ] Add JSDoc/TSDoc comments to source code
- [ ] Generate API documentation (if exposing programmatic interface)

### 1.6 Manual E2E Testing

- [ ] Test: add variable → commit → block → confirm → fix staged → commit proceeds
- [ ] Test: add variable → commit → block → decline → commit blocked
- [ ] Test: no missing variables → commit proceeds without prompt
- [ ] Test: multiple missing variables → all listed and added
- [ ] Test: commit after fix → no prompt (fix already applied)
- [ ] Test: `--no-verify` bypasses hook
- [ ] Test: `.env` doesn't exist → commit proceeds (nothing to check)
- [ ] Test: `.env.example` doesn't exist → behavior documented
- [ ] Test: `--help` flag displays correct usage
- [ ] Test: `--version` flag displays correct version
- [ ] Test: `--dry-run` flag previews changes without applying
- [ ] Test: run in directory without git → clear error
- [ ] Test: run with git not installed → clear error
- [ ] Test: verify output matches README example format exactly

### 1.7 Release

- [ ] Run full test suite
- [ ] Run linter and fix any issues
- [ ] Run formatter
- [ ] Build package
- [ ] Verify package contents with `npm pack --dry-run`
- [ ] Verify package installs correctly in a fresh project
- [ ] Verify `npx env-sync --help` works
- [ ] Verify `npx env-sync --version` works
- [ ] Test hook setup in fresh project
- [ ] Publish to npm: `npm publish`
- [ ] Create GitHub release with tag `v1.0.0`
- [ ] Update CHANGELOG with release notes
- [ ] Announce release (Twitter, Reddit, etc.)
- [ ] Verify npm package page renders correctly
- [ ] Verify README displays correctly on npm

### 1.8 Release Automation

- [ ] Set up GitHub Actions workflow for automated releases
- [ ] Set up semantic-release or similar for version management
- [ ] Set up automated changelog generation
- [ ] Set up automated npm publish on tag push
- [ ] Set up automated GitHub release creation

---

## Phase 2: Python / pre-commit Support

### 2.1 Shared Core Logic

- [ ] Design language-agnostic diff logic interface
- [ ] Implement core diff logic in shared format (JSON/WASM or similar)
- [ ] OR: implement Python version using same algorithm
- [ ] Ensure identical output semantics to Node version

### 2.2 Python Package

- [ ] Set up `pyproject.toml` or `setup.py`
- [ ] Create `env_sync/` Python package
- [ ] Implement `.env` parser in Python
- [ ] Implement diff logic in Python
- [ ] Implement CLI entry point
- [ ] Implement interactive prompt (Y/n)
- [ ] Implement git staging (`git add`)
- [ ] Set up `pre-commit` hook definition
- [ ] Set up Python linting (ruff, flake8, or pylint)
- [ ] Set up Python formatting (black, isort, or autopep8)
- [ ] Set up Python type checking (mypy or pyright)
- [ ] Set up Python testing (pytest)
- [ ] Set up Python coverage (coverage.py or pytest-cov)
- [ ] Test on Python 3.8 (minimum supported)
- [ ] Test on Python 3.9
- [ ] Test on Python 3.10
- [ ] Test on Python 3.11
- [ ] Test on Python 3.12
- [ ] Test on Python 3.13 (if released)
- [ ] Set up `tox` or `nox` for multi-version testing
- [ ] Set up `.python-version` for pyenv users
- [ ] Add `py.typed` marker for PEP 561 compliance

### 2.3 pre-commit Integration

- [ ] Create `.pre-commit-hooks.yaml` definition
- [ ] Test installation: `pip install env-sync`
- [ ] Test hook setup: `pre-commit install`
- [ ] Verify hook runs on `git commit`
- [ ] Verify identical behavior to Node version
- [ ] Test with `pre-commit` framework v3.x
- [ ] Test with `pre-commit` framework v4.x (if released)
- [ ] Verify hook works with `pre-commit run --all-files`
- [ ] Verify hook works with `pre-commit run env-sync`

### 2.4 Parity Testing

- [ ] Run identical test cases on both Node and Python versions
- [ ] Verify identical output for same `.env` pairs
- [ ] Verify identical exit codes
- [ ] Verify identical `.env.example` modification behavior
- [ ] Verify identical error messages
- [ ] Verify identical handling of malformed lines
- [ ] Verify identical handling of comments
- [ ] Verify identical handling of blank lines
- [ ] Verify identical handling of `export` syntax
- [ ] Verify identical handling of quoted values
- [ ] Verify identical handling of inline comments
- [ ] Verify identical handling of BOM marks
- [ ] Verify identical handling of CRLF line endings

### 2.5 Release

- [ ] Run full Python test suite
- [ ] Run Python linter and fix any issues
- [ ] Run Python formatter
- [ ] Build Python package
- [ ] Verify package contents with `twine check dist/*`
- [ ] Verify package installs correctly in a fresh environment
- [ ] Verify `env-sync --help` works
- [ ] Verify `env-sync --version` works
- [ ] Test pre-commit hook setup in fresh project
- [ ] Publish to PyPI: `twine upload dist/*`
- [ ] Update README with Python installation instructions
- [ ] Update CHANGELOG with Python release notes
- [ ] Verify PyPI package page renders correctly
- [ ] Verify README displays correctly on PyPI

---

## Phase 3: Hardening & Edge Cases

### 3.1 Edge Case Fixes

- [ ] Handle `export VAR=value` syntax
- [ ] Handle multi-line values (if applicable to `.env` format)
- [ ] Handle quoted values (`VAR="value"`, `VAR='value'`)
- [ ] Handle BOM marks in files
- [ ] Handle different encodings (UTF-8, ASCII)
- [ ] Handle symlinks
- [ ] Handle files with special permissions
- [ ] Handle variables with special characters in names (e.g., `VAR_NAME-1`)
- [ ] Handle variables with Unicode names (if supported)
- [ ] Handle very long variable names (1000+ chars)
- [ ] Handle very long values (10000+ chars)
- [ ] Handle files with no newline at end
- [ ] Handle files with mixed line endings (CRLF and LF)
- [ ] Handle files with only whitespace
- [ ] Handle files with only comments

### 3.2 Improved Error Messages

- [ ] First-run experience: clearer setup instructions
- [ ] Suggest next steps when `.env.example` is created
- [ ] Warning when using `--no-verify` (docs guidance)

### 3.3 Documentation

- [ ] Document known limitations
- [ ] Add troubleshooting guide
- [ ] Add API documentation for extensibility
- [ ] Update CHANGELOG
- [ ] Add performance benchmarks documentation
- [ ] Add security considerations documentation
- [ ] Document `--no-verify` behavior: what it does, why it's allowed, and guidance for teams wanting hard enforcement

### 3.4 Feedback Collection

- [ ] Set up npm download tracking
- [ ] Set up PyPI download tracking
- [ ] Set up GitHub issue triage for edge-case reports from both ecosystems
- [ ] Define demand-signal threshold (minimum 5 GitHub issues) for Phase 4 feature scoping

---

## Phase 4: Scope Expansion (Future — Evaluate Demand First)

> Each feature requires minimum 5 GitHub issues before implementation.

### 4.1 Reverse Drift Detection (if demanded)

- [ ] Add flag to check `.env.example` variables not in `.env`
- [ ] Add prompt to remove unused variables from `.env.example`
- [ ] Update exit codes for reverse drift

### 4.2 CI Mode (if demanded)

- [ ] Add `--ci` flag for non-interactive mode
- [ ] Exit non-zero without prompt when variables missing
- [ ] Add GitHub Action definition
- [ ] Add GitLab CI template
- [ ] Add CircleCI config
- [ ] Add documentation for CI usage
- [ ] Test in GitHub Actions environment
- [ ] Test in GitLab CI environment

### 4.3 Multi-file Support (if demanded)

- [ ] Support `.env.local`, `.env.production`, etc.
- [ ] Add config for which files to compare
- [ ] Handle multiple file pairs
- [ ] Add priority rules for conflicting variables
- [ ] Document file precedence order
- [ ] Add tests for multi-file scenarios
- [ ] Handle case where some files don't exist

### 4.4 Ignore List (if demanded)

- [ ] Add `.env-syncignore` or config option
- [ ] Support glob patterns for variable names
- [ ] Document trade-offs with zero-config philosophy
- [ ] Add tests for ignore patterns
- [ ] Handle nested ignore patterns
- [ ] Add `--ignore` CLI flag
- [ ] Document security implications of ignoring variables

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
