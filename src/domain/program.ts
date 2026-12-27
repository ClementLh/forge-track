import { exerciseTemplates, type ExerciseTemplate } from "./exercises";

export type ProgramMode = "balanced" | "strength" | "hypertrophy";
export type TrainingDay = {
  id: string;
  weekday: string;
  title: string;
  category: "strength" | "crossfit" | "rest";
  focus: string;
  exercises: string[];
  templates?: ExerciseTemplate[];
  mode?: ProgramMode;
};

// Public source code must contain only a neutral starter template.
// Personal programmes are stored locally and transferred through a private backup.
export const initialProgram: TrainingDay[] = [
  { id: "monday-push", weekday: "LUN", title: "Musculation", category: "strength", focus: "Séance à personnaliser", exercises: [] },
  { id: "tuesday-crossfit", weekday: "MAR", title: "CrossFit", category: "crossfit", focus: "WOD · à renseigner après la séance", exercises: [] },
  { id: "wednesday-lower", weekday: "MER", title: "Musculation", category: "strength", focus: "Séance à personnaliser", exercises: [] },
  { id: "thursday-crossfit", weekday: "JEU", title: "CrossFit", category: "crossfit", focus: "WOD · à renseigner après la séance", exercises: [] },
  { id: "friday-pull", weekday: "VEN", title: "Musculation", category: "strength", focus: "Séance à personnaliser", exercises: [] },
  { id: "saturday-rest", weekday: "SAM", title: "Repos", category: "rest", focus: "Récupération", exercises: [] },
  { id: "sunday-rest", weekday: "DIM", title: "Repos", category: "rest", focus: "Récupération", exercises: [] }
];

const STORAGE_KEY = "forgetrack-program-v1";
const HISTORY_KEY = "forgetrack-program-history-v1";

function normalizeDay(day: TrainingDay): TrainingDay {
  return {
    ...day,
    mode: day.mode ?? "balanced",
    templates: (day.templates ?? exerciseTemplates[day.id] ?? []).map((exercise) => ({ ...exercise })),
    exercises: [...day.exercises]
  };
}

export function loadProgram(): TrainingDay[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return initialProgram.map(normalizeDay);
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length !== 7) return initialProgram.map(normalizeDay);
    const valid = parsed.every((day) => typeof day === "object" && day !== null &&
      typeof (day as TrainingDay).id === "string" &&
      typeof (day as TrainingDay).weekday === "string" &&
      typeof (day as TrainingDay).title === "string" &&
      ["strength", "crossfit", "rest"].includes((day as TrainingDay).category) &&
      Array.isArray((day as TrainingDay).exercises));
    return valid ? (parsed as TrainingDay[]).map(normalizeDay) : initialProgram.map(normalizeDay);
  } catch {
    return initialProgram.map(normalizeDay);
  }
}

export function saveProgram(days: TrainingDay[]): void {
  const snapshot = { savedAt: new Date().toISOString(), days: loadProgram() };
  try {
    const previous = JSON.parse(window.localStorage.getItem(HISTORY_KEY) ?? "[]") as unknown;
    const history = Array.isArray(previous) ? previous : [];
    window.localStorage.setItem(HISTORY_KEY, JSON.stringify([snapshot, ...history].slice(0, 10)));
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(days));
  } catch {
    throw new Error("Impossible d'enregistrer le programme sur cet appareil.");
  }
}

export function loadPreviousProgram(): TrainingDay[] | null {
  try {
    const raw = window.localStorage.getItem(HISTORY_KEY);
    if (!raw) return null;
    const history: unknown = JSON.parse(raw);
    if (!Array.isArray(history) || history.length === 0) return null;
    const first = history[0] as { days?: unknown };
    if (!first || !Array.isArray(first.days) || first.days.length !== 7) return null;
    const valid = first.days.every((day) => typeof day === "object" && day !== null &&
      typeof (day as TrainingDay).id === "string" &&
      typeof (day as TrainingDay).weekday === "string" &&
      typeof (day as TrainingDay).title === "string" &&
      ["strength", "crossfit", "rest"].includes((day as TrainingDay).category) &&
      Array.isArray((day as TrainingDay).exercises));
    return valid ? (first.days as TrainingDay[]).map(normalizeDay) : null;
  } catch {
    return null;
  }
}

export function getTodayProgramDay(date = new Date()): TrainingDay {
  const dayIndex = date.getDay() === 0 ? 6 : date.getDay() - 1;
  return loadProgram()[dayIndex] ?? initialProgram[dayIndex] ?? initialProgram[0];
}
