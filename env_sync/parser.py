"""Parse .env-style files into variable names with line numbers."""

from __future__ import annotations

import re
from dataclasses import dataclass
from pathlib import Path

from .errors import FileReadError


@dataclass
class EnvVariable:
    name: str
    line: int


def parse_env_file(file_path: str | Path) -> list[EnvVariable]:
    resolved = Path(file_path).resolve()
    try:
        content = resolved.read_text(encoding="utf-8")
    except OSError as exc:
        raise FileReadError(str(resolved), exc) from exc
    return parse_env_content(content)


def parse_env_content(content: str) -> list[EnvVariable]:
    lines = re.split(r"\r\n|\r|\n", content)
    variables: list[EnvVariable] = []

    for i, line in enumerate(lines):
        trimmed = line.strip()
        if not trimmed or trimmed.startswith("#"):
            continue

        cleaned = re.sub(r"^export\s+", "", trimmed)
        eq_index = cleaned.find("=")
        if eq_index == -1:
            continue

        name = cleaned[:eq_index].strip()
        if name:
            variables.append(EnvVariable(name=name, line=i + 1))

    return variables
