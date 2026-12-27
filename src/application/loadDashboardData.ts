import type { BodyMeasurement, MaxRecord, StoredWorkout } from "../data/database";
import { seedBaselineMaxRecords } from "../data/repositories/maxRecordRepository";
import { listBodyMeasurements } from "../data/repositories/bodyMeasurementRepository";
import { listWorkouts } from "../data/repositories/workoutRepository";

export interface DashboardData {
  maxRecords: MaxRecord[];
  workouts: StoredWorkout[];
  bodyMeasurements: BodyMeasurement[];
}

export async function loadDashboardData(): Promise<DashboardData> {
  const [maxRecords, workouts, bodyMeasurements] = await Promise.all([
    seedBaselineMaxRecords(),
    listWorkouts(),
    listBodyMeasurements()
  ]);

  return {
    maxRecords,
    workouts: workouts.slice().sort((left, right) => right.completedAt.localeCompare(left.completedAt)),
    bodyMeasurements
  };
}
