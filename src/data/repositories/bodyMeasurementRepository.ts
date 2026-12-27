import { database, type BodyMeasurement } from "../database";

export async function listBodyMeasurements(): Promise<BodyMeasurement[]> {
  return database.bodyMeasurements.orderBy("recordedAt").toArray();
}

export async function saveBodyMeasurement(entry: BodyMeasurement): Promise<void> {
  await database.bodyMeasurements.add(entry);
}
