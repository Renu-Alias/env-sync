# Python + pre-commit example

The bundled `.pre-commit-hooks.yaml` already passes `--yes`, because hook
runners execute without an interactive terminal.

```bash
pip install pre-commit
pre-commit install
cp .env.example .env
echo "API_KEY=dev" >> .env
echo "NEW_SETTING=1" >> .env
git add .env
git commit -m "test env-sync"
```

The commit is blocked once while `.env.example` is updated and staged; commit
again to proceed.

To use a local checkout instead of the tagged GitHub repo, replace the hook
with:

```yaml
repos:
  - repo: local
    hooks:
      - id: env-sync
        name: env-sync
        entry: env-sync
        language: system
        args: [--yes]
        pass_filenames: false
```

and install env-sync with `pip install env-sync-cli` (or
`pip install -e /path/to/env-sync` for a checkout).
