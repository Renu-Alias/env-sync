import * as fs from "node:fs";
import * as path from "node:path";
import { DEFAULT_ENV_EXAMPLE_FILE } from "./constants.js";
import { FileWriteError } from "./errors.js";
import { scanEnvContent } from "./parser.js";

/**
 * Appends missing variable placeholders (name only, no value) to a
 * `.env.example`-style file, creating it if it does not yet exist. Existing
 * bytes are left untouched and the file's line-ending style is followed.
 *
 * @param missingVars - The variable names to append.
 * @param envExamplePath - Path to the target file.
 * @returns Whether the file was created (did not exist before).
 * @throws {FileWriteError} If the file cannot be written.
 */
export function appendVariablesToEnvExample(
  missingVars: string[],
  envExamplePath: string = DEFAULT_ENV_EXAMPLE_FILE,
): boolean {
  const resolved = path.resolve(envExamplePath);
  let existing = "";

  try {
    existing = fs.readFileSync(resolved, "utf-8");
  } catch {
    // File doesn't exist yet — we'll create it
  }

  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  const needsNewline =
    existing.length > 0 && !existing.endsWith("\n") ? eol : "";
  const addition =
    needsNewline + missingVars.map((v) => `${v}=${eol}`).join("");

  try {
    fs.appendFileSync(resolved, addition, "utf-8");
  } catch (err) {
    throw new FileWriteError(resolved, err as Error);
  }

  return existing.length === 0;
}

/**
 * Removes variable lines (by name) from a `.env.example`-style file.
 *
 * Blank lines, comments, and non-matching variable lines are preserved.
 * The file's original line endings are kept where detectable. Values are
 * never inspected — only the text before the first `=` is used to match.
 *
 * @param removeVars - The variable names to remove.
 * @param envExamplePath - Path to the target file.
 * @returns `true` if at least one line was removed.
 * @throws {FileWriteError} If the file cannot be written.
 */
export function removeVariablesFromEnvExample(
  removeVars: string[],
  envExamplePath: string = DEFAULT_ENV_EXAMPLE_FILE,
): boolean {
  const resolved = path.resolve(envExamplePath);

  let raw: Buffer;
  try {
    raw = fs.readFileSync(resolved);
  } catch {
    // Nothing to remove from a file that doesn't exist
    return false;
  }

  const removeSet = new Set(removeVars);
  const removeLines = new Set<number>();
  for (const entry of scanEnvContent(raw.toString("utf-8"))) {
    if (removeSet.has(entry.name)) {
      for (let line = entry.line; line <= entry.endLine; line++) {
        removeLines.add(line);
      }
    }
  }

  // latin1 maps bytes one-to-one, so kept lines survive in any encoding.
  const existing = raw.toString("latin1");
  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  const kept = existing
    .split(/\r\n|\r|\n/)
    .filter((_, index) => !removeLines.has(index + 1));

  if (removeLines.size === 0) {
    return false;
  }

  // split() on a trailing newline yields a final empty string — drop it and
  // re-append a single terminator below so we never accumulate blank lines.
  if (kept.length > 0 && kept[kept.length - 1] === "") {
    kept.pop();
  }

  const content = kept.length > 0 ? kept.join(eol) + eol : "";

  try {
    fs.writeFileSync(resolved, content, "latin1");
  } catch (err) {
    throw new FileWriteError(resolved, err as Error);
  }

  return true;
}
