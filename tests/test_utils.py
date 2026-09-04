"""Tests for env_sync.utils — mirrors appendVariablesToEnvExample unit tests."""

from pathlib import Path

from env_sync.utils import append_variables_to_env_example


class TestAppendVariablesToEnvExample:
    def test_creates_the_file_when_it_does_not_exist(self, tmp_path: Path):
        target = tmp_path / "unit-example-created"
        append_variables_to_env_example(["FOO", "BAR"], target)
        assert target.read_text(encoding="utf-8") == "FOO=\nBAR=\n"

    def test_appends_var_name_format_without_values(self, tmp_path: Path):
        target = tmp_path / "unit-example-format"
        append_variables_to_env_example(["FOO"], target)
        assert target.read_text(encoding="utf-8") == "FOO=\n"

    def test_preserves_existing_content_and_appends_with_newline(self, tmp_path: Path):
        target = tmp_path / "unit-example-append"
        target.write_text("EXISTING=value\n", encoding="utf-8")
        append_variables_to_env_example(["NEW"], target)
        assert target.read_text(encoding="utf-8") == "EXISTING=value\nNEW=\n"

    def test_adds_newline_before_appending_when_no_trailing_newline(
        self, tmp_path: Path
    ):
        target = tmp_path / "unit-example-nonewline"
        target.write_text("EXISTING=value", encoding="utf-8")
        append_variables_to_env_example(["NEW"], target)
        assert target.read_text(encoding="utf-8") == "EXISTING=value\nNEW=\n"

    def test_does_not_add_blank_line_when_file_already_ends_with_newline(
        self, tmp_path: Path
    ):
        target = tmp_path / "unit-example-newline"
        target.write_text("A=\n", encoding="utf-8")
        append_variables_to_env_example(["B"], target)
        assert target.read_text(encoding="utf-8") == "A=\nB=\n"

    def test_ends_appended_content_with_trailing_newline(self, tmp_path: Path):
        target = tmp_path / "unit-example-trailing"
        append_variables_to_env_example(["A", "B", "C"], target)
        assert target.read_text(encoding="utf-8").endswith("\n")
