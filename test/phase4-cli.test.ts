import { describe, it, expect, beforeAll, afterAll, afterEach } from "vitest";
import { spawnSync, execSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { removeVariablesFromEnvExample } from "../src/utils.js";

const CLI = path.resolve("bin/env-sync");

let tempRoot: string;
let repoDir: string;
let nonRepoDir: string;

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

function writeIn(dir: string, file: string, content: string): void {
  fs.writeFileSync(path.join(dir, file), content);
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

const CLEANUP_FILES = [
  ".env",
  ".env.example",
  ".env.local",
  ".env.local.example",
  ".env.production",
  ".env.production.example",
  ".env-syncignore",
];

beforeAll(() => {
  if (!fs.existsSync("dist/cli.js")) {
    execSync("npm run build", { cwd: path.resolve(".") });
  }
  tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-p4-"));
  repoDir = path.join(tempRoot, "repo");
  nonRepoDir = path.join(tempRoot, "non-repo");
  fs.mkdirSync(repoDir, { recursive: true });
  fs.mkdirSync(nonRepoDir, { recursive: true });
  execSync("git init -q", { cwd: repoDir });
  execSync("git config user.email test@example.com", { cwd: repoDir });
  execSync("git config user.name test", { cwd: repoDir });
});

afterEach(() => {
  execSync("git reset -q", { cwd: repoDir, stdio: "ignore" });
  for (const f of CLEANUP_FILES) {
    const p = path.join(repoDir, f);
    if (fs.existsSync(p)) fs.unlinkSync(p);
  }
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("Phase 4 — --ci mode", () => {
  it("exits 1 on forward drift without prompting and changes nothing", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status, stderr, stdout } = runCli(repoDir, "\n", ["--ci"]);
    expect(status).toBe(1);
    expect(stderr).toContain("BAZ");
    expect(stderr).toContain("CI check failed");
    expect(stdout).not.toContain("Add missing variables");
    expect(read(".env.example")).toBe("FOO=");
  });

  it("exits 0 when in sync", () => {
    write(".env", "FOO=bar");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n", ["--ci"]);
    expect(status).toBe(0);
  });

  it("works outside a git repository (no staging needed)", () => {
    writeIn(nonRepoDir, ".env", "FOO=bar\nBAZ=qux");
    writeIn(nonRepoDir, ".env.example", "FOO=");
    const { status } = runCli(nonRepoDir, "\n", ["--ci"]);
    expect(status).toBe(1);
  });

  it("exits 0 when drift is ignored", () => {
    write(".env", "FOO=bar\nLOCAL_X=1");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n", ["--ci", "--ignore", "LOCAL_*"]);
    expect(status).toBe(0);
  });
});

describe("Phase 4 — --reverse mode", () => {
  it("reports variables in .env.example missing from .env", () => {
    write(".env", "FOO=bar");
    write(".env.example", "FOO=\nSTALE=");
    const { status, stderr } = runCli(repoDir, "\n", [
      "--reverse",
      "--dry-run",
    ]);
    expect([1, 2]).toContain(status);
    expect(stderr).toContain("found in .env.example but missing from .env");
    expect(stderr).toContain("STALE");
    expect(status).toBe(2);
  });

  it("exits 1 when the user declines removal", () => {
    write(".env", "FOO=bar");
    write(".env.example", "FOO=\nSTALE=");
    const { status } = runCli(repoDir, "n\n", ["--reverse"]);
    expect(status).toBe(1);
    expect(read(".env.example")).toBe("FOO=\nSTALE=");
  });

  it("exits 2 on confirmation, removes the line, and stages the file", () => {
    write(".env", "FOO=bar");
    write(".env.example", "FOO=\nSTALE=");
    const { status, stdout } = runCli(repoDir, "\n", ["--reverse"]);
    expect(status).toBe(2);
    expect(read(".env.example")).toBe("FOO=\n");
    expect(stagedFiles()).toContain(".env.example");
    expect(stdout).toContain(".env.example updated and staged");
  });

  it("keeps comments and non-matching variables when removing", () => {
    write(".env", "FOO=bar\nKEEP=whatever");
    write(".env.example", "# lead\nexport FOO=1\n\nSTALE=x\nKEEP=y");
    const { status } = runCli(repoDir, "\n", ["--reverse"]);
    expect(status).toBe(2);
    expect(read(".env.example")).toBe("# lead\nexport FOO=1\n\nKEEP=y\n");
  });

  it("dry-run previews removal without modifying the file", () => {
    write(".env", "FOO=bar");
    write(".env.example", "FOO=\nSTALE=");
    const { status, stdout } = runCli(repoDir, "\n", [
      "--reverse",
      "--dry-run",
    ]);
    expect(status).toBe(2);
    expect(stdout).toContain("would remove: STALE");
    expect(read(".env.example")).toBe("FOO=\nSTALE=");
  });

  it("respects ignore patterns in reverse mode", () => {
    write(".env", "FOO=bar");
    write(".env.example", "FOO=\nSTALE=");
    const { status } = runCli(repoDir, "\n", [
      "--reverse",
      "--ignore",
      "STALE",
    ]);
    expect(status).toBe(0);
  });

  it("exits 0 when there is no reverse drift", () => {
    write(".env", "FOO=bar\nKEEP=x");
    write(".env.example", "FOO=\nKEEP=");
    const { status } = runCli(repoDir, "\n", ["--reverse"]);
    expect(status).toBe(0);
  });
});

describe("Phase 4 — --files mode", () => {
  it("checks each listed file against <file>.example", () => {
    write(".env", "FOO=1\nBAR=2");
    write(".env.local", "LOCAL_A=1");
    write(".env.example", "FOO=");
    const { status, stderr } = runCli(repoDir, "\n", [
      "--ci",
      "--files",
      ".env,.env.local",
    ]);
    expect(status).toBe(1);
    expect(stderr).toContain("found in .env but missing from .env.example");
    expect(stderr).toContain(
      "found in .env.local but missing from .env.local.example",
    );
  });

  it("applies fixes to every drift pair on confirmation and stages them", () => {
    write(".env", "FOO=1\nBAR=2");
    write(".env.local", "LOCAL_A=1");
    write(".env.example", "FOO=");
    const { status, stdout } = runCli(repoDir, "\n", [
      "--files",
      ".env,.env.local",
    ]);
    expect(status).toBe(2);
    expect(read(".env.example")).toBe("FOO=\nBAR=\n");
    expect(read(".env.local.example")).toBe("LOCAL_A=\n");
    expect(stagedFiles()).toContain(".env.local.example");
    expect(stagedFiles()).toContain(".env.example");
    expect(stdout).toContain("Commit proceeding");
  });

  it("supports the --files=.env,.env.local form", () => {
    write(".env", "FOO=1");
    write(".env.example", "FOO=");
    write(".env.local", "LOCAL_A=1");
    const { status, stderr } = runCli(repoDir, "\n", [
      "--ci",
      "--files=.env,.env.local",
    ]);
    expect(status).toBe(1);
    expect(stderr).toContain("LOCAL_A");
  });

  it("skips listed files that do not exist", () => {
    write(".env", "FOO=1");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n", [
      "--ci",
      "--files",
      ".env,.env.local,env.missing",
    ]);
    expect(status).toBe(0);
  });

  it("exits 0 when none of the listed files exist", () => {
    const { status, stdout } = runCli(repoDir, "\n", [
      "--files",
      ".env.missing,.env.also-missing",
    ]);
    expect(status).toBe(0);
    expect(stdout).toContain("nothing to check");
  });

  it("reports a missing value for --files", () => {
    const { status, stderr } = runCli(repoDir, "\n", ["--files"]);
    expect(status).toBe(1);
    expect(stderr).toContain("--files requires a value");
  });
});

describe("Phase 4 — --ignore mode", () => {
  it("ignores a single named variable", () => {
    write(".env", "FOO=bar\nBAZ=qux");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n", ["--ci", "--ignore", "BAZ"]);
    expect(status).toBe(0);
  });

  it("ignores glob patterns", () => {
    write(".env", "FOO=bar\nLOCAL_ONE=1\nLOCAL_TWO=2");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n", ["--ci", "--ignore", "LOCAL_*"]);
    expect(status).toBe(0);
  });

  it("reads patterns from .env-syncignore", () => {
    write(".env", "FOO=bar\nSECRET_X=a\nPUBLIC=b");
    write(".env.example", "FOO=");
    write(".env-syncignore", "# local-only\nSECRET_X\n");
    const { status } = runCli(repoDir, "\n");
    expect(status).toBe(2);
    expect(read(".env.example")).toContain("PUBLIC=");
    expect(read(".env.example")).not.toContain("SECRET_X");
  });

  it("mix of exact and glob patterns is honoured", () => {
    write(".env", "FOO=1\nLOCKED=2\nLOCAL_DEBUG=3");
    write(".env.example", "FOO=");
    const { status } = runCli(repoDir, "\n", [
      "--ci",
      "--ignore",
      "LOCKED,LOCAL_*",
    ]);
    expect(status).toBe(0);
  });

  it("reports a missing value for --ignore", () => {
    const { status, stderr } = runCli(repoDir, "\n", ["--ci", "--ignore"]);
    expect(status).toBe(1);
    expect(stderr).toContain("--ignore requires a value");
  });
});

describe("Phase 4 — help text", () => {
  it("--help lists the new flags", () => {
    const { status, stdout } = runCli(repoDir, "", ["--help"]);
    expect(status).toBe(0);
    expect(stdout).toContain("--ci");
    expect(stdout).toContain("--reverse");
    expect(stdout).toContain("--files");
    expect(stdout).toContain("--ignore");
  });
});

describe("removeVariablesFromEnvExample (unit)", () => {
  it("removes the matching line and preserves others", () => {
    const file = path.join(repoDir, "remove-basic");
    fs.writeFileSync(file, "A=1\nB=2\nC=3\n");
    const removed = removeVariablesFromEnvExample(["B"], file);
    expect(removed).toBe(true);
    expect(fs.readFileSync(file, "utf-8")).toBe("A=1\nC=3\n");
  });

  it("returns false when nothing matches", () => {
    const file = path.join(repoDir, "remove-none");
    fs.writeFileSync(file, "A=1\nB=2\n");
    const removed = removeVariablesFromEnvExample(["ZZZ"], file);
    expect(removed).toBe(false);
    expect(fs.readFileSync(file, "utf-8")).toBe("A=1\nB=2\n");
  });

  it("returns false when the file does not exist", () => {
    const removed = removeVariablesFromEnvExample(
      ["A"],
      path.join(repoDir, "remove-missing"),
    );
    expect(removed).toBe(false);
  });

  it("keeps comments and blank lines", () => {
    const file = path.join(repoDir, "remove-comments");
    fs.writeFileSync(file, "# header\n\nA=1\nB=2\n");
    removeVariablesFromEnvExample(["A"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("# header\n\nB=2\n");
  });

  it("matches export-prefixed lines", () => {
    const file = path.join(repoDir, "remove-export");
    fs.writeFileSync(file, "export A=1\nB=2\n");
    removeVariablesFromEnvExample(["A"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("B=2\n");
  });

  it("preserves CRLF line endings", () => {
    const file = path.join(repoDir, "remove-crlf");
    fs.writeFileSync(file, "A=1\r\nB=2\r\nC=3\r\n");
    removeVariablesFromEnvExample(["B"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("A=1\r\nC=3\r\n");
  });

  it("never inspects values, only names", () => {
    const file = path.join(repoDir, "remove-values");
    fs.writeFileSync(file, "SECRET=sk_live_12345\nPUBLIC=x\n");
    removeVariablesFromEnvExample(["SECRET"], file);
    const content = fs.readFileSync(file, "utf-8");
    expect(content).not.toContain("SECRET");
    expect(content).toBe("PUBLIC=x\n");
  });

  it("removing all lines leaves an empty file", () => {
    const file = path.join(repoDir, "remove-all");
    fs.writeFileSync(file, "A=1\nB=2\n");
    removeVariablesFromEnvExample(["A", "B"], file);
    expect(fs.readFileSync(file, "utf-8")).toBe("");
  });
});
