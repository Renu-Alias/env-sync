import { execSync } from "node:child_process";
import { GitError, GitNotInstalledError, NotInGitRepoError } from "./errors.js";

export function isGitInstalled(): boolean {
  try {
    execSync("git --version", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

export function isInsideGitRepo(cwd?: string): boolean {
  try {
    execSync("git rev-parse --is-inside-work-tree", {
      stdio: "ignore",
      cwd,
    });
    return true;
  } catch {
    return false;
  }
}

export function stageFile(filePath: string, cwd?: string): void {
  if (!isGitInstalled()) {
    throw new GitNotInstalledError();
  }
  if (!isInsideGitRepo(cwd)) {
    throw new NotInGitRepoError();
  }

  try {
    execSync(`git add "${filePath}"`, { stdio: "ignore", cwd });
  } catch (err) {
    throw new GitError(`Failed to stage ${filePath}`, err as Error);
  }
}
