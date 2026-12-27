import { database, type StoredWorkout } from "../database";

export async function listWorkouts(): Promise<StoredWorkout[]> {
  return database.workouts.toArray();
}

export async function saveWorkout(workout: StoredWorkout): Promise<void> {
  await database.workouts.put(workout);
}

export async function saveWorkoutAndClearDraft(workout: StoredWorkout): Promise<void> {
  await database.transaction("rw", database.workouts, database.workoutDrafts, async () => {
    await database.workouts.put(workout);
    await database.workoutDrafts.delete("active");
  });
}
