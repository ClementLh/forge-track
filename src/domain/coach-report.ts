import type { BodyMeasurement, MaxRecord, StoredWorkout } from "../data/database";
import type { TrainingDay } from "./program";

export interface CoachReport {
  format: "forgetrack-coach-report";
  schemaVersion: 1;
  generatedAt: string;
  period: { from: string; to: string; days: number };
  summary: {
    sessions: number;
    strengthSessions: number;
    crossfitSessions: number;
    completedSets: number;
    externalVolumeKg: number;
  };
  workouts: StoredWorkout[];
  maxRecords: MaxRecord[];
  latestBodyMeasurement: BodyMeasurement | null;
  program: TrainingDay[];
}

export function buildCoachReport(
  workouts: readonly StoredWorkout[],
  maxRecords: readonly MaxRecord[],
  bodyMeasurements: readonly BodyMeasurement[],
  days = 7,
  now = new Date(),
  program: readonly TrainingDay[] = []
): CoachReport {
  const safeDays = Math.max(1, Math.min(90, Math.floor(days)));
  const fromDate = new Date(now.getTime() - safeDays * 24 * 60 * 60 * 1000);
  const selectedWorkouts = workouts
    .filter((workout) => new Date(workout.completedAt).getTime() >= fromDate.getTime())
    .slice()
    .sort((left, right) => left.completedAt.localeCompare(right.completedAt));
  // Classify from the recorded session content, not the programme slot:
  // users can move sessions, and a WOD remains CrossFit wherever it was logged.
  const crossfitSessions = selectedWorkouts.filter((workout) => workout.wod !== undefined).length;
  const completedSets = selectedWorkouts.flatMap((workout) => workout.exercises)
    .flatMap((exercise) => exercise.sets)
    .filter((set) => set.completed);
  const externalVolumeKg = completedSets.reduce((total, set) =>
    total + (set.loadKg !== null && set.reps !== null ? set.loadKg * set.reps : 0), 0
  );
  const latestBodyMeasurement = bodyMeasurements
    .slice()
    .sort((left, right) => right.recordedAt.localeCompare(left.recordedAt))[0] ?? null;

  return {
    format: "forgetrack-coach-report",
    schemaVersion: 1,
    generatedAt: now.toISOString(),
    period: { from: fromDate.toISOString(), to: now.toISOString(), days: safeDays },
    summary: {
      sessions: selectedWorkouts.length,
      strengthSessions: selectedWorkouts.length - crossfitSessions,
      crossfitSessions,
      completedSets: completedSets.length,
      externalVolumeKg: Math.round(externalVolumeKg)
    },
    workouts: selectedWorkouts,
    maxRecords: maxRecords.slice().sort((left, right) => right.recordedAt.localeCompare(left.recordedAt)).slice(0, 12),
    latestBodyMeasurement,
    program: program.map((day) => ({ ...day, exercises: [...day.exercises], templates: day.templates?.map((item) => ({ ...item })) }))
  };
}

export function formatCoachReport(report: CoachReport): string {
  const lines = [
    "FORGETRACK — BILAN D'ENTRAÎNEMENT",
    "Période : " + new Date(report.period.from).toLocaleDateString("fr-FR") + " au " + new Date(report.period.to).toLocaleDateString("fr-FR"),
    "",
    "ACTIVITÉ",
    "- Séances : " + report.summary.sessions,
    "- Musculation : " + report.summary.strengthSessions,
    "- CrossFit : " + report.summary.crossfitSessions,
    "- Séries validées : " + report.summary.completedSets,
    "- Volume externe estimé : " + report.summary.externalVolumeKg.toLocaleString("fr-FR") + " kg",
    "",
    "SÉANCES"
  ];

  for (const workout of report.workouts) {
    lines.push("- " + new Date(workout.completedAt).toLocaleDateString("fr-FR") + " — " + workout.title);
    if (workout.wod) {
      lines.push("  WOD : " + workout.wod.description);
      lines.push("  Score : " + (workout.wod.score || "non renseigné") +
        " · Intensité : " + (workout.wod.intensity ?? "—") +
        " · Fatigue : " + (workout.wod.fatigue ?? "—") +
        " · Courbatures : " + (workout.wod.soreness ?? "—"));
      lines.push("  Groupes : " + (workout.wod.muscleGroups.join(", ") || "non renseignés") +
        " · Douleur signalée : " + (workout.wod.painReported ? "oui" : "non"));
    } else {
      for (const exercise of workout.exercises) {
        const sets = exercise.sets.filter((set) => set.completed).map((set) =>
          (set.loadKg === null ? "PDC" : set.loadKg + " kg") + " × " + (set.reps ?? "—") +
          (set.rir === null ? "" : " @ RIR " + set.rir)
        );
        lines.push("  " + exercise.name + " : " + (sets.join(" / ") || "aucune série validée"));
      }
    }
    if (workout.notes) lines.push("  Notes : " + workout.notes);
  }

  lines.push("", "PROGRAMME ACTUEL");
  for (const day of report.program) {
    lines.push("- " + day.weekday + " — " + day.title + " (" + day.category + ", " + (day.mode ?? "balanced") + ")");
    for (const exercise of day.templates ?? []) lines.push("  " + exercise.name + " : " + exercise.targetSets + " séries × " + exercise.repRange + " · repos " + exercise.restSeconds + " s");
  }

  lines.push("", "DERNIÈRES RÉFÉRENCES DE FORCE");
  for (const record of report.maxRecords.slice(0, 8)) {
    lines.push("- " + record.exerciseName + " : " + record.loadKg + " kg × " + record.reps +
      " (1RM estimé " + record.estimated1RM.toFixed(1) + " kg)");
  }

  if (report.latestBodyMeasurement) {
    const body = report.latestBodyMeasurement;
    lines.push("", "DERNIER BILAN PHYSIQUE (" + new Date(body.recordedAt).toLocaleDateString("fr-FR") + ")");
    lines.push("- Poids : " + (body.weightKg ?? "—") + " kg · Taille : " + (body.waistCm ?? "—") + " cm");
    lines.push("- Bras : " + (body.armCm ?? "—") + " cm · Poitrine : " + (body.chestCm ?? "—") + " cm · Cuisses : " + (body.thighsCm ?? "—") + " cm");
  }

  lines.push("", "Demande : analyse les tendances, la récupération et la progression. Propose des ajustements argumentés sans modifier le programme sans validation.");
  return lines.join("\n");
}
