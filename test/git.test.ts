import { describe, it, expect } from "vitest";
import { isGitInstalled, isInsideGitRepo } from "../src/git.js";

describe("git", () => {
  it("detects git installation", () => {
    expect(isGitInstalled()).toBe(true);
  });

  it("detects git repo", () => {
    expect(isInsideGitRepo()).toBe(true);
  });
});
