import type { DiffResult, EnvVariable } from "./types.js";

/**
 * Computes the set difference between variables in `.env` and `.env.example`.
 *
 * @param envVars - Variables parsed from the `.env` file.
 * @param exampleVars - Variables parsed from the `.env.example` file.
 * @returns The list of variable names present in `.env` but missing from `.env.example`.
 */
export function computeDiff(
  envVars: EnvVariable[],
  exampleVars: EnvVariable[],
): DiffResult {
  const exampleNames = new Set(exampleVars.map((v) => v.name));
  const missing = envVars
    .filter((v) => !exampleNames.has(v.name))
    .map((v) => v.name);

  return { missing };
}
