"""Utility functions for env-sync."""

from __future__ import annotations

import contextlib
import re
from pathlib import Path

from .constants import DEFAULT_ENV_EXAMPLE_FILE
from .errors import FileWriteError


def append_variables_to_env_example(
    missing_vars: list[str],
    env_example_path: str | Path = DEFAULT_ENV_EXAMPLE_FILE,
) -> bool:
    resolved = Path(env_example_path).resolve()
    existing = ""
    with contextlib.suppress(FileNotFoundError):
        existing = resolved.read_text(encoding="utf-8")

    lines = [f"{v}=" for v in missing_vars]
    needs_newline = "\n" if existing and not existing.endswith("\n") else ""
    content = existing + needs_newline + "\n".join(lines) + "\n"

    try:
        resolved.write_text(content, encoding="utf-8")
    except OSError as exc:
        raise FileWriteError(str(resolved), exc) from exc

    return not existing


def remove_variables_from_env_example(
    remove_vars: list[str],
    env_example_path: str | Path = DEFAULT_ENV_EXAMPLE_FILE,
) -> bool:
    """Remove variable lines (by name) from a template file.

    Blank lines, comments, and non-matching lines are preserved. Returns
    whether at least one line was removed. Raw byte I/O is used so that
    existing line endings (LF/CRLF) are preserved exactly as in Node.js.
    """
    resolved = Path(env_example_path).resolve()
    try:
        existing = resolved.read_bytes().decode("utf-8")
    except OSError:
        return False

    remove_set = set(remove_vars)
    eol = "\r\n" if "\r\n" in existing else "\n"
    lines = re.split(r"\r\n|\r|\n", existing)
    kept: list[str] = []
    removed = False

    for line in lines:
        trimmed = line.strip()
        if trimmed and not trimmed.startswith("#"):
            cleaned = re.sub(r"^export\s+", "", trimmed)
            eq_index = cleaned.find("=")
            name = cleaned[:eq_index].strip() if eq_index != -1 else ""
            if name and name in remove_set:
                removed = True
                continue
        kept.append(line)

    if not removed:
        return False

    if kept and kept[-1] == "":
        kept.pop()

    content = "".join(f"{line}{eol}" for line in kept) if kept else ""

    try:
        resolved.write_bytes(content.encode("utf-8"))
    except OSError as exc:
        raise FileWriteError(str(resolved), exc) from exc

    return True
