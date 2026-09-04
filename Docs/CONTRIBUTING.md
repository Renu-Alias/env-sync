# Contributing to env-sync

Thanks for your interest in contributing! This document covers how to set up the project for development, the workflows we follow, and how to submit changes.

## Getting Started

### Prerequisites

- Node.js 16 or later (Node.js 22 LTS recommended)
- npm
- git

### Setup

```bash
git clone <repository-url>
cd env-sync
npm install
```

### Common Commands

```bash
npm run build         # Compile TypeScript → JavaScript into dist/
npm run test          # Run the test suite (Vitest)
npm run test:watch    # Run tests in watch mode
npm run test:coverage # Run tests with coverage report
npm run lint          # Lint the codebase (ESLint)
npm run lint:fix      # Auto-fix lint issues
npm run typecheck     # Type-check without emitting output
npm run format        # Format code (Prettier)
npm run format:check  # Verify formatting
```

The repository uses [Husky](https://typicode.github.io/husky/) and [lint-staged](https://github.com/lint-staged/lint-staged) to run linting and `env-sync` itself as a pre-commit hook.

## Development Workflow

1. **Find an issue** — check the [issues list](https://github.com/user/env-sync/issues) and TODO lists (`Docs/TODO.md`).
2. **Create a branch** — use a descriptive name, e.g. `fix/parser-crlf` or `feature/dry-run`.
3. **Make changes** — follow the style guide below.
4. **Add tests** — every behavior change should be covered by tests in `test/`.
5. **Run checks** — ensure tests, lint, typecheck, and build all pass.
6. **Commit** — the pre-commit hook will lint and check for `.env` / `.env.example` drift.
7. **Open a pull request** — reference the issue it resolves.

## Style Guide

- The project is written in TypeScript using ES modules (`"type": "module"`).
- Follow the existing code style; ESLint and Prettier configurations are already set up.
- Never commit secrets. `.env` and `.env.*.local` files are git-ignored.
- Do not add code comments unless they clarify non-obvious logic.
- Keep changes focused on a single concern.

## Testing

- Unit tests live in `test/` and integration fixtures in `fixtures/`.
- Run the full suite with `npm test`.
- For new edge cases, prefer adding a fixture pair in `fixtures/` and a test in `test/parser.test.ts`, `test/diff.test.ts`, or `test/performance-reliability.test.ts`.

## Release Process

Releases are manual. After cutting a version:

```bash
npm version <major|minor|patch>
npm publish
```

The `prepublishOnly` script runs lint, typecheck, and tests before publishing. The `postversion` script pushes the commit and tags. See `CHANGELOG.md` for release notes.
