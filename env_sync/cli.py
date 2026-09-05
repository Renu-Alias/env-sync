"""CLI entry point for env-sync."""

from __future__ import annotations

import io
import sys
from pathlib import Path

from .constants import (
    COMMIT_PROCEEDING,
    DEFAULT_ENV_FILE,
    ENV_EXAMPLE_CREATED,
    ENV_FILE_CANDIDATES,
    ENV_NOT_FOUND,
    FIXED_MESSAGE,
    GIT_NOT_INSTALLED,
    NOT_IN_GIT_REPO,
    ExitCode,
)
from .diff import compute_diff
from .git import is_git_installed, is_inside_git_repo, stage_file
from .parser import parse_env_file
from .prompt import prompt_user
from .utils import append_variables_to_env_example


def resolve_env_file() -> Path:
    for candidate in ENV_FILE_CANDIDATES:
        p = Path(candidate)
        if p.exists():
            return p.resolve()
    return Path(DEFAULT_ENV_FILE).resolve()


def main() -> None:
    if sys.stdout.encoding and sys.stdout.encoding.lower() != "utf-8":
        sys.stdout = io.TextIOWrapper(
            sys.stdout.buffer, encoding="utf-8", errors="replace"
        )
    if sys.stderr.encoding and sys.stderr.encoding.lower() != "utf-8":
        sys.stderr = io.TextIOWrapper(
            sys.stderr.buffer, encoding="utf-8", errors="replace"
        )

    args = sys.argv[1:]

    if "--help" in args or "-h" in args:
        print("env-sync \u2014 keep .env and .env.example in sync")
        print()
        print("Usage: env-sync [options]")
        print()
        print("Options:")
        print("  --help       Show this help message")
        print("  --version    Show version number")
        print("  --dry-run    Preview changes without applying")
        sys.exit(ExitCode.OK)

    if "--version" in args or "-v" in args:
        from . import __version__

        print(__version__)
        sys.exit(ExitCode.OK)

    dry_run = "--dry-run" in args

    if not is_git_installed():
        print(GIT_NOT_INSTALLED, file=sys.stderr)
        sys.exit(ExitCode.GIT_ERROR)

    if not is_inside_git_repo():
        print(NOT_IN_GIT_REPO, file=sys.stderr)
        sys.exit(ExitCode.GIT_ERROR)

    env_path = resolve_env_file()
    env_example_path = Path(".env.example").resolve()

    try:
        env_vars = parse_env_file(env_path)
    except Exception:
        print(ENV_NOT_FOUND)
        sys.exit(ExitCode.OK)

    try:
        example_vars = parse_env_file(env_example_path)
    except Exception:
        example_vars = []

    diff = compute_diff(env_vars, example_vars)

    if not diff.missing:
        sys.exit(ExitCode.OK)

    response = prompt_user(diff.missing)

    if response == "no":
        sys.exit(ExitCode.BLOCKED)

    if dry_run:
        print("Dry run \u2014 would add:", ", ".join(diff.missing))
        sys.exit(ExitCode.FIXED)

    try:
        created = append_variables_to_env_example(diff.missing, env_example_path)
        stage_file(".env.example")
        print(ENV_EXAMPLE_CREATED if created else FIXED_MESSAGE)
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(ExitCode.GIT_ERROR)

    print(COMMIT_PROCEEDING)
    sys.exit(ExitCode.FIXED)


if __name__ == "__main__":
    main()
