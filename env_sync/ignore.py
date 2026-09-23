"""Ignore-pattern loading and glob matching for env-sync."""

from __future__ import annotations

import contextlib
import re
from pathlib import Path

from .constants import IGNORE_FILE


def parse_ignore_content(content: str) -> list[str]:
    """Parse .env-syncignore content into patterns (skipping blanks/comments)."""
    patterns: list[str] = []
    for line in re.split(r"\r\n|\r|\n", content):
        trimmed = line.strip()
        if trimmed and not trimmed.startswith("#"):
            patterns.append(trimmed)
    return patterns


def load_ignore_patterns(
    cli_patterns: list[str], cwd: str | Path | None = None
) -> list[str]:
    """Merge patterns from .env-syncignore files with CLI patterns.

    Every ``.env-syncignore`` from ``cwd`` upward (matching git's discovery of
    ``.gitignore`` in nested directories) contributes its patterns. Patterns
    from nearer directories are collected first, nearest file first.
    """
    file_patterns: list[str] = []
    start = Path(cwd).resolve() if cwd else Path.cwd().resolve()
    for directory in [start, *start.parents]:
        ignore_path = directory / IGNORE_FILE
        with contextlib.suppress(OSError):
            file_patterns.extend(
                parse_ignore_content(ignore_path.read_text(encoding="utf-8"))
            )

    seen: set[str] = set()
    combined: list[str] = []
    for pattern in [*file_patterns, *cli_patterns]:
        if pattern not in seen:
            seen.add(pattern)
            combined.append(pattern)
    return combined


def glob_to_regex(pattern: str) -> re.Pattern[str]:
    """Convert a glob pattern (* and ? wildcards) to an anchored regex."""
    escaped = re.escape(pattern)
    body = escaped.replace(r"\*", ".*").replace(r"\?", ".")
    return re.compile(f"^{body}$")


def is_ignored(name: str, patterns: list[str]) -> bool:
    """Whether a variable name matches any ignore pattern."""
    return any(glob_to_regex(pattern).match(name) for pattern in patterns)


def filter_ignored_names(names: list[str], patterns: list[str]) -> list[str]:
    """Drop names that match any ignore pattern, preserving order."""
    if not patterns:
        return names
    return [name for name in names if not is_ignored(name, patterns)]
