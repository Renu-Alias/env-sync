"""Constants for exit codes, messages, and defaults."""

from __future__ import annotations

DEFAULT_ENV_FILE = ".env"
DEFAULT_ENV_EXAMPLE_FILE = ".env.example"
ENV_FILE_CANDIDATES = [".env", ".env.local", ".env.production"]


class ExitCode:
    OK = 0
    BLOCKED = 1
    FIXED = 2
    GIT_ERROR = 3


def missing_variables_message(count: int, vars_list: list[str]) -> str:
    plural = "variable" if count == 1 else "variables"
    var_list = "\n".join(f"   - {v}" for v in vars_list)
    header = (
        f"\u26a0\ufe0f  {count} {plural} found in .env"
        " but missing from .env.example:"
    )
    return f"{header}\n{var_list}"


PROMPT_MESSAGE = "Add missing variables to .env.example now? (Y/n): "
FIXED_MESSAGE = "\u2705 .env.example updated and staged."
COMMIT_PROCEEDING = "Commit proceeding..."
NO_MISSING = "No missing variables. Commit allowed."
ENV_NOT_FOUND = ".env file not found \u2014 nothing to check."
ENV_EXAMPLE_CREATED = (
    "\u2705 .env.example created with missing variables.\n"
    "Note: commit this file so teammates have the template."
)
GIT_NOT_INSTALLED = "Error: Git is not installed or not found in PATH."
NOT_IN_GIT_REPO = (
    "Error: Not inside a git repository. env-sync must run from within a git repo."
)
