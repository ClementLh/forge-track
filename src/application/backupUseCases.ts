import { loadProgram, saveProgram, type TrainingDay } from "../domain/program";
import {
  database,
  type BodyMeasurement,
  type MaxRecord,
  type StoredWorkout,
  type WorkoutDraft
} from "../data/database";

export interface ForgeTrackBackup {
  schemaVersion: 1;
  exportedAt: string;
  workouts: StoredWorkout[];
  maxRecords: MaxRecord[];
  bodyMeasurements: BodyMeasurement[];
  activeWorkoutDraft: WorkoutDraft | null;
  program: TrainingDay[];
}

export async function createBackup(): Promise<ForgeTrackBackup> {
  const [workouts, maxRecords, bodyMeasurements, activeWorkoutDraft] = await Promise.all([
    database.workouts.toArray(),
    database.maxRecords.toArray(),
    database.bodyMeasurements.toArray(),
    database.workoutDrafts.get("active")
  ]);
  return {
    schemaVersion: 1,
    exportedAt: new Date().toISOString(),
    workouts,
    maxRecords,
    bodyMeasurements,
    activeWorkoutDraft: activeWorkoutDraft ?? null,
    program: loadProgram()
  };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isString(value: unknown): value is string {
  return typeof value === "string";
}

function isNullableNumber(value: unknown): value is number | null {
  return value === null || (typeof value === "number" && Number.isFinite(value));
}

function isWorkout(value: unknown): value is StoredWorkout {
  if (!isRecord(value) || !isString(value.id) || !isString(value.programDayId) ||
      !isString(value.title) || !isString(value.startedAt) || !isString(value.completedAt) ||
      !isString(value.notes) || !Array.isArray(value.exercises)) return false;

  const exercisesValid = value.exercises.every((exercise) => {
    if (!isRecord(exercise) || !isString(exercise.exerciseId) || !isString(exercise.name) ||
        typeof exercise.targetSets !== "number" || !isString(exercise.repRange) ||
        typeof exercise.restSeconds !== "number" || !Array.isArray(exercise.sets)) return false;
    return exercise.sets.every((set) => isRecord(set) && isString(set.id) &&
      typeof set.setNumber === "number" && isNullableNumber(set.reps) &&
      isNullableNumber(set.loadKg) && isNullableNumber(set.rir) && typeof set.completed === "boolean");
  });

  if (!exercisesValid) return false;
  if (value.wod === undefined) return true;
  const wod = value.wod;
  return isRecord(wod) && isString(wod.description) && isNullableNumber(wod.durationMinutes) &&
    isString(wod.score) && isNullableNumber(wod.intensity) && Array.isArray(wod.muscleGroups) &&
    wod.muscleGroups.every(isString) && isNullableNumber(wod.fatigue) &&
    isNullableNumber(wod.soreness) && typeof wod.painReported === "boolean";
}

function isWorkoutDraft(value: unknown): value is WorkoutDraft {
  if (!isRecord(value) || value.id !== "active" || !isString(value.updatedAt) || value.wod === undefined) return false;
  return isWorkout({
    ...value,
    title: "Active draft",
    startedAt: value.updatedAt,
    completedAt: value.updatedAt
  });
}

function isMaxRecord(value: unknown): value is MaxRecord {
  return isRecord(value) && isString(value.id) && isString(value.exerciseId) &&
    isString(value.exerciseName) && typeof value.loadKg === "number" &&
    typeof value.reps === "number" && typeof value.estimated1RM === "number" &&
    isString(value.recordedAt) && isString(value.note) &&
    (value.source === "baseline" || value.source === "manual");
}

function isBodyMeasurement(value: unknown): value is BodyMeasurement {
  return isRecord(value) && isString(value.id) && isString(value.recordedAt) &&
    isNullableNumber(value.weightKg) && isNullableNumber(value.waistCm) &&
    isNullableNumber(value.armCm) && isNullableNumber(value.forearmCm) &&
    isNullableNumber(value.shouldersCm) && isNullableNumber(value.chestCm) &&
    isNullableNumber(value.thighsCm) && isString(value.note);
}

function isTrainingDay(value: unknown): value is TrainingDay {
  if (!isRecord(value) || !isString(value.id) || !isString(value.weekday) || !isString(value.title) ||
      !isString(value.focus) || !["strength", "crossfit", "rest"].includes(String(value.category)) ||
      !Array.isArray(value.exercises) || !value.exercises.every(isString)) return false;
  if (value.mode !== undefined && !["balanced", "strength", "hypertrophy"].includes(String(value.mode))) return false;
  if (value.templates === undefined) return true;
  return Array.isArray(value.templates) && value.templates.every((item) => isRecord(item) &&
    isString(item.id) && isString(item.name) && typeof item.targetSets === "number" &&
    Number.isInteger(item.targetSets) && item.targetSets > 0 && isString(item.repRange) &&
    typeof item.restSeconds === "number" && Number.isFinite(item.restSeconds) && item.restSeconds > 0);
}

export async function restoreBackup(payload: unknown): Promise<void> {
  if (!isRecord(payload) || payload.schemaVersion !== 1 ||
      !Array.isArray(payload.workouts) || !Array.isArray(payload.maxRecords) ||
      !Array.isArray(payload.bodyMeasurements)) {
    throw new Error("Fichier ForgeTrack invalide ou version non prise en charge.");
  }

  if (!payload.workouts.every(isWorkout) || !payload.maxRecords.every(isMaxRecord) ||
      !payload.bodyMeasurements.every(isBodyMeasurement)) {
    throw new Error("Le fichier contient des entrées invalides ou incomplètes.");
  }

  if (payload.program !== undefined && (!Array.isArray(payload.program) || payload.program.length !== 7 || !payload.program.every(isTrainingDay))) {
    throw new Error("Le programme contenu dans la sauvegarde est invalide.");
  }
  const program = payload.program as TrainingDay[] | undefined;

  const draftValue = payload.activeWorkoutDraft;
  if (draftValue !== undefined && draftValue !== null && !isWorkoutDraft(draftValue)) {
    throw new Error("Le brouillon de séance contenu dans la sauvegarde est invalide.");
  }

  const workouts = payload.workouts as StoredWorkout[];
  const maxRecords = payload.maxRecords as MaxRecord[];
  const bodyMeasurements = payload.bodyMeasurements as BodyMeasurement[];
  const activeWorkoutDraft = draftValue === undefined || draftValue === null
    ? undefined
    : draftValue as WorkoutDraft;

  await database.transaction(
    "rw",
    database.workouts,
    database.maxRecords,
    database.bodyMeasurements,
    database.workoutDrafts,
    async () => {
      await Promise.all([
        database.workouts.clear(),
        database.maxRecords.clear(),
        database.bodyMeasurements.clear(),
        database.workoutDrafts.clear()
      ]);
      await Promise.all([
        database.workouts.bulkPut(workouts),
        database.maxRecords.bulkPut(maxRecords),
        database.bodyMeasurements.bulkPut(bodyMeasurements),
        ...(activeWorkoutDraft ? [database.workoutDrafts.put(activeWorkoutDraft)] : [])
      ]);
    }
  );

  if (program) saveProgram(program);
}
