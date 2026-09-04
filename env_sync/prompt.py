"""Interactive prompt for missing variable confirmation."""

from __future__ import annotations

import sys

from .constants import PROMPT_MESSAGE, missing_variables_message


def normalize_answer(answer: str) -> str:
    normalized = answer.strip().lower()
    return "no" if normalized in ("n", "no") else "yes"


def prompt_user(missing_vars: list[str]) -> str:
    count = len(missing_vars)
    print(
        missing_variables_message(count, missing_vars),
        file=sys.stderr,
    )
    print(file=sys.stderr)
    answer = input(PROMPT_MESSAGE)
    return normalize_answer(answer)
