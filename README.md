
# env-sync
 
> Zero-config dotenv checker — a git pre-commit hook that keeps your `.env` and `.env.example` in sync, automatically.
 
## What it does
 
`env-sync` runs as a git pre-commit hook. Every time you commit, it compares the variable *names* in your local `.env` file against your `.env.example` template. If you've added a new variable locally but forgot to add a placeholder to `.env.example`, it blocks the commit and offers to fix it for you — interactively, right in your terminal.
 
It never reads or exposes actual secret values — only variable names are ever compared.
 
## Why
 
Teams that use `.env` / `.env.example` conventions rely on developers remembering to update the template every time they add a new environment variable. In practice, people forget. That leads to broken setups for teammates, silent bugs, and "wait, what variable am I even missing?" debugging sessions. `env-sync` removes the need to remember — it catches the mismatch before the commit even happens.
 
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
 
```bash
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
 
```bash
pip install env-sync
pre-commit install
```
 
## How it works
 
1. Reads `.env` and `.env.example`, ignoring blank lines and `#` comments
2. Extracts variable names only (everything before the `=`)
3. Compares the two lists
4. If `.env` has a variable missing from `.env.example` → blocks the commit and prompts to fix it
5. If you confirm, appends the missing variable (name only, no value) to `.env.example`, stages it, and lets the commit continue
## Features
 
- Zero configuration — works out of the box once installed
- Compares variable names only — never touches or exposes secret values
- Interactive y/n prompts instead of a silent failure
- Handles comments, blank lines, and malformed lines gracefully
- Lightweight — runs instantly, no server or infra required
## Limitations
 
- Checks variable *names* only, not values or formats — by design, for security
- Only useful for teams already using the `.env` / `.env.example` convention
- Runs locally as a git hook; it's not a CI or production safeguard (though it could be adapted into one)
## Tech stack
 
- Node.js + Husky (for Node projects), or Python + the `pre-commit` framework (for Python projects)
- Simple line-based `.env` parsing
- CLI prompt library for interactive confirmations
- Published as an npm package / pip package for easy install across repos
## Testing
 
- Unit tests cover the diffing logic against various `.env` / `.env.example` pairs (missing vars, extra vars, empty files, malformed lines, comments)
- Manual end-to-end testing: add a variable, attempt a commit, confirm it blocks and prompts correctly, confirm the fix is applied and staged
