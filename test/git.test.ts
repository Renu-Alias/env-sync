import { describe, it, expect } from "vitest";
import { execSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { isGitInstalled, isInsideGitRepo, stageFile } from "../src/git.js";
import { NotInGitRepoError } from "../src/errors.js";

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-git-"));
const repoDir = path.join(tempRoot, "repo");
const nonRepoDir = path.join(tempRoot, "non-repo");

fs.mkdirSync(repoDir, { recursive: true });
fs.mkdirSync(nonRepoDir, { recursive: true });
execSync("git init -q", { cwd: repoDir });
fs.writeFileSync(path.join(repoDir, "testfile.txt"), "x");

describe("git", () => {
  it("detects git installation", () => {
    expect(isGitInstalled()).toBe(true);
  });

  it("detects git repo when inside a repo", () => {
    expect(isInsideGitRepo(repoDir)).toBe(true);
  });

  it("detects not a git repo outside a repo", () => {
    expect(isInsideGitRepo(nonRepoDir)).toBe(false);
  });

  it("stages a file inside a git repo", () => {
    stageFile("testfile.txt", repoDir);
    const staged = execSync("git diff --cached --name-only", {
      cwd: repoDir,
    })
      .toString()
      .trim();
    expect(staged).toContain("testfile.txt");
  });

  it("throws NotInGitRepoError when not inside a git repo", () => {
    expect(() => stageFile("testfile.txt", nonRepoDir)).toThrow(
      NotInGitRepoError,
    );
  });
});
