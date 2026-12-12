# Node.js + Husky example

```bash
# From this directory (installs the local checkout through file:../..):
npm install
```

In a real project, install the published package with
`npm install --save-dev env-sync-cli` instead.

`.husky/pre-commit` runs `npx env-sync`. The optional
`env-sync.config.json` checks `.env` and `.env.local` (each paired with its
`.example` template) and ignores `LOCAL_*` variables.

Try it:

```bash
cp .env.example .env
echo "DATABASE_URL=postgres://localhost/dev" >> .env
echo "LOCAL_TOKEN=abc" >> .env
git add .env
git commit -m "test env-sync"   # .env.example gains DATABASE_URL=, not LOCAL_TOKEN
```

Remove `env-sync.config.json` to return to zero-config behavior (`.env` vs
`.env.example`).
