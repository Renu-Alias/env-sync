"""Optional ``env-sync.config.json`` loading and validation."""

from __future__ import annotations

import json
from dataclasses import dataclass, field
from pathlib import Path

from .constants import CONFIG_FILE
from .errors import ConfigError

_ALLOWED_KEYS = {"files", "ignore"}


@dataclass(frozen=True)
class EnvSyncConfig:
    """Validated configuration loaded from ``env-sync.config.json``."""

    files: list[str] = field(default_factory=list)
    ignore: list[str] = field(default_factory=list)
    config_path: str | None = None


def _read_string_list(value: object, key: str, config_path: str) -> list[str]:
    """Validate and normalize an array option from the config file."""
    if not isinstance(value, list):
        raise ConfigError(config_path, f'"{key}" must be an array of strings')

    result: list[str] = []
    for item in value:
        if not isinstance(item, str) or not item.strip():
            raise ConfigError(
                config_path, f'"{key}" must contain only non-empty strings'
            )
        trimmed = item.strip()
        if trimmed not in result:
            result.append(trimmed)
    return result


def parse_config_content(content: str, config_path: str) -> EnvSyncConfig:
    """Parse and validate the content of ``env-sync.config.json``.

    An empty object is valid and preserves zero-config behavior. Unknown keys
    are rejected so typos do not silently disable part of the config.

    Raises:
        ConfigError: When the JSON or any option is invalid.
    """
    try:
        data = json.loads(content)
    except json.JSONDecodeError as exc:
        detail = f"invalid JSON ({exc.msg} at line {exc.lineno} column {exc.colno})"
        raise ConfigError(config_path, detail) from exc

    if not isinstance(data, dict):
        raise ConfigError(config_path, "expected a JSON object")

    unknown = sorted(set(data) - _ALLOWED_KEYS)
    if unknown:
        raise ConfigError(config_path, f'unknown option "{unknown[0]}"')

    files = (
        _read_string_list(data["files"], "files", config_path)
        if "files" in data
        else []
    )
    ignore = (
        _read_string_list(data["ignore"], "ignore", config_path)
        if "ignore" in data
        else []
    )
    return EnvSyncConfig(files=files, ignore=ignore, config_path=config_path)


def load_config(cwd: str | Path | None = None) -> EnvSyncConfig | None:
    """Discover and load ``env-sync.config.json`` from ``cwd`` upward.

    The nearest file wins, matching how ``.env-syncignore`` is discovered.
    Returns ``None`` when no config file exists.

    Raises:
        ConfigError: When a config file exists but cannot be read or parsed.
    """
    start = Path(cwd).resolve() if cwd else Path.cwd().resolve()
    for directory in [start, *start.parents]:
        config_path = directory / CONFIG_FILE
        try:
            content = config_path.read_text(encoding="utf-8")
        except FileNotFoundError:
            continue
        except OSError as exc:
            raise ConfigError(str(config_path), f"could not be read ({exc})") from exc
        return parse_config_content(content, str(config_path))
    return None
