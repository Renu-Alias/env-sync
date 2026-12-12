import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { spawnSync, execSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const CLI = path.resolve("bin/env-sync");

const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-cli-"));
const repoDir = path.join(tempRoot, "repo");

function runCli(
  cwd: string,
  input: string,
  args: string[] = [],
): { status: number; stdout: string; stderr: string } {
  const res = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    input,
    encoding: "utf-8",
  });
  return { status: res.status ?? -1, stdout: res.stdout, stderr: res.stderr };
}

function write(file: string, content: string): void {
  fs.writeFileSync(path.join(repoDir, file), content);
}

beforeAll(() => {
  if (!fs.existsSync("dist/cli.js")) {
    execSync("npm run build", { cwd: path.resolve(".") });
  }
  fs.mkdirSync(repoDir, { recursive: true });
  execSync("git init -q", { cwd: repoDir });
  execSync("git config user.email test@example.com", { cwd: repoDir });
  execSync("git config user.name test", { cwd: repoDir });
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("cli", () => {
  it("exits 0 when no missing variables", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=\nBAZ=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(0);
  });

  it("exits 1 when user declines fix", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "n\n");
    expect(status).toBe(1);
  });

  it("exits 2 when fix is applied", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = fs.readFileSync(
      path.join(repoDir, ".env.example"),
      "utf-8",
    );
    expect(example).toContain("BAZ=");
  });

  it("exits 0 when .env does not exist", () => {
    fs.rmSync(path.join(repoDir, ".env"), { force: true });
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(0);
  });

  it("--help prints usage and exits 0", () => {
    const { status, stdout } = runCli(repoDir, "", ["--help"]);
    expect(status).toBe(0);
    expect(stdout).toContain("Usage: env-sync");
  });

  it("--version prints version and exits 0", () => {
    const { status, stdout } = runCli(repoDir, "", ["--version"]);
    expect(status).toBe(0);
    expect(stdout.trim().length).toBeGreaterThan(0);
  });

  it("--dry-run previews without applying", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status, stdout } = runCli(repoDir, "\n", ["--dry-run"]);
    expect(status).toBe(2);
    expect(stdout).toContain("Dry run");
    const example = fs.readFileSync(
      path.join(repoDir, ".env.example"),
      "utf-8",
    );
    expect(example).not.toContain("BAZ=");
  });

  it("--yes applies fix without prompting", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status, stdout } = runCli(repoDir, "", ["--yes"]);
    expect(status).toBe(2);
    expect(stdout).toContain(".env.example");
    const example = fs.readFileSync(
      path.join(repoDir, ".env.example"),
      "utf-8",
    );
    expect(example).toContain("BAZ=");
  });

  it("declines cleanly when stdin is closed", () => {
    write(".env", "FOO=bar\nEOFVAR=qux");
    write(".env.example", "FOO=");
    const { status, stderr } = runCli(repoDir, "");
    expect(status).toBe(1);
    expect(stderr).toContain("No interactive terminal");
    const example = fs.readFileSync(
      path.join(repoDir, ".env.example"),
      "utf-8",
    );
    expect(example).not.toContain("EOFVAR=");
  });

  it("exits with git error when not in a git repo", () => {
    const { status, stderr } = runCli(tempRoot, "\n");
    expect(status).toBe(3);
    expect(stderr).toContain("git repository");
  });
});
