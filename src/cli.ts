import * as path from "node:path";
import { EXIT_CODES, DEFAULT_ENV_FILE, MESSAGES } from "./constants.js";
import { parseEnvFile } from "./parser.js";
import { computeDiff } from "./diff.js";
import { promptUser } from "./prompt.js";
import { stageFile } from "./git.js";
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
    const pkg = JSON.parse(
      (await import("node:fs")).readFileSync(
        path.resolve("package.json"),
        "utf-8",
      ),
    );
    console.log(pkg.version);
    process.exit(EXIT_CODES.OK);
  }

  const dryRun = args.includes("--dry-run");

  const envPath = path.resolve(DEFAULT_ENV_FILE);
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

  appendVariablesToEnvExample(diff.missing, envExamplePath);
  stageFile(".env.example");

  console.log(MESSAGES.fixed);
  console.log(MESSAGES.commitProceeding);
  process.exit(EXIT_CODES.FIXED);
}
