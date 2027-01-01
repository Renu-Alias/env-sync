import * as fs from "node:fs";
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
 * Reads one line from the controlling terminal, bypassing stdin.
 *
 * Git runs hooks with stdin detached, so a prompt shown during `git commit`
 * can only be answered this way. Skipped when stderr is not a terminal (the
 * question would be invisible) or in CI (nobody is there to answer).
 *
 * @returns The line read, or `null` when no terminal is usable.
 */
function readLineFromTerminal(): string | null {
  if (!process.stderr.isTTY || process.env.CI) {
    return null;
  }

  let fd: number | undefined;
  try {
    fd = fs.openSync(
      process.platform === "win32" ? "\\\\.\\CONIN$" : "/dev/tty",
      "r",
    );
    const chunk = Buffer.alloc(1024);
    let line = "";
    while (!line.includes("\n")) {
      const size = fs.readSync(fd, chunk, 0, chunk.length, null);
      if (size === 0) {
        return null;
      }
      line += chunk.toString("utf-8", 0, size);
    }
    return line;
  } catch {
    return null;
  } finally {
    if (fd !== undefined) {
      fs.closeSync(fd);
    }
  }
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

    // stdin can be closed before an answer is given (git hooks and CI run with
    // stdin detached). Fall back to the terminal, and decline if there is none.
    rl.once("close", () => {
      if (!answered) {
        const answer = readLineFromTerminal();
        if (answer !== null) {
          resolve(normalizeAnswer(answer));
          return;
        }
        console.error(`\n${MESSAGES.nonInteractive}`);
        resolve("no");
      }
    });
  });
}
