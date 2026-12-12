# Roadmap: env-sync

This roadmap sequences env-sync from MVP through broader ecosystem support, informed by the PRD's goals, non-goals, and open questions.

**Status:** feature-complete (v1.2.1). Phases 0–5 (in-repo scope) are done. Remaining work is external or adoption-dependent: editor integrations, community outreach, publishing, and hardware/OS-specific testing.

**Last Updated:** December 2026

## Guiding principle

Ship the smallest thing that solves the core problem (silent `.env`/`.env.example` drift) for the largest audience (Node/Husky projects) first. Expand reach (other ecosystems) before expanding scope (new capabilities), since reach validates demand and scope changes are easier to justify once there's a real user base.

---

## Phase 0 — Foundations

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

- Package as a Node module (`npm install --save-dev env-sync-cli`; local checkouts are supported for development).
- Husky integration path documented and tested (`npx husky init` + `npx env-sync` in `.husky/pre-commit`).
- Interactive fix flow: on confirmation, append missing variable names (no values) to `.env.example`, `git add` it, allow commit to proceed.
- Handle edge cases: clear error messages when `.env` or `.env.example` don't exist yet.
- Document exit codes: non-zero = commit blocked, zero = commit allowed to proceed.
- Manual end-to-end test pass: add var → commit → block → confirm → fix staged → commit proceeds.
- Public README and install docs (install from a local checkout).

**Exit criteria:** installable and working in a real Node/Husky repo with zero configuration.

---

## Phase 2 — Python / pre-commit Support

Goal: extend reach to the secondary audience without forking the core logic conceptually.

- Implement shared core diff logic (language-agnostic) with thin Python wrapper — avoid maintaining two full implementations.
- Package for local install (`python -m build --outdir dist-python` → wheel + sdist).
- `pre-commit` framework hook definition, matching the config shape in the README.
- Parity testing: confirm identical behavior/output semantics to the Node version for the same `.env` pairs.

**Exit criteria:** Python teams can adopt via `pre-commit` alone, with no Node/npm requirement.

---

## Phase 3 — Hardening & Adoption Feedback — Complete

Goal: close gaps surfaced by real usage before adding new scope.

- Fix edge cases found in the wild (unusual `.env` formats, CRLF vs LF, multi-line values, quoted values, `export VAR=` syntax, encoding issues like BOM marks). — complete: symlinks, special/Unicode variable names, permissions, and previous edge cases covered by tests
- Add `--no-verify`-aware messaging or docs guidance (clarify that env-sync is a local safeguard, per PRD non-goals). — complete via README section
- Improve first-run experience (clearer error messages if `.env` or `.env.example` don't exist yet). — complete: distinct "created" message with next-step guidance
- Documentation improvements: changelog, contributing guide, API docs for extensibility. — API docs for extensibility removed (no public programmatic API in v1); changelog and limitations documented

**Exit criteria:** low bug-report rate on core diff/prompt flow across both ecosystems; documented known limitations. — known limitations documented in README; issue reports tracked via GitHub

---

## Phase 4 — Scope Expansion (Evaluate Open Questions from PRD) — Complete

Goal: resolve the PRD's open questions with real user input before committing to build.

All three candidate features were implemented and shipped (dogfooded in this repo's own pre-commit hook) to surface real usage, ahead of the informal demand gate:

- **Reverse drift detection:** `--reverse` flag flags variables in `.env.example` that are missing from `.env` and offers to remove them. — complete
- **Multi-file support:** `--files <list>` checks multiple env files, each paired with `<file>.example`; no cross-file merging means conflicts between pairs are impossible by design. — complete
- **Optional ignore list:** `--ignore <list>` and `.env-syncignore` file (with `*`/`?` globs, discovered git-style from the cwd upward) as an escape hatch for intentionally-untemplated variables. — complete

**Demand signal threshold:** Each future candidate still requires a minimum of 5 GitHub issues or community requests before design work begins. The Phase 4 candidates were built proactively to validate demand in the field.

**Exit criteria:** ship only validated features — implemented, cross-ecosystem (Node/Python) parity-tested, and documented.

---

## Phase 5 — Ecosystem Breadth — In-repo scope complete

Goal: broaden integrations without compromising the zero-config default.

Implemented in this repository (v1.2.0):

- **Additional hook runners:** documented Lefthook support (`lefthook.yml` + `--yes`) and a framework-agnostic CLI path. Ruby/Go or other language projects use the same Node or Python binary; no per-runner integration code is needed.
- **Optional JSON config file:** `env-sync.config.json` supports `files` and `ignore`, is discovered git-style from the cwd upward, validates strictly (exit code `4` on errors), and is never required. Zero config remains the default.
- **Example projects:** complete Husky, pre-commit, and Lefthook examples under `examples/`.
- **Community contribution guidelines:** `CONTRIBUTING.md`, issue/PR templates, and `CODE_OF_CONDUCT.md` (completed earlier).

Deferred (separate toolchains or accounts, out of scope for this repository):

- Editor/IDE integrations (VS Code extension, IntelliJ plugin) — separate extension projects.
- Discord/Slack, GitHub Discussions, blog posts, talks, and adoption metrics — require real users/accounts rather than code.

**Exit criteria:** N/A — the in-repo scope is complete; further ecosystem work is community-driven and not scheduled by default.

---

## Sequencing Summary

| Phase | Focus       | Status       | Primary Deliverable                                                                 |
| ----- | ----------- | ------------ | ----------------------------------------------------------------------------------- |
| 0     | Foundations | ✅           | Tested core diff engine + CLI (cross-platform, performance, reliability verified)   |
| 1     | MVP         | ✅           | Node.js + Husky package (v1.0.0) with proper error handling and exit codes          |
| 2     | Reach       | ✅           | Python + pre-commit package (shared core logic, thin wrapper)                       |
| 3     | Hardening   | ✅           | Bug fixes, edge-case coverage, encoding handling, docs                              |
| 4     | Scope       | ✅           | Reverse drift, multi-file, ignore list (all shipped, parity-tested)                 |
| 5     | Breadth     | ✅ (in-repo) | Lefthook support, optional JSON config, example projects; editor/community deferred |

**Explicitly deferred/out of scope for the foreseeable roadmap:** value/format validation of environment variables (a deliberate security-driven non-goal per the PRD) and becoming a full server-side/production safeguard by default (remains an opt-in extension, not core behavior).

---

## Success Metrics Tracking

To measure progress against PRD goals, track the following metrics throughout each phase:

- **Effectiveness:** percentage of blocked commits resolved via interactive auto-fix vs. manually edited or abandoned
- **Impact:** reduction in "missing env variable" onboarding/setup issues reported by teams
- **Reliability:** bug reports, categorized by severity and ecosystem (Node vs. Python)
