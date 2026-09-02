import * as fs from "node:fs";
import * as path from "node:path";
import { FileReadError } from "./errors.js";
import type { EnvVariable } from "./types.js";

/**
 * Reads and parses an environment file into a list of variable names.
 *
 * @param filePath - Path to the `.env`-style file to read.
 * @returns The list of parsed variables (name and 1-based line number).
 * @throws {FileReadError} If the file cannot be read.
 */
export function parseEnvFile(filePath: string): EnvVariable[] {
  const resolved = path.resolve(filePath);

  let content: string;
  try {
    content = fs.readFileSync(resolved, "utf-8");
  } catch (err) {
    throw new FileReadError(resolved, err as Error);
  }

  return parseEnvContent(content);
}

/**
 * Parses `.env` file content into a list of variable names.
 *
 * Ignores blank lines and lines starting with `#`, strips an optional
 * `export` prefix, and extracts the text before the first `=`. Handles LF,
 * CRLF, and lone-CR line endings.
 *
 * @param content - The raw text content of the file.
 * @returns The list of parsed variables (name and 1-based line number).
 */
export function parseEnvContent(content: string): EnvVariable[] {
  const lines = content.split(/\r\n|\r|\n/);
  const variables: EnvVariable[] = [];

  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const cleaned = trimmed.replace(/^export\s+/, "");
    const eqIndex = cleaned.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }

    const name = cleaned.substring(0, eqIndex).trim();
    if (name) {
      variables.push({ name, line: i + 1 });
    }
  }

  return variables;
}
