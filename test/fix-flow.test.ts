import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { spawnSync, execSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { appendVariablesToEnvExample } from "../src/utils.js";

const CLI = path.resolve("bin/env-sync");

let tempRoot: string;
let repoDir: string;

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

function read(file: string): string {
  return fs.readFileSync(path.join(repoDir, file), "utf-8");
}

function stagedFiles(): string {
  const res = execSync("git diff --cached --name-only", {
    cwd: repoDir,
    encoding: "utf-8",
  });
  return res.trim();
}

beforeAll(() => {
  if (!fs.existsSync("dist/cli.js")) {
    execSync("npm run build", { cwd: path.resolve(".") });
  }
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-fixflow-"));
  repoDir = path.join(tempRoot, "repo");
  fs.mkdirSync(repoDir, { recursive: true });
  execSync("git init -q", { cwd: repoDir });
  execSync("git config user.email test@example.com", { cwd: repoDir });
  execSync("git config user.name test", { cwd: repoDir });
});

afterEach(() => {
  execSync("git reset -q", { cwd: repoDir, stdio: "ignore" });
  for (const f of [".env", ".env.example"]) {
    const p = path.join(repoDir, f);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("1.1 Interactive Fix Flow", () => {
  it("on confirmation, appends VAR_NAME= (name only, no value)", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = read(".env.example");
    expect(example).toContain("BAZ=");
    // name only, no value — BAZ must be appended as "BAZ=" not "BAZ=qux"
    expect(example).not.toContain("BAZ=qux");
    expect(example).toContain("\nBAZ=\n");
  });

  it("appends name only (never the secret value)", () => {
    write(".env", "SECRET=sk_live_12345\nPUBLIC=x");
    write(".env.example", "PUBLIC=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = read(".env.example");
    expect(example).toContain("SECRET=");
    expect(example).not.toContain("sk_live_12345");
  });

  it("appends with newline at end of file", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = read(".env.example");
    expect(example.endsWith("\n")).toBe(true);
    expect(example).toBe("A=\nB=\n");
  });

  it("handles a file that already ends with a newline", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=\n");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = read(".env.example");
    // exactly one newline between A and B, no blank line introduced
    expect(example).toBe("A=\nB=\n");
  });

  it("handles file with no trailing newline", () => {
    write(".env", "A=1\nB=2\nC=3");
    write(".env.example", "A=\nB=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = read(".env.example");
    // B had no trailing newline; C must be on its own clean line
    expect(example).toBe("A=\nB=\nC=\n");
    expect(example.split("\n").toString()).toContain("C=");
  });

  it("appends multiple missing variables, preserving order", () => {
    write(".env", "X=1\nY=2\nZ=3\nW=4");
    write(".env.example", "X=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    const example = read(".env.example");
    const missing = ["Y", "Z", "W"];
    const lines = example
      .split("\n")
      .filter((l) => l.length > 0)
      .map((l) => l.replace("=", ""));
    expect(lines).toEqual(["X", ...missing]);
  });

  it("handles .env.example that doesn't exist: creates it with missing variables", () => {
    write(".env", "A=1\nB=2");
    // no .env.example
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    expect(fs.existsSync(path.join(repoDir, ".env.example"))).toBe(true);
    const example = read(".env.example");
    expect(example).toContain("A=");
    expect(example).toContain("B=");
  });

  it("runs git add .env.example to stage the change", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    expect(stagedFiles()).toContain(".env.example");
  });

  it("stages a newly-created .env.example", () => {
    write(".env", "A=1\nB=2");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    expect(stagedFiles()).toContain(".env.example");
  });

  it("allows commit to proceed with exit code 2 after fix applied", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=");
    const { status } = runCli(repoDir, "\n");
    expect([0, 2]).toContain(status);
    expect(status).toBe(2);
  });

  it("allows commit to proceed with exit code 0 when no missing variables", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=\nB=");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(0);
  });

  it("on decline, leaves commit blocked (exit 1)", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=");
    const { status } = runCli(repoDir, "n\n");
    expect(status).toBe(1);
    // .env.example must not be modified
    expect(read(".env.example")).toBe("A=");
  });

  it("decline does not stage any change", () => {
    write(".env", "A=1\nB=2");
    write(".env.example", "A=");
    const { status } = runCli(repoDir, "n\n");
    expect(status).toBe(1);
    expect(stagedFiles()).not.toContain(".env.example");
  });
});

describe("appendVariablesToEnvExample (unit)", () => {
  it("creates the file when it does not exist", () => {
    const file = path.join(repoDir, "unit-example-created");
    appendVariablesToEnvExample(["FOO", "BAR"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("FOO=\nBAR=\n");
  });

  it("appends VAR_NAME= format without values", () => {
    const file = path.join(repoDir, "unit-example-format");
    appendVariablesToEnvExample(["FOO"], file);
    const content = fs.readFileSync(file, "utf-8");
    expect(content).toBe("FOO=\n");
  });

  it("preserves existing content and appends with newline", () => {
    const file = path.join(repoDir, "unit-example-append");
    fs.writeFileSync(file, "EXISTING=value\n");
    appendVariablesToEnvExample(["NEW"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("EXISTING=value\nNEW=\n");
  });

  it("adds a newline before appending when file has no trailing newline", () => {
    const file = path.join(repoDir, "unit-example-nonewline");
    fs.writeFileSync(file, "EXISTING=value");
    appendVariablesToEnvExample(["NEW"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("EXISTING=value\nNEW=\n");
  });

  it("does not add a blank line when file already ends with newline", () => {
    const file = path.join(repoDir, "unit-example-newline");
    fs.writeFileSync(file, "A=\n");
    appendVariablesToEnvExample(["B"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("A=\nB=\n");
  });

  it("ends the appended content with a trailing newline", () => {
    const file = path.join(repoDir, "unit-example-trailing");
    appendVariablesToEnvExample(["A", "B", "C"], file);
    expect(fs.readFileSync(file, "utf-8").endsWith("\n")).toBe(true);
  });
});
