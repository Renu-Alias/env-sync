import * as readline from "node:readline";
import { MESSAGES } from "./constants.js";
import type { PromptResponse } from "./types.js";

/**
 * Normalizes a user's raw answer into a `PromptResponse`.
 *
 * Any input other than `n`/`no` (case-insensitive, trimmed) is treated as `yes`.
 *
 * @param answer - The raw answer string.
 * @returns The normalized response.
 */
export function normalizeAnswer(answer: string): PromptResponse {
  const normalized = answer.trim().toLowerCase();
  return normalized === "n" || normalized === "no" ? "no" : "yes";
}

/**
 * Lists the missing variables and prompts the user to confirm the fix.
 *
 * @param missingVars - The variable names that are missing from `.env.example`.
 * @returns A promise that resolves to the user's response.
 */
export function promptUser(missingVars: string[]): Promise<PromptResponse> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stderr,
    });

    console.error(
      "\n" + MESSAGES.missingVariables(missingVars.length, missingVars),
    );
    console.error();

    rl.question(MESSAGES.prompt, (answer) => {
      rl.close();
      resolve(normalizeAnswer(answer));
    });
  });
}
