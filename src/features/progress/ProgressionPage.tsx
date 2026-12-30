import { ChartNoAxesColumnIncreasing, Save, TrendingUp, Pencil, Trash2, X } from "lucide-react";
import type { MaxRecord } from "../../data/database";
import { isWeightliftingMovement, type MovementOption } from "../../config/movements";
import { formatRecordDate } from "../../domain/strength";

interface ProgressionPageProps {
  maxes: MaxRecord[];
  movementOptions: readonly MovementOption[];
  selectedExerciseId: string;
  load: string;
  reps: string;
  date: string;
  note: string;
  saving: boolean;
  onExerciseChange: (value: string) => void;
  onLoadChange: (value: string) => void;
  onRepsChange: (value: string) => void;
  onDateChange: (value: string) => void;
  onNoteChange: (value: string) => void;
  onSave: () => void;
  editingRecordId: string | null;
  onEditRecord: (record: MaxRecord) => void;
  onDeleteRecord: (record: MaxRecord) => void;
  onCancelEdit: () => void;
}

export function ProgressionPage(props: ProgressionPageProps) {
  const {
    maxes, movementOptions, selectedExerciseId, load, reps, date, note, saving,
    onExerciseChange, onLoadChange, onRepsChange, onDateChange, onNoteChange, onSave,
    editingRecordId, onEditRecord, onDeleteRecord, onCancelEdit
  } = props;

  const groupedMaxes = movementOptions
    .map((movement) => ({
      ...movement,
      records: maxes
        .filter((record) => record.exerciseId === movement.id)
        .slice()
        .sort((left, right) => left.recordedAt.localeCompare(right.recordedAt))
    }))
    .filter((movement) => movement.records.length > 0);

  return (
    <section className="page">
      <div className="eyebrow">DONNÉES & RÉGULARITÉ</div>
      <h1>Ta progression</h1>
      <p>Enregistre tes performances de référence pour suivre l'évolution de ta force et calculer les charges cibles de tes séances.</p>
      <div className="workout-panel max-entry-panel">
        <div className="max-panel-title"><div><div className="eyebrow">SUIVI DE LA FORCE</div><h2>{editingRecordId ? "Corriger une performance" : "Ajouter un max"}</h2><p className="max-category-label">Force athlétique · haltérophilie · mouvements accessoires</p></div><TrendingUp size={24} /></div>
        <div className="max-form-grid">
          <label>MOUVEMENT<select value={selectedExerciseId} onChange={(event) => onExerciseChange(event.target.value)}>{movementOptions.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></label>
          <label>CHARGE (KG)<input type="number" min="0.5" step="0.5" value={load} onChange={(event) => onLoadChange(event.target.value)} /></label>
          <label>RÉPÉTITIONS<input type="number" min="1" max={isWeightliftingMovement(selectedExerciseId) ? 3 : 30} step="1" value={reps} onChange={(event) => onRepsChange(event.target.value)} /></label>
          <label>DATE<input type="date" value={date} onChange={(event) => onDateChange(event.target.value)} /></label>
        </div>
        <label className="max-note-label">NOTE (FACULTATIF)<input value={note} onChange={(event) => onNoteChange(event.target.value)} placeholder="Ex. tentative validée, RPE 10…" /></label>
        <p className="max-explainer">Tu peux saisir un vrai 1RM ou une série de référence. L’application estime le 1RM avec Epley. Pour les mouvements d’haltérophilie, limite la référence à 1–3 répétitions : la qualité technique prime et l’estimation reste indicative. Pour les haltères, saisis la charge par haltère.</p>
        <div className="max-form-actions"><button className="primary-button" disabled={saving} onClick={onSave}>{saving ? <><span className="spinner" />Enregistrement…</> : <><Save size={16} />{editingRecordId ? "Enregistrer la correction" : "Enregistrer cette performance"}</>}</button>{editingRecordId && <button className="secondary-button" disabled={saving} onClick={onCancelEdit}><X size={16}/>Annuler</button>}</div>
      </div>
      <div className="section-title"><div className="eyebrow">HISTORIQUE</div><h2>Évolution de tes maxs</h2></div>
      {groupedMaxes.length === 0 ? (
        <div className="workout-panel empty-progress"><ChartNoAxesColumnIncreasing /><p>Ajoute une première performance pour commencer ton suivi.</p></div>
      ) : (
        <div className="max-history-list">
          {groupedMaxes.map((movement) => {
            const latest = movement.records[movement.records.length - 1];
            const previous = movement.records[movement.records.length - 2];
            if (latest === undefined) return null;
            const delta = previous === undefined ? null : latest.estimated1RM - previous.estimated1RM;
            return (
              <article className="max-history-card" key={movement.id}>
                <div className="max-history-heading"><div><h3>{movement.name}</h3><small>Dernière référence · {formatRecordDate(latest)}</small></div><div className="max-value"><b>{latest.estimated1RM.toFixed(1)} kg</b><small>1RM estimé</small></div></div>
                {delta !== null && <div className={delta >= 0 ? "max-delta positive" : "max-delta negative"}>{delta >= 0 ? "+" : ""}{delta.toFixed(1)} kg vs mesure précédente</div>}
                <svg className="trend-sparkline" viewBox="0 0 300 44" role="img" aria-label={"Tendance du 1RM estimé pour " + movement.name}>
                  {movement.records.length > 1 ? <polyline points={movement.records.map((record, index) => {
                    const values = movement.records.map((item) => item.estimated1RM);
                    const min = Math.min(...values);
                    const range = Math.max(...values) - min || 1;
                    const x = index * 300 / (movement.records.length - 1);
                    const y = 38 - ((record.estimated1RM - min) / range) * 30;
                    return x + "," + y;
                  }).join(" ")} /> : <circle cx="150" cy="23" r="4" />}
                </svg>
                <div className="max-records">{movement.records.slice().reverse().map((record) => <div className="max-record-row" key={record.id}><span>{formatRecordDate(record)}</span><b>{record.loadKg} kg × {record.reps}</b><strong>{record.estimated1RM.toFixed(1)} kg</strong><div className="max-record-actions"><button type="button" className="max-action-button edit" aria-label={"Modifier la performance du " + formatRecordDate(record)} title="Modifier cette performance" onClick={() => onEditRecord(record)}><Pencil size={14}/><span>Modifier</span></button><button type="button" className="max-action-button delete" aria-label={"Supprimer la performance du " + formatRecordDate(record)} title="Supprimer cette performance" onClick={() => onDeleteRecord(record)}><Trash2 size={14}/><span>Supprimer</span></button></div></div>)}</div>
              </article>
            );
          })}
        </div>
      )}
      <div className="max-footnote">Les estimations sont des repères, pas des records garantis. Pour les mouvements non renseignés, la charge de travail reste à saisir manuellement. Les charges cibles ne sont calculées que lorsqu'un max correspondant existe.</div>
    </section>
  );
}
