"""End-to-end tests for Phase 4 flags — mirrors test/phase4-cli.test.ts."""

import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest

from env_sync.utils import remove_variables_from_env_example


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


CLEANUP_FILES = [
    ".env",
    ".env.example",
    ".env.local",
    ".env.local.example",
    ".env.production",
    ".env.production.example",
    ".env-syncignore",
]


@pytest.fixture
def dirs():
    root = Path(tempfile.mkdtemp(prefix="env-sync-p4-"))
    repo = root / "repo"
    non_repo = root / "non-repo"
    repo.mkdir()
    non_repo.mkdir()
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
    subprocess.run(
        ["git", "config", "user.email", "test@example.com"], cwd=repo, check=True
    )
    subprocess.run(["git", "config", "user.name", "test"], cwd=repo, check=True)
    yield repo, non_repo
    shutil.rmtree(root, ignore_errors=True)


@pytest.fixture
def repo_dir(dirs):
    repo, _ = dirs
    return repo


def write(file: str, content: str, base: Path):
    (base / file).write_text(content, encoding="utf-8")


def read(file: str, base: Path) -> str:
    return (base / file).read_text(encoding="utf-8")


def staged_files(repo: Path) -> str:
    result = subprocess.run(
        ["git", "diff", "--cached", "--name-only"],
        cwd=repo,
        capture_output=True,
        text=True,
        check=True,
    )
    return result.stdout.strip()


@pytest.fixture(autouse=True)
def cleanup(repo_dir: Path):
    yield
    subprocess.run(["git", "reset", "-q"], cwd=repo_dir, capture_output=True)
    for f in CLEANUP_FILES:
        (repo_dir / f).unlink(missing_ok=True)


class TestCiMode:
    def test_exits_1_on_forward_drift_without_prompting_and_changes_nothing(
        self, repo_dir: Path
    ):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci"])
        assert result["status"] == 1
        assert "BAZ" in result["stderr"]
        assert "CI check failed" in result["stderr"]
        assert "Add missing variables" not in result["stdout"]
        assert read(".env.example", repo_dir) == "FOO="

    def test_exits_0_when_in_sync(self, repo_dir: Path):
        write(".env", "FOO=bar", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci"])
        assert result["status"] == 0

    def test_works_outside_a_git_repository(self, dirs):
        repo, non_repo = dirs
        write(".env", "FOO=bar\nBAZ=qux", non_repo)
        write(".env.example", "FOO=", non_repo)
        result = run_cli(str(non_repo), "\n", ["--ci"])
        assert result["status"] == 1
        assert "git repository" not in result["stderr"]

    def test_exits_0_when_drift_is_ignored(self, repo_dir: Path):
        write(".env", "FOO=bar\nLOCAL_X=1", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci", "--ignore", "LOCAL_*"])
        assert result["status"] == 0


class TestReverseMode:
    def test_reports_variables_missing_from_env(self, repo_dir: Path):
        write(".env", "FOO=bar", repo_dir)
        write(".env.example", "FOO=\nSTALE=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--reverse", "--dry-run"])
        assert result["status"] == 2
        assert "found in .env.example but missing from .env" in result["stderr"]
        assert "STALE" in result["stderr"]

    def test_exits_1_when_user_declines_removal(self, repo_dir: Path):
        write(".env", "FOO=bar", repo_dir)
        write(".env.example", "FOO=\nSTALE=", repo_dir)
        result = run_cli(str(repo_dir), "n\n", ["--reverse"])
        assert result["status"] == 1
        assert read(".env.example", repo_dir) == "FOO=\nSTALE="

    def test_exits_2_on_confirmation_removes_and_stages(self, repo_dir: Path):
        write(".env", "FOO=bar", repo_dir)
        write(".env.example", "FOO=\nSTALE=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--reverse"])
        assert result["status"] == 2
        assert read(".env.example", repo_dir) == "FOO=\n"
        assert ".env.example" in staged_files(repo_dir)
        assert ".env.example updated and staged" in result["stdout"]

    def test_keeps_comments_and_non_matching_variables(self, repo_dir: Path):
        write(".env", "FOO=bar\nKEEP=whatever", repo_dir)
        write(".env.example", "# lead\nexport FOO=1\n\nSTALE=x\nKEEP=y", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--reverse"])
        assert result["status"] == 2
        assert read(".env.example", repo_dir) == "# lead\nexport FOO=1\n\nKEEP=y\n"

    def test_dry_run_previews_without_modifying(self, repo_dir: Path):
        write(".env", "FOO=bar", repo_dir)
        write(".env.example", "FOO=\nSTALE=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--reverse", "--dry-run"])
        assert result["status"] == 2
        assert "would remove: STALE" in result["stdout"]
        assert read(".env.example", repo_dir) == "FOO=\nSTALE="

    def test_respects_ignore_patterns_in_reverse_mode(self, repo_dir: Path):
        write(".env", "FOO=bar", repo_dir)
        write(".env.example", "FOO=\nSTALE=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--reverse", "--ignore", "STALE"])
        assert result["status"] == 0

    def test_exits_0_when_no_reverse_drift(self, repo_dir: Path):
        write(".env", "FOO=bar\nKEEP=x", repo_dir)
        write(".env.example", "FOO=\nKEEP=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--reverse"])
        assert result["status"] == 0


class TestFilesMode:
    def test_checks_each_listed_file_against_file_example(self, repo_dir: Path):
        write(".env", "FOO=1\nBAR=2", repo_dir)
        write(".env.local", "LOCAL_A=1", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci", "--files", ".env,.env.local"])
        assert result["status"] == 1
        assert "found in .env but missing from .env.example" in result["stderr"]
        assert (
            "found in .env.local but missing from .env.local.example"
            in result["stderr"]
        )

    def test_applies_fixes_to_every_pair_and_stages(self, repo_dir: Path):
        write(".env", "FOO=1\nBAR=2", repo_dir)
        write(".env.local", "LOCAL_A=1", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--files", ".env,.env.local"])
        assert result["status"] == 2
        assert read(".env.example", repo_dir) == "FOO=\nBAR=\n"
        assert read(".env.local.example", repo_dir) == "LOCAL_A=\n"
        assert ".env.local.example" in staged_files(repo_dir)
        assert ".env.example" in staged_files(repo_dir)
        assert "Commit proceeding" in result["stdout"]

    def test_supports_flag_equals_form(self, repo_dir: Path):
        write(".env", "FOO=1", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        write(".env.local", "LOCAL_A=1", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci", "--files=.env,.env.local"])
        assert result["status"] == 1
        assert "LOCAL_A" in result["stderr"]

    def test_skips_listed_files_that_do_not_exist(self, repo_dir: Path):
        write(".env", "FOO=1", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(
            str(repo_dir), "\n", ["--ci", "--files", ".env,.env.local,env.missing"]
        )
        assert result["status"] == 0

    def test_exits_0_when_none_of_listed_files_exist(self, repo_dir: Path):
        result = run_cli(str(repo_dir), "\n", ["--files", ".env.missing,.env.x"])
        assert result["status"] == 0
        assert "nothing to check" in result["stdout"]

    def test_reports_missing_value_for_files(self, repo_dir: Path):
        result = run_cli(str(repo_dir), "\n", ["--files"])
        assert result["status"] == 1
        assert "--files requires a value" in result["stderr"]


class TestIgnoreMode:
    def test_ignores_a_single_named_variable(self, repo_dir: Path):
        write(".env", "FOO=bar\nBAZ=qux", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci", "--ignore", "BAZ"])
        assert result["status"] == 0

    def test_ignores_glob_patterns(self, repo_dir: Path):
        write(".env", "FOO=bar\nLOCAL_ONE=1\nLOCAL_TWO=2", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci", "--ignore", "LOCAL_*"])
        assert result["status"] == 0

    def test_reads_patterns_from_env_syncignore(self, repo_dir: Path):
        write(".env", "FOO=bar\nSECRET_X=a\nPUBLIC=b", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        write(".env-syncignore", "# local-only\nSECRET_X\n", repo_dir)
        result = run_cli(str(repo_dir), "\n")
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert "PUBLIC=" in example
        assert "SECRET_X" not in example

    def test_mix_of_exact_and_glob_patterns(self, repo_dir: Path):
        write(".env", "FOO=1\nLOCKED=2\nLOCAL_DEBUG=3", repo_dir)
        write(".env.example", "FOO=", repo_dir)
        result = run_cli(str(repo_dir), "\n", ["--ci", "--ignore", "LOCKED,LOCAL_*"])
        assert result["status"] == 0

    def test_reports_missing_value_for_ignore(self, repo_dir: Path):
        result = run_cli(str(repo_dir), "\n", ["--ci", "--ignore"])
        assert result["status"] == 1
        assert "--ignore requires a value" in result["stderr"]


class TestHelpText:
    def test_help_lists_the_new_flags(self, repo_dir: Path):
        result = run_cli(str(repo_dir), "", ["--help"])
        assert result["status"] == 0
        for flag in ("--ci", "--reverse", "--files", "--ignore"):
            assert flag in result["stdout"]


class TestRemoveVariablesFromEnvExample:
    def test_removes_matching_line_preserving_others(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_text("A=1\nB=2\nC=3\n", encoding="utf-8")
        assert remove_variables_from_env_example(["B"], target)
        assert target.read_text(encoding="utf-8") == "A=1\nC=3\n"

    def test_returns_false_when_nothing_matches(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_text("A=1\nB=2\n", encoding="utf-8")
        assert not remove_variables_from_env_example(["ZZZ"], target)
        assert target.read_text(encoding="utf-8") == "A=1\nB=2\n"

    def test_returns_false_when_file_does_not_exist(self, tmp_path: Path):
        assert not remove_variables_from_env_example(
            ["A"], tmp_path / "missing.example"
        )

    def test_keeps_comments_and_blank_lines(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_text("# header\n\nA=1\nB=2\n", encoding="utf-8")
        remove_variables_from_env_example(["A"], target)
        assert target.read_text(encoding="utf-8") == "# header\n\nB=2\n"

    def test_matches_export_prefixed_lines(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_text("export A=1\nB=2\n", encoding="utf-8")
        remove_variables_from_env_example(["A"], target)
        assert target.read_text(encoding="utf-8") == "B=2\n"

    def test_preserves_crlf_line_endings(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_bytes(b"A=1\r\nB=2\r\nC=3\r\n")
        remove_variables_from_env_example(["B"], target)
        assert target.read_bytes().decode("utf-8") == "A=1\r\nC=3\r\n"

    def test_never_inspects_values_only_names(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_text("SECRET=sk_live_12345\nPUBLIC=x\n", encoding="utf-8")
        remove_variables_from_env_example(["SECRET"], target)
        content = target.read_text(encoding="utf-8")
        assert "SECRET" not in content
        assert content == "PUBLIC=x\n"

    def test_removing_all_lines_leaves_an_empty_file(self, tmp_path: Path):
        target = tmp_path / ".env.example"
        target.write_text("A=1\nB=2\n", encoding="utf-8")
        remove_variables_from_env_example(["A", "B"], target)
        assert target.read_text(encoding="utf-8") == ""
