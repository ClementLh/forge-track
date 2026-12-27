import type { LoggedExercise, StoredWorkout } from "../data/database";
import { targetReps } from "./strength";

export type ProgressionAdvice =
  | { kind: "neutral"; message: string; reason: string; suggestedLoad: null }
  | { kind: "maintain"; message: string; reason: string; suggestedLoad: null }
  | { kind: "increase"; message: string; reason: string; suggestedLoad: number };

const SMALL_INCREMENT_EXERCISES: ReadonlySet<string> = new Set([
  "cable-lateral-raise", "overhead-triceps", "rope-triceps", "seated-leg-curl",
  "lat-pulldown", "reverse-pec-deck", "incline-curl", "cable-curl"
]);

function getLoadIncrement(exerciseId: string): number {
  if (exerciseId === "incline-db-press" || SMALL_INCREMENT_EXERCISES.has(exerciseId)) return 1;
  return 2.5;
}

export function getProgressionAdvice(exercise: LoggedExercise, workouts: readonly StoredWorkout[]): ProgressionAdvice | null {
  const latestWorkout = workouts
    .filter((workout) => workout.exercises.some((item) => item.exerciseId === exercise.exerciseId))
    .slice()
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt))[0];

  const previous = latestWorkout?.exercises.find((item) => item.exerciseId === exercise.exerciseId);
  const completedSets = previous?.sets.filter((set) => set.completed && set.reps !== null) ?? [];
  if (previous === undefined) return null;
  if (completedSets.length === 0) {
    return {
      kind: "neutral",
      message: "Pas de progression calculée",
      reason: "La dernière séance ne contient aucune série validée. Enregistre une performance complète avant de calculer la progression.",
      suggestedLoad: null
    };
  }

  const lowerBound = targetReps(exercise.repRange);
  const rangeMatch = /(\d+)\D+(\d+)/.exec(exercise.repRange);
  const upperBound = rangeMatch?.[2] === undefined ? lowerBound : Number(rangeMatch[2]);

  if (completedSets.length < exercise.targetSets) {
    return { kind: "neutral", message: "Pas de progression calculée", reason: "La dernière séance était incomplète : valide toutes les séries cibles pour obtenir une recommandation fiable.", suggestedLoad: null };
  }

  const targetSets = completedSets.slice(0, exercise.targetSets);
  const allSetsAtTop = targetSets.every((set) =>
    set.reps !== null && set.reps >= upperBound && set.rir !== null && set.rir >= 2 && set.loadKg !== null
  );

  if (allSetsAtTop) {
    const loads = targetSets.map((set) => set.loadKg).filter((load): load is number => load !== null);
    const currentLoad = Math.min(...loads);
    const increment = getLoadIncrement(exercise.exerciseId);
    const suggestedLoad = Math.round((currentLoad + increment) * 10) / 10;
    return {
      kind: "increase",
      message: "Augmentation suggérée : " + suggestedLoad + " kg",
      reason: "Toutes les séries cibles ont atteint le haut de la fourchette avec au moins 2 RIR. Incrément prudent de +" + increment + " kg.",
      suggestedLoad
    };
  }

  const wasDifficult = targetSets.some((set) =>
    (set.rir !== null && set.rir <= 1) || (set.reps !== null && set.reps < lowerBound)
  );
  return {
    kind: "maintain",
    message: "Maintenir la charge",
    reason: wasDifficult
      ? "La dernière séance était proche de l'échec ou sous le bas de la fourchette. Consolide avant d'augmenter."
      : "Le haut de la fourchette n'a pas encore été atteint sur toutes les séries. Garde la même charge et cherche à ajouter des répétitions.",
    suggestedLoad: null
  };
}
