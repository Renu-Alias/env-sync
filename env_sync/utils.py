"""Utility functions for env-sync."""

from __future__ import annotations

import contextlib
import re
from pathlib import Path

from .constants import DEFAULT_ENV_EXAMPLE_FILE
from .errors import FileWriteError
from .parser import scan_env_content


def append_variables_to_env_example(
    missing_vars: list[str],
    env_example_path: str | Path = DEFAULT_ENV_EXAMPLE_FILE,
) -> bool:
    """Append ``NAME=`` placeholders, creating the file if needed.

    Existing bytes are left untouched and the file's line endings are followed.
    Returns whether the file was created (or was empty).
    """
    resolved = Path(env_example_path).resolve()
    existing = b""
    with contextlib.suppress(FileNotFoundError):
        existing = resolved.read_bytes()

    eol = "\r\n" if b"\r\n" in existing else "\n"
    needs_newline = eol if existing and not existing.endswith(b"\n") else ""
    addition = needs_newline + "".join(f"{v}={eol}" for v in missing_vars)

    try:
        with resolved.open("ab") as file:
            file.write(addition.encode("utf-8"))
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
        raw = resolved.read_bytes()
    except OSError:
        return False

    remove_set = set(remove_vars)
    remove_lines: set[int] = set()
    for entry in scan_env_content(raw.decode("utf-8", errors="replace")):
        if entry.name in remove_set:
            remove_lines.update(range(entry.line, entry.end_line + 1))

    # latin-1 maps bytes one-to-one, so kept lines survive in any encoding.
    existing = raw.decode("latin-1")
    eol = "\r\n" if "\r\n" in existing else "\n"
    lines = re.split(r"\r\n|\r|\n", existing)
    kept = [line for i, line in enumerate(lines, 1) if i not in remove_lines]

    if not remove_lines:
        return False

    if kept and kept[-1] == "":
        kept.pop()

    content = "".join(f"{line}{eol}" for line in kept) if kept else ""

    try:
        resolved.write_bytes(content.encode("latin-1"))
    except OSError as exc:
        raise FileWriteError(str(resolved), exc) from exc

    return True
