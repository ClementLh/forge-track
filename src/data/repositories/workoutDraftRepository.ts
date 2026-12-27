import { database, type WorkoutDraft } from "../database";

export async function getActiveWorkoutDraft(): Promise<WorkoutDraft | undefined> {
  return database.workoutDrafts.get("active");
}

export async function saveActiveWorkoutDraft(draft: WorkoutDraft): Promise<void> {
  await database.workoutDrafts.put(draft);
}

export async function clearActiveWorkoutDraft(): Promise<void> {
  await database.workoutDrafts.delete("active");
}
