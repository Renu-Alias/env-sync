import { describe, it, expect, beforeEach, afterEach } from "vitest";
import { execFileSync, spawnSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { computeDiff } from "../src/diff.js";
import { stageFile } from "../src/git.js";
import { parseEnvContent } from "../src/parser.js";

const CLI = path.resolve("bin/env-sync");
const names = (content: string) => parseEnvContent(content).map((v) => v.name);

let repo: string;

function runCli(args: string[], cwd = repo) {
  return spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    input: "",
    encoding: "utf-8",
  });
}

function git(...args: string[]): string {
  return execFileSync("git", args, { cwd: repo, encoding: "utf-8" }).trim();
}

function write(file: string, content: string | Buffer): void {
  fs.writeFileSync(path.join(repo, file), content);
}

function read(file: string, encoding: BufferEncoding = "utf-8"): string {
  return fs.readFileSync(path.join(repo, file), encoding);
}

beforeEach(() => {
  repo = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-regress-"));
  git("init", "-q");
  git("config", "user.email", "test@example.com");
  git("config", "user.name", "test");
  git("config", "core.autocrlf", "false");
  git("config", "core.hooksPath", ".git/hooks");
});

afterEach(() => {
  fs.rmSync(repo, { recursive: true, force: true });
});

describe("multi-line values", () => {
  it.each(['"', "'", "`"])("skips continuation lines inside %s quotes", (q) => {
    expect(
      names(
        `KEY=${q}-----BEGIN KEY-----\nc2VjcmV0==\n-----END KEY-----${q}\nB=1`,
      ),
    ).toEqual(["KEY", "B"]);
    expect(names(`A=${q}x\ny=z${q} # note\nB=1`)).toEqual(["A", "B"]);
  });

  it("skips unquoted and unterminated PEM blocks", () => {
    expect(
      names("K=-----BEGIN KEY-----\nc2Vj==\n-----END KEY-----\nB=1"),
    ).toEqual(["K", "B"]);
    expect(names('K="-----BEGIN KEY-----\nc2Vj==')).toEqual(["K"]);
  });

  it("treats an unterminated quote as a single-line value", () => {
    expect(names("A='it\nB='x'\nC=1")).toEqual(["A", "B", "C"]);
    expect(names('A="C:\\dir\\"\nB="x"\nC=""')).toEqual(["A", "B", "C"]);
  });

  it("never writes value content to the template", () => {
    write(".env", 'KEY="-----BEGIN KEY-----\nc2VjcmV0==\n-----END KEY-----"\n');
    expect(runCli(["--yes"]).status).toBe(0);
    expect(read(".env.example")).toBe("KEY=\n");
  });

  it("--reverse removes the whole value", () => {
    write(".env", "B=1\n");
    write(".env.example", 'A="one\ntwo=2"\nB=\n');
    expect(runCli(["--reverse", "--yes"]).status).toBe(0);
    expect(read(".env.example")).toBe("B=\n");
  });
});

describe("git hook", () => {
  it("lets the commit through with the fixed template in it", () => {
    write(".gitignore", ".env\n");
    write(".env", "A=1\nB=2\n");
    write(".env.example", "A=\n");
    git("add", ".");
    const posix = (p: string) => p.split(path.sep).join("/");
    fs.writeFileSync(
      path.join(repo, ".git/hooks/pre-commit"),
      `#!/bin/sh\n"${posix(process.execPath)}" "${posix(CLI)}" --yes\n`,
      { mode: 0o755 },
    );
    git("commit", "-q", "-m", "test");
    expect(git("show", "HEAD:.env.example")).toBe("A=\nB=");
  });

  it("does not expand shell syntax in file names", () => {
    const file = "$(touch PWNED).example";
    write(file, "A=\n");
    stageFile(file, repo);
    expect(git("diff", "--cached", "--name-only")).toBe(file);
    expect(fs.existsSync(path.join(repo, "PWNED"))).toBe(false);
  });
});

describe("files", () => {
  it("ignores a UTF-8 BOM", () => {
    write(".env", "\uFEFFA=1\n");
    write(".env.example", "A=\n");
    expect(runCli([]).status).toBe(0);
  });

  it("follows the template's line endings", () => {
    write(".env", "A=1\nB=1\n");
    write(".env.example", "A=\r\n");
    runCli(["--yes"]);
    expect(read(".env.example")).toBe("A=\r\nB=\r\n");
    write(".env.example", "A=\n");
    runCli(["--yes"]);
    expect(read(".env.example")).toBe("A=\nB=\n");
  });

  it("preserves non-UTF-8 bytes", () => {
    write(".env", Buffer.from("B=caf\xe9\nC=1\n", "latin1"));
    write(".env.example", Buffer.from("# caf\xe9\nA=\nB=\n", "latin1"));
    expect(runCli(["--yes"]).status).toBe(0);
    expect(read(".env.example", "latin1")).toBe("# caf\xe9\nA=\nB=\nC=\n");
    expect(runCli(["--reverse", "--yes"]).status).toBe(0);
    expect(read(".env.example", "latin1")).toBe("# caf\xe9\nB=\nC=\n");
  });

  it("stages a template outside the current directory", () => {
    fs.mkdirSync(path.join(repo, "sub"));
    write(".env", "A=1\n");
    const res = runCli(["--files", "../.env", "--yes"], path.join(repo, "sub"));
    expect(res.status).toBe(0);
    expect(git("diff", "--cached", "--name-only")).toBe(".env.example");
  });
});

it("--dry-run previews without asking", () => {
  write(".env", "A=1\n");
  const res = runCli(["--dry-run"]);
  expect(res.status).toBe(2);
  expect(res.stdout).toContain("would add: A");
  expect(res.stderr).not.toContain("(Y/n)");
  expect(fs.existsSync(path.join(repo, ".env.example"))).toBe(false);
});

it("reports a repeatedly defined name once", () => {
  const vars = parseEnvContent("A=1\nA=2");
  expect(computeDiff(vars, []).missing).toEqual(["A"]);
  expect(computeDiff([], vars).extra).toEqual(["A"]);
});
