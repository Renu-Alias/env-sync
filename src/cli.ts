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
import { printDriftReport, promptConfirm } from "./prompt.js";
import { isGitInstalled, isInsideGitRepo, stageFile } from "./git.js";
import {
  appendVariablesToEnvExample,
  removeVariablesFromEnvExample,
} from "./utils.js";
import { filterIgnoredNames, loadIgnorePatterns } from "./ignore.js";
import { loadConfig } from "./config.js";
import type { DriftFinding, EnvFilePair, EnvVariable } from "./types.js";

export async function main(): Promise<void> {
  const args = process.argv.slice(2);

  if (args.includes("--help") || args.includes("-h")) {
    printHelp();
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
  const reverse = args.includes("--reverse");
  const assumeYes = args.includes("--yes") || args.includes("-y");

  const filesOption = readOption(args, "--files");
  if (filesOption.error) {
    console.error(MESSAGES.missingOptionValue("--files"));
    process.exit(EXIT_CODES.BLOCKED);
  }
  const ignoreOption = readOption(args, "--ignore");
  if (ignoreOption.error) {
    console.error(MESSAGES.missingOptionValue("--ignore"));
    process.exit(EXIT_CODES.BLOCKED);
  }

  let config;
  try {
    config = loadConfig();
  } catch (err) {
    console.error((err as Error).message);
    process.exit(EXIT_CODES.CONFIG_ERROR);
  }

  if (!isGitInstalled()) {
    console.error(MESSAGES.gitNotInstalled);
    process.exit(EXIT_CODES.GIT_ERROR);
  }

  if (!isInsideGitRepo()) {
    console.error(MESSAGES.notInGitRepo);
    process.exit(EXIT_CODES.GIT_ERROR);
  }

  const configuredFiles = config?.files ?? [];
  const configuredIgnore = config?.ignore ?? [];
  const pairs = resolveFilePairs(
    filesOption.values.length > 0 ? filesOption.values : configuredFiles,
  );
  const existingPairs = pairs.filter((pair) => fs.existsSync(pair.envPath));

  if (existingPairs.length === 0) {
    console.log(MESSAGES.envNotFound);
    process.exit(EXIT_CODES.OK);
  }

  const cliIgnorePatterns = ignoreOption.values
    .flatMap((value) => value.split(","))
    .map((value) => value.trim())
    .filter((value) => value.length > 0);
  const ignorePatterns = loadIgnorePatterns([
    ...configuredIgnore,
    ...cliIgnorePatterns,
  ]);

  const findings: DriftFinding[] = [];

  for (const pair of existingPairs) {
    let envVars;
    try {
      envVars = parseEnvFile(pair.envPath);
    } catch {
      continue;
    }

    let templateVars: EnvVariable[] = [];
    try {
      templateVars = parseEnvFile(pair.templatePath);
    } catch {
      templateVars = [];
    }

    const diff = computeDiff(envVars, templateVars);
    const names = filterIgnoredNames(
      reverse ? diff.extra : diff.missing,
      ignorePatterns,
    );

    if (names.length > 0) {
      findings.push({ pair, names });
    }
  }

  if (findings.length === 0) {
    process.exit(EXIT_CODES.OK);
  }

  printDriftReport(findings, reverse);

  if (dryRun) {
    const allNames = findings.flatMap((finding) => finding.names);
    console.log(
      reverse
        ? `Dry run \u2014 would remove: ${allNames.join(", ")}`
        : `Dry run \u2014 would add: ${allNames.join(", ")}`,
    );
    process.exit(EXIT_CODES.DRY_RUN_DRIFT);
  }

  const question =
    findings.length === 1
      ? reverse
        ? MESSAGES.reversePrompt(findings[0].pair.templateDisplay)
        : MESSAGES.prompt(findings[0].pair.templateDisplay)
      : MESSAGES.multiPrompt(reverse);

  const response = assumeYes ? "yes" : await promptConfirm(question);

  if (response === "no") {
    process.exit(EXIT_CODES.BLOCKED);
  }

  try {
    for (const finding of findings) {
      const { pair } = finding;
      const templateExisted = fs.existsSync(pair.templatePath);

      if (reverse) {
        removeVariablesFromEnvExample(finding.names, pair.templatePath);
      } else {
        appendVariablesToEnvExample(finding.names, pair.templatePath);
      }

      stageFile(toGitPath(pair.templatePath));

      if (!reverse && !templateExisted) {
        console.log(MESSAGES.envExampleCreated(pair.templateDisplay));
      } else {
        console.log(MESSAGES.fixed(pair.templateDisplay));
      }
    }
    console.log(MESSAGES.commitProceeding);
  } catch (err) {
    console.error((err as Error).message);
    process.exit(EXIT_CODES.GIT_ERROR);
  }
  process.exit(EXIT_CODES.OK);
}

function printHelp(): void {
  console.log("env-sync — keep .env and .env.example in sync");
  console.log();
  console.log("Usage: env-sync [options]");
  console.log();
  console.log("Options:");
  console.log("  --help            Show this help message");
  console.log("  --version         Show version number");
  console.log("  --dry-run         Preview changes without applying");
  console.log(
    "  --reverse         Check .env.example for vars missing from .env",
  );
  console.log("  --files <list>    Comma-separated env files to check");
  console.log("                    (each paired with <file>.example)");
  console.log(
    "  --ignore <list>   Comma-separated variable names/globs to ignore",
  );
  console.log(
    "  --yes, -y         Apply the fix without prompting (non-interactive)",
  );
  console.log();
  console.log("Optional config: env-sync.config.json (files, ignore)");
}

interface OptionResult {
  values: string[];
  error: boolean;
}

/**
 * Reads all occurrences of a `--flag value` / `--flag=value` option.
 *
 * @param args - The raw CLI arguments.
 * @param flag - The option name to read (including leading dashes).
 * @returns The collected values, and whether the flag appeared without one.
 */
function readOption(args: string[], flag: string): OptionResult {
  const values: string[] = [];
  let present = false;
  let error = false;

  for (let i = 0; i < args.length; i++) {
    const arg = args[i];
    if (arg === flag) {
      present = true;
      const next = args[i + 1];
      if (next !== undefined && !next.startsWith("--")) {
        values.push(next);
        i++;
      } else {
        error = true;
      }
    } else if (arg.startsWith(`${flag}=`)) {
      present = true;
      const value = arg.slice(flag.length + 1);
      if (value.length > 0) {
        values.push(value);
      } else {
        error = true;
      }
    }
  }

  return { values, error: present && (error || values.length === 0) };
}

function resolveFilePairs(filesOptionValues: string[]): EnvFilePair[] {
  if (filesOptionValues.length > 0) {
    const names = filesOptionValues
      .flatMap((value) => value.split(","))
      .map((value) => value.trim())
      .filter((value) => value.length > 0);
    // De-duplicate while preserving order
    return [...new Set(names)].map((name) => ({
      envPath: path.resolve(name),
      templatePath: path.resolve(`${name}.example`),
      envDisplay: name,
      templateDisplay: `${name}.example`,
    }));
  }

  const envPath = resolveEnvFile();
  return [
    {
      envPath,
      templatePath: path.resolve(".env.example"),
      envDisplay: path.basename(envPath),
      templateDisplay: ".env.example",
    },
  ];
}

function resolveEnvFile(): string {
  for (const file of ENV_FILE_CANDIDATES) {
    if (fs.existsSync(file)) {
      return path.resolve(file);
    }
  }
  return path.resolve(DEFAULT_ENV_FILE);
}

function toGitPath(absolutePath: string): string {
  return path.relative(process.cwd(), absolutePath).split(path.sep).join("/");
}
