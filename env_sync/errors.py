"""Custom exception classes for env-sync."""


class EnvSyncError(Exception):
    """Base exception for all env-sync errors."""

    def __init__(self, message: str) -> None:
        super().__init__(message)
        self.name = "EnvSyncError"


class FileReadError(EnvSyncError):
    """Raised when a file cannot be read."""

    def __init__(self, file_path: str, cause: Exception | None = None) -> None:
        super().__init__(f"Failed to read file: {file_path}")
        self.name = "FileReadError"
        self.file_path = file_path
        self.__cause__ = cause


class FileWriteError(EnvSyncError):
    """Raised when a file cannot be written."""

    def __init__(self, file_path: str, cause: Exception | None = None) -> None:
        super().__init__(f"Failed to write file: {file_path}")
        self.name = "FileWriteError"
        self.file_path = file_path
        self.__cause__ = cause


class GitError(EnvSyncError):
    """Raised when a git operation fails."""

    def __init__(self, message: str, cause: Exception | None = None) -> None:
        super().__init__(f"Git operation failed: {message}")
        self.name = "GitError"
        self.__cause__ = cause


class NotInGitRepoError(EnvSyncError):
    """Raised when not inside a git repository."""

    def __init__(self) -> None:
        super().__init__("Not inside a git repository.")
        self.name = "NotInGitRepoError"


class GitNotInstalledError(EnvSyncError):
    """Raised when git is not installed."""

    def __init__(self) -> None:
        super().__init__("Git is not installed or not found in PATH.")
        self.name = "GitNotInstalledError"


class ConfigError(EnvSyncError):
    """Raised when env-sync.config.json is unreadable or invalid."""

    def __init__(self, config_path: str, detail: str) -> None:
        super().__init__(f"Invalid env-sync config: {config_path} ({detail})")
        self.name = "ConfigError"
        self.config_path = config_path
