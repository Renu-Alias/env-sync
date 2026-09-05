import * as path from "node:path";
import * as fs from "node:fs";
import { fileURLToPath } from "node:url";
import {
  EXIT_CODES,
  DEFAULT_ENV_FILE,
  ENV_FILE_CANDIDATES,
  MESSAGES,
} from "./constants.js";
import { parseEnvFile } from "./parser.js";
import { computeDiff } from "./diff.js";
import { promptUser } from "./prompt.js";
import { isGitInstalled, isInsideGitRepo, stageFile } from "./git.js";
import { appendVariablesToEnvExample } from "./utils.js";

export async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    console.log("env-sync — keep .env and .env.example in sync");
    console.log();
    console.log("Usage: env-sync [options]");
    console.log();
    console.log("Options:");
    console.log("  --help       Show this help message");
    console.log("  --version    Show version number");
    console.log("  --dry-run    Preview changes without applying");
    process.exit(EXIT_CODES.OK);
  }

  if (args.includes("--version") || args.includes("-v")) {
    const moduleDir = path.dirname(fileURLToPath(import.meta.url));
    const pkgPath = path.resolve(moduleDir, "../package.json");
    const pkg = JSON.parse(fs.readFileSync(pkgPath, "utf-8"));
    console.log(pkg.version);
    process.exit(EXIT_CODES.OK);
  }

  const dryRun = args.includes("--dry-run");

  if (!isGitInstalled()) {
    console.error(MESSAGES.gitNotInstalled);
    process.exit(EXIT_CODES.GIT_ERROR);
  }

  if (!isInsideGitRepo()) {
    console.error(MESSAGES.notInGitRepo);
    process.exit(EXIT_CODES.GIT_ERROR);
  }

  const envPath = resolveEnvFile();
  const envExamplePath = path.resolve(".env.example");

  let envVars;
  try {
    envVars = parseEnvFile(envPath);
  } catch {
    console.log(MESSAGES.envNotFound);
    process.exit(EXIT_CODES.OK);
  }

  let exampleVars: Awaited<ReturnType<typeof parseEnvFile>> = [];
  try {
    exampleVars = parseEnvFile(envExamplePath);
  } catch {
    exampleVars = [];
  }

  const diff = computeDiff(envVars, exampleVars);

  if (diff.missing.length === 0) {
    process.exit(EXIT_CODES.OK);
  }

  const response = await promptUser(diff.missing);

  if (response === "no") {
    process.exit(EXIT_CODES.BLOCKED);
  }

  if (dryRun) {
    console.log("Dry run — would add:", diff.missing.join(", "));
    process.exit(EXIT_CODES.FIXED);
  }

  try {
    const created = appendVariablesToEnvExample(diff.missing, envExamplePath);
    stageFile(".env.example");
    console.log(created ? MESSAGES.envExampleCreated : MESSAGES.fixed);
    console.log(MESSAGES.commitProceeding);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(EXIT_CODES.GIT_ERROR);
  }
  process.exit(EXIT_CODES.FIXED);
}

function resolveEnvFile(): string {
  for (const file of ENV_FILE_CANDIDATES) {
    if (fs.existsSync(file)) {
      return path.resolve(file);
    }
  }
  return path.resolve(DEFAULT_ENV_FILE);
}
