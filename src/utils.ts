import * as fs from "node:fs";
import * as path from "node:path";
import { DEFAULT_ENV_EXAMPLE_FILE } from "./constants.js";
import { FileWriteError } from "./errors.js";

/**
 * Appends missing variable placeholders (name only, no value) to a
 * `.env.example`-style file, creating it if it does not yet exist.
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

  const lines = missingVars.map((v) => `${v}=`);
  const needsNewline =
    existing.length > 0 && !existing.endsWith("\n") ? "\n" : "";
  const content = existing + needsNewline + lines.join("\n") + "\n";

  try {
    fs.writeFileSync(resolved, content, "utf-8");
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

  let existing: string;
  try {
    existing = fs.readFileSync(resolved, "utf-8");
  } catch {
    // Nothing to remove from a file that doesn't exist
    return false;
  }

  const removeSet = new Set(removeVars);
  const eol = existing.includes("\r\n") ? "\r\n" : "\n";
  const lines = existing.split(/\r\n|\r|\n/);
  const kept: string[] = [];
  let removed = false;

  for (const line of lines) {
    const trimmed = line.trim();
    if (trimmed && !trimmed.startsWith("#")) {
      const cleaned = trimmed.replace(/^export\s+/, "");
      const eqIndex = cleaned.indexOf("=");
      const name = eqIndex === -1 ? "" : cleaned.substring(0, eqIndex).trim();
      if (name && removeSet.has(name)) {
        removed = true;
        continue;
      }
    }
    kept.push(line);
  }

  if (!removed) {
    return false;
  }

  // split() on a trailing newline yields a final empty string — drop it and
  // re-append a single terminator below so we never accumulate blank lines.
  if (kept.length > 0 && kept[kept.length - 1] === "") {
    kept.pop();
  }

  const content = kept.length > 0 ? kept.join(eol) + eol : "";

  try {
    fs.writeFileSync(resolved, content, "utf-8");
  } catch (err) {
    throw new FileWriteError(resolved, err as Error);
  }

  return true;
}
