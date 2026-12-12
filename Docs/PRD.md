# PRD: env-sync

## 1. Summary

env-sync is a zero-configuration git pre-commit hook that keeps a project's `.env` file and its `.env.example` template in sync. On every commit, it compares variable _names_ (never values) between the two files. If a variable exists in `.env` but is missing from `.env.example`, it blocks the commit and interactively offers to add the missing placeholder, then stages the fix so the commit can proceed.

## 2. Problem Statement

Teams that follow the `.env` / `.env.example` convention depend on individual developers remembering to update the template whenever they add a new environment variable. This is a manual, easily-forgotten step. The consequences compound over time:

- New teammates or CI environments fail to start because a required variable isn't documented in the template.
- Debugging sessions are wasted tracking down "what variable am I even missing?"
- There is currently no automated enforcement point — the failure is silent until someone hits it.

## 3. Goals

- Automatically catch `.env` / `.env.example` drift **before** a commit lands, not after.
- Require no configuration — install and it works.
- Never read, log, transmit, or expose actual secret values.
- Fix the problem in-flow: prompt the developer and let them resolve it without leaving the terminal.
- Support both major hook ecosystems (Node/Husky and Python/pre-commit) so adoption isn't blocked by stack choice.

## 4. Non-Goals

- Validating variable _values_ or formats (e.g., type checking, required-format checks like URL/number).
- Acting as a server-side or production safeguard (v1 is a local git hook only).
- Supporting projects that don't already use the `.env` / `.env.example` convention.
- Two-way sync (e.g., flagging variables present in `.env.example` but missing from `.env`) — not described in scope; see Open Questions.

## 5. Target Users

- Developers on teams using `.env` / `.env.example` for local environment configuration, primarily in JS/TS and full-stack web projects (Husky is already the de facto git-hook standard there).
- Secondary: Python teams already standardized on the `pre-commit` framework.

## 6. User Story / Core Flow

1. Developer adds a new environment variable to their local `.env` (e.g., `STRIPE_SECRET_KEY=sk_live_xxx`).
2. Developer forgets to add a corresponding placeholder to `.env.example`.
3. Developer runs `git commit`.
4. The pre-commit hook runs env-sync, which detects the mismatch and **blocks the commit**.
5. env-sync prints the missing variable name(s) and prompts: `Add missing variables to .env.example now? (Y/n)`.
6. On confirmation, env-sync appends the variable name (no value) to `.env.example`, stages the change, and allows the commit to proceed.
7. On decline, the commit remains blocked so the developer can resolve it manually.

### Example terminal output

```
$ git commit -m "add stripe integration"

⚠️  1 variable found in .env but missing from .env.example:
   - STRIPE_SECRET_KEY

Add missing variables to .env.example now? (Y/n): Y
✅ .env.example updated and staged.
Commit proceeding...
```

## 7. Functional Requirements

| ID   | Requirement                                                                                                                                                            |
| ---- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| FR1  | Read `.env` and `.env.example` from the project root.                                                                                                                  |
| FR2  | Ignore blank lines and lines starting with `#` (comments) in both files.                                                                                               |
| FR3  | Extract variable names only — everything before the first `=` on each line.                                                                                            |
| FR4  | Compute the set difference: variables present in `.env` but absent from `.env.example`.                                                                                |
| FR5  | If the difference is non-empty, block the commit (non-zero exit) and print the list of missing variable names.                                                         |
| FR6  | Prompt the user interactively (Y/n) to auto-fix.                                                                                                                       |
| FR7  | On confirmation, append each missing variable name (with no value, e.g. `STRIPE_SECRET_KEY=`) to `.env.example`, `git add` the file, and allow the commit to continue. |
| FR8  | On decline, leave the commit blocked and exit non-zero.                                                                                                                |
| FR9  | Never read, print, log, or otherwise expose the value portion of any `.env` line.                                                                                      |
| FR10 | Handle malformed lines (no `=`, stray whitespace, etc.) without crashing — skip or warn gracefully.                                                                    |
| FR11 | Require no configuration file or setup step beyond installation. An optional `env-sync.config.json` exists for teams that need it, but it is never required.           |

## 8. Non-Functional Requirements

- **Performance:** Must run near-instantly (sub-second) as part of the commit path; no network calls, no external services.
- **Security:** Zero exposure of secret values at any point (memory, logs, stdout, stderr).
- **Reliability:** Must not corrupt `.env.example` on partial failure (e.g., process interrupted mid-write).
- **Portability:** Works cross-platform (macOS/Linux/Windows) wherever git and the respective language runtime run.

## 9. Installation & Integration

### Node.js (primary, via Husky)

```
npm install --save-dev husky
npm install --save-dev /path/to/env-sync
npx husky init
# then add "npx env-sync" to .husky/pre-commit
```

### Python (secondary, via the `pre-commit` framework)

`.pre-commit-config.yaml`:

```yaml
repos:
  - repo: local
    hooks:
      - id: env-sync
        name: env-sync
        entry: env-sync
        language: python
        args: [--yes]
        pass_filenames: false
```

```
pip install /path/to/env-sync/dist-python/*.whl
pre-commit install
```

### Other git hook runners (Lefthook, etc.)

env-sync is a plain CLI, so any runner that can execute a shell command can call it:

```yaml
# lefthook.yml
pre-commit:
  commands:
    env-sync:
      run: npx env-sync --yes
```

Use `--yes` because hook runners execute without an interactive terminal. See `examples/` for complete Husky, pre-commit, and Lefthook projects.

## 10. Tech Stack & Rationale

**Primary/recommended: Node.js + Husky.**

Rationale:

- **Reach:** the primary `.env`/`.env.example` audience skews JS/TS and full-stack web, where Husky is already the standard git-hook tool.
- **Low friction:** many Node repos already have Husky installed (often for `lint-staged`), so adding env-sync is typically one extra line in an existing `.husky/pre-commit` file.
- **Simple distribution:** `npm install --save-dev /path/to/env-sync` fits directly into existing `package.json` / `devDependencies` workflows.
- **Stack-agnostic core logic:** parsing `.env` lines, diffing variable names, and prompting y/n is trivial in any language, so ecosystem fit — not technical capability — is the deciding factor.

**Secondary/community-supported: Python + `pre-commit` framework**, built on the same core diffing logic, maintained for teams already standardized on that framework.

**Framework-agnostic CLI:** because env-sync never depends on a specific hook manager, other runners (Lefthook, plain `.git/hooks/pre-commit`, CI scripts) call the same Node or Python binary with no integration code.

## 11. Testing Plan

- **Unit tests** covering the diffing logic against a range of `.env` / `.env.example` pairs:
  - missing variables
  - extra variables (present in example but not `.env`)
  - empty files
  - malformed lines
  - comment-only lines
- **Manual end-to-end testing:**
  - Add a variable to `.env`, attempt a commit, confirm the hook blocks it and prompts correctly.
  - Confirm the fix (accept prompt) correctly updates and stages `.env.example`, and the commit proceeds.
  - Confirm declining the prompt leaves the commit blocked.

## 12. Success Metrics (proposed)

- Reduction in "missing env variable" onboarding/setup issues reported by teams using the tool.
- Active weekly hook invocations.
- % of blocked commits that are resolved via the interactive auto-fix vs. abandoned/manually edited.

## 13. Risks & Limitations

- Only checks variable **names**, not values or formats — a deliberate security tradeoff, but it means malformed or incorrect values won't be caught.
- Only useful for teams that already follow the `.env`/`.env.example` convention.
- As a local git hook, it can be bypassed (`git commit --no-verify`) and is not a substitute for a server-side check.

## 14. Resolved Questions

- **Reverse drift?** Yes — `--reverse` detects template variables missing from `.env` and offers to remove them.
- **Multiple `.env.*` files?** Yes — the default candidate list covers `.env`, `.env.local`, and `.env.production`; `--files` (or config `files`) checks several pairs in one run.
- **Configuration escape hatches despite zero-config?** Yes — `.env-syncignore` and `--ignore` handle intentionally untemplated variables, and an optional `env-sync.config.json` covers stable file/ignore settings. Zero-config remains the default.
- **How are secret values kept out of the comparison?** Only variable names (the text before `=`) are extracted and compared; values are never stored, printed, or written by env-sync.
