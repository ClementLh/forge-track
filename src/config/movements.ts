export interface MovementOption {
  readonly id: string;
  readonly name: string;
}

export const movementOptions: readonly MovementOption[] = [
  { id: "bench-press", name: "Développé couché" },
  { id: "back-squat", name: "Back squat" },
  { id: "front-squat", name: "Front squat" },
  { id: "romanian-deadlift", name: "Soulevé de terre roumain" },
  { id: "deadlift", name: "Soulevé de terre conventionnel" },
  { id: "incline-db-press", name: "Développé incliné haltères" },
  { id: "overhead-press", name: "Développé militaire" },
  { id: "snatch", name: "Snatch" },
  { id: "power-snatch", name: "Power Snatch" },
  { id: "hang-snatch", name: "Hang Snatch" },
  { id: "clean", name: "Clean" },
  { id: "power-clean", name: "Power Clean" },
  { id: "hang-clean", name: "Hang Clean" },
  { id: "squat-clean", name: "Squat Clean" },
  { id: "jerk", name: "Jerk" },
  { id: "split-jerk", name: "Split Jerk" },
  { id: "push-jerk", name: "Push Jerk" },
  { id: "clean-and-jerk", name: "Clean & Jerk" }
];

export const baselineMaxes: readonly [] = [];

const weightliftingIds: ReadonlySet<string> = new Set([
  "snatch", "power-snatch", "hang-snatch", "clean", "power-clean",
  "hang-clean", "squat-clean", "jerk", "split-jerk", "push-jerk", "clean-and-jerk"
]);

export function isWeightliftingMovement(id: string): boolean {
  return weightliftingIds.has(id);
}
