# TODO: env-sync Build Tasks

Comprehensive task list for building env-sync from scratch through v1.0.0 release.

---

## Phase 0: Project Setup & Foundations

### 0.1 Repository & Tooling Setup
- [ ] Initialize `package.json` with project metadata
- [ ] Set up TypeScript configuration (`tsconfig.json`)
- [ ] Configure ESLint for linting
- [ ] Configure Prettier for formatting
- [ ] Set up Jest or Vitest for testing
- [ ] Add `.gitignore` (node_modules, dist, coverage, etc.)
- [ ] Add `.env` and `.env.example` to `.gitignore` (or test fixtures)
- [ ] Set up Husky for local development (dogfooding)

### 0.2 Core Diff Engine
- [ ] Implement `.env` file parser
  - [ ] Read file contents
  - [ ] Strip blank lines
  - [ ] Strip comment lines (lines starting with `#`)
  - [ ] Extract variable names (everything before first `=`)
  - [ ] Handle malformed lines gracefully (no `=`, stray whitespace)
  - [ ] Handle duplicate keys (last value wins or first value wins — decide)
- [ ] Implement `.env.example` parser (same logic)
- [ ] Implement set difference calculation
  - [ ] Variables in `.env` but not in `.env.example`
  - [ ] Return list of missing variable names
- [ ] Security guarantee: never store or expose actual values beyond initial line read

### 0.3 CLI Shell
- [ ] Create CLI entry point (`bin/env-sync` or `src/cli.ts`)
- [ ] Implement interactive Y/n prompt for missing variables
- [ ] Set exit codes:
  - [ ] Exit 0: no missing variables (commit allowed)
  - [ ] Exit 1: missing variables found and user declined to fix (commit blocked)
  - [ ] Exit 2: missing variables found and fix applied (commit allowed)
- [ ] Implement stdout messaging matching README example output
- [ ] Handle case where `.env` doesn't exist (exit 0, nothing to check)
- [ ] Handle case where `.env.example` doesn't exist (prompt to create or block)

### 0.4 Unit Tests
- [ ] Test: missing variables detected correctly
- [ ] Test: extra variables (in example but not in .env) ignored
- [ ] Test: empty `.env` file → no block
- [ ] Test: empty `.env.example` file → all variables missing
- [ ] Test: both files empty → no block
- [ ] Test: malformed lines skipped without crashing
- [ ] Test: comment-only lines ignored
- [ ] Test: duplicate keys handled correctly
- [ ] Test: stray whitespace in variable names handled
- [ ] Test: variables with no value (`VAR=`) handled
- [ ] Test: variables with empty value (`VAR=`) handled
- [ ] Test: exit codes are correct for each scenario
- [ ] Test: secret values never printed in output

### 0.5 Cross-Platform Verification
- [ ] Test on Windows (cmd, PowerShell, Git Bash)
- [ ] Test on macOS
- [ ] Test on Linux
- [ ] Verify line ending handling (CRLF vs LF)
- [ ] Verify file path handling (backslash vs forward slash)

### 0.6 Performance & Reliability
- [ ] Benchmark execution time (must be sub-second)
- [ ] Test process interrupt during `.env.example` write → file not corrupted
- [ ] Test with large `.env` files (100+ variables)

---

## Phase 1: MVP Launch (Node.js + Husky)

### 1.1 Interactive Fix Flow
- [ ] On user confirmation, append missing variable names to `.env.example`
  - [ ] Format: `VAR_NAME=` (name only, no value)
  - [ ] Append with newline at end of file
  - [ ] Handle file with no trailing newline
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

### 1.3 Husky Integration
- [ ] Test installation flow: `npm install --save-dev env-sync husky`
- [ ] Test hook setup: `npx husky install && npx husky add .husky/pre-commit "npx env-sync"`
- [ ] Verify hook runs on `git commit`
- [ ] Verify hook can be bypassed with `--no-verify`

### 1.4 Error Handling & Edge Cases
- [ ] Clear error message if `.env` doesn't exist
- [ ] Clear error message if `.env.example` doesn't exist
- [ ] Handle read-only `.env.example` file
- [ ] Handle `.env.example` with read-only filesystem
- [ ] Graceful failure if `git` command fails during staging

### 1.5 Documentation
- [ ] Update `README.md` with:
  - [ ] Installation instructions (verified)
  - [ ] Usage examples
  - [ ] Example output
  - [ ] Exit code documentation
  - [ ] Troubleshooting section
- [ ] Create `CHANGELOG.md`
- [ ] Create `CONTRIBUTING.md`

### 1.6 Manual E2E Testing
- [ ] Test: add variable → commit → block → confirm → fix staged → commit proceeds
- [ ] Test: add variable → commit → block → decline → commit blocked
- [ ] Test: no missing variables → commit proceeds without prompt
- [ ] Test: multiple missing variables → all listed and added
- [ ] Test: commit after fix → no prompt (fix already applied)

### 1.7 Release
- [ ] Run full test suite
- [ ] Run linter and fix any issues
- [ ] Run formatter
- [ ] Build package
- [ ] Verify package contents with `npm pack --dry-run`
- [ ] Publish to npm: `npm publish`
- [ ] Create GitHub release with tag `v1.0.0`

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
- [ ] Test on Python 3.8+

### 2.3 pre-commit Integration
- [ ] Create `.pre-commit-hooks.yaml` definition
- [ ] Test installation: `pip install env-sync`
- [ ] Test hook setup: `pre-commit install`
- [ ] Verify hook runs on `git commit`
- [ ] Verify identical behavior to Node version

### 2.4 Parity Testing
- [ ] Run identical test cases on both Node and Python versions
- [ ] Verify identical output for same `.env` pairs
- [ ] Verify identical exit codes
- [ ] Verify identical `.env.example` modification behavior

### 2.5 Release
- [ ] Build Python package
- [ ] Publish to PyPI: `twine upload dist/*`
- [ ] Update README with Python installation instructions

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

### 3.2 Improved Error Messages
- [ ] First-run experience: clearer setup instructions
- [ ] Suggest next steps when `.env.example` is created
- [ ] Warning when using `--no-verify` (docs guidance)

### 3.3 Documentation
- [ ] Document known limitations
- [ ] Add troubleshooting guide
- [ ] Add API documentation for extensibility
- [ ] Update CHANGELOG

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

### 4.3 Multi-file Support (if demanded)
- [ ] Support `.env.local`, `.env.production`, etc.
- [ ] Add config for which files to compare
- [ ] Handle multiple file pairs

### 4.4 Ignore List (if demanded)
- [ ] Add `.env-syncignore` or config option
- [ ] Support glob patterns for variable names
- [ ] Document trade-offs with zero-config philosophy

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
- [ ] IntelliJ plugin

### 5.4 Optional Config File
- [ ] Design `.env-sync.config.js` schema
- [ ] Support custom file paths
- [ ] Support custom ignore patterns
- [ ] Maintain zero-config as default

### 5.5 Community
- [ ] Contributor guidelines
- [ ] Issue templates
- [ ] PR templates
- [ ] Code of conduct

---

## Success Metrics Tracking (Ongoing)

- [ ] Set up npm download tracking
- [ ] Set up PyPI download tracking
- [ ] Monitor GitHub issues and PRs
- [ ] Track auto-fix vs manual resolution rates
- [ ] Collect user feedback
