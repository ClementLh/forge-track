import { describe, expect, it } from "vitest";
import type { StoredWorkout } from "../../src/data/database";
import { getRecoveryWarning } from "../../src/domain/recovery";

function wodWorkout(overrides: Partial<NonNullable<StoredWorkout["wod"]>> = {}): StoredWorkout {
  return {
    id: "wod-1",
    programDayId: "tuesday-crossfit",
    title: "CrossFit",
    startedAt: "2026-01-01T10:00:00.000Z",
    completedAt: "2026-01-01T11:00:00.000Z",
    exercises: [],
    notes: "",
    wod: {
      description: "WOD",
      durationMinutes: 20,
      score: "",
      intensity: 8,
      muscleGroups: ["Quadriceps", "Dos"],
      fatigue: 4,
      soreness: 4,
      painReported: false,
      ...overrides
    }
  };
}

describe("post-WOD recovery checks", () => {
  const now = new Date("2026-01-02T10:00:00.000Z");

  it("warns when a recent demanding WOD overlaps the next strength session", () => {
    const warning = getRecoveryWarning("wednesday-lower", [wodWorkout()], now);
    expect(warning?.kind).toBe("recovery");
    expect(warning?.reason).toContain("Quadriceps");
  });

  it("does not warn for unrelated muscle groups", () => {
    const workout = wodWorkout({ muscleGroups: ["Pectoraux"], fatigue: 5, soreness: 5 });
    expect(getRecoveryWarning("wednesday-lower", [workout], now)).toBeNull();
  });

  it("does not warn when the WOD is older than 48 hours", () => {
    const workout = wodWorkout();
    workout.completedAt = "2025-12-30T00:00:00.000Z";
    expect(getRecoveryWarning("wednesday-lower", [workout], now)).toBeNull();
  });

  it("flags reported pain separately from ordinary fatigue", () => {
    const workout = wodWorkout({ painReported: true, fatigue: 1, soreness: 1 });
    const warning = getRecoveryWarning("wednesday-lower", [workout], now);
    expect(warning?.kind).toBe("pain");
    expect(warning?.reason).toContain("ne pose pas de diagnostic");
  });

  it("does not warn when the WOD has low fatigue and soreness", () => {
    const workout = wodWorkout({ fatigue: 2, soreness: 2 });
    expect(getRecoveryWarning("wednesday-lower", [workout], now)).toBeNull();
  });
});
