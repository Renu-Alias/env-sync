"""Tests for env_sync.cli — mirrors test/cli.test.ts."""

import subprocess
import sys
import tempfile
from pathlib import Path

import pytest

CLI_MODULE = "-m", "env_sync.cli"


def run_cli(cwd: str, input_text: str, args: list[str] | None = None):
    cmd = [sys.executable, "-m", "env_sync.cli"]
    if args:
        cmd.extend(args)
    result = subprocess.run(
        cmd,
        cwd=cwd,
        input=input_text,
        capture_output=True,
        text=True,
        encoding="utf-8",
        errors="replace",
    )
    return {
        "status": result.returncode,
        "stdout": result.stdout,
        "stderr": result.stderr,
    }


@pytest.fixture
def repo_dir():
    root = Path(tempfile.mkdtemp(prefix="env-sync-cli-"))
    repo = root / "repo"
    repo.mkdir()
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
    subprocess.run(
        ["git", "config", "user.email", "test@example.com"], cwd=repo, check=True
    )
    subprocess.run(["git", "config", "user.name", "test"], cwd=repo, check=True)
    yield repo
    import shutil

    shutil.rmtree(root, ignore_errors=True)


def write(file: str, content: str, base: Path):
    (base / file).write_text(content, encoding="utf-8")


class TestCli:
    def test_exits_0_when_no_missing_variables(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=\nBAZ=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 0

    def test_exits_1_when_user_declines_fix(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "n\n")
        assert result["status"] == 1

    def test_exits_2_when_fix_is_applied(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = (repo_dir / ".env.example").read_text(encoding="utf-8")
        assert "BAZ=" in example

    def test_exits_0_when_env_does_not_exist(self, repo_dir: Path):
        (repo_dir / ".env").unlink(missing_ok=True)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 0

    def test_help_prints_usage_and_exits_0(self, repo_dir: Path):
        result = run_cli(str(repo_dir), "", ["--help"])
        assert result["status"] == 0
        assert "Usage: env-sync" in result["stdout"]

    def test_version_prints_version_and_exits_0(self, repo_dir: Path):
        result = run_cli(str(repo_dir), "", ["--version"])
        assert result["status"] == 0
        assert len(result["stdout"].strip()) > 0

    def test_dry_run_previews_without_applying(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--dry-run"])
        assert result["status"] == 2
        assert "Dry run" in result["stdout"]
        example = (repo_dir / ".env.example").read_text(encoding="utf-8")
        assert "BAZ=" not in example

    def test_yes_applies_fix_without_prompting(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "", ["--yes"])
        assert result["status"] == 2
        example = (repo_dir / ".env.example").read_text(encoding="utf-8")
        assert "BAZ=" in example

    def test_declines_cleanly_when_stdin_is_closed(self, repo_dir: Path):
        write(".env", "FOO=bar\nEOFVAR=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "")
        assert result["status"] == 1
        assert "Traceback" not in result["stderr"]
        assert "No interactive terminal" in result["stderr"]
        example = (repo_dir / ".env.example").read_text(encoding="utf-8")
        assert "EOFVAR=" not in example

    def test_exits_with_git_error_when_not_in_a_git_repo(self, repo_dir: Path):
        non_repo = repo_dir.parent
        result = run_cli(str(non_repo), "\n")
        assert result["status"] == 3
        assert "git repository" in result["stderr"]
