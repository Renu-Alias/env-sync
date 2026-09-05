"""Utility functions for env-sync."""

from __future__ import annotations

import contextlib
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
