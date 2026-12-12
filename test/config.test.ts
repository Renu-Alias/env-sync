import { describe, it, expect, beforeAll, afterAll } from "vitest";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { parseConfigContent, loadConfig } from "../src/config.js";
import { ConfigError } from "../src/errors.js";

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-config-"));

function writeConfig(dir: string, content: string): string {
  fs.mkdirSync(dir, { recursive: true });
  const configPath = path.join(dir, "env-sync.config.json");
  fs.writeFileSync(configPath, content);
  return configPath;
}

beforeAll(() => {
  fs.mkdirSync(tempRoot, { recursive: true });
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("parseConfigContent", () => {
  it("parses files and ignore, trimming and de-duplicating", () => {
    const config = parseConfigContent(
      JSON.stringify({
        files: [" .env ", ".env.local", ".env"],
        ignore: [" LOCAL_* ", "LOCAL_*", "TEMP_?"],
      }),
      "config.json",
    );
    expect(config.files).toEqual([".env", ".env.local"]);
    expect(config.ignore).toEqual(["LOCAL_*", "TEMP_?"]);
    expect(config.configPath).toBe("config.json");
  });

  it("accepts an empty object as zero-config", () => {
    const config = parseConfigContent("{}", "config.json");
    expect(config.files).toEqual([]);
    expect(config.ignore).toEqual([]);
  });

  it("rejects invalid JSON", () => {
    expect(() => parseConfigContent("{ nope", "config.json")).toThrow(
      ConfigError,
    );
    expect(() => parseConfigContent("{ nope", "config.json")).toThrow(
      /Invalid env-sync config/,
    );
  });

  it("rejects non-object roots", () => {
    for (const content of ["[]", "null", '"text"', "42"]) {
      expect(() => parseConfigContent(content, "config.json")).toThrow(
        ConfigError,
      );
    }
  });

  it("rejects unknown options", () => {
    expect(() =>
      parseConfigContent(JSON.stringify({ file: [".env"] }), "config.json"),
    ).toThrow(/unknown option "file"/);
  });

  it("rejects non-array files and ignore values", () => {
    expect(() =>
      parseConfigContent(JSON.stringify({ files: ".env" }), "config.json"),
    ).toThrow(/"files" must be an array/);
    expect(() =>
      parseConfigContent(JSON.stringify({ ignore: "FOO" }), "config.json"),
    ).toThrow(/"ignore" must be an array/);
  });

  it("rejects empty or non-string list entries", () => {
    expect(() =>
      parseConfigContent(JSON.stringify({ files: ["  "] }), "config.json"),
    ).toThrow(/non-empty strings/);
    expect(() =>
      parseConfigContent(JSON.stringify({ ignore: [1] }), "config.json"),
    ).toThrow(/non-empty strings/);
  });
});

describe("loadConfig", () => {
  it("returns null when no config exists", () => {
    const dir = path.join(tempRoot, "none");
    fs.mkdirSync(dir, { recursive: true });
    expect(loadConfig(dir)).toBeNull();
  });

  it("loads the config from the current directory", () => {
    const dir = path.join(tempRoot, "direct");
    writeConfig(dir, JSON.stringify({ ignore: ["LOCAL_*"] }));
    const config = loadConfig(dir);
    expect(config?.ignore).toEqual(["LOCAL_*"]);
  });

  it("discovers config files from nested directories", () => {
    const root = path.join(tempRoot, "nested");
    writeConfig(root, JSON.stringify({ files: [".env.custom"] }));
    const child = path.join(root, "packages", "app");
    fs.mkdirSync(child, { recursive: true });
    const config = loadConfig(child);
    expect(config?.files).toEqual([".env.custom"]);
  });

  it("uses the nearest config file", () => {
    const root = path.join(tempRoot, "nearest");
    writeConfig(root, JSON.stringify({ ignore: ["ROOT_*"] }));
    const child = path.join(root, "child");
    writeConfig(child, JSON.stringify({ ignore: ["CHILD_*"] }));
    const config = loadConfig(child);
    expect(config?.ignore).toEqual(["CHILD_*"]);
  });

  it("surfaces invalid configs as ConfigError", () => {
    const dir = path.join(tempRoot, "invalid");
    writeConfig(dir, "{ broken");
    expect(() => loadConfig(dir)).toThrow(ConfigError);
  });
});
