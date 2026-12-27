import { describe, expect, it } from "vitest";
import type { StoredWorkout } from "../../src/data/database";
import { buildCoachReport, formatCoachReport } from "../../src/domain/coach-report";

const sampleWorkout: StoredWorkout = {
  id: "session-1",
  programDayId: "monday-push",
  title: "CrossFit",
  startedAt: "2026-01-05T10:00:00.000Z",
  completedAt: "2026-01-05T11:00:00.000Z",
  exercises: [],
  notes: "Bon ressenti",
  wod: {
    description: "AMRAP 12 min",
    durationMinutes: 12,
    score: "5 rounds",
    intensity: 8,
    muscleGroups: ["Dos", "Jambes"],
    fatigue: 4,
    soreness: 3,
    painReported: false
  }
};

describe("coaching report", () => {
  const now = new Date("2026-01-07T12:00:00.000Z");

  it("includes recent workouts and excludes sessions outside the selected period", () => {
    const oldWorkout = { ...sampleWorkout, id: "old", completedAt: "2025-12-01T10:00:00.000Z" };
    const report = buildCoachReport([sampleWorkout, oldWorkout], [], [], 7, now);
    expect(report.workouts).toHaveLength(1);
    expect(report.summary.crossfitSessions).toBe(1);
  });

  it("formats WOD score, fatigue, muscle groups and pain status", () => {
    const report = buildCoachReport([sampleWorkout], [], [], 7, now);
    const summary = formatCoachReport(report);
    expect(summary).toContain("5 rounds");
    expect(summary).toContain("Fatigue : 4");
    expect(summary).toContain("Dos, Jambes");
    expect(summary).toContain("Douleur signalée : non");
  });

  it("clamps the requested report period to a safe range", () => {
    const report = buildCoachReport([], [], [], 500, now);
    expect(report.period.days).toBe(90);
  });
});
