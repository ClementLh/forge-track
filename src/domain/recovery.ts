import type { StoredWorkout } from "../data/database";

export type RecoveryWarning =
  | { kind: "pain"; message: string; reason: string }
  | { kind: "recovery"; message: string; reason: string };

const DAY_MUSCLES: Record<string, readonly string[]> = {
  "monday-push": ["Pectoraux", "Épaules", "Bras"],
  "wednesday-lower": ["Quadriceps", "Ischio-jambiers", "Fessiers", "Mollets", "Abdominaux"],
  "friday-pull": ["Dos", "Bras", "Épaules"]
};

const HOURS_48 = 48 * 60 * 60 * 1000;

export function getRecoveryWarning(
  programDayId: string,
  workouts: readonly StoredWorkout[],
  now = new Date()
): RecoveryWarning | null {
  const plannedMuscles = DAY_MUSCLES[programDayId];
  if (!plannedMuscles) return null;

  const latestWod = workouts
    .filter((workout) => workout.wod !== undefined)
    .filter((workout) => {
      const elapsed = now.getTime() - new Date(workout.completedAt).getTime();
      return elapsed >= 0 && elapsed <= HOURS_48;
    })
    .slice()
    .sort((left, right) => right.completedAt.localeCompare(left.completedAt))[0];

  if (!latestWod?.wod) return null;

  if (latestWod.wod.painReported) {
    return {
      kind: "pain",
      message: "Gêne ou douleur signalée lors du dernier WOD",
      reason: "Ne traite pas ce signal comme de la fatigue ordinaire. Réévalue le mouvement concerné et adapte ou reporte-le si nécessaire. ForgeTrack ne pose pas de diagnostic."
    };
  }

  const overlap = latestWod.wod.muscleGroups.filter((group) => plannedMuscles.includes(group));
  const highFatigue = (latestWod.wod.fatigue ?? 0) >= 4;
  const highSoreness = (latestWod.wod.soreness ?? 0) >= 4;
  if (overlap.length === 0 || (!highFatigue && !highSoreness)) return null;

  return {
    kind: "recovery",
    message: "Récupération à surveiller avant cette séance",
    reason: "Le dernier WOD date de moins de 48 h et a sollicité " + overlap.join(", ") + " avec une fatigue ou des courbatures élevées. Évalue ton état à l'échauffement avant de conserver toutes les charges et le volume prévus."
  };
}
