import { beforeEach, describe, expect, it } from "vitest";
import { discardActiveWorkoutDraft, loadActiveWorkoutDraft, persistActiveWorkoutDraft } from "../../src/application/workoutDraftUseCases";
import { saveWorkoutAndRefreshHistory } from "../../src/application/workoutUseCases";
import { database, type StoredWorkout, type WorkoutDraft } from "../../src/data/database";

const workout: StoredWorkout = {
  id: "completed-1",
  programDayId: "monday-push",
  title: "Push",
  startedAt: "2026-01-01T10:00:00.000Z",
  completedAt: "2026-01-01T11:00:00.000Z",
  exercises: [],
  notes: ""
};

const draft: WorkoutDraft = {
  id: "active",
  programDayId: "monday-push",
  exercises: [],
  notes: "In progress",
  wod: {
    description: "",
    durationMinutes: null,
    score: "",
    intensity: null,
    muscleGroups: [],
    fatigue: null,
    soreness: null,
    painReported: false
  },
  updatedAt: "2026-01-01T10:00:00.000Z"
};

describe("active workout draft persistence", () => {
  beforeEach(async () => {
    await database.workouts.clear();
    await database.workoutDrafts.clear();
  });

  it("persists and restores an unfinished workout", async () => {
    await persistActiveWorkoutDraft(draft);
    await expect(loadActiveWorkoutDraft()).resolves.toEqual(draft);
  });

  it("clears the active draft atomically when a workout is completed", async () => {
    await persistActiveWorkoutDraft(draft);
    const history = await saveWorkoutAndRefreshHistory(workout);
    expect(history).toHaveLength(1);
    await expect(loadActiveWorkoutDraft()).resolves.toBeUndefined();
  });

  it("discards the active draft when the user replaces it", async () => {
    await persistActiveWorkoutDraft(draft);
    await discardActiveWorkoutDraft();
    await expect(loadActiveWorkoutDraft()).resolves.toBeUndefined();
  });
});
