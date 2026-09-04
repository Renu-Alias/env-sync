"""Tests for env_sync.diff — mirrors test/diff.test.ts."""

from env_sync.diff import compute_diff
from env_sync.parser import EnvVariable


def var_(name: str) -> EnvVariable:
    return EnvVariable(name=name, line=1)


class TestComputeDiff:
    def test_returns_missing_variables(self):
        env = [var_("A"), var_("B")]
        example = [var_("A")]
        result = compute_diff(env, example)
        assert result.missing == ["B"]

    def test_returns_empty_when_all_variables_present(self):
        env = [var_("A"), var_("B")]
        example = [var_("A"), var_("B")]
        result = compute_diff(env, example)
        assert result.missing == []

    def test_returns_all_variables_when_example_is_empty(self):
        env = [var_("A"), var_("B")]
        example: list[EnvVariable] = []
        result = compute_diff(env, example)
        assert result.missing == ["A", "B"]

    def test_ignores_extra_variables_in_example(self):
        env = [var_("A")]
        example = [var_("A"), var_("B"), var_("C")]
        result = compute_diff(env, example)
        assert result.missing == []

    def test_returns_empty_when_env_is_empty(self):
        env: list[EnvVariable] = []
        example = [var_("A")]
        result = compute_diff(env, example)
        assert result.missing == []

    def test_returns_empty_when_both_are_empty(self):
        result = compute_diff([], [])
        assert result.missing == []
