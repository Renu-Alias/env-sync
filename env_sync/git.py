"""Git operations: check installation, repo status, and staging."""

from __future__ import annotations

import subprocess

from .errors import GitError, GitNotInstalledError, NotInGitRepoError


def is_git_installed() -> bool:
    try:
        subprocess.run(
            ["git", "--version"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            check=True,
        )
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def is_inside_git_repo(cwd: str | None = None) -> bool:
    try:
        subprocess.run(
            ["git", "rev-parse", "--is-inside-work-tree"],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            cwd=cwd,
            check=True,
        )
        return True
    except (subprocess.CalledProcessError, FileNotFoundError):
        return False


def stage_file(file_path: str, cwd: str | None = None) -> None:
    if not is_git_installed():
        raise GitNotInstalledError()
    if not is_inside_git_repo(cwd):
        raise NotInGitRepoError()
    try:
        subprocess.run(
            ["git", "--literal-pathspecs", "add", "--", file_path],
            stdout=subprocess.DEVNULL,
            stderr=subprocess.DEVNULL,
            cwd=cwd,
            check=True,
        )
    except (subprocess.CalledProcessError, FileNotFoundError) as exc:
        raise GitError(f"Failed to stage {file_path}", exc) from exc
