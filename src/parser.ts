import * as fs from "node:fs";
import * as path from "node:path";
import { FileReadError } from "./errors.js";
import type { EnvVariable } from "./types.js";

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
