# Roadmap: env-sync

This roadmap sequences env-sync from MVP through broader ecosystem support, informed by the PRD's goals, non-goals, and open questions.

**Last Updated:** September 2026

> **Not deployed:** env-sync is not published to npm or PyPI and has no release/deployment process. All publish, release, and download-tracking steps have been removed from this roadmap and from `Docs/TODO.md`. Install and use it from a local checkout.

## Guiding principle

Ship the smallest thing that solves the core problem (silent `.env`/`.env.example` drift) for the largest audience (Node/Husky projects) first. Expand reach (other ecosystems) before expanding scope (new capabilities), since reach validates demand and scope changes are easier to justify once there's a real user base.

---

## Phase 0 — Foundations (Pre-release)

Goal: prove the core diffing + prompt loop works reliably before wiring it into any hook framework.

- Core diff engine: parse `.env` / `.env.example`, strip comments/blank lines, extract variable names, compute set difference.
- Graceful handling of malformed lines (no `=`, stray whitespace, duplicate keys).
- Unit test suite covering missing vars, extra vars, empty files, malformed lines, comments.
- CLI shell: prompt (Y/n), exit codes (block vs. allow), stdout messaging matching the README example output.
- Guarantee: no secret value ever touches memory beyond the initial line read, never logged/printed.
- Cross-platform testing: verify behavior on Windows, macOS, and Linux (PRD NFR8).
- Performance verification: confirm sub-second execution time (PRD NFR).
- Reliability test: ensure `.env.example` is not corrupted on partial failure or process interrupt.

**Exit criteria:** diff engine + CLI pass unit tests and manual dry-run against a handful of real-world `.env` pairs on all three major platforms.

---

## Phase 1 — MVP Launch: Node.js + Husky

Goal: ship the primary, recommended path described in the PRD.

- Package as a Node module installable from a local checkout (`npm install --save-dev /path/to/env-sync`); npm package config is complete but not published to the registry.
- Husky integration path documented and tested (`npx husky add .husky/pre-commit "npx env-sync"`).
- Interactive fix flow: on confirmation, append missing variable names (no values) to `.env.example`, `git add` it, allow commit to proceed.
- Handle edge cases: clear error messages when `.env` or `.env.example` don't exist yet.
- Document exit codes: non-zero = commit blocked, zero = commit allowed to proceed.
- Manual end-to-end test pass: add var → commit → block → confirm → fix staged → commit proceeds.
- Public README and install docs (install from source; no npm release planned).

**Exit criteria:** installable and working in a real Node/Husky repo with zero configuration.

---

## Phase 2 — Python / pre-commit Support

Goal: extend reach to the secondary audience without forking the core logic conceptually.

- Implement shared core diff logic (language-agnostic) with thin Python wrapper — avoid maintaining two full implementations.
- Package for local install (`python -m build --outdir dist-python` → wheel + sdist); no PyPI deployment planned.
- `pre-commit` framework hook definition, matching the config shape in the README.
- Parity testing: confirm identical behavior/output semantics to the Node version for the same `.env` pairs.

**Exit criteria:** Python teams can adopt via `pre-commit` alone, with no Node/npm requirement.

---

## Phase 3 — Hardening & Adoption Feedback — Complete

Goal: close gaps surfaced by real usage before adding new scope.

- Fix edge cases found in the wild (unusual `.env` formats, CRLF vs LF, multi-line values, quoted values, `export VAR=` syntax, encoding issues like BOM marks). — complete: symlinks, special/Unicode variable names, permissions, and previous edge cases covered by tests
- Add `--no-verify`-aware messaging or docs guidance (clarify that env-sync is a local safeguard, not a CI gate, per PRD non-goals). — complete via README section
- Improve first-run experience (clearer error messages if `.env` or `.env.example` don't exist yet). — complete: distinct "created" message with next-step guidance
- Documentation improvements: changelog, contributing guide, API docs for extensibility. — API docs for extensibility removed (no public programmatic API in v1); changelog and limitations documented

**Exit criteria:** low bug-report rate on core diff/prompt flow across both ecosystems; documented known limitations. — known limitations documented in README; issue reports tracked via GitHub

---

## Phase 4 — Scope Expansion (Evaluate Open Questions from PRD) — Complete

Goal: resolve the PRD's open questions with real user input before committing to build.

All four candidate features were implemented and shipped (dogfooded in this repo's own pre-commit hook) to surface real usage, ahead of the informal demand gate:

- **Reverse drift detection:** `--reverse` flag flags variables in `.env.example` that are missing from `.env` and offers to remove them. — complete
- **CI mode:** `--ci` flag runs the same check non-interactively (no prompt, no edits, no git required), exiting `1` on drift, for hard enforcement in pipelines. — complete
- **Multi-file support:** `--files <list>` checks multiple env files, each paired with `<file>.example`; no cross-file merging means conflicts between pairs are impossible by design. — complete
- **Optional ignore list:** `--ignore <list>` and `.env-syncignore` file (with `*`/`?` globs, discovered git-style from the cwd upward) as an escape hatch for intentionally-untemplated variables. — complete

**Demand signal threshold:** Each future candidate still requires a minimum of 5 GitHub issues or community requests before design work begins. The Phase 4 candidates were built proactively to validate demand in the field.

**Exit criteria:** ship only validated features — implemented, cross-ecosystem (Node/Python) parity-tested, CI templates included, and documented.

Note: GitHub Actions, GitLab CI, and CircleCI templates now live in the `examples/` directory (Phase 5's CI/CD integration item was partially pulled forward to complete the CI-mode story).

---

## Phase 5 — Ecosystem Breadth (Longer-term, exploratory)

Goal: only pursue if Phases 1–4 show strong sustained adoption.

- Additional hook framework support (e.g., `lefthook`, `pre-commit`-alternatives in other languages) as community demand warrants.
- CI/CD integration maintenance: keep the GitHub Actions, GitLab CI, and CircleCI usage templates up to date — shipped with Phase 4 (`examples/`); registry listings (GitHub Action marketplace, CircleCI orb) removed — no deployment planned.
- Editor/IDE integration (e.g., VS Code extension) to surface drift before commit time, not just at commit time.
- Optional lightweight config file for teams that outgrow pure zero-config (e.g., custom file paths, ignore patterns) — only if Phase 4 demand justifies moving away from "zero configuration."
- Community contribution guidelines and contributor onboarding documentation.

**Exit criteria:** N/A — this phase is speculative and re-evaluated based on Phase 1–4 traction, not scheduled by default.

---

## Sequencing Summary

| Phase | Focus       | Status | Primary Deliverable                                                                         |
| ----- | ----------- | ------ | ------------------------------------------------------------------------------------------- |
| 0     | Foundations | ✅     | Tested core diff engine + CLI (cross-platform, performance, reliability verified)           |
| 1     | MVP         | ✅     | Node.js + Husky package (v1.0.0) with proper error handling and exit codes                  |
| 2     | Reach       | ✅     | Python + pre-commit package (shared core logic, thin wrapper)                               |
| 3     | Hardening   | ✅     | Bug fixes, edge-case coverage, encoding handling, docs                                      |
| 4     | Scope       | ✅     | Reverse drift, CI mode, multi-file, ignore list (all shipped, parity-tested, CI templates)  |
| 5     | Breadth     | ⏸️     | Other hook frameworks, CI/CD integration, editor integration, optional config (exploratory) |

**Explicitly deferred/out of scope for the foreseeable roadmap:** value/format validation of environment variables (a deliberate security-driven non-goal per the PRD) and becoming a full CI/production safeguard by default (remains an opt-in extension, not core behavior).

---

## Success Metrics Tracking

To measure progress against PRD goals, track the following metrics throughout each phase (publish-dependent metrics like install counts are removed — the project is not deployed):

- **Effectiveness:** percentage of blocked commits resolved via interactive auto-fix vs. manually edited or abandoned
- **Impact:** reduction in "missing env variable" onboarding/setup issues reported by teams
- **Reliability:** bug reports, categorized by severity and ecosystem (Node vs. Python)
