import { describe, it, expect } from "vitest";
import { computeDiff } from "../src/diff.js";
import type { EnvVariable } from "../src/types.js";

function var_(name: string): EnvVariable {
  return { name, line: 1 };
}

describe("computeDiff", () => {
  it("returns missing variables", () => {
    const env = [var_("A"), var_("B")];
    const example = [var_("A")];
    const result = computeDiff(env, example);
    expect(result.missing).toEqual(["B"]);
  });

  it("returns empty when all variables present", () => {
    const env = [var_("A"), var_("B")];
    const example = [var_("A"), var_("B")];
    const result = computeDiff(env, example);
    expect(result.missing).toEqual([]);
  });

  it("returns all variables when example is empty", () => {
    const env = [var_("A"), var_("B")];
    const example: EnvVariable[] = [];
    const result = computeDiff(env, example);
    expect(result.missing).toEqual(["A", "B"]);
  });

  it("ignores extra variables in example", () => {
    const env = [var_("A")];
    const example = [var_("A"), var_("B"), var_("C")];
    const result = computeDiff(env, example);
    expect(result.missing).toEqual([]);
  });

  it("returns empty when env is empty", () => {
    const env: EnvVariable[] = [];
    const example = [var_("A")];
    const result = computeDiff(env, example);
    expect(result.missing).toEqual([]);
  });

  it("returns empty when both are empty", () => {
    const result = computeDiff([], []);
    expect(result.missing).toEqual([]);
  });
});
