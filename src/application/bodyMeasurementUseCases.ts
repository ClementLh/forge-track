import type { BodyMeasurement } from "../data/database";
import { listBodyMeasurements, saveBodyMeasurement } from "../data/repositories/bodyMeasurementRepository";

export async function registerBodyMeasurement(entry: BodyMeasurement): Promise<BodyMeasurement[]> {
  await saveBodyMeasurement(entry);
  return listBodyMeasurements();
}
