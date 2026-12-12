import * as fs from "node:fs";
import * as path from "node:path";
import { CONFIG_FILE } from "./constants.js";
import { ConfigError } from "./errors.js";

export interface EnvSyncConfig {
  files: string[];
  ignore: string[];
  configPath: string;
}

const ALLOWED_KEYS = new Set(["files", "ignore"]);

/**
 * Validates an array option from the config file.
 *
 * Values must be non-empty strings. Surrounding whitespace is trimmed and
 * duplicates are removed while preserving order.
 *
 * @param value - The raw JSON value.
 * @param key - The option name, used in error messages.
 * @param configPath - The config file path, used in error messages.
 * @returns The validated list.
 */
function readStringList(
  value: unknown,
  key: string,
  configPath: string,
): string[] {
  if (!Array.isArray(value)) {
    throw new ConfigError(configPath, `"${key}" must be an array of strings`);
  }

  const result: string[] = [];
  for (const item of value) {
    if (typeof item !== "string" || item.trim().length === 0) {
      throw new ConfigError(
        configPath,
        `"${key}" must contain only non-empty strings`,
      );
    }
    const trimmed = item.trim();
    if (!result.includes(trimmed)) {
      result.push(trimmed);
    }
  }
  return result;
}

/**
 * Parses and validates the content of `env-sync.config.json`.
 *
 * An empty object is valid and preserves zero-config behavior. Unknown keys
 * are rejected so typos do not silently disable part of the config.
 *
 * @param content - The raw JSON text.
 * @param configPath - The file path, used in error messages.
 * @returns The parsed, validated config.
 * @throws {ConfigError} When the JSON or any option is invalid.
 */
export function parseConfigContent(
  content: string,
  configPath: string,
): EnvSyncConfig {
  let data: unknown;
  try {
    data = JSON.parse(content);
  } catch (err) {
    throw new ConfigError(
      configPath,
      `invalid JSON (${(err as Error).message})`,
    );
  }

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    throw new ConfigError(configPath, "expected a JSON object");
  }

  const record = data as Record<string, unknown>;
  const unknownKeys = Object.keys(record).filter(
    (key) => !ALLOWED_KEYS.has(key),
  );
  if (unknownKeys.length > 0) {
    throw new ConfigError(configPath, `unknown option "${unknownKeys[0]}"`);
  }

  return {
    files:
      "files" in record
        ? readStringList(record.files, "files", configPath)
        : [],
    ignore:
      "ignore" in record
        ? readStringList(record.ignore, "ignore", configPath)
        : [],
    configPath,
  };
}

/**
 * Discovers and loads `env-sync.config.json`, searching from `cwd` upward
 * (matching how `.env-syncignore` is discovered). The nearest file wins.
 *
 * @param cwd - Directory to start the search from (defaults to cwd).
 * @returns The loaded config, or `null` when no config file exists.
 * @throws {ConfigError} When a config file exists but cannot be read or parsed.
 */
export function loadConfig(cwd?: string): EnvSyncConfig | null {
  let dir = path.resolve(cwd ?? ".");

  for (;;) {
    const configPath = path.join(dir, CONFIG_FILE);
    let content: string | null = null;

    try {
      content = fs.readFileSync(configPath, "utf-8");
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== "ENOENT") {
        throw new ConfigError(
          configPath,
          `could not be read (${(err as Error).message})`,
        );
      }
    }

    if (content !== null) {
      return parseConfigContent(content, configPath);
    }

    const parent = path.dirname(dir);
    if (parent === dir) {
      return null;
    }
    dir = parent;
  }
}
