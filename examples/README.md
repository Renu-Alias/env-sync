# Examples

Minimal example projects showing how to wire env-sync into the supported hook
runners. Each example is self-contained documentation — copy the relevant files
into your own repository and adjust the install path to your env-sync checkout.

| Example                                  | Hook runner | Entry point          |
| ---------------------------------------- | ----------- | -------------------- |
| [`node-husky`](node-husky)               | Husky       | `npx env-sync`       |
| [`python-pre-commit`](python-pre-commit) | pre-commit  | `env-sync --yes`     |
| [`lefthook`](lefthook)                   | Lefthook    | `npx env-sync --yes` |

All runners call the same CLI, so behavior and exit codes are identical. Hook
runners execute without an interactive terminal, so examples pass `--yes` to
apply fixes automatically; without it env-sync declines cleanly and blocks the
commit.
