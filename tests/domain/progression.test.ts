import { describe, expect, it } from "vitest";
import type { LoggedExercise, StoredWorkout } from "../../src/data/database";
import { getProgressionAdvice } from "../../src/domain/progression";

function exercise(targetSets = 3): LoggedExercise {
  return {
    exerciseId: "bench-press",
    name: "Bench Press",
    targetSets,
    repRange: "5–6",
    restSeconds: 180,
    sets: []
  };
}

function workout(
  sets: Array<{ reps: number | null; loadKg: number | null; rir: number | null; completed: boolean }>
): StoredWorkout {
  return {
    id: "workout-1",
    programDayId: "monday-push",
    title: "Push",
    startedAt: "2026-01-01T08:00:00.000Z",
    completedAt: "2026-01-01T09:00:00.000Z",
    notes: "",
    exercises: [{
      exerciseId: "bench-press",
      name: "Bench Press",
      targetSets: 3,
      repRange: "5–6",
      restSeconds: 180,
      sets: sets.map((set, index) => ({
        id: `set-${index + 1}`,
        setNumber: index + 1,
        ...set
      }))
    }]
  };
}

const successfulSets = () => [
  { reps: 6, loadKg: 80, rir: 2, completed: true },
  { reps: 6, loadKg: 80, rir: 2, completed: true },
  { reps: 6, loadKg: 80, rir: 2, completed: true }
];

describe("progression recommendations", () => {
  it("returns null when there is no previous completed set", () => {
    expect(getProgressionAdvice(exercise(), [])).toBeNull();
  });

  it("does not fall back to an older successful session when the latest attempt has no completed sets", () => {
    const latestAttempt = workout([
      { reps: 6, loadKg: 80, rir: 2, completed: false },
      { reps: 6, loadKg: 80, rir: 2, completed: false },
      { reps: 6, loadKg: 80, rir: 2, completed: false }
    ]);
    latestAttempt.id = "workout-latest";
    latestAttempt.completedAt = "2026-01-02T09:00:00.000Z";
    const advice = getProgressionAdvice(exercise(), [workout(successfulSets()), latestAttempt]);
    expect(advice?.kind).toBe("neutral");
    expect(advice?.suggestedLoad).toBeNull();
  });

  it("does not recommend progression after an incomplete session", () => {
    const advice = getProgressionAdvice(
      exercise(),
      [workout([
        { reps: 6, loadKg: 80, rir: 2, completed: true },
        { reps: 6, loadKg: 80, rir: 2, completed: true },
        { reps: 6, loadKg: 80, rir: 2, completed: false }
      ])]
    );

    expect(advice?.kind).toBe("neutral");
    expect(advice?.suggestedLoad).toBeNull();
  });

  it("suggests a small load increase when every target set reaches the top of the range with at least 2 RIR", () => {
    const advice = getProgressionAdvice(exercise(), [workout(successfulSets())]);

    expect(advice?.kind).toBe("increase");
    expect(advice?.suggestedLoad).toBe(82.5);
  });

  it("maintains the load when a target set is too close to failure", () => {
    const advice = getProgressionAdvice(
      exercise(),
      [workout([
        { reps: 6, loadKg: 80, rir: 2, completed: true },
        { reps: 6, loadKg: 80, rir: 1, completed: true },
        { reps: 6, loadKg: 80, rir: 2, completed: true }
      ])]
    );

    expect(advice?.kind).toBe("maintain");
    expect(advice?.suggestedLoad).toBeNull();
  });

  it("maintains the load until all target sets reach the top of the rep range", () => {
    const advice = getProgressionAdvice(
      exercise(),
      [workout([
        { reps: 6, loadKg: 80, rir: 2, completed: true },
        { reps: 5, loadKg: 80, rir: 3, completed: true },
        { reps: 6, loadKg: 80, rir: 2, completed: true }
      ])]
    );

    expect(advice?.kind).toBe("maintain");
  });

  it("does not recommend an increase when RIR data is missing", () => {
    const advice = getProgressionAdvice(
      exercise(),
      [workout([
        { reps: 6, loadKg: 80, rir: null, completed: true },
        { reps: 6, loadKg: 80, rir: null, completed: true },
        { reps: 6, loadKg: 80, rir: null, completed: true }
      ])]
    );

    expect(advice?.kind).toBe("maintain");
    expect(advice?.suggestedLoad).toBeNull();
  });
});
