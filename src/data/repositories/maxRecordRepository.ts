import { database, type MaxRecord } from "../database";

export async function seedBaselineMaxRecords(): Promise<MaxRecord[]> {
  // Kept as a compatibility wrapper for existing callers; new installs start empty.
  return database.maxRecords.toArray();
}

export async function saveMaxRecord(record: MaxRecord): Promise<void> {
  await database.maxRecords.add(record);
}
