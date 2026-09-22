export interface EnvVariable {
  name: string;
  line: number;
}

export interface DiffResult {
  missing: string[];
  extra: string[];
}

export interface EnvFilePair {
  envPath: string;
  templatePath: string;
  envDisplay: string;
  templateDisplay: string;
}

export interface DriftFinding {
  pair: EnvFilePair;
  names: string[];
}

export type PromptResponse = "yes" | "no";

export interface GitOperationResult {
  success: boolean;
  error?: string;
}
