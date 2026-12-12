"""Tests for env_sync.config — mirrors test/config.test.ts."""

from __future__ import annotations

import json
import shutil
import subprocess
import sys
import tempfile
from pathlib import Path

import pytest

from env_sync.config import load_config, parse_config_content
from env_sync.errors import ConfigError


class TestParseConfigContent:
    def test_parses_files_and_ignore_trimming_and_deduping(self):
        config = parse_config_content(
            json.dumps(
                {
                    "files": [" .env ", ".env.local", ".env"],
                    "ignore": [" LOCAL_* ", "LOCAL_*", "TEMP_?"],
                }
            ),
            "config.json",
        )
        assert config.files == [".env", ".env.local"]
        assert config.ignore == ["LOCAL_*", "TEMP_?"]
        assert config.config_path == "config.json"

    def test_accepts_empty_object_as_zero_config(self):
        config = parse_config_content("{}", "config.json")
        assert config.files == []
        assert config.ignore == []

    def test_rejects_invalid_json(self):
        with pytest.raises(ConfigError, match="Invalid env-sync config"):
            parse_config_content("{ nope", "config.json")

    def test_rejects_non_object_roots(self):
        for content in ["[]", "null", '"text"', "42"]:
            with pytest.raises(ConfigError):
                parse_config_content(content, "config.json")

    def test_rejects_unknown_options(self):
        with pytest.raises(ConfigError, match='unknown option "file"'):
            parse_config_content(json.dumps({"file": [".env"]}), "config.json")

    def test_rejects_non_array_files_and_ignore(self):
        with pytest.raises(ConfigError, match='"files" must be an array'):
            parse_config_content(json.dumps({"files": ".env"}), "config.json")
        with pytest.raises(ConfigError, match='"ignore" must be an array'):
            parse_config_content(json.dumps({"ignore": "FOO"}), "config.json")

    def test_rejects_empty_or_non_string_entries(self):
        with pytest.raises(ConfigError, match="non-empty strings"):
            parse_config_content(json.dumps({"files": ["  "]}), "config.json")
        with pytest.raises(ConfigError, match="non-empty strings"):
            parse_config_content(json.dumps({"ignore": [1]}), "config.json")


def write_config(directory: Path, content: str) -> Path:
    directory.mkdir(parents=True, exist_ok=True)
    path = directory / "env-sync.config.json"
    path.write_text(content, encoding="utf-8")
    return path


class TestLoadConfig:
    def test_returns_none_when_no_config_exists(self, tmp_path: Path):
        directory = tmp_path / "none"
        directory.mkdir()
        assert load_config(directory) is None

    def test_loads_config_from_current_directory(self, tmp_path: Path):
        write_config(tmp_path, json.dumps({"ignore": ["LOCAL_*"]}))
        config = load_config(tmp_path)
        assert config is not None
        assert config.ignore == ["LOCAL_*"]

    def test_discovers_config_from_nested_directories(self, tmp_path: Path):
        write_config(tmp_path, json.dumps({"files": [".env.custom"]}))
        child = tmp_path / "packages" / "app"
        child.mkdir(parents=True)
        config = load_config(child)
        assert config is not None
        assert config.files == [".env.custom"]

    def test_uses_nearest_config_file(self, tmp_path: Path):
        write_config(tmp_path, json.dumps({"ignore": ["ROOT_*"]}))
        child = tmp_path / "child"
        write_config(child, json.dumps({"ignore": ["CHILD_*"]}))
        config = load_config(child)
        assert config is not None
        assert config.ignore == ["CHILD_*"]

    def test_surfaces_invalid_configs(self, tmp_path: Path):
        write_config(tmp_path, "{ broken")
        with pytest.raises(ConfigError):
            load_config(tmp_path)


def run_cli(cwd: Path, input_text: str, args: list[str] | None = None):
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
    root = Path(tempfile.mkdtemp(prefix="env-sync-config-cli-"))
    repo = root / "repo"
    repo.mkdir()
    subprocess.run(["git", "init", "-q"], cwd=repo, check=True)
    subprocess.run(
        ["git", "config", "user.email", "test@example.com"], cwd=repo, check=True
    )
    subprocess.run(["git", "config", "user.name", "test"], cwd=repo, check=True)
    yield repo
    shutil.rmtree(root, ignore_errors=True)


def write(file: str, content: str, base: Path):
    (base / file).write_text(content, encoding="utf-8")


def read(file: str, base: Path) -> str:
    return (base / file).read_text(encoding="utf-8")


class TestConfigCli:
    def test_uses_files_from_config_when_files_flag_absent(self, repo_dir: Path):
        write(
            "env-sync.config.json",
            json.dumps({"files": [".env.custom"]}),
            repo_dir,
        )
        write(".env.custom", "FOO=1\nBAR=2\n", repo_dir)
        write(".env.custom.example", "FOO=\n", repo_dir)

        result = run_cli(repo_dir, "", ["--yes"])
        assert result["status"] == 2
        assert "BAR=" in read(".env.custom.example", repo_dir)

    def test_files_flag_overrides_config_files(self, repo_dir: Path):
        write(
            "env-sync.config.json",
            json.dumps({"files": [".env.other"]}),
            repo_dir,
        )
        write(".env", "FOO=1\nBAR=2\n", repo_dir)
        write(".env.example", "FOO=\n", repo_dir)
        write(".env.other", "FOO=1\nOTHER=2\n", repo_dir)
        write(".env.other.example", "FOO=\n", repo_dir)

        result = run_cli(repo_dir, "", ["--files", ".env", "--yes"])
        assert result["status"] == 2
        assert "BAR=" in read(".env.example", repo_dir)
        assert "OTHER=" not in read(".env.other.example", repo_dir)

    def test_merges_config_ignore_with_ignore_file_and_cli(self, repo_dir: Path):
        write(
            "env-sync.config.json",
            json.dumps({"ignore": ["CONFIG_*"]}),
            repo_dir,
        )
        write(".env-syncignore", "FILE_*\n", repo_dir)
        write(
            ".env",
            "FOO=1\nCONFIG_LOCAL=2\nFILE_LOCAL=3\nCLI_LOCAL=4\nBAR=5\n",
            repo_dir,
        )
        write(".env.example", "FOO=\n", repo_dir)

        result = run_cli(repo_dir, "", ["--ignore", "CLI_*", "--yes"])
        assert result["status"] == 2
        example = read(".env.example", repo_dir)
        assert "BAR=" in example
        assert "CONFIG_LOCAL=" not in example
        assert "FILE_LOCAL=" not in example
        assert "CLI_LOCAL=" not in example

    def test_preserves_zero_config_behavior_with_empty_config(self, repo_dir: Path):
        write("env-sync.config.json", "{}", repo_dir)
        write(".env", "FOO=1\nBAR=2\n", repo_dir)
        write(".env.example", "FOO=\n", repo_dir)

        result = run_cli(repo_dir, "", ["--yes"])
        assert result["status"] == 2
        assert "BAR=" in read(".env.example", repo_dir)

    def test_exits_4_on_invalid_json_and_leaves_files_untouched(self, repo_dir: Path):
        write("env-sync.config.json", "{ broken", repo_dir)
        write(".env", "FOO=1\nBAR=2\n", repo_dir)
        write(".env.example", "FOO=\n", repo_dir)

        result = run_cli(repo_dir, "", ["--yes"])
        assert result["status"] == 4
        assert "Invalid env-sync config" in result["stderr"]
        assert read(".env.example", repo_dir) == "FOO=\n"

    def test_exits_4_on_unknown_config_options(self, repo_dir: Path):
        write(
            "env-sync.config.json",
            json.dumps({"file": [".env"]}),
            repo_dir,
        )
        write(".env", "FOO=1\nBAR=2\n", repo_dir)
        write(".env.example", "FOO=\n", repo_dir)

        result = run_cli(repo_dir, "", ["--yes"])
        assert result["status"] == 4
        assert 'unknown option "file"' in result["stderr"]
