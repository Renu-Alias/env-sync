"""Constants for exit codes, messages, and defaults."""

from __future__ import annotations

DEFAULT_ENV_FILE = ".env"
DEFAULT_ENV_EXAMPLE_FILE = ".env.example"
ENV_FILE_CANDIDATES = [".env", ".env.local", ".env.production"]
IGNORE_FILE = ".env-syncignore"
CONFIG_FILE = "env-sync.config.json"


class ExitCode:
    # OK is also used after a successful fix: git aborts the commit on any
    # non-zero hook status.
    OK = 0
    BLOCKED = 1
    DRY_RUN_DRIFT = 2
    GIT_ERROR = 3
    CONFIG_ERROR = 4


def missing_variables_message(
    count: int,
    vars_list: list[str],
    env_display: str = ".env",
    template_display: str = ".env.example",
) -> str:
    plural = "variable" if count == 1 else "variables"
    var_list = "\n".join(f"   - {v}" for v in vars_list)
    header = (
        f"\u26a0\ufe0f  {count} {plural} found in {env_display}"
        f" but missing from {template_display}:"
    )
    return f"{header}\n{var_list}"


def extra_variables_message(
    count: int,
    vars_list: list[str],
    env_display: str = ".env",
    template_display: str = ".env.example",
) -> str:
    plural = "variable" if count == 1 else "variables"
    var_list = "\n".join(f"   - {v}" for v in vars_list)
    header = (
        f"\u26a0\ufe0f  {count} {plural} found in {template_display}"
        f" but missing from {env_display}:"
    )
    return f"{header}\n{var_list}"


def prompt_message(template_display: str = ".env.example") -> str:
    return f"Add missing variables to {template_display} now? (Y/n): "


def reverse_prompt_message(template_display: str = ".env.example") -> str:
    return f"Remove unused variables from {template_display} now? (Y/n): "


def multi_prompt_message(reverse: bool) -> str:
    if reverse:
        return "Remove unused variables from templates now? (Y/n): "
    return "Add missing variables to templates now? (Y/n): "


def fixed_message(template_display: str = ".env.example") -> str:
    return f"\u2705 {template_display} updated and staged."


def env_example_created_message(template_display: str = ".env.example") -> str:
    return (
        f"\u2705 {template_display} created with missing variables.\n"
        "Note: commit this file so teammates have the template."
    )


COMMIT_PROCEEDING = "Commit proceeding..."
NO_MISSING = "No missing variables. Commit allowed."
ENV_NOT_FOUND = ".env file not found \u2014 nothing to check."
GIT_NOT_INSTALLED = "Error: Git is not installed or not found in PATH."
NOT_IN_GIT_REPO = (
    "Error: Not inside a git repository. env-sync must run from within a git repo."
)


def missing_option_value_message(flag: str) -> str:
    return f"Error: {flag} requires a value."


NON_INTERACTIVE = (
    "No interactive terminal available \u2014 run env-sync again manually "
    "to apply the fix."
)
