import { execFileSync, execSync } from "node:child_process";
import { GitError, GitNotInstalledError, NotInGitRepoError } from "./errors.js";

/**
 * Checks whether git is installed and available on the `PATH`.
 *
 * @returns `true` if `git --version` succeeds.
 */
export function isGitInstalled(): boolean {
  try {
    execSync("git --version", { stdio: "ignore" });
    return true;
  } catch {
    return false;
  }
}

/**
 * Checks whether the given working directory is inside a git repository.
 *
 * @param cwd - The directory to check (defaults to the current working directory).
 * @returns `true` if inside a git work tree.
 */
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

/**
 * Stages a file via `git add`.
 *
 * @param filePath - The path of the file to stage.
 * @param cwd - The directory to run git in (defaults to the current working directory).
 * @throws {GitNotInstalledError} If git is not installed.
 * @throws {NotInGitRepoError} If not inside a git repository.
 * @throws {GitError} If the `git add` command fails.
 */
export function stageFile(filePath: string, cwd?: string): void {
  if (!isGitInstalled()) {
    throw new GitNotInstalledError();
  }
  if (!isInsideGitRepo(cwd)) {
    throw new NotInGitRepoError();
  }

  try {
    // No shell, and no pathspec globbing: the path comes from user config.
    execFileSync("git", ["--literal-pathspecs", "add", "--", filePath], {
      stdio: "ignore",
      cwd,
    });
  } catch (err) {
    throw new GitError(`Failed to stage ${filePath}`, err as Error);
  }
}
