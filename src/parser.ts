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

/** A variable together with the full range of lines its value occupies. */
export interface EnvEntry extends EnvVariable {
  /** 1-based number of the last line of the value (inclusive). */
  endLine: number;
}

const CLOSING_QUOTE = {
  '"': /^(?:\\.|[^"\\])*"/,
  "'": /^(?:\\.|[^'\\])*'/,
  "`": /^(?:\\.|[^`\\])*`/,
};

/**
 * Finds the last line of the value that starts on `lines[start]`.
 *
 * Continuation lines must never be mistaken for variables: they hold secret
 * material (e.g. the base64 body of a private key) that would otherwise be
 * written to the template as a "name". An unterminated quote is treated as a
 * single-line value, as dotenv does, except inside a PEM block.
 */
function findValueEnd(lines: string[], start: number, value: string): number {
  const quote = value[0];
  if (quote === '"' || quote === "'" || quote === "`") {
    const closing = CLOSING_QUOTE[quote];
    if (closing.test(value.slice(1))) {
      return start;
    }
    for (let i = start + 1; i < lines.length; i++) {
      const match = closing.exec(lines[i]);
      if (match) {
        const rest = lines[i].slice(match[0].length).trim();
        if (rest === "" || rest.startsWith("#")) {
          return i;
        }
        break;
      }
    }
  }

  // Unquoted or unterminated PEM block: skip to its end marker, or to the end
  // of the file when there is none, rather than risk exposing key material.
  if (value.includes("-----BEGIN ") && !value.includes("-----END ")) {
    for (let i = start + 1; i < lines.length; i++) {
      if (lines[i].includes("-----END ")) {
        return i;
      }
    }
    return lines.length - 1;
  }

  return start;
}

/**
 * Scans `.env` content for variables and the line range each one occupies.
 *
 * Ignores blank lines and lines starting with `#`, strips an optional
 * `export` prefix, and extracts the text before the first `=`. Handles LF,
 * CRLF, and lone-CR line endings, a leading BOM, and multi-line values.
 *
 * @param content - The raw text content of the file.
 * @returns The variables in file order.
 */
export function scanEnvContent(content: string): EnvEntry[] {
  const lines = content.replace(/^\uFEFF/, "").split(/\r\n|\r|\n/);
  const entries: EnvEntry[] = [];

  for (let i = 0; i < lines.length; i++) {
    const trimmed = lines[i].trim();

    if (!trimmed || trimmed.startsWith("#")) {
      continue;
    }

    const cleaned = trimmed.replace(/^export\s+/, "");
    const eqIndex = cleaned.indexOf("=");
    if (eqIndex === -1) {
      continue;
    }

    const name = cleaned.substring(0, eqIndex).trim();
    const end = findValueEnd(lines, i, cleaned.substring(eqIndex + 1).trim());
    if (name) {
      entries.push({ name, line: i + 1, endLine: end + 1 });
    }
    i = end;
  }

  return entries;
}

/**
 * Parses `.env` file content into a list of variable names.
 *
 * @param content - The raw text content of the file.
 * @returns The list of parsed variables (name and 1-based line number).
 */
export function parseEnvContent(content: string): EnvVariable[] {
  return scanEnvContent(content).map(({ name, line }) => ({ name, line }));
}
