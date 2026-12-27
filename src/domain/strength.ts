import type { MaxRecord } from "../data/database";
import type { MovementOption } from "../config/movements";

export function targetReps(repRange: string): number {
  const match = /\d+/.exec(repRange);
  return match?.[0] === undefined ? 8 : Number(match[0]);
}

export function suggestedLoad(max: MaxRecord | undefined, repRange: string): number | null {
  if (max === undefined) return null;
  const reps = targetReps(repRange);
  // Two reps in reserve are included to keep the target conservative.
  const estimatedWorkingLoad = max.estimated1RM / (1 + (reps + 2) / 30);
  return Math.floor(estimatedWorkingLoad / 2.5) * 2.5;
}

export function formatDate(value: string): string {
  return new Date(value).toLocaleDateString("fr-FR", {
    day: "2-digit",
    month: "short",
    year: "numeric"
  });
}

export function formatRecordDate(record: MaxRecord): string {
  return record.source === "baseline" ? "Référence initiale" : formatDate(record.recordedAt);
}

export function estimateOneRepMax(loadKg: number, reps: number): number {
  return reps === 1 ? loadKg : loadKg * (1 + reps / 30);
}

export function createMaxRecord(
  movement: MovementOption,
  loadKg: number,
  reps: number,
  recordedAt: string,
  note: string
): MaxRecord {
  return {
    id: crypto.randomUUID(),
    exerciseId: movement.id,
    exerciseName: movement.name,
    loadKg,
    reps,
    estimated1RM: estimateOneRepMax(loadKg, reps),
    recordedAt,
    note,
    source: "manual"
  };
}
