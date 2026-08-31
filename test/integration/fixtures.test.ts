import { describe, it, expect } from "vitest";
import * as path from "node:path";
import { parseEnvFile } from "../../src/parser.js";
import { computeDiff } from "../../src/diff.js";

const fixturesDir = path.resolve("fixtures");

function load(name: string) {
  const env = parseEnvFile(path.join(fixturesDir, name, ".env"));
  const example = parseEnvFile(path.join(fixturesDir, name, ".env.example"));
  return { env, example };
}

describe("integration: fixtures", () => {
  it("valid pair has no missing variables", () => {
    const { env, example } = load("valid");
    expect(computeDiff(env, example).missing).toEqual([]);
  });

  it("missing pair reports all missing variables", () => {
    const { env, example } = load("missing");
    expect(computeDiff(env, example).missing).toEqual(["STRIPE_SECRET_KEY"]);
  });

  it("empty .env has no missing variables", () => {
    const { env, example } = load("empty");
    expect(env).toEqual([]);
    expect(computeDiff(env, example).missing).toEqual([]);
  });

  it("malformed lines are skipped without crashing", () => {
    const { env } = load("malformed");
    const names = env.map((v) => v.name);
    expect(names).toEqual(["FOO", "BAZ", "QUUX"]);
  });

  it("edge-cases exports, inline comments and empty values are parsed", () => {
    const { env } = load("edge-cases");
    const names = env.map((v) => v.name);
    expect(names).toContain("DATABASE_URL");
    expect(names).toContain("API_KEY");
    expect(names).toContain("PORT");
    expect(names).toContain("EMPTY_VAR");
  });
});
