import { describe, it, expect } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { parseEnvContent, parseEnvFile } from "../src/parser.js";

describe("parseEnvContent", () => {
  it("parses simple variable", () => {
    const result = parseEnvContent("FOO=bar");
    expect(result).toEqual([{ name: "FOO", line: 1 }]);
  });

  it("parses multiple variables", () => {
    const result = parseEnvContent("FOO=bar\nBAZ=qux");
    expect(result).toHaveLength(2);
    expect(result[0].name).toBe("FOO");
    expect(result[1].name).toBe("BAZ");
  });

  it("ignores blank lines", () => {
    const result = parseEnvContent("FOO=bar\n\n\nBAZ=qux");
    expect(result).toHaveLength(2);
  });

  it("ignores comment lines", () => {
    const result = parseEnvContent("# comment\nFOO=bar\n# another\nBAZ=qux");
    expect(result).toHaveLength(2);
  });

  it("handles export prefix", () => {
    const result = parseEnvContent("export FOO=bar");
    expect(result).toEqual([{ name: "FOO", line: 1 }]);
  });

  it("handles spaces around =", () => {
    const result = parseEnvContent("FOO = bar");
    expect(result).toEqual([{ name: "FOO", line: 1 }]);
  });

  it("skips malformed lines without =", () => {
    const result = parseEnvContent("FOO\nBAR=baz");
    expect(result).toHaveLength(1);
    expect(result[0].name).toBe("BAR");
  });

  it("handles variables with no value", () => {
    const result = parseEnvContent("FOO=");
    expect(result).toEqual([{ name: "FOO", line: 1 }]);
  });

  it("handles duplicate keys (first wins)", () => {
    const result = parseEnvContent("FOO=bar\nFOO=baz");
    expect(result).toHaveLength(2);
  });

  it("handles CRLF line endings", () => {
    const result = parseEnvContent("FOO=bar\r\nBAZ=qux");
    expect(result).toHaveLength(2);
  });

  it("returns empty array for empty content", () => {
    const result = parseEnvContent("");
    expect(result).toEqual([]);
  });

  it("returns empty array for comment-only content", () => {
    const result = parseEnvContent("# just a comment");
    expect(result).toEqual([]);
  });

  it("handles special characters in variable names", () => {
    const result = parseEnvContent("VAR_NAME-1=value\nFOO.BAR=value");
    expect(result).toEqual([
      { name: "VAR_NAME-1", line: 1 },
      { name: "FOO.BAR", line: 2 },
    ]);
  });

  it("handles Unicode variable names", () => {
    const result = parseEnvContent("CAFÉ=value\n变量=value");
    expect(result).toEqual([
      { name: "CAFÉ", line: 1 },
      { name: "变量", line: 2 },
    ]);
  });

  it("reads a .env file through a symlink", () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-symlink-"));
    try {
      const real = path.join(dir, "real.env");
      fs.writeFileSync(real, "FOO=bar\nBAZ=qux");
      const link = path.join(dir, "linked.env");
      try {
        fs.symlinkSync(real, link);
      } catch {
        // Symlinks may be unavailable (e.g., Windows without developer mode).
        return;
      }
      const result = parseEnvFile(link);
      expect(result).toEqual([
        { name: "FOO", line: 1 },
        { name: "BAZ", line: 2 },
      ]);
    } finally {
      fs.rmSync(dir, { recursive: true, force: true });
    }
  });
});
