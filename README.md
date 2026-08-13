# env-sync

Zero-config dotenv checker — a git pre-commit hook that keeps your `.env` and `.env.example` in sync, automatically.

## What it does

env-sync runs as a git pre-commit hook. Every time you commit, it compares the variable names in your local `.env` file against your `.env.example` template. If you've added a new variable locally but forgot to add a placeholder to `.env.example`, it blocks the commit and offers to fix it for you — interactively, right in your terminal.

It never reads or exposes actual secret values — only variable names are ever compared.

## Why

Teams that use `.env` / `.env.example` conventions rely on developers remembering to update the template every time they add a new environment variable. In practice, people forget. That leads to broken setups for teammates, silent bugs, and "wait, what variable am I even missing?" debugging sessions. env-sync removes the need to remember — it catches the mismatch before the commit even happens.

## Example

```
$ git commit -m "add stripe integration"
 
⚠️  1 variable found in .env but missing from .env.example:
   - STRIPE_SECRET_KEY
 
Add missing variables to .env.example now? (Y/n): Y
✅ .env.example updated and staged.
Commit proceeding...
```

## Installation

### Node.js projects (via Husky)

```
npm install --save-dev env-sync husky
npx husky install
npx husky add .husky/pre-commit "npx env-sync"
```

### Python projects (via pre-commit framework)

Add to `.pre-commit-config.yaml`:

```yaml
repos:
  - repo: local
    hooks:
      - id: env-sync
        name: env-sync
        entry: env-sync
        language: python
        pass_filenames: false
```

Then run:

```
pip install env-sync
pre-commit install
```

## How it works

- Reads `.env` and `.env.example`, ignoring blank lines and `#` comments
- Extracts variable names only (everything before the `=`)
- Compares the two lists
- If `.env` has a variable missing from `.env.example` → blocks the commit and prompts to fix it
- If you confirm, appends the missing variable (name only, no value) to `.env.example`, stages it, and lets the commit continue

## Features

- Zero configuration — works out of the box once installed
- Compares variable names only — never touches or exposes secret values
- Interactive y/n prompts instead of a silent failure
- Handles comments, blank lines, and malformed lines gracefully
- Lightweight — runs instantly, no server or infra required

## Limitations

- Checks variable names only, not values or formats — by design, for security
- Only useful for teams already using the `.env` / `.env.example` convention
- Runs locally as a git hook; it's not a CI or production safeguard (though it could be adapted into one)

## Tech stack

**Node.js + Husky** is the primary and recommended stack for env-sync.

**Why Node.js + Husky:**

- **Reach.** The primary audience for `.env`/`.env.example` conventions skews heavily toward JS/TS and full-stack web projects, where Husky is already the de facto standard for git hooks.
- **Lower friction to adopt.** Many Node repos already have Husky installed (often for `lint-staged`), so adding env-sync is typically a single extra line in an existing `.husky/pre-commit` file rather than introducing a new tool or framework.
- **Simpler distribution.** `npm install --save-dev env-sync` slots directly into an existing `package.json` and `devDependencies` workflow — no separate framework needs to be adopted first.
- **Core logic is stack-agnostic.** Parsing `.env` lines, diffing variable names, and prompting y/n is trivial in any language, so the deciding factor is ecosystem fit and ease of installation rather than technical capability.

The Python + `pre-commit` framework variant remains supported for teams already using that framework, and may be maintained as a secondary/community-supported option built on the same core diffing logic.

## Testing

- Unit tests cover the diffing logic against various `.env` / `.env.example` pairs (missing vars, extra vars, empty files, malformed lines, comments)
- Manual end-to-end testing: add a variable, attempt a commit, confirm it blocks and prompts correctly, confirm the fix is applied and staged
