export const EXIT_CODES = {
  OK: 0,
  BLOCKED: 1,
  FIXED: 2,
  GIT_ERROR: 3,
} as const;

export const DEFAULT_ENV_FILE = ".env";
export const DEFAULT_ENV_EXAMPLE_FILE = ".env.example";
export const ENV_FILE_CANDIDATES = [".env", ".env.local", ".env.production"];

export const MESSAGES = {
  missingVariables: (count: number, vars: string[]): string => {
    const plural = count === 1 ? "variable" : "variables";
    const list = vars.map((v) => `   - ${v}`).join("\n");
    return `\u26a0\ufe0f  ${count} ${plural} found in .env but missing from .env.example:\n${list}`;
  },
  prompt: "Add missing variables to .env.example now? (Y/n): ",
  fixed: "\u2705 .env.example updated and staged.",
  commitProceeding: "Commit proceeding...",
  envExampleCreated:
    "\u2705 .env.example created with missing variables.\nNote: commit this file so teammates have the template.",
  noMissing: "No missing variables. Commit allowed.",
  envNotFound: ".env file not found — nothing to check.",
  gitNotInstalled: "Error: Git is not installed or not found in PATH.",
  notInGitRepo:
    "Error: Not inside a git repository. env-sync must run from within a git repo.",
} as const;
