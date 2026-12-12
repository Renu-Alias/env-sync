import * as readline from "node:readline";
import { MESSAGES } from "./constants.js";
import type { DriftFinding, PromptResponse } from "./types.js";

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
 * Prints the drift report for one or more file pairs to stderr.
 *
 * In reverse mode each finding lists variables found in the template but
 * missing from the env file; otherwise variables found in the env file but
 * missing from the template.
 *
 * @param findings - The drift findings, one entry per file pair.
 * @param reverse - Whether to print the reverse-drift wording.
 */
export function printDriftReport(
  findings: DriftFinding[],
  reverse: boolean,
): void {
  for (const finding of findings) {
    const { envDisplay, templateDisplay } = finding.pair;
    console.error(
      "\n" +
        (reverse
          ? MESSAGES.extraVariables(
              finding.names.length,
              finding.names,
              envDisplay,
              templateDisplay,
            )
          : MESSAGES.missingVariables(
              finding.names.length,
              finding.names,
              envDisplay,
              templateDisplay,
            )),
    );
  }
  console.error();
}

/**
 * Asks the user to confirm the fix and resolves to their response.
 *
 * @param question - The prompt text to display.
 * @returns A promise that resolves to the user's response.
 */
export function promptConfirm(question: string): Promise<PromptResponse> {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stderr,
    });

    let answered = false;

    rl.question(question, (answer) => {
      answered = true;
      rl.close();
      resolve(normalizeAnswer(answer));
    });

    // stdin can be closed before an answer is given (e.g. under pre-commit or
    // CI, which run hooks with stdin redirected from /dev/null). Decline
    // instead of hanging forever.
    rl.once("close", () => {
      if (!answered) {
        console.error(`\n${MESSAGES.nonInteractive}`);
        resolve("no");
      }
    });
  });
}
