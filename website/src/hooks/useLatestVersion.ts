import { useEffect, useState } from "react";

const FALLBACK_VERSION = "1.2.1";

export function useLatestVersion() {
  const [version, setVersion] = useState(FALLBACK_VERSION);

  useEffect(() => {
    let cancelled = false;

    fetch("https://registry.npmjs.org/env-sync-cli/latest", {
      headers: { Accept: "application/json" },
    })
      .then((response) => (response.ok ? response.json() : null))
      .then((data: unknown) => {
        if (
          cancelled ||
          data === null ||
          typeof data !== "object" ||
          !("version" in data)
        ) {
          return;
        }

        const candidate = (data as { version: unknown }).version;

        if (
          typeof candidate === "string" &&
          /^\d+\.\d+\.\d+(?:[-+][0-9A-Za-z.-]+)?$/.test(candidate)
        ) {
          setVersion(candidate);
        }
      })
      .catch(() => {
        // Keep the bundled fallback when the registry is unreachable.
      });

    return () => {
      cancelled = true;
    };
  }, []);

  return version;
}
