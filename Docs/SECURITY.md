# Security Policy

## Reporting a Vulnerability

If you find a security vulnerability in env-sync, please **do not** open a public issue. Instead, report it privately by opening a [security advisory](https://github.com/user/env-sync/security/advisories/new) or emailing the maintainers.

Please include:

- A description of the vulnerability and its impact
- Steps to reproduce
- Affected versions
- Any suggested mitigation (if known)

We will acknowledge receipt within 3 business days and coordinate a fix and disclosure.

## Security Model & Guarantees

env-sync is designed around one core security guarantee:

> **env-sync never reads, stores, logs, transmits, or exposes actual secret values. It only ever compares variable _names_.**

Specifically:

- The parser extracts only the text before the first `=` on each line. Values are never captured.
- The CLI only prints variable names and generic messages — never values.
- No network calls are made at runtime; nothing leaves the local machine.
- The tool only stages `.env.example` (which contains names only, never values).

## Supported Versions

| Version | Supported          |
| ------- | ------------------ |
| latest  | :white_check_mark: |

## Scope

- This policy covers the `env-sync` source in this repository (Node.js and Python implementations, plus the CLI launchers under `bin/`).
- The tool is not published to npm or PyPI; the policy applies equally to local installs and CI usage.
