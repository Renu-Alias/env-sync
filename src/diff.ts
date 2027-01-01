import type { DiffResult, EnvVariable } from "./types.js";

/**
 * Computes the set difference between variables in `.env` and `.env.example`.
 *
 * `missing` holds names present in `.env` but absent from `.env.example`
 * (forward drift). `extra` holds names present in `.env.example` but absent
 * from `.env` (reverse drift).
 *
 * @param envVars - Variables parsed from the `.env` file.
 * @param exampleVars - Variables parsed from the `.env.example` file.
 * @returns Both directions of drift between the two files.
 */
export function computeDiff(
  envVars: EnvVariable[],
  exampleVars: EnvVariable[],
): DiffResult {
  const envNames = new Set(envVars.map((v) => v.name));
  const exampleNames = new Set(exampleVars.map((v) => v.name));

  // Iterating the sets reports a name once even if it is defined repeatedly.
  const missing = [...envNames].filter((name) => !exampleNames.has(name));
  const extra = [...exampleNames].filter((name) => !envNames.has(name));

  return { missing, extra };
}
