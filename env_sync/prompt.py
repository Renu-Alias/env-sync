"""Interactive prompt and drift reporting for env-sync."""

from __future__ import annotations

import sys
from dataclasses import dataclass

from .constants import extra_variables_message, missing_variables_message


@dataclass
class EnvFilePair:
    env_path: str
    template_path: str
    env_display: str
    template_display: str


@dataclass
class DriftFinding:
    pair: EnvFilePair
    names: list[str]


def normalize_answer(answer: str) -> str:
    normalized = answer.strip().lower()
    return "no" if normalized in ("n", "no") else "yes"


def print_drift_report(findings: list[DriftFinding], reverse: bool) -> None:
    """Print the drift report for one or more file pairs to stderr."""
    for finding in findings:
        message = (
            extra_variables_message(
                len(finding.names),
                finding.names,
                finding.pair.env_display,
                finding.pair.template_display,
            )
            if reverse
            else missing_variables_message(
                len(finding.names),
                finding.names,
                finding.pair.env_display,
                finding.pair.template_display,
            )
        )
        print(f"\n{message}", file=sys.stderr)
    print(file=sys.stderr)


def prompt_confirm(question: str) -> str:
    return normalize_answer(input(question))
