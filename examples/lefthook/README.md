# Lefthook example

[Lefthook](https://github.com/evilmartians/lefthook) runs hook commands
non-interactively, so the example passes `--yes`.

```bash
# Install lefthook (any of its supported methods works).
npm install --save-dev lefthook
npx lefthook install

# Install env-sync (use `npm install --save-dev /path/to/env-sync` for a local checkout).
npm install --save-dev env-sync-cli

cp .env.example .env
echo "SERVICE_URL=http://localhost:3000" >> .env
echo "NEW_FLAG=1" >> .env
git add .env
git commit -m "test env-sync"
```

`lefthook.yml` runs env-sync before every commit. If you installed env-sync
globally (or in Python) instead of as a Node dependency, change `run` to
`env-sync --yes`.
