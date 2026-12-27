import { CalendarDays, Dumbbell, Waves } from "lucide-react";
import type { StoredWorkout } from "../../data/database";
import { formatDate } from "../../domain/strength";

interface HistoryPageProps {
  workouts: readonly StoredWorkout[];
}

export function HistoryPage({ workouts }: HistoryPageProps) {
  const strengthCount = workouts.filter((workout) => !workout.wod).length;
  const crossfitCount = workouts.length - strengthCount;

  return (
    <section className="page">
      <div className="eyebrow">RÉGULARITÉ & JOURNAL</div>
      <h1>Historique</h1>
      <p>Chaque séance enregistrée reste conservée, même si ton programme évolue.</p>
      <div className="stats-grid history-stats">
        <div className="stat-card"><CalendarDays/><small>SÉANCES</small><strong>{workouts.length}</strong></div>
        <div className="stat-card"><Dumbbell/><small>MUSCULATION</small><strong>{strengthCount}</strong></div>
        <div className="stat-card"><Waves/><small>CROSSFIT</small><strong>{crossfitCount}</strong></div>
        <div className="stat-card"><CalendarDays/><small>DERNIÈRE SÉANCE</small><strong className="history-date">{workouts[0] ? formatDate(workouts[0].completedAt) : "—"}</strong></div>
      </div>
      <div className="section-title"><div className="eyebrow">TOUTES TES SÉANCES</div><h2>Journal d'entraînement</h2></div>
      {workouts.length === 0 ? (
        <div className="workout-panel empty-progress"><Dumbbell/><p>Aucune séance pour le moment. Tes entraînements apparaîtront ici après leur enregistrement.</p></div>
      ) : (
        <div className="history-list">
          {workouts.map((workout) => {
            const isWod = Boolean(workout.wod);
            const sets = workout.exercises.flatMap((exercise) => exercise.sets);
            const completed = sets.filter((set) => set.completed).length;
            const volume = sets.reduce((total, set) => total + (set.completed && set.loadKg !== null && set.reps !== null ? set.loadKg * set.reps : 0), 0);
            return (
              <article className="history-card" key={workout.id}>
                <div className="history-card-heading">
                  <span className="history-kind">{isWod ? <Waves size={15}/> : <Dumbbell size={15}/>} {isWod ? "CROSSFIT" : "MUSCULATION"}</span>
                  <time>{formatDate(workout.completedAt)}</time>
                </div>
                <h3>{workout.title}</h3>
                {isWod && workout.wod && <p className="history-description">{workout.wod.description || "WOD enregistré"}{workout.wod.durationMinutes ? " · " + workout.wod.durationMinutes + " min" : ""}{workout.wod.score ? " · Score : " + workout.wod.score : ""}{workout.wod.intensity ? " · Intensité " + workout.wod.intensity + "/10" : ""}{workout.wod.fatigue ? " · Fatigue " + workout.wod.fatigue + "/5" : ""}{workout.wod.soreness ? " · Courbatures " + workout.wod.soreness + "/5" : ""}</p>}
                {!isWod && <p className="history-description">{workout.exercises.length} exercices · {completed}/{sets.length} séries validées · {Math.round(volume).toLocaleString("fr-FR")} kg de volume externe</p>}
                {workout.wod?.muscleGroups.length ? <div className="history-tags">{workout.wod.muscleGroups.map((group) => <span key={group}>{group}</span>)}</div> : null}
                {workout.wod?.painReported && <p className="pain-warning">Gêne / douleur signalée — à réévaluer avant la prochaine séance.</p>}
                {workout.notes && <details><summary>Notes de séance</summary><p>{workout.notes}</p></details>}
                {!isWod && <details><summary>Détail des exercices</summary><div className="history-exercises">{workout.exercises.map((exercise) => <div key={exercise.exerciseId}><b>{exercise.name}</b><span>{exercise.sets.filter((set) => set.completed).map((set) => (set.loadKg === null ? "PDC" : set.loadKg + " kg") + " × " + (set.reps ?? "—") + (set.rir === null ? "" : " · RIR " + set.rir)).join(" / ") || "Aucune série validée"}</span></div>)}</div></details>}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
