export type FitTarget = {
  ready: boolean;
  approximate: boolean;
  formulaVersion: string;
  targetKcal: number | null;
  proteinTargetG: number | null;
  warning: string;
};
export function calculateFitTarget(input?: Record<string, unknown>): FitTarget;
export function normalizeFitProfile(input?: Record<string, unknown>): Record<string, unknown>;
