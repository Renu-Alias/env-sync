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


@dataclass
class EnvEntry:
    """A variable and the inclusive, 1-based line range its value occupies."""

    name: str
    line: int
    end_line: int


_CLOSING_QUOTE = {
    quote: re.compile(rf"(?:\\.|[^{quote}\\])*{quote}") for quote in ('"', "'", "`")
}


def parse_env_file(file_path: str | Path) -> list[EnvVariable]:
    resolved = Path(file_path).resolve()
    try:
        # Undecodable bytes (normally inside values) must not hide the names.
        content = resolved.read_bytes().decode("utf-8", errors="replace")
    except OSError as exc:
        raise FileReadError(str(resolved), exc) from exc
    return parse_env_content(content)


def _find_value_end(lines: list[str], start: int, value: str) -> int:
    """Find the last line of the value that starts on ``lines[start]``.

    Continuation lines must never be mistaken for variables: they hold secret
    material (e.g. the base64 body of a private key) that would otherwise be
    written to the template as a "name". An unterminated quote is treated as a
    single-line value, as dotenv does, except inside a PEM block.
    """
    closing = _CLOSING_QUOTE.get(value[:1])
    if closing:
        if closing.match(value[1:]):
            return start
        for i in range(start + 1, len(lines)):
            match = closing.match(lines[i])
            if match:
                rest = lines[i][match.end() :].strip()
                if not rest or rest.startswith("#"):
                    return i
                break

    # Unquoted or unterminated PEM block: skip to its end marker, or to the end
    # of the file when there is none, rather than risk exposing key material.
    if "-----BEGIN " in value and "-----END " not in value:
        for i in range(start + 1, len(lines)):
            if "-----END " in lines[i]:
                return i
        return len(lines) - 1

    return start


def scan_env_content(content: str) -> list[EnvEntry]:
    """Scan content for variables and the line range each one occupies."""
    lines = re.split(r"\r\n|\r|\n", content.removeprefix("\ufeff"))
    entries: list[EnvEntry] = []

    i = 0
    while i < len(lines):
        start = i
        i += 1
        trimmed = lines[start].strip()
        if not trimmed or trimmed.startswith("#"):
            continue

        cleaned = re.sub(r"^export\s+", "", trimmed)
        raw_name, separator, value = cleaned.partition("=")
        if not separator:
            continue

        end = _find_value_end(lines, start, value.strip())
        name = raw_name.strip()
        if name:
            entries.append(EnvEntry(name=name, line=start + 1, end_line=end + 1))
        i = end + 1

    return entries


def parse_env_content(content: str) -> list[EnvVariable]:
    return [EnvVariable(name=e.name, line=e.line) for e in scan_env_content(content)]
