export const EXIT_CODES = {
  // Also used after a successful fix: git aborts the commit on any non-zero
  // hook status.
  OK: 0,
  BLOCKED: 1,
  DRY_RUN_DRIFT: 2,
  GIT_ERROR: 3,
  CONFIG_ERROR: 4,
} as const;

export const DEFAULT_ENV_FILE = ".env";
export const DEFAULT_ENV_EXAMPLE_FILE = ".env.example";
export const ENV_FILE_CANDIDATES = [".env", ".env.local", ".env.production"];
export const IGNORE_FILE = ".env-syncignore";
export const CONFIG_FILE = "env-sync.config.json";

export const MESSAGES = {
  missingVariables: (
    count: number,
    vars: string[],
    envDisplay = ".env",
    templateDisplay = ".env.example",
  ): string => {
    const plural = count === 1 ? "variable" : "variables";
    const list = vars.map((v) => `   - ${v}`).join("\n");
    return `\u26a0\ufe0f  ${count} ${plural} found in ${envDisplay} but missing from ${templateDisplay}:\n${list}`;
  },
  extraVariables: (
    count: number,
    vars: string[],
    envDisplay = ".env",
    templateDisplay = ".env.example",
  ): string => {
    const plural = count === 1 ? "variable" : "variables";
    const list = vars.map((v) => `   - ${v}`).join("\n");
    return `\u26a0\ufe0f  ${count} ${plural} found in ${templateDisplay} but missing from ${envDisplay}:\n${list}`;
  },
  prompt: (templateDisplay = ".env.example"): string =>
    `Add missing variables to ${templateDisplay} now? (Y/n): `,
  reversePrompt: (templateDisplay = ".env.example"): string =>
    `Remove unused variables from ${templateDisplay} now? (Y/n): `,
  multiPrompt: (reverse: boolean): string =>
    reverse
      ? "Remove unused variables from templates now? (Y/n): "
      : "Add missing variables to templates now? (Y/n): ",
  fixed: (templateDisplay = ".env.example"): string =>
    `\u2705 ${templateDisplay} updated and staged.`,
  commitProceeding: "Commit proceeding...",
  envExampleCreated: (templateDisplay = ".env.example"): string =>
    `\u2705 ${templateDisplay} created with missing variables.\nNote: commit this file so teammates have the template.`,
  noMissing: "No missing variables. Commit allowed.",
  envNotFound: ".env file not found \u2014 nothing to check.",
  gitNotInstalled: "Error: Git is not installed or not found in PATH.",
  notInGitRepo:
    "Error: Not inside a git repository. env-sync must run from within a git repo.",
  missingOptionValue: (flag: string): string =>
    `Error: ${flag} requires a value.`,
  nonInteractive:
    "No interactive terminal available \u2014 run env-sync again manually to apply the fix.",
} as const;
