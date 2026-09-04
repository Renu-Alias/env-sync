"""Tests for env_sync.parser — mirrors test/parser.test.ts."""

from env_sync.parser import parse_env_content


class TestParseEnvContent:
    def test_parses_simple_variable(self):
        result = parse_env_content("FOO=bar")
        assert result[0].name == "FOO"
        assert result[0].line == 1

    def test_parses_multiple_variables(self):
        result = parse_env_content("FOO=bar\nBAZ=qux")
        assert len(result) == 2
        assert result[0].name == "FOO"
        assert result[1].name == "BAZ"

    def test_ignores_blank_lines(self):
        result = parse_env_content("FOO=bar\n\n\nBAZ=qux")
        assert len(result) == 2

    def test_ignores_comment_lines(self):
        result = parse_env_content("# comment\nFOO=bar\n# another\nBAZ=qux")
        assert len(result) == 2

    def test_handles_export_prefix(self):
        result = parse_env_content("export FOO=bar")
        assert result[0].name == "FOO"
        assert result[0].line == 1

    def test_handles_spaces_around_equals(self):
        result = parse_env_content("FOO = bar")
        assert result[0].name == "FOO"
        assert result[0].line == 1

    def test_skips_malformed_lines_without_equals(self):
        result = parse_env_content("FOO\nBAR=baz")
        assert len(result) == 1
        assert result[0].name == "BAR"

    def test_handles_variables_with_no_value(self):
        result = parse_env_content("FOO=")
        assert result[0].name == "FOO"
        assert result[0].line == 1

    def test_handles_duplicate_keys(self):
        result = parse_env_content("FOO=bar\nFOO=baz")
        assert len(result) == 2

    def test_handles_crlf_line_endings(self):
        result = parse_env_content("FOO=bar\r\nBAZ=qux")
        assert len(result) == 2

    def test_returns_empty_array_for_empty_content(self):
        result = parse_env_content("")
        assert result == []

    def test_returns_empty_array_for_comment_only_content(self):
        result = parse_env_content("# just a comment")
        assert result == []
