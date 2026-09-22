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
    env_names = {v.name for v in env_vars}
    example_names = {v.name for v in example_vars}
    missing = [v.name for v in env_vars if v.name not in example_names]
    extra = [v.name for v in example_vars if v.name not in env_names]
    return DiffResult(missing=missing, extra=extra)
