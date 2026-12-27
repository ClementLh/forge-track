import type { MaxRecord } from "../data/database";
import { saveMaxRecord } from "../data/repositories/maxRecordRepository";

export async function registerMaxPerformance(record: MaxRecord): Promise<void> {
  await saveMaxRecord(record);
}
