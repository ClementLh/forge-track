import type { StoredWorkout } from "../data/database";
import { listWorkouts, saveWorkoutAndClearDraft } from "../data/repositories/workoutRepository";

export async function saveWorkoutAndRefreshHistory(workout: StoredWorkout): Promise<StoredWorkout[]> {
  await saveWorkoutAndClearDraft(workout);
  const workouts = await listWorkouts();
  return workouts.sort((left, right) => right.completedAt.localeCompare(left.completedAt));
}
