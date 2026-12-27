import { useState } from "react";
import { CalendarDays, Ruler, Save, Scale } from "lucide-react";
import type { BodyMeasurement } from "../../data/database";
import { formatDate } from "../../domain/strength";

interface BodyMetricsPageProps {
  entries: readonly BodyMeasurement[];
  saving: boolean;
  onSave: (entry: BodyMeasurement) => void;
}

const fields = [
  { key: "weightKg", label: "Poids", unit: "kg", step: "0.1" },
  { key: "waistCm", label: "Tour de taille", unit: "cm", step: "0.5" },
  { key: "armCm", label: "Bras", unit: "cm", step: "0.5" },
  { key: "forearmCm", label: "Avant-bras", unit: "cm", step: "0.5" },
  { key: "shouldersCm", label: "Épaules", unit: "cm", step: "0.5" },
  { key: "chestCm", label: "Poitrine", unit: "cm", step: "0.5" },
  { key: "thighsCm", label: "Cuisses", unit: "cm", step: "0.5" }
] as const;

type FormValues = Record<(typeof fields)[number]["key"], string>;

const emptyValues: FormValues = {
  weightKg: "", waistCm: "", armCm: "", forearmCm: "",
  shouldersCm: "", chestCm: "", thighsCm: ""
};

export function BodyMetricsPage({ entries, saving, onSave }: BodyMetricsPageProps) {
  const [values, setValues] = useState<FormValues>(emptyValues);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [note, setNote] = useState("");
  const latest = entries[entries.length - 1];
  const weightTrend = entries.filter((entry) => entry.weightKg !== null).slice(-8).map((entry) => entry.weightKg as number);
  const waistTrend = entries.filter((entry) => entry.waistCm !== null).slice(-8).map((entry) => entry.waistCm as number);
  const trendPoints = (values: number[]) => {
    const min = Math.min(...values);
    const range = Math.max(...values) - min || 1;
    return values.map((value, index) => {
      const x = values.length === 1 ? 150 : index * 300 / (values.length - 1);
      const y = 38 - ((value - min) / range) * 30;
      return x + "," + y;
    }).join(" ");
  };

  const submit = () => {
    const parsed = Object.fromEntries(fields.map((field) => [field.key, values[field.key] === "" ? null : Number(values[field.key])])) as Record<(typeof fields)[number]["key"], number | null>;
    if (Object.values(parsed).every((value) => value === null || !Number.isFinite(value) || value <= 0)) return;
    onSave({
      id: crypto.randomUUID(),
      recordedAt: new Date(date + "T12:00:00").toISOString(),
      ...parsed,
      note: note.trim()
    });
    setValues(emptyValues);
    setNote("");
  };

  return (
    <section className="page">
      <div className="eyebrow">COMPOSITION CORPORELLE</div>
      <h1>Suivi physique</h1>
      <p>Mesure dans des conditions comparables, idéalement le matin à jeun. Observe les tendances sur plusieurs semaines plutôt qu'une mesure isolée.</p>
      <div className="stats-grid body-stats">
        <div className="stat-card"><Scale/><small>DERNIER POIDS</small><strong>{latest?.weightKg ? latest.weightKg.toFixed(1) + " kg" : "—"}</strong></div>
        <div className="stat-card"><Ruler/><small>TOUR DE TAILLE</small><strong>{latest?.waistCm ? latest.waistCm.toFixed(1) + " cm" : "—"}</strong></div>
        <div className="stat-card"><CalendarDays/><small>MESURES</small><strong>{entries.length}</strong></div>
        <div className="stat-card"><Ruler/><small>DERNIÈRE SAISIE</small><strong>{latest ? formatDate(latest.recordedAt) : "—"}</strong></div>
      </div>
      <div className="workout-panel body-entry-panel">
        <div className="max-panel-title"><div><div className="eyebrow">NOUVELLE MESURE</div><h2>Enregistrer un bilan</h2></div><Ruler size={23}/></div>
        <label className="body-date">DATE<input type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
        <div className="body-form-grid">
          {fields.map((field) => <label key={field.key}>{field.label.toUpperCase()} ({field.unit})<input type="number" min="0" step={field.step} value={values[field.key]} onChange={(event) => setValues((current) => ({ ...current, [field.key]: event.target.value }))} placeholder="—"/></label>)}
        </div>
        <label className="max-note-label">NOTE (FACULTATIF)<input value={note} onChange={(event) => setNote(event.target.value)} placeholder="Ex. à jeun, même balance, même ruban…" /></label>
        <button className="primary-button" disabled={saving || Object.values(values).every((value) => value === "")} onClick={submit}>{saving ? <><span className="spinner"/>Enregistrement…</> : <><Save size={16}/>Enregistrer les mesures</>}</button>
      </div>
      {(weightTrend.length > 1 || waistTrend.length > 1) && <div className="body-trend-grid">
        {weightTrend.length > 1 && <article className="body-trend-card"><small>POIDS · DERNIÈRES MESURES</small><strong>{weightTrend[weightTrend.length - 1]?.toFixed(1)} kg</strong><svg viewBox="0 0 300 44" role="img" aria-label="Évolution du poids"><polyline points={trendPoints(weightTrend)}/></svg></article>}
        {waistTrend.length > 1 && <article className="body-trend-card"><small>TOUR DE TAILLE · DERNIÈRES MESURES</small><strong>{waistTrend[waistTrend.length - 1]?.toFixed(1)} cm</strong><svg viewBox="0 0 300 44" role="img" aria-label="Évolution du tour de taille"><polyline points={trendPoints(waistTrend)}/></svg></article>}
      </div>}
      <div className="section-title"><div className="eyebrow">ÉVOLUTION</div><h2>Historique des mensurations</h2></div>
      {entries.length === 0 ? <div className="workout-panel empty-progress"><Ruler/><p>Enregistre tes premières mesures pour visualiser leur évolution.</p></div> : (
        <div className="body-history">
          {[...entries].reverse().map((entry) => <article className="body-history-row" key={entry.id}><div><b>{formatDate(entry.recordedAt)}</b>{entry.note && <small>{entry.note}</small>}</div><div className="body-values">{fields.filter((field) => entry[field.key] !== null).map((field) => <span key={field.key}>{field.label} <b>{entry[field.key]} {field.unit}</b></span>)}</div></article>)}
        </div>
      )}
      <p className="max-footnote">Les mensurations et photos éventuelles restent privées sur cet appareil. La balance et les rubans ont une marge d'erreur : privilégie la tendance et la cohérence du protocole.</p>
    </section>
  );
}

