"""env-sync — keep .env and .env.example in sync."""

from importlib.metadata import PackageNotFoundError, version

try:
    __version__ = version("env-sync-cli")
except PackageNotFoundError:
    __version__ = "0.0.0-dev"
