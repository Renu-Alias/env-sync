"""Interactive prompt and drift reporting for env-sync."""

from __future__ import annotations

import os
import sys
from dataclasses import dataclass

from .constants import (
    NON_INTERACTIVE,
    extra_variables_message,
    missing_variables_message,
)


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


def _read_line_from_terminal() -> str | None:
    """Read one line from the controlling terminal, bypassing stdin.

    Git runs hooks with stdin detached, so a prompt shown during ``git commit``
    can only be answered this way. Returns ``None`` when stderr is not a
    terminal (the question would be invisible), in CI, or without a terminal.
    """
    if not sys.stderr.isatty() or os.environ.get("CI"):
        return None
    try:
        with open(
            "CONIN$" if sys.platform == "win32" else "/dev/tty",
            encoding="utf-8",
            errors="replace",
        ) as terminal:
            return terminal.readline() or None
    except OSError:
        return None


def prompt_confirm(question: str) -> str:
    try:
        return normalize_answer(input(question))
    except (EOFError, OSError):
        # stdin can be closed before an answer is given (git hooks and CI run
        # with stdin detached). Fall back to the terminal, and decline if there
        # is none.
        answer = _read_line_from_terminal()
        if answer is not None:
            return normalize_answer(answer)
        print(file=sys.stderr)
        print(NON_INTERACTIVE, file=sys.stderr)
        return "no"
