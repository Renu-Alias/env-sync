import * as readline from "node:readline";
import { MESSAGES } from "./constants.js";
import type { PromptResponse } from "./types.js";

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
      const normalized = answer.trim().toLowerCase();
      resolve(normalized === "n" || normalized === "no" ? "no" : "yes");
    });
  });
}
