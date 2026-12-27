import type { TrainingDay } from "./program";

export interface CoachProgramProposal {
  format: "forgetrack-program-proposal";
  schemaVersion: 1;
  rationale: string;
  program: TrainingDay[];
}

export interface ProgramDayChange {
  id: string;
  before: TrainingDay;
  after: TrainingDay;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isTemplate(value: unknown): boolean {
  if (!isRecord(value)) return false;
  return typeof value.id === "string" && value.id.length > 0 &&
    typeof value.name === "string" && value.name.length > 0 && value.name.length <= 100 &&
    typeof value.targetSets === "number" && Number.isInteger(value.targetSets) &&
    value.targetSets >= 1 && value.targetSets <= 10 &&
    typeof value.repRange === "string" && value.repRange.length > 0 && value.repRange.length <= 20 &&
    typeof value.restSeconds === "number" && Number.isFinite(value.restSeconds) &&
    value.restSeconds >= 15 && value.restSeconds <= 600;
}

function isTrainingDay(value: unknown): value is TrainingDay {
  if (!isRecord(value) || typeof value.id !== "string" || typeof value.weekday !== "string" ||
      typeof value.title !== "string" || value.title.length > 80 || typeof value.focus !== "string" || value.focus.length > 200 ||
      !["strength", "crossfit", "rest"].includes(String(value.category)) ||
      !Array.isArray(value.exercises) || !value.exercises.every((item) => typeof item === "string")) return false;
  if (value.mode !== undefined && !["balanced", "strength", "hypertrophy"].includes(String(value.mode))) return false;
  if (value.templates !== undefined && (!Array.isArray(value.templates) || !value.templates.every(isTemplate) ||
      new Set(value.templates.map((template) => (template as Record<string, unknown>).id)).size !== value.templates.length)) return false;
  if (value.category !== "strength" && Array.isArray(value.templates) && value.templates.length > 0) return false;
  return true;
}

export function parseCoachProgramProposal(value: unknown, currentProgram: readonly TrainingDay[]): CoachProgramProposal {
  if (!isRecord(value) || value.format !== "forgetrack-program-proposal" || value.schemaVersion !== 1 ||
      typeof value.rationale !== "string" || value.rationale.length > 1500 || !Array.isArray(value.program) ||
      value.program.length !== currentProgram.length || !value.program.every(isTrainingDay)) {
    throw new Error("Ce fichier n'est pas une proposition ForgeTrack valide.");
  }

  const proposed = value.program as TrainingDay[];
  const proposedIds = proposed.map((day) => day.id);
  const currentIds = currentProgram.map((day) => day.id);
  if (new Set(proposedIds).size !== proposedIds.length ||
      proposedIds.some((id, index) => id !== currentIds[index]) ||
      proposed.some((day, index) => day.weekday !== currentProgram[index].weekday)) {
    throw new Error("La proposition doit conserver les sept journées dans le même ordre et leurs jours. Les déplacements de séances restent à valider dans le programme.");
  }

  return {
    format: "forgetrack-program-proposal",
    schemaVersion: 1,
    rationale: value.rationale,
    program: proposed.map((day, index) => ({
      ...day,
      mode: day.mode ?? currentProgram[index].mode ?? "balanced",
      exercises: [...day.exercises],
      templates: (day.templates ?? currentProgram[index].templates)?.map((template) => ({ ...template }))
    }))
  };
}

function comparable(day: TrainingDay): string {
  return JSON.stringify({
    weekday: day.weekday,
    title: day.title,
    category: day.category,
    focus: day.focus,
    exercises: day.exercises,
    mode: day.mode ?? "balanced",
    templates: (day.templates ?? []).map((exercise) => ({
      id: exercise.id,
      name: exercise.name,
      targetSets: exercise.targetSets,
      repRange: exercise.repRange,
      restSeconds: exercise.restSeconds
    }))
  });
}

export function getProgramDayChanges(current: readonly TrainingDay[], proposed: readonly TrainingDay[]): ProgramDayChange[] {
  const proposedById = new Map(proposed.map((day) => [day.id, day]));
  return current.flatMap((before) => {
    const after = proposedById.get(before.id);
    return after && comparable(before) !== comparable(after) ? [{ id: before.id, before, after }] : [];
  });
}

export function mergeSelectedProgramChanges(
  current: readonly TrainingDay[],
  changes: readonly ProgramDayChange[],
  selectedIds: readonly string[]
): TrainingDay[] {
  const selected = new Set(selectedIds);
  const replacements = new Map(changes.filter((change) => selected.has(change.id)).map((change) => [change.id, change.after]));
  return current.map((day) => {
    const replacement = replacements.get(day.id);
    return replacement ? {
      ...replacement,
      exercises: [...replacement.exercises],
      templates: replacement.templates?.map((template) => ({ ...template }))
    } : day;
  });
}
