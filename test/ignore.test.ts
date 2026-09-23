import { describe, it, expect, beforeAll, afterAll } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import {
  parseIgnoreContent,
  loadIgnorePatterns,
  globToRegExp,
  isIgnored,
  filterIgnoredNames,
} from "../src/ignore.js";

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-ignore-"));

beforeAll(() => {
  fs.mkdirSync(tempRoot, { recursive: true });
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("parseIgnoreContent", () => {
  it("returns one pattern per line", () => {
    expect(parseIgnoreContent("FOO\nBAR\n")).toEqual(["FOO", "BAR"]);
  });

  it("skips blank lines", () => {
    expect(parseIgnoreContent("FOO\n\n\nBAR\n")).toEqual(["FOO", "BAR"]);
  });

  it("skips comment lines", () => {
    expect(parseIgnoreContent("# comment\nFOO\n  # indented\nBAR\n")).toEqual([
      "FOO",
      "BAR",
    ]);
  });

  it("trims surrounding whitespace", () => {
    expect(parseIgnoreContent("  FOO  \n\tBAR\t\n")).toEqual(["FOO", "BAR"]);
  });

  it("handles CRLF line endings", () => {
    expect(parseIgnoreContent("FOO\r\nBAR\r\n")).toEqual(["FOO", "BAR"]);
  });

  it("returns empty list for empty content", () => {
    expect(parseIgnoreContent("")).toEqual([]);
    expect(parseIgnoreContent("\n# only comments\n")).toEqual([]);
  });
});

describe("globToRegExp / isIgnored", () => {
  it("matches exact names", () => {
    expect(isIgnored("FOO", ["FOO"])).toBe(true);
    expect(isIgnored("FOO", ["BAR"])).toBe(false);
  });

  it("matches * as a prefix wildcard", () => {
    expect(isIgnored("LOCAL_TOKEN", ["LOCAL_*"])).toBe(true);
    expect(isIgnored("REMOTE_TOKEN", ["LOCAL_*"])).toBe(false);
  });

  it("matches * as a suffix wildcard", () => {
    expect(isIgnored("MY_SECRET", ["*_SECRET"])).toBe(true);
    expect(isIgnored("MY_PUBLIC", ["*_SECRET"])).toBe(false);
  });

  it("matches * in the middle", () => {
    expect(isIgnored("API_V2_KEY", ["API_*_KEY"])).toBe(true);
    expect(isIgnored("API_V2_TOKEN", ["API_*_KEY"])).toBe(false);
  });

  it("matches ? as a single character wildcard", () => {
    expect(isIgnored("FOO1", ["FOO?"])).toBe(true);
    expect(isIgnored("FOO12", ["FOO?"])).toBe(false);
  });

  it("treats regex metacharacters literally", () => {
    expect(isIgnored("FOO.BAR", ["FOO.BAR"])).toBe(true);
    expect(isIgnored("FOOXBAR", ["FOO.BAR"])).toBe(false);
    expect(isIgnored("FOO+BAR", ["FOO+BAR"])).toBe(true);
    expect(isIgnored("FOOABAR", ["FOO+BAR"])).toBe(false);
  });

  it("is case-sensitive", () => {
    expect(isIgnored("foo", ["FOO"])).toBe(false);
  });

  it("anchors patterns to the full name", () => {
    expect(globToRegExp("FOO").test("XFOOX")).toBe(false);
    expect(globToRegExp("*FOO*").test("XFOOX")).toBe(true);
  });
});

describe("filterIgnoredNames", () => {
  it("removes ignored names and preserves order", () => {
    expect(filterIgnoredNames(["A", "B", "C"], ["B"])).toEqual(["A", "C"]);
  });

  it("returns all names when patterns are empty", () => {
    expect(filterIgnoredNames(["A", "B"], [])).toEqual(["A", "B"]);
  });

  it("supports glob patterns", () => {
    expect(
      filterIgnoredNames(["LOCAL_A", "LOCAL_B", "REMOTE"], ["LOCAL_*"]),
    ).toEqual(["REMOTE"]);
  });

  it("returns empty when everything is ignored", () => {
    expect(filterIgnoredNames(["A", "B"], ["*"])).toEqual([]);
  });
});

describe("loadIgnorePatterns", () => {
  it("returns CLI patterns when no ignore file exists", () => {
    const patterns = loadIgnorePatterns(["FOO"], tempRoot);
    expect(patterns).toEqual(["FOO"]);
  });

  it("reads patterns from .env-syncignore", () => {
    fs.writeFileSync(
      path.join(tempRoot, ".env-syncignore"),
      "# team ignores\nFOO\n\nBAR\n",
    );
    expect(loadIgnorePatterns([], tempRoot)).toEqual(["FOO", "BAR"]);
  });

  it("merges file and CLI patterns", () => {
    expect(loadIgnorePatterns(["BAZ"], tempRoot)).toEqual([
      "FOO",
      "BAR",
      "BAZ",
    ]);
  });

  it("de-duplicates overlapping patterns", () => {
    expect(loadIgnorePatterns(["FOO"], tempRoot)).toEqual(["FOO", "BAR"]);
  });

  it("discovers .env-syncignore in ancestor directories", () => {
    const nestedRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "env-sync-nested-"),
    );
    const parentDir = path.join(nestedRoot, "parent");
    const childDir = path.join(parentDir, "nested");
    fs.mkdirSync(childDir, { recursive: true });
    fs.writeFileSync(
      path.join(parentDir, ".env-syncignore"),
      "PARENT_VAR\n",
      "utf-8",
    );
    expect(loadIgnorePatterns([], childDir)).toContain("PARENT_VAR");
    fs.rmSync(nestedRoot, { recursive: true, force: true });
  });

  it("collects nested patterns nearest-first before CLI patterns", () => {
    const nestedRoot = fs.mkdtempSync(
      path.join(os.tmpdir(), "env-sync-nested-"),
    );
    const parentDir = path.join(nestedRoot, "parent");
    const childDir = path.join(parentDir, "nested");
    fs.mkdirSync(childDir, { recursive: true });
    fs.writeFileSync(
      path.join(parentDir, ".env-syncignore"),
      "PARENT_VAR\n",
      "utf-8",
    );
    fs.writeFileSync(
      path.join(childDir, ".env-syncignore"),
      "CHILD_VAR\n",
      "utf-8",
    );
    expect(loadIgnorePatterns(["CLI_VAR"], childDir)).toEqual([
      "CHILD_VAR",
      "PARENT_VAR",
      "CLI_VAR",
    ]);
    fs.rmSync(nestedRoot, { recursive: true, force: true });
  });
});
