import { useMemo, useRef, useState } from "react";
import { ClipboardCopy, FileJson, Check, ArrowRight, FileUp } from "lucide-react";
import type { ChangeEvent } from "react";
import type { BodyMeasurement, MaxRecord, StoredWorkout } from "../../data/database";
import type { TrainingDay } from "../../domain/program";
import { buildCoachReport, formatCoachReport } from "../../domain/coach-report";
import { getProgramDayChanges, mergeSelectedProgramChanges, parseCoachProgramProposal, type CoachProgramProposal, type ProgramDayChange } from "../../domain/coach-program-proposal";

interface CoachReportPageProps {
  workouts: readonly StoredWorkout[];
  maxRecords: readonly MaxRecord[];
  bodyMeasurements: readonly BodyMeasurement[];
  program: readonly TrainingDay[];
  onApplyProgram: (days: TrainingDay[]) => boolean;
}

export function CoachReportPage({ workouts, maxRecords, bodyMeasurements, program, onApplyProgram }: CoachReportPageProps) {
  const [days, setDays] = useState("7");
  const [copied, setCopied] = useState(false);
  const [proposal, setProposal] = useState<CoachProgramProposal | null>(null);
  const [changes, setChanges] = useState<ProgramDayChange[]>([]);
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [importMessage, setImportMessage] = useState("");
  const [importError, setImportError] = useState(false);
  const proposalInput = useRef<HTMLInputElement>(null);

  const report = useMemo(() => buildCoachReport(workouts, maxRecords, bodyMeasurements, Number(days), new Date(), program), [workouts, maxRecords, bodyMeasurements, days, program]);
  const summary = useMemo(() => formatCoachReport(report), [report]);
  const json = useMemo(() => JSON.stringify(report, null, 2), [report]);

  const copySummary = async () => {
    try {
      await navigator.clipboard.writeText(summary);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(false);
    }
  };

  const downloadJson = () => {
    const blob = new Blob([json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "forgetrack-coach-report-" + new Date().toISOString().slice(0, 10) + ".json";
    link.click();
    URL.revokeObjectURL(url);
  };

  const importProposal = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const parsed = parseCoachProgramProposal(JSON.parse(await file.text()), program);
      const nextChanges = getProgramDayChanges(program, parsed.program);
      if (nextChanges.length === 0) {
        setProposal(null);
        setChanges([]);
        setSelectedIds([]);
        setImportMessage("La proposition ne contient aucune différence avec ton programme actuel.");
        setImportError(false);
      } else {
        setProposal(parsed);
        setChanges(nextChanges);
        setSelectedIds(nextChanges.map((change) => change.id));
        setImportMessage(nextChanges.length + " journée(s) modifiée(s) détectée(s). Vérifie les détails avant validation.");
        setImportError(false);
      }
    } catch (error) {
      setProposal(null);
      setChanges([]);
      setSelectedIds([]);
      setImportMessage(error instanceof Error ? error.message : "Impossible de lire cette proposition.");
      setImportError(true);
    } finally {
      input.value = "";
    }
  };

  const applyProposal = () => {
    if (!proposal || selectedIds.length === 0) return;
    const nextProgram = mergeSelectedProgramChanges(program, changes, selectedIds);
    if (onApplyProgram(nextProgram)) {
      setProposal(null);
      setChanges([]);
      setSelectedIds([]);
      setImportMessage("Les changements sélectionnés ont été enregistrés.");
      setImportError(false);
    }
  };

  const toggleChange = (id: string, checked: boolean) => {
    setSelectedIds((current) => checked ? [...current, id] : current.filter((item) => item !== id));
  };

  return (
    <section className="page">
      <div className="eyebrow">ÉCHANGE AVEC TON COACH</div>
      <h1>Préparer mon bilan</h1>
      <p>Le dimanche, ForgeTrack prépare localement un compte rendu des 7 derniers jours et un JSON structuré. Tu peux les transmettre manuellement dans ta conversation ChatGPT pour obtenir une analyse contextualisée.</p>
      <div className="workout-panel coach-panel">
        <div className="coach-controls">
          <label>PÉRIODE<select value={days} onChange={(event) => setDays(event.target.value)}><option value="7">7 derniers jours · bilan hebdomadaire</option><option value="14">14 derniers jours</option><option value="30">30 derniers jours</option><option value="60">60 derniers jours</option></select></label>
          <div className="coach-summary-stats"><span><b>{report.summary.sessions}</b> séances</span><span><b>{report.summary.completedSets}</b> séries</span><span><b>{report.summary.crossfitSessions}</b> WOD</span></div>
        </div>
        <div className="section-title"><div className="eyebrow">COMPTE RENDU</div><h2>Résumé à partager</h2></div>
        <textarea className="coach-report-text" rows={18} readOnly value={summary}/>
        <div className="coach-actions">
          <button className="primary-button" onClick={() => void copySummary()}><ClipboardCopy size={16}/>{copied ? "Copié !" : "Copier le résumé"}</button>
          <button className="secondary-button" onClick={downloadJson}><FileJson size={16}/>Exporter le JSON</button>
        </div>
      </div>

      <div className="coach-import-panel">
        <div className="eyebrow">RETOUR DE CHATGPT</div>
        <h2>Importer une proposition</h2>
        <p>Après avoir partagé ton bilan, demande à ChatGPT de te retourner un fichier JSON ForgeTrack au format prévu. Importe-le ici : rien ne sera appliqué sans ta validation.</p>
        <input ref={proposalInput} type="file" accept="application/json,.json" hidden onChange={(event) => void importProposal(event)}/>
        <button className="secondary-button" onClick={() => proposalInput.current?.click()}><FileUp size={16}/>Choisir le JSON de ChatGPT</button>
        {importMessage && <p className={importError ? "coach-import-message error" : "coach-import-message"}>{importMessage}</p>}
        {proposal && <>
          <div className="proposal-rationale"><b>Analyse proposée par ChatGPT</b><p>{proposal.rationale}</p></div>
          <div className="proposal-heading"><b>Modifications détectées</b><small>{selectedIds.length} / {changes.length} sélectionnée(s)</small></div>
          <div className="proposal-changes">
            {changes.map((change) => <ProposalChange key={change.id} change={change} checked={selectedIds.includes(change.id)} onChange={(checked) => toggleChange(change.id, checked)}/>)}
          </div>
          <div className="coach-actions">
            <button className="primary-button" disabled={selectedIds.length === 0} onClick={applyProposal}><Check size={16}/>Appliquer {selectedIds.length} modification(s)</button>
            <button className="secondary-button" onClick={() => { setProposal(null); setChanges([]); setSelectedIds([]); }}>Refuser la proposition</button>
          </div>
          <p className="proposal-safety-note">Les séances déjà enregistrées et les brouillons en cours ne sont pas modifiés. Les journées non cochées gardent leur programme actuel.</p>
        </>}
      </div>

      <div className="coach-guidance">
        <b>La boucle de coaching</b>
        <ol>
          <li>Exporte le JSON de ton bilan et joins-le à ta conversation de suivi ChatGPT.</li>
          <li>Demande une analyse de ta progression, de la récupération et de la cohérence du programme.</li>
          <li>Demande une proposition structurée au format ForgeTrack, puis importe le JSON généré ici.</li>
          <li>Compare chaque journée, décoche ce que tu ne souhaites pas et valide les changements retenus.</li>
        </ol>
        <p>Aucune donnée n'est envoyée automatiquement. L'export et l'import sont déclenchés uniquement par toi.</p>
        <div className="coach-prompt"><b>Consigne à ajouter à ta demande ChatGPT</b><p>« Analyse le bilan et propose uniquement des changements justifiés. Retourne un JSON brut valide au format forgetrack-program-proposal, schemaVersion 1, avec les champs rationale et program. Le tableau program doit contenir exactement les sept journées du programme joint, dans le même ordre, avec leurs mêmes identifiants. Chaque journée conserve weekday, id, title, category, focus et exercises, et peut préciser mode et templates (id, name, targetSets, repRange, restSeconds). N'invente pas de performances. Ne modifie pas les jours sans raison. »</p></div>
      </div>
    </section>
  );
}

function ProposalChange({ change, checked, onChange }: { change: ProgramDayChange; checked: boolean; onChange: (checked: boolean) => void }) {
  const before = change.before;
  const after = change.after;
  return <article className="proposal-change">
    <label className="proposal-select"><input type="checkbox" checked={checked} onChange={(event) => onChange(event.target.checked)}/><b>{after.weekday} · {after.title}</b><small>Modifier cette journée</small></label>
    <div className="proposal-comparison">
      <div><small>ACTUEL</small><b>{before.title}</b><span>{before.mode ?? "balanced"} · {before.category}</span><p>{before.focus}</p><ul>{before.templates?.length ? before.templates.map((exercise) => <li key={exercise.id}>{exercise.name} — {exercise.targetSets} × {exercise.repRange}</li>) : before.exercises.map((exercise) => <li key={exercise}>{exercise}</li>)}</ul></div>
      <div className="proposal-arrow"><ArrowRight size={17}/></div>
      <div><small>PROPOSITION</small><b>{after.title}</b><span>{after.mode ?? "balanced"} · {after.category}</span><p>{after.focus}</p><ul>{after.templates?.length ? after.templates.map((exercise) => <li key={exercise.id}>{exercise.name} — {exercise.targetSets} × {exercise.repRange}</li>) : after.exercises.map((exercise) => <li key={exercise}>{exercise}</li>)}</ul></div>
    </div>
  </article>;
}
