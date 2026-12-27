import { describe, expect, it } from "vitest";
import { baselineMaxes, movementOptions } from "../../src/config/movements";

describe("movement catalogue", () => {
  it("does not ship personal baseline strength records", () => {
    expect(baselineMaxes).toHaveLength(0);
  });

  it("uses English names for Olympic weightlifting movements", () => {
    const olympicMovementIds = [
      "snatch",
      "power-snatch",
      "hang-snatch",
      "clean",
      "power-clean",
      "hang-clean",
      "squat-clean",
      "jerk",
      "split-jerk",
      "push-jerk",
      "clean-and-jerk"
    ];
    const names = movementOptions
      .filter((movement) => olympicMovementIds.includes(movement.id))
      .map((movement) => movement.name);

    expect(names).toEqual([
      "Snatch",
      "Power Snatch",
      "Hang Snatch",
      "Clean",
      "Power Clean",
      "Hang Clean",
      "Squat Clean",
      "Jerk",
      "Split Jerk",
      "Push Jerk",
      "Clean & Jerk"
    ]);
  });
});
