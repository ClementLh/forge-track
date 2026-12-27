import { exerciseTemplates } from "./exercises";
import type { TrainingDay } from "./program";
import type { LoggedExercise, MaxRecord } from "../data/database";
import { suggestedLoad, targetReps } from "./strength";

export function createExercisesForDay(
  day: TrainingDay,
  maxRecords: readonly MaxRecord[] = []
): LoggedExercise[] {
  if (day.category !== "strength") return [];
  return (day.templates ?? exerciseTemplates[day.id] ?? []).map((exercise): LoggedExercise => {
    const latestMax = maxRecords
      .filter((record) => record.exerciseId === exercise.id)
      .sort((left, right) => right.recordedAt.localeCompare(left.recordedAt))[0];
    const loadKg = suggestedLoad(latestMax, exercise.repRange);
    const reps = targetReps(exercise.repRange);

    return {
      ...exercise,
      exerciseId: exercise.id,
      sets: Array.from({ length: exercise.targetSets }, (_, index) => ({
        id: crypto.randomUUID(),
        setNumber: index + 1,
        reps,
        loadKg,
        rir: 2,
        completed: false
      }))
    };
  });
}
