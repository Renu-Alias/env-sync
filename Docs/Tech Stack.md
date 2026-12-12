# Node.js + Husky Recommendation

**Node.js + Husky is the better choice here.**

## Why

- **Reach.** Your primary market (people using `.env`/`.env.example`) skews heavily toward JS/TS and full-stack web projects. Husky + npm hooks are already the de facto standard in that ecosystem — many repos already have Husky installed for lint-staged, so adding your hook is a one-liner, not a new dependency category.

- **Distribution is simpler.** `npm install --save-dev /path/to/env-sync` fits naturally into an existing `package.json` and `devDependencies` workflow. The Python route requires the separate `pre-commit` framework to already be adopted by the team — a smaller, more fragmented audience compared to Node projects.

- **Lower friction to try.** Node projects are more likely to already have a `.husky/` folder, so your install command is often just one more line in an existing file rather than a new tool to adopt.

- **The task itself is trivial for either stack.** Parsing lines, splitting on `=`, comparing sets, and prompting `y/n` is equally easy in JS or Python — so the deciding factor isn't technical capability, it's ecosystem fit and adoption friction.

## Implementation Note

The shared-logic option (ship one core diff implementation with thin Node/Python wrappers) was evaluated. The project instead ships two full implementations with identical tests and behavior, which avoids a cross-runtime dependency and lets each ecosystem install with only its native tooling.

For the initial release, **Node.js + Husky** shipped first because it captures the larger slice of target users with the least integration friction; the Python/pre-commit variant followed with parity coverage. The CLI is also framework-agnostic, so Lefthook and other runners work without additional integration code.
