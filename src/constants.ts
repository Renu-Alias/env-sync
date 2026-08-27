export const EXIT_CODES = {
  OK: 0,
  BLOCKED: 1,
  FIXED: 2,
} as const;

export const DEFAULT_ENV_FILE = ".env";
export const DEFAULT_ENV_EXAMPLE_FILE = ".env.example";

export const MESSAGES = {
  missingVariables: (count: number, vars: string[]): string => {
    const plural = count === 1 ? "variable" : "variables";
    const list = vars.map((v) => `   - ${v}`).join("\n");
    return `\u26a0\ufe0f  ${count} ${plural} found in .env but missing from .env.example:\n${list}`;
  },
  prompt: "Add missing variables to .env.example now? (Y/n): ",
  fixed: "\u2705 .env.example updated and staged.",
  commitProceeding: "Commit proceeding...",
  noMissing: "No missing variables. Commit allowed.",
  envNotFound: ".env file not found — nothing to check.",
  envExampleCreated: ".env.example created with missing variables.",
} as const;
