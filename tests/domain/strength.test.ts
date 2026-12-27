import { describe, expect, it } from "vitest";
import type { MaxRecord } from "../../src/data/database";
import {
  estimateOneRepMax,
  suggestedLoad,
  targetReps
} from "../../src/domain/strength";

function maxRecord(estimated1RM: number): MaxRecord {
  return {
    id: "max-1",
    exerciseId: "bench-press",
    exerciseName: "Bench Press",
    loadKg: estimated1RM,
    reps: 1,
    estimated1RM,
    recordedAt: "2026-01-01",
    note: "",
    source: "manual"
  };
}

describe("strength calculations", () => {
  it("uses the entered load as the estimated 1RM for a single rep", () => {
    expect(estimateOneRepMax(100, 1)).toBe(100);
  });

  it("estimates 1RM with the Epley formula for multiple reps", () => {
    expect(estimateOneRepMax(100, 5)).toBeCloseTo(116.6667, 3);
  });

  it("extracts the lower bound from a rep range", () => {
    expect(targetReps("5–6")).toBe(5);
    expect(targetReps("12-20")).toBe(12);
    expect(targetReps("unknown")).toBe(8);
  });

  it("returns no target load when no max is available", () => {
    expect(suggestedLoad(undefined, "5–6")).toBeNull();
  });

  it("calculates a conservative target load and rounds down to 2.5 kg", () => {
    expect(suggestedLoad(maxRecord(100), "5–6")).toBe(80);
  });
});
