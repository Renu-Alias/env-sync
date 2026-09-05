"""End-to-end fix flow tests — mirrors test/fix-flow.test.ts."""

import subprocess
import sys
import tempfile
from pathlib import Path

import pytest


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


def staged_files(repo: Path) -> str:
    result = subprocess.run(
        ["git", "diff", "--cached", "--name-only"],
        cwd=repo,
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.strip()


@pytest.fixture
def repo_dir():
    root = Path(tempfile.mkdtemp(prefix="env-sync-fixflow-"))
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


def read(file: str, base: Path) -> str:
    return (base / file).read_text(encoding="utf-8")


def cleanup(repo: Path):
    subprocess.run(["git", "reset", "-q"], cwd=repo, capture_output=True)
    for f in [".env", ".env.example"]:
        p = repo / f
        if p.exists():
            p.unlink()


class TestInteractiveFixFlow:
    def test_on_confirmation_appends_var_name_only(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert "BAZ=" in example
        assert "BAZ=qux" not in example
        assert "\nBAZ=\n" in example

    def test_appends_name_only_never_secret_value(self, repo_dir: Path):
        write(".env", "SECRET=sk_live_12345\nPUBLIC=x", repo_dir)
        write(".env.example", "PUBLIC=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert "SECRET=" in example
        assert "sk_live_12345" not in example

    def test_appends_with_newline_at_end_of_file(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert example.endswith("\n")
        assert example == "A=\nB=\n"

    def test_handles_file_already_ending_with_newline(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=\n", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert example == "A=\nB=\n"

    def test_handles_file_with_no_trailing_newline(self, repo_dir: Path):
        write(".env", "A=1\nB=2\nC=3", repo_dir)
        write(".env.example", "A=\nB=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert example == "A=\nB=\nC=\n"

    def test_appends_multiple_missing_variables_preserving_order(self, repo_dir: Path):
        write(".env", "X=1\nY=2\nZ=3\nW=4", repo_dir)
        write(".env.example", "X=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        lines = [ln.replace("=", "") for ln in example.split("\n") if ln]
        assert lines == ["X", "Y", "Z", "W"]

    def test_creates_env_example_when_missing(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        assert (repo_dir / ".env.example").exists()
        example = read(".env.example", repo_dir)
        assert "A=" in example
        assert "B=" in example

    def test_runs_git_add_env_example(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        assert ".env.example" in staged_files(repo_dir)

    def test_stages_newly_created_env_example(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        assert ".env.example" in staged_files(repo_dir)

    def test_allows_commit_with_exit_2_after_fix(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2

    def test_allows_commit_with_exit_0_when_no_missing(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=\nB=", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 0

    def test_on_decline_blocks_commit_exit_1(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=", repo_dir)
        result = run_cli(str(repo_dir), "n\n")
        assert result["status"] == 1
        assert read(".env.example", repo_dir) == "A="

    def test_decline_does_not_stage_any_change(self, repo_dir: Path):
        write(".env", "A=1\nB=2", repo_dir)
        write(".env.example", "A=", repo_dir)
        result = run_cli(str(repo_dir), "n\n")
        assert result["status"] == 1
        assert ".env.example" not in staged_files(repo_dir)


class TestAppendVariablesToEnvExample:
    def test_creates_file_when_it_does_not_exist(self, tmp_path: Path):
        from env_sync.utils import append_variables_to_env_example

        target = tmp_path / ".env.example"
        append_variables_to_env_example(["FOO", "BAR"], target)
        assert target.read_text(encoding="utf-8") == "FOO=\nBAR=\n"

    def test_appends_var_name_format_without_values(self, tmp_path: Path):
        from env_sync.utils import append_variables_to_env_example

        target = tmp_path / ".env.example"
        append_variables_to_env_example(["FOO"], target)
        assert target.read_text(encoding="utf-8") == "FOO=\n"

    def test_preserves_existing_content(self, tmp_path: Path):
        from env_sync.utils import append_variables_to_env_example

        target = tmp_path / ".env.example"
        target.write_text("EXISTING=value\n", encoding="utf-8")
        append_variables_to_env_example(["NEW"], target)
        assert target.read_text(encoding="utf-8") == "EXISTING=value\nNEW=\n"

    def test_adds_newline_when_no_trailing_newline(self, tmp_path: Path):
        from env_sync.utils import append_variables_to_env_example

        target = tmp_path / ".env.example"
        target.write_text("EXISTING=value", encoding="utf-8")
        append_variables_to_env_example(["NEW"], target)
        assert target.read_text(encoding="utf-8") == "EXISTING=value\nNEW=\n"

    def test_no_blank_line_when_already_ends_with_newline(self, tmp_path: Path):
        from env_sync.utils import append_variables_to_env_example

        target = tmp_path / ".env.example"
        target.write_text("A=\n", encoding="utf-8")
        append_variables_to_env_example(["B"], target)
        assert target.read_text(encoding="utf-8") == "A=\nB=\n"

    def test_ends_with_trailing_newline(self, tmp_path: Path):
        from env_sync.utils import append_variables_to_env_example

        target = tmp_path / ".env.example"
        append_variables_to_env_example(["A", "B", "C"], target)
        assert target.read_text(encoding="utf-8").endswith("\n")
