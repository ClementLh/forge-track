import type { MaxRecord } from "../data/database";
import { saveMaxRecord } from "../data/repositories/maxRecordRepository";

export async function registerMaxPerformance(record: MaxRecord): Promise<void> {
  await saveMaxRecord(record);
}

export async function reviseMaxPerformance(record: MaxRecord): Promise<void> {
  const { updateMaxRecord } = await import("../data/repositories/maxRecordRepository");
  await updateMaxRecord(record);
}

export async function removeMaxPerformance(id: string): Promise<void> {
  const { deleteMaxRecord } = await import("../data/repositories/maxRecordRepository");
  await deleteMaxRecord(id);
}
