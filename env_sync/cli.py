"""CLI entry point for env-sync."""

from __future__ import annotations

import io
import os
import sys
from pathlib import Path

from .config import load_config
from .constants import (
    COMMIT_PROCEEDING,
    DEFAULT_ENV_FILE,
    ENV_FILE_CANDIDATES,
    ENV_NOT_FOUND,
    GIT_NOT_INSTALLED,
    NOT_IN_GIT_REPO,
    ExitCode,
    env_example_created_message,
    fixed_message,
    missing_option_value_message,
    multi_prompt_message,
    prompt_message,
    reverse_prompt_message,
)
from .diff import compute_diff
from .git import is_git_installed, is_inside_git_repo, stage_file
from .ignore import filter_ignored_names, load_ignore_patterns
from .parser import parse_env_file
from .prompt import DriftFinding, EnvFilePair, print_drift_report, prompt_confirm
from .utils import (
    append_variables_to_env_example,
    remove_variables_from_env_example,
)


def resolve_env_file() -> Path:
    for candidate in ENV_FILE_CANDIDATES:
        p = Path(candidate)
        if p.exists():
            return p.resolve()
    return Path(DEFAULT_ENV_FILE).resolve()


def read_option(args: list[str], flag: str) -> tuple[list[str], bool]:
    """Read all ``--flag value`` / ``--flag=value`` occurrences.

    Returns the collected values and whether the flag appeared without one.
    """
    values: list[str] = []
    present = False
    error = False

    i = 0
    while i < len(args):
        arg = args[i]
        if arg == flag:
            present = True
            next_arg = args[i + 1] if i + 1 < len(args) else None
            if next_arg is not None and not next_arg.startswith("--"):
                values.append(next_arg)
                i += 1
            else:
                error = True
        elif arg.startswith(f"{flag}="):
            present = True
            value = arg[len(flag) + 1 :]
            if value:
                values.append(value)
            else:
                error = True
        i += 1

    return values, present and (error or not values)


def split_names(raw_values: list[str]) -> list[str]:
    """Split, trim, and de-duplicate comma-separated option values."""
    names: list[str] = []
    seen: set[str] = set()
    for value in raw_values:
        for part in value.split(","):
            part = part.strip()
            if part and part not in seen:
                seen.add(part)
                names.append(part)
    return names


def resolve_file_pairs(files_values: list[str]) -> list[EnvFilePair]:
    if files_values:
        names = split_names(files_values)
        return [
            EnvFilePair(
                env_path=str(Path(name).resolve()),
                template_path=str(Path(f"{name}.example").resolve()),
                env_display=name,
                template_display=f"{name}.example",
            )
            for name in names
        ]

    env_path = resolve_env_file()
    return [
        EnvFilePair(
            env_path=str(env_path),
            template_path=str(Path(".env.example").resolve()),
            env_display=env_path.name,
            template_display=".env.example",
        )
    ]


def to_git_path(absolute_path: str) -> str:
    try:
        return Path(os.path.relpath(absolute_path, Path.cwd().resolve())).as_posix()
    except ValueError:  # Windows: different drive than the working directory
        return Path(absolute_path).as_posix()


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
        print("  --help            Show this help message")
        print("  --version         Show version number")
        print("  --dry-run         Preview changes without applying")
        print("  --reverse         Check .env.example for vars missing from .env")
        print("  --files <list>    Comma-separated env files to check")
        print("                    (each paired with <file>.example)")
        print("  --ignore <list>   Comma-separated variable names/globs to ignore")
        print("  --yes, -y         Apply the fix without prompting (non-interactive)")
        print()
        print("Optional config: env-sync.config.json (files, ignore)")
        sys.exit(ExitCode.OK)

    if "--version" in args or "-v" in args:
        from . import __version__

        print(__version__)
        sys.exit(ExitCode.OK)

    dry_run = "--dry-run" in args
    reverse = "--reverse" in args
    assume_yes = "--yes" in args or "-y" in args

    files_values, files_error = read_option(args, "--files")
    if files_error:
        print(missing_option_value_message("--files"), file=sys.stderr)
        sys.exit(ExitCode.BLOCKED)

    ignore_values, ignore_error = read_option(args, "--ignore")
    if ignore_error:
        print(missing_option_value_message("--ignore"), file=sys.stderr)
        sys.exit(ExitCode.BLOCKED)

    try:
        config = load_config()
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(ExitCode.CONFIG_ERROR)

    if not is_git_installed():
        print(GIT_NOT_INSTALLED, file=sys.stderr)
        sys.exit(ExitCode.GIT_ERROR)

    if not is_inside_git_repo():
        print(NOT_IN_GIT_REPO, file=sys.stderr)
        sys.exit(ExitCode.GIT_ERROR)

    configured_files = config.files if config else []
    configured_ignore = config.ignore if config else []
    pairs = resolve_file_pairs(files_values if files_values else configured_files)
    existing_pairs = [p for p in pairs if Path(p.env_path).exists()]

    if not existing_pairs:
        print(ENV_NOT_FOUND)
        sys.exit(ExitCode.OK)

    cli_ignore = split_names(ignore_values)
    ignore_patterns = load_ignore_patterns([*configured_ignore, *cli_ignore])

    findings: list[DriftFinding] = []

    for pair in existing_pairs:
        try:
            env_vars = parse_env_file(pair.env_path)
        except Exception:
            continue

        try:
            example_vars = parse_env_file(pair.template_path)
        except Exception:
            example_vars = []

        diff = compute_diff(env_vars, example_vars)
        names = filter_ignored_names(
            diff.extra if reverse else diff.missing, ignore_patterns
        )

        if names:
            findings.append(DriftFinding(pair=pair, names=names))

    if not findings:
        sys.exit(ExitCode.OK)

    print_drift_report(findings, reverse)

    if dry_run:
        all_names = [name for finding in findings for name in finding.names]
        joined = ", ".join(all_names)
        if reverse:
            print(f"Dry run \u2014 would remove: {joined}")
        else:
            print(f"Dry run \u2014 would add: {joined}")
        sys.exit(ExitCode.DRY_RUN_DRIFT)

    if len(findings) == 1:
        question = (
            reverse_prompt_message(findings[0].pair.template_display)
            if reverse
            else prompt_message(findings[0].pair.template_display)
        )
    else:
        question = multi_prompt_message(reverse)

    response = "yes" if assume_yes else prompt_confirm(question)

    if response == "no":
        sys.exit(ExitCode.BLOCKED)

    try:
        for finding in findings:
            pair = finding.pair
            template_existed = Path(pair.template_path).exists()

            if reverse:
                remove_variables_from_env_example(finding.names, pair.template_path)
            else:
                append_variables_to_env_example(finding.names, pair.template_path)

            stage_file(to_git_path(pair.template_path))

            if not reverse and not template_existed:
                print(env_example_created_message(pair.template_display))
            else:
                print(fixed_message(pair.template_display))
    except Exception as exc:
        print(str(exc), file=sys.stderr)
        sys.exit(ExitCode.GIT_ERROR)

    print(COMMIT_PROCEEDING)
    sys.exit(ExitCode.OK)


if __name__ == "__main__":
    main()
