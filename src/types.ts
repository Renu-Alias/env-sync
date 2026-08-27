export interface EnvVariable {
  name: string;
  line: number;
}

export interface DiffResult {
  missing: string[];
}

export type PromptResponse = "yes" | "no";

export interface GitOperationResult {
  success: boolean;
  error?: string;
}
