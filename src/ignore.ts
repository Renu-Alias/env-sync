import * as fs from "node:fs";
import * as path from "node:path";
import { IGNORE_FILE } from "./constants.js";

/**
 * Parses `.env-syncignore` file content into a list of patterns.
 *
 * Blank lines and lines starting with `#` are skipped. Surrounding
 * whitespace is trimmed from each remaining line.
 *
 * @param content - The raw text content of the ignore file.
 * @returns The list of ignore patterns.
 */
export function parseIgnoreContent(content: string): string[] {
  return content
    .split(/\r\n|\r|\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0 && !line.startsWith("#"));
}

/**
 * Loads ignore patterns from every `.env-syncignore` file found from `cwd`
 * upward (matching git's discovery of `.gitignore` in nested directories) and
 * merges them with patterns given on the command line.
 *
 * Patterns from nearer directories are collected first; the combined list is
 * de-duplicated with CLI patterns appended last.
 *
 * @param cliPatterns - Patterns from the `--ignore` flag.
 * @param cwd - Directory to start the upward search from (defaults to cwd).
 * @returns The combined, de-duplicated list of patterns.
 */
export function loadIgnorePatterns(
  cliPatterns: string[],
  cwd?: string,
): string[] {
  const filePatterns: string[] = [];
  let dir = path.resolve(cwd ?? ".");

  for (;;) {
    const ignorePath = path.join(dir, IGNORE_FILE);
    try {
      filePatterns.push(
        ...parseIgnoreContent(fs.readFileSync(ignorePath, "utf-8")),
      );
    } catch {
      // No ignore file at this level
    }
    const parent = path.dirname(dir);
    if (parent === dir) {
      break;
    }
    dir = parent;
  }

  return [...new Set([...filePatterns, ...cliPatterns])];
}

/**
 * Converts a glob pattern into an anchored regular expression.
 *
 * Supports `*` (any run of characters) and `?` (any single character).
 * All other regex metacharacters are escaped so patterns match literally.
 *
 * @param pattern - The glob pattern to convert.
 * @returns An anchored, case-sensitive regular expression.
 */
export function globToRegExp(pattern: string): RegExp {
  const escaped = pattern.replace(/[.+^${}()|[\]\\]/g, "\\$&");
  const body = escaped.replace(/\*/g, ".*").replace(/\?/g, ".");
  return new RegExp(`^${body}$`);
}

/**
 * Checks whether a single variable name matches any ignore pattern.
 *
 * @param name - The variable name to test.
 * @param patterns - The ignore patterns (exact names or globs).
 * @returns `true` if the name matches any pattern.
 */
export function isIgnored(name: string, patterns: string[]): boolean {
  return patterns.some((pattern) => globToRegExp(pattern).test(name));
}

/**
 * Filters a list of variable names down to those not ignored.
 *
 * @param names - The variable names to filter.
 * @param patterns - The ignore patterns (exact names or globs).
 * @returns The names that are not ignored, in their original order.
 */
export function filterIgnoredNames(
  names: string[],
  patterns: string[],
): string[] {
  if (patterns.length === 0) {
    return names;
  }
  return names.filter((name) => !isIgnored(name, patterns));
}
