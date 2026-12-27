import type { WorkoutDraft } from "../data/database";
import {
  clearActiveWorkoutDraft,
  getActiveWorkoutDraft,
  saveActiveWorkoutDraft
} from "../data/repositories/workoutDraftRepository";

export function loadActiveWorkoutDraft(): Promise<WorkoutDraft | undefined> {
  return getActiveWorkoutDraft();
}

export function persistActiveWorkoutDraft(draft: WorkoutDraft): Promise<void> {
  return saveActiveWorkoutDraft(draft);
}

export function discardActiveWorkoutDraft(): Promise<void> {
  return clearActiveWorkoutDraft();
}
