"""Tests for env_sync.ignore — mirrors test/ignore.test.ts."""

from env_sync.ignore import (
    filter_ignored_names,
    glob_to_regex,
    is_ignored,
    load_ignore_patterns,
    parse_ignore_content,
)


class TestParseIgnoreContent:
    def test_returns_one_pattern_per_line(self):
        assert parse_ignore_content("FOO\nBAR\n") == ["FOO", "BAR"]

    def test_skips_blank_lines(self):
        assert parse_ignore_content("FOO\n\n\nBAR\n") == ["FOO", "BAR"]

    def test_skips_comment_lines(self):
        content = "# comment\nFOO\n  # indented\nBAR\n"
        assert parse_ignore_content(content) == ["FOO", "BAR"]

    def test_trims_surrounding_whitespace(self):
        assert parse_ignore_content("  FOO  \n\tBAR\t\n") == ["FOO", "BAR"]

    def test_handles_crlf_line_endings(self):
        assert parse_ignore_content("FOO\r\nBAR\r\n") == ["FOO", "BAR"]

    def test_returns_empty_for_empty_content(self):
        assert parse_ignore_content("") == []
        assert parse_ignore_content("\n# only comments\n") == []


class TestGlobToRegexIsIgnored:
    def test_matches_exact_names(self):
        assert is_ignored("FOO", ["FOO"])
        assert not is_ignored("FOO", ["BAR"])

    def test_matches_prefix_wildcard(self):
        assert is_ignored("LOCAL_TOKEN", ["LOCAL_*"])
        assert not is_ignored("REMOTE_TOKEN", ["LOCAL_*"])

    def test_matches_suffix_wildcard(self):
        assert is_ignored("MY_SECRET", ["*_SECRET"])
        assert not is_ignored("MY_PUBLIC", ["*_SECRET"])

    def test_matches_middle_wildcard(self):
        assert is_ignored("API_V2_KEY", ["API_*_KEY"])
        assert not is_ignored("API_V2_TOKEN", ["API_*_KEY"])

    def test_matches_single_char_wildcard(self):
        assert is_ignored("FOO1", ["FOO?"])
        assert not is_ignored("FOO12", ["FOO?"])

    def test_treats_regex_metacharacters_literally(self):
        assert is_ignored("FOO.BAR", ["FOO.BAR"])
        assert not is_ignored("FOOXBAR", ["FOO.BAR"])
        assert is_ignored("FOO+BAR", ["FOO+BAR"])
        assert not is_ignored("FOOABAR", ["FOO+BAR"])

    def test_is_case_sensitive(self):
        assert not is_ignored("foo", ["FOO"])

    def test_patterns_are_anchored(self):
        assert not glob_to_regex("FOO").match("XFOOX")
        assert glob_to_regex("*FOO*").match("XFOOX")


class TestFilterIgnoredNames:
    def test_removes_ignored_names_preserving_order(self):
        assert filter_ignored_names(["A", "B", "C"], ["B"]) == ["A", "C"]

    def test_returns_all_when_patterns_empty(self):
        assert filter_ignored_names(["A", "B"], []) == ["A", "B"]

    def test_supports_glob_patterns(self):
        result = filter_ignored_names(["LOCAL_A", "LOCAL_B", "REMOTE"], ["LOCAL_*"])
        assert result == ["REMOTE"]

    def test_returns_empty_when_everything_ignored(self):
        assert filter_ignored_names(["A", "B"], ["*"]) == []


class TestLoadIgnorePatterns:
    def test_returns_cli_patterns_when_no_ignore_file(self, tmp_path):
        assert load_ignore_patterns(["FOO"], tmp_path) == ["FOO"]

    def test_reads_patterns_from_env_syncignore(self, tmp_path):
        (tmp_path / ".env-syncignore").write_text(
            "# team ignores\nFOO\n\nBAR\n", encoding="utf-8"
        )
        assert load_ignore_patterns([], tmp_path) == ["FOO", "BAR"]

    def test_merges_file_and_cli_patterns(self, tmp_path):
        (tmp_path / ".env-syncignore").write_text("FOO\n", encoding="utf-8")
        assert load_ignore_patterns(["BAZ"], tmp_path) == ["FOO", "BAZ"]

    def test_de_duplicates_overlapping_patterns(self, tmp_path):
        (tmp_path / ".env-syncignore").write_text("FOO\nBAR\n", encoding="utf-8")
        assert load_ignore_patterns(["FOO"], tmp_path) == ["FOO", "BAR"]

    def test_patterns_across_lines_and_cli_are_combined(self, tmp_path):
        (tmp_path / ".env-syncignore").write_text("BAR\n", encoding="utf-8")
        assert load_ignore_patterns(["FOO", "FOO"], tmp_path) == ["BAR", "FOO"]

    def test_discovers_env_syncignore_in_ancestor_directories(self, tmp_path):
        parent = tmp_path / "parent"
        child = parent / "nested"
        child.mkdir(parents=True)
        (parent / ".env-syncignore").write_text("PARENT_VAR\n", encoding="utf-8")
        assert "PARENT_VAR" in load_ignore_patterns([], child)

    def test_collects_nested_patterns_nearest_first_before_cli(self, tmp_path):
        parent = tmp_path / "parent"
        child = parent / "nested"
        child.mkdir(parents=True)
        (parent / ".env-syncignore").write_text("PARENT_VAR\n", encoding="utf-8")
        (child / ".env-syncignore").write_text("CHILD_VAR\n", encoding="utf-8")
        assert load_ignore_patterns(["CLI_VAR"], child) == [
            "CHILD_VAR",
            "PARENT_VAR",
            "CLI_VAR",
        ]
