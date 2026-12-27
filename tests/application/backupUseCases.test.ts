import { beforeEach, describe, expect, it } from "vitest";
import { createBackup, restoreBackup } from "../../src/application/backupUseCases";
import { database, type BodyMeasurement, type StoredWorkout, type WorkoutDraft } from "../../src/data/database";

const workout: StoredWorkout = {
  id: "workout-1",
  programDayId: "monday-push",
  title: "Push",
  startedAt: "2026-01-01T08:00:00.000Z",
  completedAt: "2026-01-01T09:00:00.000Z",
  notes: "Test session",
  exercises: [{
    exerciseId: "bench-press",
    name: "Bench Press",
    targetSets: 1,
    repRange: "5-6",
    restSeconds: 180,
    sets: [{ id: "set-1", setNumber: 1, reps: 6, loadKg: 80, rir: 2, completed: true }]
  }]
};

const draft: WorkoutDraft = {
  id: "active",
  programDayId: "monday-push",
  exercises: workout.exercises,
  notes: "Still training",
  wod: {
    description: "", durationMinutes: null, score: "", intensity: null,
    muscleGroups: [], fatigue: null, soreness: null, painReported: false
  },
  updatedAt: "2026-01-01T10:30:00.000Z"
};

const measurement: BodyMeasurement = {
  id: "body-1",
  recordedAt: "2026-01-01T07:00:00.000Z",
  weightKg: 70,
  waistCm: 82,
  armCm: 37,
  forearmCm: 28,
  shouldersCm: 113,
  chestCm: 100,
  thighsCm: 59,
  note: "Morning"
};

describe("local backup and restore", () => {
  beforeEach(async () => {
    await database.transaction("rw", database.workouts, database.maxRecords, database.bodyMeasurements, database.workoutDrafts, async () => {
      await database.workouts.clear();
      await database.maxRecords.clear();
      await database.bodyMeasurements.clear();
      await database.workoutDrafts.clear();
    });
  });

  it("restores and exports workouts and body measurements", async () => {
    await restoreBackup({
      schemaVersion: 1,
      exportedAt: "2026-01-01T00:00:00.000Z",
      workouts: [workout],
      maxRecords: [],
      bodyMeasurements: [measurement],
      activeWorkoutDraft: draft
    });

    const backup = await createBackup();
    expect(backup.workouts).toEqual([workout]);
    expect(backup.bodyMeasurements).toEqual([measurement]);
    expect(backup.activeWorkoutDraft).toEqual(draft);
  });

  it("restores an active workout draft from a full backup", async () => {
    await restoreBackup({
      schemaVersion: 1,
      workouts: [],
      maxRecords: [],
      bodyMeasurements: [],
      activeWorkoutDraft: draft
    });
    expect(await database.workoutDrafts.get("active")).toEqual(draft);
  });

  it("rejects malformed entries without deleting existing local data", async () => {
    await database.workouts.put(workout);

    await expect(restoreBackup({
      schemaVersion: 1,
      workouts: [{ id: "broken" }],
      maxRecords: [],
      bodyMeasurements: []
    })).rejects.toThrow("Le fichier contient des entrées invalides");

    expect(await database.workouts.get("workout-1")).toEqual(workout);
  });

  it("rejects unsupported backup versions", async () => {
    await expect(restoreBackup({
      schemaVersion: 99,
      workouts: [],
      maxRecords: [],
      bodyMeasurements: []
    })).rejects.toThrow("version non prise en charge");
  });
});
