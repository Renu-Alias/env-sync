"""Tests for env_sync.prompt — mirrors test/prompt.test.ts."""

from env_sync.prompt import normalize_answer, prompt_confirm


class TestNormalizeAnswer:
    def test_returns_yes_for_empty_input(self):
        assert normalize_answer("") == "yes"

    def test_returns_yes_for_y(self):
        assert normalize_answer("Y") == "yes"

    def test_returns_yes_for_lowercase_y(self):
        assert normalize_answer("y") == "yes"

    def test_returns_yes_for_yes(self):
        assert normalize_answer("yes") == "yes"

    def test_returns_yes_for_whitespace_trimmed_y(self):
        assert normalize_answer("  y  ") == "yes"

    def test_returns_no_for_n(self):
        assert normalize_answer("n") == "no"

    def test_returns_no_for_uppercase_n(self):
        assert normalize_answer("N") == "no"

    def test_returns_no_for_no(self):
        assert normalize_answer("no") == "no"

    def test_returns_no_for_whitespace_trimmed_n(self):
        assert normalize_answer("  n  ") == "no"

    def test_treats_any_other_input_as_yes(self):
        assert normalize_answer("random") == "yes"


class TestPromptConfirm:
    def test_returns_no_on_eof(self, monkeypatch, capsys):
        def raise_eof(_prompt=""):
            raise EOFError

        monkeypatch.setattr("builtins.input", raise_eof)
        assert prompt_confirm("Continue? (Y/n): ") == "no"
        assert "No interactive terminal" in capsys.readouterr().err

    def test_returns_no_on_closed_stream(self, monkeypatch, capsys):
        def raise_os_error(_prompt=""):
            raise OSError("bad file descriptor")

        monkeypatch.setattr("builtins.input", raise_os_error)
        assert prompt_confirm("Continue? (Y/n): ") == "no"
        assert "No interactive terminal" in capsys.readouterr().err
