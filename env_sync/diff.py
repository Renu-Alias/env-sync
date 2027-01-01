"""Compute set difference between .env and .env.example variables."""

from __future__ import annotations

from dataclasses import dataclass, field
from typing import TYPE_CHECKING

if TYPE_CHECKING:
    from .parser import EnvVariable


@dataclass
class DiffResult:
    missing: list[str] = field(default_factory=list)
    extra: list[str] = field(default_factory=list)


def compute_diff(
    env_vars: list[EnvVariable], example_vars: list[EnvVariable]
) -> DiffResult:
    # Dicts keep file order and report a repeatedly defined name only once.
    env_names = dict.fromkeys(v.name for v in env_vars)
    example_names = dict.fromkeys(v.name for v in example_vars)
    missing = [name for name in env_names if name not in example_names]
    extra = [name for name in example_names if name not in env_names]
    return DiffResult(missing=missing, extra=extra)
