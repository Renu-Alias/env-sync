"""Regression tests — mirrors test/regressions.test.ts."""

import os
import shutil
import subprocess
import sys
from pathlib import Path

import pytest

from env_sync.diff import compute_diff
from env_sync.git import stage_file
from env_sync.parser import parse_env_content

ROOT = Path(__file__).resolve().parent.parent
PYTHON_CLI = [sys.executable, "-m", "env_sync.cli"]


def names(content: str) -> list[str]:
    return [v.name for v in parse_env_content(content)]


def git(repo: Path, *args: str) -> str:
    return subprocess.run(
        ["git", *args],
        cwd=repo,
        capture_output=True,
        text=True,
        encoding="utf-8",
        check=True,
    ).stdout.strip()


def run_cli(cwd: Path, *args: str) -> subprocess.CompletedProcess[str]:
    return subprocess.run(
        [*PYTHON_CLI, *args],
        cwd=cwd,
        input="",
        capture_output=True,
        text=True,
        encoding="utf-8",
    )


def install_hook(repo: Path, command: list[str]) -> None:
    (repo / ".gitignore").write_bytes(b".env\n")
    (repo / ".env").write_bytes(b"A=1\nB=2\n")
    (repo / ".env.example").write_bytes(b"A=\n")
    git(repo, "add", ".")
    hook = repo / ".git" / "hooks" / "pre-commit"
    hook.parent.mkdir(exist_ok=True)
    line = " ".join(f'"{Path(c).as_posix() if os.sep in c else c}"' for c in command)
    hook.write_bytes(f"#!/bin/sh\n{line}\n".encode())
    hook.chmod(0o755)


@pytest.fixture
def repo(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setenv("PYTHONPATH", str(ROOT))
    git(tmp_path, "init", "-q")
    git(tmp_path, "config", "user.email", "test@example.com")
    git(tmp_path, "config", "user.name", "test")
    git(tmp_path, "config", "core.autocrlf", "false")
    git(tmp_path, "config", "core.hooksPath", ".git/hooks")
    return tmp_path


class TestMultiLineValues:
    @pytest.mark.parametrize("q", ['"', "'", "`"])
    def test_skips_continuation_lines(self, q: str):
        pem = f"KEY={q}-----BEGIN KEY-----\nc2VjcmV0==\n-----END KEY-----{q}\nB=1"
        assert names(pem) == ["KEY", "B"]
        assert names(f"A={q}x\ny=z{q} # note\nB=1") == ["A", "B"]

    def test_skips_unquoted_and_unterminated_pem_blocks(self):
        pem = "K=-----BEGIN KEY-----\nc2Vj==\n-----END KEY-----\nB=1"
        assert names(pem) == ["K", "B"]
        assert names('K="-----BEGIN KEY-----\nc2Vj==') == ["K"]

    def test_unterminated_quote_is_single_line(self):
        assert names("A='it\nB='x'\nC=1") == ["A", "B", "C"]
        assert names('A="C:\\dir\\"\nB="x"\nC=""') == ["A", "B", "C"]

    def test_never_writes_value_content_to_the_template(self, repo: Path):
        (repo / ".env").write_bytes(
            b'KEY="-----BEGIN KEY-----\nc2VjcmV0==\n-----END KEY-----"\n'
        )
        assert run_cli(repo, "--yes").returncode == 0
        assert (repo / ".env.example").read_bytes() == b"KEY=\n"

    def test_reverse_removes_the_whole_value(self, repo: Path):
        (repo / ".env").write_bytes(b"B=1\n")
        (repo / ".env.example").write_bytes(b'A="one\ntwo=2"\nB=\n')
        assert run_cli(repo, "--reverse", "--yes").returncode == 0
        assert (repo / ".env.example").read_bytes() == b"B=\n"


class TestGitHook:
    def test_commit_goes_through_with_the_fixed_template(self, repo: Path):
        install_hook(repo, [*PYTHON_CLI, "--yes"])
        git(repo, "commit", "-q", "-m", "test")
        assert git(repo, "show", "HEAD:.env.example") == "A=\nB="

    def test_does_not_expand_shell_syntax(self, repo: Path):
        file = "$(touch PWNED).example"
        (repo / file).write_bytes(b"A=\n")
        stage_file(file, str(repo))
        assert git(repo, "diff", "--cached", "--name-only") == file
        assert not (repo / "PWNED").exists()

    @pytest.mark.skipif(sys.platform == "win32", reason="requires a POSIX pty")
    @pytest.mark.parametrize("implementation", ["python", "node"])
    @pytest.mark.parametrize(("answer", "committed"), [("y", True), ("n", False)])
    def test_prompt_is_answered_from_the_terminal(
        self,
        repo: Path,
        monkeypatch: pytest.MonkeyPatch,
        implementation: str,
        answer: str,
        committed: bool,
    ):
        import pty

        command = PYTHON_CLI
        if implementation == "node":
            node = shutil.which("node")
            if not node or not (ROOT / "dist" / "cli.js").exists():
                pytest.skip("the Node.js CLI is not built")
            command = [node, str(ROOT / "bin" / "env-sync")]
        install_hook(repo, command)
        monkeypatch.delenv("CI", raising=False)

        pid, fd = pty.fork()
        if pid == 0:
            try:
                os.chdir(repo)
                os.execvp("git", ["git", "commit", "-q", "-m", "test"])
            finally:
                os._exit(127)
        output = b""
        answered = False
        while True:
            try:
                chunk = os.read(fd, 1024)
            except OSError:  # Linux reports EIO once the child has exited
                break
            if not chunk:
                break
            output += chunk
            if not answered and b"(Y/n)" in output:
                os.write(fd, f"{answer}\n".encode())
                answered = True
        os.close(fd)
        _, status = os.waitpid(pid, 0)
        assert answered, output
        assert (os.waitstatus_to_exitcode(status) == 0) is committed, output


class TestFiles:
    def test_ignores_a_utf8_bom(self, repo: Path):
        (repo / ".env").write_bytes(b"\xef\xbb\xbfA=1\n")
        (repo / ".env.example").write_bytes(b"A=\n")
        assert run_cli(repo).returncode == 0

    @pytest.mark.parametrize("eol", [b"\n", b"\r\n"])
    def test_follows_the_template_line_endings(self, repo: Path, eol: bytes):
        (repo / ".env").write_bytes(b"A=1\nB=1\n")
        (repo / ".env.example").write_bytes(b"A=" + eol)
        run_cli(repo, "--yes")
        assert (repo / ".env.example").read_bytes() == b"A=" + eol + b"B=" + eol

    def test_handles_and_preserves_non_utf8_bytes(self, repo: Path):
        template = repo / ".env.example"
        (repo / ".env").write_bytes(b"B=caf\xe9\nC=1\n")
        template.write_bytes(b"# caf\xe9\nA=\nB=\n")
        assert run_cli(repo, "--yes").returncode == 0
        assert template.read_bytes() == b"# caf\xe9\nA=\nB=\nC=\n"
        assert run_cli(repo, "--reverse", "--yes").returncode == 0
        assert template.read_bytes() == b"# caf\xe9\nB=\nC=\n"

    def test_stages_a_template_outside_the_current_directory(self, repo: Path):
        (repo / "sub").mkdir()
        (repo / ".env").write_bytes(b"A=1\n")
        result = run_cli(repo / "sub", "--files", "../.env", "--yes")
        assert result.returncode == 0, result.stderr
        assert git(repo, "diff", "--cached", "--name-only") == ".env.example"


def test_dry_run_previews_without_asking(repo: Path):
    (repo / ".env").write_bytes(b"A=1\n")
    result = run_cli(repo, "--dry-run")
    assert result.returncode == 2
    assert "would add: A" in result.stdout
    assert "(Y/n)" not in result.stdout + result.stderr
    assert not (repo / ".env.example").exists()


def test_reports_a_repeatedly_defined_name_once():
    variables = parse_env_content("A=1\nA=2")
    assert compute_diff(variables, []).missing == ["A"]
    assert compute_diff([], variables).extra == ["A"]
