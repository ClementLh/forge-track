import { useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Save, Trash2, Waves, Dumbbell, AlertTriangle, Lightbulb } from "lucide-react";
import type { StoredWorkout } from "../../data/database";
import type { ExerciseTemplate } from "../../domain/exercises";
import { loadPreviousProgram, type ProgramMode, type TrainingDay } from "../../domain/program";
import { exerciseTemplates } from "../../domain/exercises";
import { movementOptions } from "../../config/movements";

interface PlanningPageProps {
  days: TrainingDay[];
  workouts: readonly StoredWorkout[];
  onSave: (days: TrainingDay[]) => boolean;
  onStartDay: (day: TrainingDay) => void;
}

const allTemplates = Object.values(exerciseTemplates).flat();
const catalogue: ExerciseTemplate[] = [
  ...allTemplates,
  ...movementOptions.map((movement) => ({ id: movement.id, name: movement.name, targetSets: 3, repRange: "8–10", restSeconds: 120 }))
].filter((item, index, list) => list.findIndex((candidate) => candidate.id === item.id) === index);

const mainLiftIds = new Set(["bench-press", "back-squat", "front-squat", "deadlift", "overhead-press", "weighted-pull-up"]);

function withMode(day: TrainingDay, mode: ProgramMode): TrainingDay {
  const templates = (day.templates ?? []).map((exercise) => {
    if (!mainLiftIds.has(exercise.id)) return exercise;
    if (mode === "strength") return { ...exercise, targetSets: 4, repRange: "3–5", restSeconds: 210 };
    if (mode === "hypertrophy") return { ...exercise, targetSets: 3, repRange: "8–12", restSeconds: 120 };
    const baseline = exerciseTemplates[day.id]?.find((item) => item.id === exercise.id);
    return baseline ? { ...exercise, ...baseline } : { ...exercise, targetSets: 3, repRange: "8–10", restSeconds: 120 };
  });
  return { ...day, mode, templates };
}

function getExerciseSuggestions(day: TrainingDay): { id: string; reason: string }[] {
  const existing = new Set((day.templates ?? []).map((exercise) => exercise.id));
  if (day.category !== "strength") return [];
  if (day.id === "monday-push" && !existing.has("overhead-press")) return [{ id: "overhead-press", reason: "Ajouter une poussée verticale pour compléter le travail des épaules. À garder seulement si le volume du CrossFit le permet." }];
  if (day.id === "wednesday-lower" && !existing.has("front-squat")) return [{ id: "front-squat", reason: "Variante de squat utile pour travailler le maintien du buste et les quadriceps, sans ajouter un nouveau mouvement de soulevé de terre." }];
  if (day.id === "friday-pull" && !existing.has("chest-supported-row")) return [{ id: "chest-supported-row", reason: "Ajouter un tirage horizontal avec appui pour compléter les tractions et limiter la fatigue lombaire." }];
  return [];
}

function getRecoveryNote(workouts: readonly StoredWorkout[], nextDay?: TrainingDay): { kind: "pain" | "fatigue"; message: string } | null {
  const cutoff = Date.now() - 48 * 60 * 60 * 1000;
  const recentWods = workouts.filter((workout) => workout.wod && new Date(workout.completedAt).getTime() >= cutoff)
    .sort((a, b) => b.completedAt.localeCompare(a.completedAt));
  const latest = recentWods[0];
  if (!latest?.wod) return null;
  if (latest.wod.painReported) return { kind: "pain", message: "Une douleur a été signalée lors du dernier WOD. Ne déplace pas automatiquement les séances pour contourner ce signal : réévalue d'abord le mouvement concerné et adapte ou suspends ce qui déclenche la gêne." };
  if ((latest.wod.fatigue ?? 0) >= 4 || (latest.wod.soreness ?? 0) >= 4) {
    const dayMuscles: Record<string, string[]> = {
      "monday-push": ["Pectoraux", "Épaules", "Bras"],
      "wednesday-lower": ["Quadriceps", "Ischio-jambiers", "Fessiers", "Mollets"],
      "friday-pull": ["Dos", "Bras", "Épaules"]
    };
    const targetGroups = dayMuscles[nextDay?.id ?? ""] ?? [];
    const overlaps = latest.wod.muscleGroups.some((group) => targetGroups.includes(group));
    return { kind: "fatigue", message: overlaps
      ? "Le dernier WOD a laissé une fatigue élevée et sollicite les mêmes groupes que " + (nextDay?.title ?? "la prochaine séance") + ". Envisage de réduire le volume ou de décaler cette séance vers un jour de repos."
      : "Le dernier WOD a laissé une fatigue ou des courbatures élevées, sans chevauchement musculaire identifié avec la prochaine séance. Garde le planning si tu te sens prêt, mais ajuste l'intensité à ton état réel." };
  }
  return null;
}

export function PlanningPage({ days, workouts, onSave, onStartDay }: PlanningPageProps) {
  const [draft, setDraft] = useState<TrainingDay[]>(() => days.map((day) => ({ ...day, templates: (day.templates ?? []).map((item) => ({ ...item })) })));
  const [saved, setSaved] = useState(false);
  const todayIndex = new Date().getDay() === 0 ? 6 : new Date().getDay() - 1;
  const nextStrengthDay = draft.slice(todayIndex).find((day) => day.category === "strength") ?? draft.find((day) => day.category === "strength");
  const recoveryNote = useMemo(() => getRecoveryNote(workouts, nextStrengthDay), [workouts, nextStrengthDay]);
  const previousProgram = loadPreviousProgram();

  const updateDay = (dayId: string, update: (day: TrainingDay) => TrainingDay) => {
    setSaved(false);
    setDraft((current) => current.map((day) => day.id === dayId ? update(day) : day));
  };

  const moveDay = (index: number, direction: -1 | 1) => {
    const target = index + direction;
    if (target < 0 || target >= draft.length) return;
    setSaved(false);
    setDraft((current) => {
      const next = [...current];
      [next[index], next[target]] = [next[target], next[index]];
      const weekdays = ["LUN", "MAR", "MER", "JEU", "VEN", "SAM", "DIM"];
      return next.map((day, dayIndex) => ({ ...day, weekday: weekdays[dayIndex] }));
    });
  };

  const addExercise = (day: TrainingDay, exerciseId: string) => {
    const template = catalogue.find((item) => item.id === exerciseId);
    if (!template || (day.templates ?? []).some((item) => item.id === exerciseId)) return;
    updateDay(day.id, (current) => ({ ...current, templates: [...(current.templates ?? []), { ...template }] }));
  };

  const updateExercise = (dayId: string, exerciseId: string, patch: Partial<ExerciseTemplate>) => {
    updateDay(dayId, (day) => ({ ...day, templates: (day.templates ?? []).map((item) => item.id === exerciseId ? { ...item, ...patch } : item) }));
  };

  const save = () => {
    setSaved(onSave(draft));
  };

  return <section className="page">
    <div className="eyebrow">ORGANISATION & ADAPTATION</div>
    <h1>Construis ton programme.</h1>
    <p>Réorganise les jours, ajoute ou retire des exercices et choisis l'orientation de chaque séance. Les changements ne touchent jamais les séances déjà enregistrées ni un entraînement en cours.</p>

    {recoveryNote && <div className={"recovery-warning " + (recoveryNote.kind === "pain" ? "pain" : "")}>
      <div style={{ display: "flex", gap: 9, alignItems: "flex-start" }}><AlertTriangle size={18}/><div><b>Signal de récupération</b><p>{recoveryNote.message}</p></div></div>
    </div>}

    <div className="planner-principles">
      <b>Comment fonctionne le planning adaptatif ?</b>
      <p>ForgeTrack applique des règles locales explicables : il tient compte des WOD récents, de la fatigue, des courbatures et des douleurs signalées. Les modes Force et Hypertrophie ajustent les mouvements principaux, pas les accessoires. Les exercices suggérés ne sont ajoutés qu'après ton clic. Le planning ne change jamais à ton insu.</p>
    </div>

    <div className="planner-toolbar">
      <div><div className="eyebrow">SEMAINE PERSONNALISABLE</div><small>{draft.filter((day) => day.category === "strength").length} séances de musculation · {draft.filter((day) => day.category === "crossfit").length} WOD · {draft.filter((day) => day.category === "rest").length} jours de repos</small></div>
      <div className="planner-toolbar-actions">{previousProgram && <button className="secondary-button" onClick={() => { setDraft(previousProgram); setSaved(false); }}>Restaurer la version précédente</button>}<button className="primary-button" onClick={save}><Save size={16}/>{saved ? "Programme enregistré" : "Enregistrer le programme"}</button></div>
    </div>

    <div className="planner-days">
      {draft.map((day, index) => <article className="planner-day" key={day.id}>
        <div className="planner-day-heading">
          <div className="planner-day-title"><span>{day.weekday}</span><div><b>{day.title}</b><small>{day.focus}</small></div></div>
          <div className="planner-reorder">
            <button aria-label={"Déplacer " + day.title + " vers le haut"} disabled={index === 0} onClick={() => moveDay(index, -1)}><ArrowUp size={15}/></button>
            <button aria-label={"Déplacer " + day.title + " vers le bas"} disabled={index === draft.length - 1} onClick={() => moveDay(index, 1)}><ArrowDown size={15}/></button>
            <button className="planner-start" onClick={() => onStartDay(day)}>Préparer</button>
          </div>
        </div>
        <div className="planner-day-fields">
          <label>Nom de la séance<input value={day.title} onChange={(event) => updateDay(day.id, (current) => ({ ...current, title: event.target.value }))}/></label>
          <label>Type<select value={day.category} onChange={(event) => updateDay(day.id, (current) => ({ ...current, category: event.target.value as TrainingDay["category"] }))}><option value="strength">Musculation</option><option value="crossfit">CrossFit / WOD</option><option value="rest">Repos</option></select></label>
          <label>Orientation<select value={day.mode ?? "balanced"} disabled={day.category !== "strength"} onChange={(event) => updateDay(day.id, (current) => withMode(current, event.target.value as ProgramMode))}><option value="balanced">Équilibrée</option><option value="strength">Force</option><option value="hypertrophy">Hypertrophie</option></select></label>
        </div>
        <label className="planner-focus">Objectif / groupes ciblés<input value={day.focus} onChange={(event) => updateDay(day.id, (current) => ({ ...current, focus: event.target.value }))}/></label>

        {day.category === "strength" && <>
          {getExerciseSuggestions(day).map((suggestion) => {
            const exercise = catalogue.find((item) => item.id === suggestion.id);
            return exercise ? <div className="planner-suggestion" key={suggestion.id}><Lightbulb size={17}/><div><b>Suggestion : {exercise.name}</b><p>{suggestion.reason}</p></div><button className="secondary-button" onClick={() => addExercise(day, exercise.id)}>Ajouter</button></div> : null;
          })}
          {(day.templates ?? []).reduce((total, exercise) => total + exercise.targetSets, 0) > 18 && <div className="planner-volume-warning">Volume élevé : plus de 18 séries prévues. Vérifie la récupération et le chevauchement avec tes WOD avant de conserver ce volume.</div>}
          <div className="planner-exercises">
            {(day.templates ?? []).map((exercise) => <div className="planner-exercise" key={exercise.id}>
              <b>{exercise.name}</b>
              <label>Séries<input aria-label={"Séries " + exercise.name} type="number" min="1" max="10" value={exercise.targetSets} onChange={(event) => updateExercise(day.id, exercise.id, { targetSets: Math.max(1, Math.min(10, Number(event.target.value) || 1)) })}/></label>
              <label>Répétitions<input aria-label={"Répétitions " + exercise.name} value={exercise.repRange} onChange={(event) => updateExercise(day.id, exercise.id, { repRange: event.target.value })}/></label>
              <label>Repos (s)<input aria-label={"Repos " + exercise.name} type="number" min="15" max="600" step="15" value={exercise.restSeconds} onChange={(event) => updateExercise(day.id, exercise.id, { restSeconds: Math.max(15, Math.min(600, Number(event.target.value) || 15)) })}/></label>
              <button aria-label={"Retirer " + exercise.name} className="planner-remove" onClick={() => updateDay(day.id, (current) => ({ ...current, templates: (current.templates ?? []).filter((item) => item.id !== exercise.id) }))}><Trash2 size={15}/></button>
            </div>)}
          </div>
          <div className="planner-add">
            <select aria-label={"Choisir un exercice à ajouter à " + day.title} defaultValue="" onChange={(event) => { addExercise(day, event.target.value); event.currentTarget.value = ""; }}>
              <option value="">Ajouter un exercice…</option>
              {catalogue.filter((item) => !(day.templates ?? []).some((current) => current.id === item.id)).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}
            </select>
            <small>Les séries, répétitions et temps de repos restent modifiables individuellement.</small>
          </div>
        </>}
        {day.category === "crossfit" && <div className="planner-note"><Waves size={16}/>Le contenu du WOD sera saisi après la séance.</div>}
        {day.category === "rest" && <div className="planner-note"><Dumbbell size={16}/>Journée sans séance planifiée.</div>}
      </article>)}
    </div>
    <div className="planner-footer"><button className="primary-button" onClick={save}><Save size={16}/>{saved ? "Programme enregistré" : "Enregistrer le programme"}</button><p>Une sauvegarde locale des 10 dernières versions du programme est conservée sur cet appareil.</p></div>
  </section>;
}
