import type { DiffResult, EnvVariable } from "./types.js";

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
