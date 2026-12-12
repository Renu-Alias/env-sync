import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { spawnSync, execSync } from "node:child_process";
import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";

const CLI = path.resolve("bin/env-sync");
const tempRoot = fs.mkdtempSync(path.join(os.tmpdir(), "env-sync-config-cli-"));

function makeRepo(name: string): string {
  const dir = path.join(tempRoot, name);
  fs.mkdirSync(dir, { recursive: true });
  execSync("git init -q", { cwd: dir });
  execSync("git config user.email test@example.com", { cwd: dir });
  execSync("git config user.name test", { cwd: dir });
  return dir;
}

function write(dir: string, file: string, content: string): void {
  fs.writeFileSync(path.join(dir, file), content);
}

function read(dir: string, file: string): string {
  return fs.readFileSync(path.join(dir, file), "utf-8");
}

function runCli(
  cwd: string,
  args: string[] = [],
  input = "",
): { status: number; stdout: string; stderr: string } {
  const res = spawnSync(process.execPath, [CLI, ...args], {
    cwd,
    input,
    encoding: "utf-8",
  });
  return { status: res.status ?? -1, stdout: res.stdout, stderr: res.stderr };
}

beforeAll(() => {
  if (!fs.existsSync("dist/cli.js")) {
    execSync("npm run build", { cwd: path.resolve(".") });
  }
  fs.mkdirSync(tempRoot, { recursive: true });
});

afterAll(() => {
  fs.rmSync(tempRoot, { recursive: true, force: true });
});

describe("config file CLI integration", () => {
  it("uses files from config when --files is absent", () => {
    const repo = makeRepo("files");
    write(
      repo,
      "env-sync.config.json",
      JSON.stringify({ files: [".env.custom"] }),
    );
    write(repo, ".env.custom", "FOO=1\nBAR=2\n");
    write(repo, ".env.custom.example", "FOO=\n");

    const { status } = runCli(repo, ["--yes"]);
    expect(status).toBe(2);
    expect(read(repo, ".env.custom.example")).toContain("BAR=");
  });

  it("lets --files override config files", () => {
    const repo = makeRepo("override");
    write(
      repo,
      "env-sync.config.json",
      JSON.stringify({ files: [".env.other"] }),
    );
    write(repo, ".env", "FOO=1\nBAR=2\n");
    write(repo, ".env.example", "FOO=\n");
    write(repo, ".env.other", "FOO=1\nOTHER=2\n");
    write(repo, ".env.other.example", "FOO=\n");

    const { status } = runCli(repo, ["--files", ".env", "--yes"]);
    expect(status).toBe(2);
    expect(read(repo, ".env.example")).toContain("BAR=");
    expect(read(repo, ".env.other.example")).not.toContain("OTHER=");
  });

  it("merges config ignore patterns with .env-syncignore and --ignore", () => {
    const repo = makeRepo("ignore");
    write(
      repo,
      "env-sync.config.json",
      JSON.stringify({ ignore: ["CONFIG_*"] }),
    );
    write(repo, ".env-syncignore", "FILE_*\n");
    write(
      repo,
      ".env",
      "FOO=1\nCONFIG_LOCAL=2\nFILE_LOCAL=3\nCLI_LOCAL=4\nBAR=5\n",
    );
    write(repo, ".env.example", "FOO=\n");

    const { status } = runCli(repo, ["--ignore", "CLI_*", "--yes"]);
    expect(status).toBe(2);
    const example = read(repo, ".env.example");
    expect(example).toContain("BAR=");
    expect(example).not.toContain("CONFIG_LOCAL=");
    expect(example).not.toContain("FILE_LOCAL=");
    expect(example).not.toContain("CLI_LOCAL=");
  });

  it("preserves zero-config behavior with an empty config", () => {
    const repo = makeRepo("empty");
    write(repo, "env-sync.config.json", "{}");
    write(repo, ".env", "FOO=1\nBAR=2\n");
    write(repo, ".env.example", "FOO=\n");

    const { status } = runCli(repo, ["--yes"]);
    expect(status).toBe(2);
    expect(read(repo, ".env.example")).toContain("BAR=");
  });

  it("exits 4 on invalid JSON and leaves files untouched", () => {
    const repo = makeRepo("invalid");
    write(repo, "env-sync.config.json", "{ broken");
    write(repo, ".env", "FOO=1\nBAR=2\n");
    write(repo, ".env.example", "FOO=\n");

    const { status, stderr } = runCli(repo, ["--yes"]);
    expect(status).toBe(4);
    expect(stderr).toContain("Invalid env-sync config");
    expect(read(repo, ".env.example")).toBe("FOO=\n");
  });

  it("exits 4 on unknown config options", () => {
    const repo = makeRepo("unknown");
    write(repo, "env-sync.config.json", JSON.stringify({ file: [".env"] }));
    write(repo, ".env", "FOO=1\nBAR=2\n");
    write(repo, ".env.example", "FOO=\n");

    const { status, stderr } = runCli(repo, ["--yes"]);
    expect(status).toBe(4);
    expect(stderr).toContain('unknown option "file"');
  });
});
