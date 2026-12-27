import Dexie, { type EntityTable } from "dexie";

export type LoggedSet = {
  id: string;
  setNumber: number;
  reps: number | null;
  loadKg: number | null;
  rir: number | null;
  completed: boolean;
};

export type LoggedExercise = {
  exerciseId: string;
  name: string;
  targetSets: number;
  repRange: string;
  restSeconds: number;
  sets: LoggedSet[];
};

export type WodLog = {
  description: string;
  durationMinutes: number | null;
  score: string;
  intensity: number | null;
  muscleGroups: string[];
  fatigue: number | null;
  soreness: number | null;
  painReported: boolean;
};

export type StoredWorkout = {
  id: string;
  programDayId: string;
  title: string;
  startedAt: string;
  completedAt: string;
  exercises: LoggedExercise[];
  notes: string;
  wod?: WodLog;
};

export type MaxRecord = {
  id: string;
  exerciseId: string;
  exerciseName: string;
  loadKg: number;
  reps: number;
  estimated1RM: number;
  recordedAt: string;
  note: string;
  source: "baseline" | "manual";
};

export type WorkoutDraft = {
  id: "active";
  programDayId: string;
  exercises: LoggedExercise[];
  notes: string;
  wod: WodLog;
  updatedAt: string;
};

export type BodyMeasurement = {
  id: string;
  recordedAt: string;
  weightKg: number | null;
  waistCm: number | null;
  armCm: number | null;
  forearmCm: number | null;
  shouldersCm: number | null;
  chestCm: number | null;
  thighsCm: number | null;
  note: string;
};

class ForgeTrackDatabase extends Dexie {
  workouts!: EntityTable<StoredWorkout, "id">;
  maxRecords!: EntityTable<MaxRecord, "id">;
  bodyMeasurements!: EntityTable<BodyMeasurement, "id">;
  workoutDrafts!: EntityTable<WorkoutDraft, "id">;

  constructor() {
    super("forgetrack-local");
    this.version(1).stores({ workouts: "id, programDayId, completedAt" });
    this.version(2).stores({ workouts: "id, programDayId, completedAt" });
    this.version(3).stores({
      workouts: "id, programDayId, completedAt",
      maxRecords: "id, exerciseId, recordedAt"
    });
    this.version(4).stores({
      workouts: "id, programDayId, completedAt",
      maxRecords: "id, exerciseId, recordedAt",
      bodyMeasurements: "id, recordedAt"
    });
    this.version(5).stores({
      workouts: "id, programDayId, completedAt",
      maxRecords: "id, exerciseId, recordedAt",
      bodyMeasurements: "id, recordedAt",
      workoutDrafts: "id, updatedAt"
    });
  }
}

export const database = new ForgeTrackDatabase();
