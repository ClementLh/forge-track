import { Check, Flame, Plus, Waves, Timer } from "lucide-react";
import type { LoggedExercise, LoggedSet, StoredWorkout, WodLog } from "../../data/database";
import type { TrainingDay } from "../../domain/program";
import { formatDate } from "../../domain/strength";
import { getProgressionAdvice } from "../../domain/progression";
import { getRecoveryWarning } from "../../domain/recovery";

interface TrainingPageProps {
  programDays: TrainingDay[];
  day: TrainingDay;
  exercises: LoggedExercise[];
  recentWorkouts: StoredWorkout[];
  notes: string;
  wod: WodLog;
  completedSets: number;
  totalSets: number;
  saving: boolean;
  onStartRest: (seconds: number) => void;
  onChooseDay: (day: TrainingDay) => void;
  onUpdateSet: (exerciseId: string, setId: string, patch: Partial<LoggedSet>) => void;
  onAddSet: (exerciseId: string) => void;
  onApplyLoad: (exerciseId: string, loadKg: number) => void;
  onNotesChange: (notes: string) => void;
  onWodChange: (wod: WodLog) => void;
  onSave: () => void;
  onOpenPlanning: () => void;
}

const muscleGroups = ["Pectoraux", "Dos", "Épaules", "Bras", "Quadriceps", "Ischio-jambiers", "Fessiers", "Mollets", "Abdominaux", "Cardio"];

export function TrainingPage(props: TrainingPageProps) {
  const {
    programDays, day, exercises, recentWorkouts, notes, wod, completedSets, totalSets, saving, onStartRest,
    onChooseDay, onUpdateSet, onAddSet, onApplyLoad, onNotesChange, onWodChange, onSave, onOpenPlanning
  } = props;
  const recoveryWarning = getRecoveryWarning(day.id, recentWorkouts);

  return (
    <section className="page">
      <div className="eyebrow">ESPACE D'ENTRAÎNEMENT</div>
      <h1>Ta séance</h1>
      <p>{day.category === "crossfit" ? "Renseigne le contenu du WOD, ton résultat et ton ressenti." : day.category === "rest" ? "Une journée pour récupérer et consulter ton planning." : "Retrouve les exercices prévus, tes séries et tes charges cibles."}</p>
      <p className="draft-hint">Tes données restent enregistrées localement sur cet appareil.</p>
      {recoveryWarning && <div className={"recovery-warning " + recoveryWarning.kind}><b>{recoveryWarning.message}</b><p>{recoveryWarning.reason}</p></div>}
      <div className="day-picker">
        {programDays.map((item) => <button key={item.id} className={day.id === item.id ? "day-chip selected" : "day-chip"} onClick={() => onChooseDay(item)}>{item.weekday}</button>)}
      </div>
      <div className="workout-panel">
        <div className="workout-heading">
          <div><div className="eyebrow">{day.weekday} · PROGRAMME PERSONNALISÉ</div><h2>{day.title}</h2><p>{day.focus}</p></div>
          {exercises.length > 0 && <div className="set-counter">{completedSets}<span>/{totalSets} séries</span></div>}
        </div>
        {day.category === "strength" && exercises.length > 0 && <p className="training-entry-tip">Pour chaque série : saisis la charge et les répétitions, ajoute le RIR si tu le connais, puis coche la série terminée. Le RIR reste facultatif.</p>}
        {day.category !== "rest" && <div className="set-progress-track"><span style={{ width: (totalSets ? completedSets / totalSets * 100 : 0) + "%" }} /></div>}
        {day.category === "rest" ? (
          <div className="rest-day-card"><Flame size={25} /><h3>Journée de récupération</h3><p>Aucune séance programmée aujourd’hui. Tu peux consulter les autres jours du programme ou simplement profiter de ta récupération.</p><button className="secondary-button" onClick={onOpenPlanning}>Consulter la semaine</button></div>
        ) : exercises.length > 0 ? (
          <>
            {exercises.map((exercise) => {
              const hasTarget = exercise.sets.some((set) => set.loadKg !== null);
              const previousSets = recentWorkouts
                .flatMap((workout) => workout.exercises
                  .filter((logged) => logged.exerciseId === exercise.exerciseId)
                  .flatMap((logged) => logged.sets
                    .filter((set) => set.completed && set.loadKg !== null && set.reps !== null)
                    .map((set) => ({ ...set, completedAt: workout.completedAt }))))
                .sort((left, right) => right.completedAt.localeCompare(left.completedAt));
              const previousPerformance = previousSets[0];
              const advice = getProgressionAdvice(exercise, recentWorkouts);

              return (
                <article className="logged-exercise" key={exercise.exerciseId}>
                  <div className="exercise-heading"><div>
                    <h3>{exercise.name}</h3>
                    <small>{exercise.targetSets} séries cibles · {exercise.repRange} reps · repos {Math.floor(exercise.restSeconds / 60)} min {exercise.restSeconds % 60 ? exercise.restSeconds % 60 + "s" : ""}</small>
                    <div><button type="button" className="rest-start-button" onClick={() => onStartRest(exercise.restSeconds)}><Timer size={13}/> Démarrer le repos</button></div>
                    {previousPerformance && <div className="previous-performance">Dernière fois : <b>{previousPerformance.loadKg} kg × {previousPerformance.reps}</b><span> · {formatDate(previousPerformance.completedAt)}</span></div>}
                    {advice && <div className={"progression-advice " + advice.kind}><div><b>{advice.message}</b><p>{advice.reason}</p></div>{advice.kind === "increase" && <button type="button" className="apply-progression" onClick={() => onApplyLoad(exercise.exerciseId, advice.suggestedLoad)}>Appliquer</button>}</div>}
                  </div></div>
                  <div className={hasTarget ? "target-hint" : "target-hint missing"}>{hasTarget ? "Cible indicative calculée depuis ton max · RIR 2" : "Répétitions cibles préremplies · ajoute un max pour calculer la charge"}</div>
                  <div className="set-table">
                    <div className="set-table-head"><span>SÉRIE</span><span>CHARGE (KG)</span><span>REPS</span><span>RIR*</span><span>FAIT</span></div>
                    {exercise.sets.map((set) => (
                      <div className={set.completed ? "set-row set-done" : "set-row"} key={set.id}>
                        <span className="set-number">{set.setNumber}</span>
                        <input aria-label={"Charge série " + set.setNumber + " " + exercise.name} inputMode="decimal" type="number" min="0" step="0.5" placeholder="—" value={set.loadKg ?? ""} onChange={(event) => onUpdateSet(exercise.exerciseId, set.id, { loadKg: event.target.value === "" ? null : Number(event.target.value) })} />
                        <input aria-label={"Répétitions série " + set.setNumber + " " + exercise.name} inputMode="numeric" type="number" min="0" step="1" placeholder="—" value={set.reps ?? ""} onChange={(event) => onUpdateSet(exercise.exerciseId, set.id, { reps: event.target.value === "" ? null : Number(event.target.value) })} />
                        <input aria-label={"RIR série " + set.setNumber + " " + exercise.name} inputMode="numeric" type="number" min="0" max="10" step="1" placeholder="—" value={set.rir ?? ""} onChange={(event) => onUpdateSet(exercise.exerciseId, set.id, { rir: event.target.value === "" ? null : Number(event.target.value) })} />
                        <button className={set.completed ? "set-check checked" : "set-check"} aria-label={set.completed ? "Série validée" : "Valider la série"} onClick={() => onUpdateSet(exercise.exerciseId, set.id, { completed: !set.completed })}><Check size={15} /></button>
                      </div>
                    ))}
                  </div>
                  <button className="add-set-button" onClick={() => onAddSet(exercise.exerciseId)}><Plus size={14} />Ajouter une série</button>
                </article>
              );
            })}
          </>
        ) : day.category === "crossfit" ? (
          <div className="empty-wod"><Waves /><b>Ton WOD du jour</b><p>Ajoute le contenu du WOD, les mouvements, le résultat et ton ressenti dans le formulaire ci-dessous.</p></div>
        ) : (
          <div className="empty-program">
            <Flame size={25} />
            <b>Aucun exercice dans cette séance</b>
            <p>Le programme de ce jour n'a pas encore été configuré sur cet appareil. Ajoute tes exercices dans Programme pour préparer ta séance.</p>
            <button className="secondary-button" onClick={onOpenPlanning}>Configurer ma séance</button>
          </div>
        )}

        {day.category === "crossfit" && (
          <div className="wod-form">
            <div className="eyebrow">DÉTAILS DU WOD</div>
            <label className="notes-label" htmlFor="wod-description">CONTENU / MOUVEMENTS</label>
            <textarea id="wod-description" className="workout-notes" rows={3} value={wod.description} onChange={(event) => onWodChange({ ...wod, description: event.target.value })} placeholder="Ex. AMRAP 12 min : rameur, thrusters, burpees…"/>
            <div className="wod-fields">
              <label>DURÉE (MIN)<input type="number" min="0" value={wod.durationMinutes ?? ""} onChange={(event) => onWodChange({ ...wod, durationMinutes: event.target.value === "" ? null : Number(event.target.value) })}/></label>
              <label>SCORE / RÉSULTAT<input value={wod.score} onChange={(event) => onWodChange({ ...wod, score: event.target.value })} placeholder="Ex. 5 rounds + 12 reps"/></label>
              <label>INTENSITÉ (1–10)<input type="number" min="1" max="10" value={wod.intensity ?? ""} onChange={(event) => onWodChange({ ...wod, intensity: event.target.value === "" ? null : Number(event.target.value) })}/></label>
              <label>FATIGUE (1–5)<input type="number" min="1" max="5" value={wod.fatigue ?? ""} onChange={(event) => onWodChange({ ...wod, fatigue: event.target.value === "" ? null : Number(event.target.value) })}/></label>
              <label>COURBATURES (1–5)<input type="number" min="1" max="5" value={wod.soreness ?? ""} onChange={(event) => onWodChange({ ...wod, soreness: event.target.value === "" ? null : Number(event.target.value) })}/></label>
            </div>
            <div className="wod-muscles"><b>GROUPES MUSCULAIRES SOLLICITÉS</b><div>{muscleGroups.map((group) => <label key={group}><input type="checkbox" checked={wod.muscleGroups.includes(group)} onChange={(event) => onWodChange({ ...wod, muscleGroups: event.target.checked ? [...wod.muscleGroups, group] : wod.muscleGroups.filter((item) => item !== group) })}/>{group}</label>)}</div></div>
            <label className="pain-flag"><input type="checkbox" checked={wod.painReported} onChange={(event) => onWodChange({ ...wod, painReported: event.target.checked })}/> J’ai ressenti une douleur ou une gêne inhabituelle</label>
            {wod.painReported && <p className="pain-warning">Cette alerte ne sera pas assimilée à de la fatigue. Réévalue le mouvement concerné avant de reprendre ; l'application ne pose pas de diagnostic.</p>}
          </div>
        )}

        {day.category !== "rest" && (
          <>
            <label className="notes-label" htmlFor="workout-notes">NOTES DE SÉANCE / WOD</label>
            <textarea id="workout-notes" className="workout-notes" rows={4} value={notes} onChange={(event) => onNotesChange(event.target.value)} placeholder="Ressenti, technique, gêne éventuelle, éléments à retenir…"/>
            <div className="save-summary"><div><b>{completedSets} / {totalSets}</b><span>séries validées</span></div><p>{completedSets === totalSets && totalSets > 0 ? "Toutes les séries sont validées. Bien joué !" : "Tu peux enregistrer même si tu n’as pas terminé toutes les séries."}</p></div>
            <button className="primary-button full" disabled={saving} onClick={onSave}><Check size={17} />{saving ? "Enregistrement…" : "Terminer et enregistrer ma séance"}</button>
            <small className="hint">* RIR = répétitions en réserve. La cible est indicative : adapte la charge si la forme ou le ressenti l'exigent.</small>
          </>
        )}
      </div>
      
    </section>
  );
}
