"""Tests for env_sync.git — mirrors test/git.test.ts."""

import subprocess
import tempfile
from pathlib import Path

import pytest

from env_sync.errors import NotInGitRepoError
from env_sync.git import is_git_installed, is_inside_git_repo, stage_file


@pytest.fixture
def temp_dirs():
    root = Path(tempfile.mkdtemp(prefix="env-sync-git-"))
    repo_dir = root / "repo"
    non_repo_dir = root / "non-repo"
    repo_dir.mkdir()
    non_repo_dir.mkdir()
    subprocess.run(["git", "init", "-q"], cwd=repo_dir, check=True)
    (repo_dir / "testfile.txt").write_text("x")
    yield repo_dir, non_repo_dir
    import shutil

    shutil.rmtree(root, ignore_errors=True)


class TestGit:
    def test_detects_git_installation(self):
        assert is_git_installed() is True

    def test_detects_git_repo_when_inside_a_repo(self, temp_dirs):
        repo_dir, _ = temp_dirs
        assert is_inside_git_repo(str(repo_dir)) is True

    def test_detects_not_a_git_repo_outside_a_repo(self, temp_dirs):
        _, non_repo_dir = temp_dirs
        assert is_inside_git_repo(str(non_repo_dir)) is False

    def test_stages_a_file_inside_a_git_repo(self, temp_dirs):
        repo_dir, _ = temp_dirs
        stage_file("testfile.txt", str(repo_dir))
        result = subprocess.run(
            ["git", "diff", "--cached", "--name-only"],
            cwd=repo_dir,
            capture_output=True,
            text=True,
            check=True,
        )
        assert "testfile.txt" in result.stdout.strip()

    def test_throws_not_in_git_repo_error_when_not_inside_a_repo(self, temp_dirs):
        _, non_repo_dir = temp_dirs
        with pytest.raises(NotInGitRepoError):
            stage_file("testfile.txt", str(non_repo_dir))
