export class EnvSyncError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "EnvSyncError";
  }
}

export class FileReadError extends EnvSyncError {
  constructor(filePath: string, cause?: Error) {
    super(`Failed to read file: ${filePath}`);
    this.name = "FileReadError";
    this.cause = cause;
  }
}

export class FileWriteError extends EnvSyncError {
  constructor(filePath: string, cause?: Error) {
    super(`Failed to write file: ${filePath}`);
    this.name = "FileWriteError";
    this.cause = cause;
  }
}

export class GitError extends EnvSyncError {
  constructor(message: string, cause?: Error) {
    super(`Git operation failed: ${message}`);
    this.name = "GitError";
    this.cause = cause;
  }
}

export class NotInGitRepoError extends EnvSyncError {
  constructor() {
    super("Not inside a git repository.");
    this.name = "NotInGitRepoError";
  }
}

export class GitNotInstalledError extends EnvSyncError {
  constructor() {
    super("Git is not installed or not found in PATH.");
    this.name = "GitNotInstalledError";
  }
}

export class ConfigError extends EnvSyncError {
  constructor(configPath: string, detail: string) {
    super(`Invalid env-sync config: ${configPath} (${detail})`);
    this.name = "ConfigError";
  }
}
