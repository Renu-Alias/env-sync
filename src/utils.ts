import * as fs from "node:fs";
import * as path from "node:path";
import { DEFAULT_ENV_EXAMPLE_FILE } from "./constants.js";
import { FileWriteError } from "./errors.js";

export function appendVariablesToEnvExample(
  missingVars: string[],
  envExamplePath: string = DEFAULT_ENV_EXAMPLE_FILE,
): void {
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
}
