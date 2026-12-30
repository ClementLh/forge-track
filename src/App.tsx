import { useEffect, useMemo, useRef, useState } from "react";
import { registerSW } from "virtual:pwa-register";
import type { ChangeEvent } from "react";
import {
  Activity, CalendarDays, ChartNoAxesColumnIncreasing, ChevronRight, MoreHorizontal, RefreshCw, CheckCircle2, AlertCircle, WifiOff,
  Dumbbell, Flame, Home, Trophy, Waves, History, Scale, Download, Upload, ClipboardList, MessageCircle
} from "lucide-react";
import { getTodayProgramDay, loadProgram, saveProgram, type TrainingDay } from "./domain/program";
import { type BodyMeasurement, type LoggedExercise, type LoggedSet, type MaxRecord, type StoredWorkout, type WodLog, type WorkoutDraft } from "./data/database";
import { movementOptions, isWeightliftingMovement } from "./config/movements";
import { createMaxRecord } from "./domain/strength";
import { createExercisesForDay } from "./domain/training-session";

import { loadDashboardData } from "./application/loadDashboardData";
import { saveWorkoutAndRefreshHistory } from "./application/workoutUseCases";
import { registerMaxPerformance, reviseMaxPerformance, removeMaxPerformance } from "./application/strengthUseCases";
import { registerBodyMeasurement } from "./application/bodyMeasurementUseCases";
import { discardActiveWorkoutDraft, loadActiveWorkoutDraft, persistActiveWorkoutDraft } from "./application/workoutDraftUseCases";
import { createBackup, restoreBackup } from "./application/backupUseCases";
import { ProgramRow } from "./components/ProgramRow";
import { TrainingPage } from "./features/training/TrainingPage";
import { ProgressionPage } from "./features/progress/ProgressionPage";
import { HistoryPage } from "./features/history/HistoryPage";
import { BodyMetricsPage } from "./features/body/BodyMetricsPage";
import { CoachReportPage } from "./features/coach/CoachReportPage";
import { PlanningPage } from "./features/planning/PlanningPage";
import { CalendarPage } from "./features/calendar/CalendarPage";
import { NotificationToast } from "./components/NotificationToast";
import { RestTimer } from "./components/RestTimer";
import { ReminderCenter } from "./components/ReminderCenter";

type Tab = "home" | "training" | "calendar" | "planning" | "progress" | "history" | "body" | "coach";
const nav: { id: Tab; label: string; icon: typeof Home }[] = [
  { id: "home", label: "Accueil", icon: Home },
  { id: "training", label: "Séance", icon: Dumbbell },
  { id: "calendar", label: "Calendrier", icon: CalendarDays },
  { id: "planning", label: "Programme", icon: ClipboardList },
  { id: "progress", label: "Progression", icon: ChartNoAxesColumnIncreasing },
  { id: "history", label: "Historique", icon: History },
  { id: "body", label: "Bilan", icon: Scale },
  { id: "coach", label: "Coach", icon: MessageCircle }
];
const createEmptyWod = (): WodLog => ({ description: "", durationMinutes: null, score: "", intensity: null, muscleGroups: [], fatigue: null, soreness: null, painReported: false });

export default function App() {
  const [programDays, setProgramDays] = useState<TrainingDay[]>(() => loadProgram());
  const defaultToday = getTodayProgramDay();
  const today = programDays.find((item) => item.id === defaultToday.id) ?? defaultToday;
  const [tab, setTab] = useState<Tab>("home");
  const [moreOpen, setMoreOpen] = useState(false);
  const [updateStatus, setUpdateStatus] = useState<"checking" | "current" | "updated" | "offline" | "error">("checking");
  const [day, setDay] = useState<TrainingDay>(() => programDays.find((item) => item.id === defaultToday.id) ?? defaultToday);
  const [exercises, setExercises] = useState<LoggedExercise[]>(() => createExercisesForDay(programDays.find((item) => item.id === defaultToday.id) ?? defaultToday));
  const [notes, setNotes] = useState("");
  const [count, setCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [noticeKind, setNoticeKind] = useState<"success" | "error" | "info">("info");
  const [loadingData, setLoadingData] = useState(true);
  const [savingMax, setSavingMax] = useState(false);
  const [savingBody, setSavingBody] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [hasActiveDraft, setHasActiveDraft] = useState(false);
  const [restSeconds, setRestSeconds] = useState(0);
  const [restRunning, setRestRunning] = useState(false);
  const [restFinished, setRestFinished] = useState(false);
  const [bodyMeasurements, setBodyMeasurements] = useState<BodyMeasurement[]>([]);
  const [wod, setWod] = useState<WodLog>(createEmptyWod);
  const backupInput = useRef<HTMLInputElement>(null);
  const notify = (message: string, kind: "success" | "error" | "info" = "info"): void => { setNotice(message); setNoticeKind(kind); };
  const persistProgram = (nextDays: TrainingDay[]): boolean => {
    try {
      saveProgram(nextDays);
      setProgramDays(nextDays);
      if (!hasActiveDraft) {
        const updatedDay = nextDays.find((item) => item.id === day.id);
        if (updatedDay) {
          setDay(updatedDay);
          setExercises(createExercisesForDay(updatedDay, maxes));
        }
      }
      notify("Programme personnalisé enregistré sur cet appareil.", "success");
      return true;
    } catch (error) {
      notify(error instanceof Error ? error.message : "Impossible d'enregistrer le programme.", "error");
      return false;
    }
  };
  const [saving, setSaving] = useState(false);
  const [maxes, setMaxes] = useState<MaxRecord[]>([]);
  const [maxExerciseId, setMaxExerciseId] = useState("bench-press");
  const [maxLoad, setMaxLoad] = useState("100");
  const [maxReps, setMaxReps] = useState("1");
  const [maxDate, setMaxDate] = useState(new Date().toISOString().slice(0, 10));
  const [maxNote, setMaxNote] = useState("");
  const [editingMaxId, setEditingMaxId] = useState<string | null>(null);
  const [recentWorkouts, setRecentWorkouts] = useState<StoredWorkout[]>([]);

  useEffect(() => {
    let interval: number | undefined;
    let disposed = false;
    const markCurrent = (): void => {
      if (!disposed) setUpdateStatus("current");
    };
    registerSW({
      immediate: true,
      onRegisteredSW: (_swUrl, registration) => {
        if (!registration) {
          markCurrent();
          return;
        }
        const checkForUpdate = async (): Promise<void> => {
          if (!navigator.onLine) {
            if (!disposed) setUpdateStatus("offline");
            return;
          }
          if (!disposed) setUpdateStatus("checking");
          try {
            await registration.update();
            markCurrent();
          } catch {
            if (!disposed) setUpdateStatus("error");
          }
        };
        void checkForUpdate();
        interval = window.setInterval(() => void checkForUpdate(), 5 * 60 * 1000);
      },
      onRegisterError: () => {
        if (!disposed) setUpdateStatus("error");
      }
    });
    const onControllerChange = (): void => {
      if (!disposed) setUpdateStatus("updated");
    };
    const onOnline = (): void => {
      if (!disposed) setUpdateStatus("checking");
    };
    const onOffline = (): void => {
      if (!disposed) setUpdateStatus("offline");
    };
    navigator.serviceWorker?.addEventListener("controllerchange", onControllerChange);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      disposed = true;
      if (interval !== undefined) window.clearInterval(interval);
      navigator.serviceWorker?.removeEventListener("controllerchange", onControllerChange);
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);

  useEffect(() => {
    const loadLocalData = async () => {
      setLoadingData(true);
      try {
        const [dashboardData, activeDraft] = await Promise.all([
          loadDashboardData(),
          loadActiveWorkoutDraft()
        ]);
        setMaxes(dashboardData.maxRecords);
        setExercises(createExercisesForDay(today, dashboardData.maxRecords));
        setRecentWorkouts(dashboardData.workouts);
        setBodyMeasurements(dashboardData.bodyMeasurements);
        setCount(dashboardData.workouts.length);
        if (activeDraft) {
          const draftDay = programDays.find((item) => item.id === activeDraft.programDayId);
          if (draftDay) {
            setDay(draftDay);
            setExercises(activeDraft.exercises);
            setNotes(activeDraft.notes);
            setWod(activeDraft.wod);
            setHasActiveDraft(true);
            setTab("training");
            notify("Ta séance non terminée a été restaurée.", "info");
          }
        }
      } catch {
        notify("Impossible de charger les données locales.", "error");
      } finally {
        setDraftReady(true);
        setLoadingData(false);
      }
    };
    void loadLocalData();
  }, []);


  useEffect(() => {
    if (!draftReady || !hasActiveDraft || day.category === "rest") return;
    const draft: WorkoutDraft = {
      id: "active",
      programDayId: day.id,
      exercises,
      notes,
      wod,
      updatedAt: new Date().toISOString()
    };
    const timer = window.setTimeout(() => {
      void persistActiveWorkoutDraft(draft).catch(() => {
        notify("La sauvegarde automatique de la séance a échoué.", "error");
      });
    }, 400);
    return () => window.clearTimeout(timer);
  }, [draftReady, hasActiveDraft, day, exercises, notes, wod]);


  useEffect(() => {
    if (!restRunning || restSeconds <= 0) return;
    const timer = window.setInterval(() => setRestSeconds((current) => Math.max(0, current - 1)), 1000);
    return () => window.clearInterval(timer);
  }, [restRunning]);

  useEffect(() => {
    if (restSeconds === 0 && restRunning) {
      setRestRunning(false);
      setRestFinished(true);
    }
  }, [restSeconds, restRunning]);

  const startRest = (seconds: number): void => {
    setRestSeconds(seconds);
    setRestRunning(true);
    setRestFinished(false);
  };
  const dismissRest = (): void => {
    setRestRunning(false);
    setRestSeconds(0);
    setRestFinished(false);
  };

  const confirmReplaceActiveDraft = (): boolean => {
    if (!hasActiveDraft) return true;
    const confirmed = window.confirm("Une séance est en cours et sauvegardée comme brouillon. La remplacer ? Le brouillon actuel sera supprimé.");
    if (!confirmed) return false;
    setHasActiveDraft(false);
    void discardActiveWorkoutDraft();
    return true;
  };

  const completedSets = useMemo(
    () => exercises.reduce<number>((total: number, exercise: LoggedExercise) => total + exercise.sets.filter((set) => set.completed).length, 0),
    [exercises]
  );
  const totalSets = useMemo(
    () => exercises.reduce<number>((total: number, exercise: LoggedExercise) => total + exercise.sets.length, 0),
    [exercises]
  );

  const start = (selectedDay: TrainingDay): void => {
    if (!confirmReplaceActiveDraft()) return;
    setHasActiveDraft(selectedDay.category !== "rest");
    setDay(selectedDay);
    setExercises(createExercisesForDay(selectedDay, maxes));
    setNotes("");
    setWod(createEmptyWod());
    setTab("training");
  };

  const chooseDay = (selectedDay: TrainingDay): void => {
    if (selectedDay.id === day.id || !confirmReplaceActiveDraft()) return;
    setHasActiveDraft(true);
    setDay(selectedDay);
    setExercises(createExercisesForDay(selectedDay, maxes));
    setNotes("");
    setWod(createEmptyWod());
  };

  const updateSet = (exerciseId: string, setId: string, patch: Partial<LoggedSet>): void => {
    setExercises((current) => current.map((exercise) => exercise.exerciseId === exerciseId
      ? { ...exercise, sets: exercise.sets.map((set) => set.id === setId ? { ...set, ...patch } : set) }
      : exercise
    ));
  };

  const addSet = (exerciseId: string): void => {
    setExercises((current) => current.map((exercise) => {
      if (exercise.exerciseId !== exerciseId) return exercise;
      const previous = exercise.sets[exercise.sets.length - 1];
      return { ...exercise, sets: [...exercise.sets, {
        id: crypto.randomUUID(), setNumber: exercise.sets.length + 1,
        reps: previous?.reps ?? null, loadKg: previous?.loadKg ?? null, rir: previous?.rir ?? 2, completed: false
      }] };
    }));
  };

  const saveWorkout = async (): Promise<void> => {
    const invalidSet = exercises.flatMap((exercise) => exercise.sets)
      .find((set) => set.completed && (set.reps === null || set.reps <= 0 ||
        (set.loadKg !== null && set.loadKg < 0) || (set.rir !== null && (set.rir < 0 || set.rir > 10))));
    if (invalidSet) {
      notify("Vérifie les séries validées : répétitions obligatoires, charge positive et RIR entre 0 et 10.", "error");
      return;
    }
    if (day.category === "crossfit" &&
        ((wod.durationMinutes !== null && wod.durationMinutes < 0) ||
         (wod.intensity !== null && (wod.intensity < 1 || wod.intensity > 10)) ||
         (wod.fatigue !== null && (wod.fatigue < 1 || wod.fatigue > 5)) ||
         (wod.soreness !== null && (wod.soreness < 1 || wod.soreness > 5)))) {
      notify("Vérifie les valeurs du WOD : intensité de 1 à 10, fatigue et courbatures de 1 à 5.", "error");
      return;
    }
    setSaving(true);
    try {
      const now = new Date().toISOString();
      const workouts = await saveWorkoutAndRefreshHistory({
        id: crypto.randomUUID(), programDayId: day.id, title: day.title,
        startedAt: now, completedAt: now, exercises, notes,
        ...(day.category === "crossfit" ? { wod } : {})
      });
      setRecentWorkouts(workouts);
      setCount(workouts.length);
      setHasActiveDraft(false);
      notify("Séance enregistrée sur cet appareil.", "success");
    } catch {
      notify("Impossible d'enregistrer la séance. Réessaie.", "error");
    } finally {
      setSaving(false);
    }
  };


  const saveBody = async (entry: BodyMeasurement): Promise<void> => {
    setSavingBody(true);
    try {
      const entries = await registerBodyMeasurement(entry);
      setBodyMeasurements(entries);
      notify("Bilan corporel enregistré.", "success");
    } catch {
      notify("Impossible d'enregistrer ces mesures.", "error");
    } finally {
      setSavingBody(false);
    }
  };

  const downloadBackup = async (): Promise<void> => {
    try {
      const backup = await createBackup();
      const blob = new Blob([JSON.stringify(backup, null, 2)], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = "forgetrack-backup-" + new Date().toISOString().slice(0, 10) + ".json";
      link.click();
      URL.revokeObjectURL(url);
      notify("Sauvegarde exportée.", "success");
    } catch {
      notify("Impossible de créer la sauvegarde.", "error");
    }
  };

  const importBackup = async (event: ChangeEvent<HTMLInputElement>): Promise<void> => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (!file) return;
    try {
      const payload: unknown = JSON.parse(await file.text());
      if (!window.confirm("Restaurer cette sauvegarde ? Les données actuelles de ForgeTrack seront remplacées.")) return;
      await restoreBackup(payload);
      const restoredProgram = loadProgram();
      setProgramDays(restoredProgram);
      const [dashboardData, activeDraft] = await Promise.all([
        loadDashboardData(),
        loadActiveWorkoutDraft()
      ]);
      setMaxes(dashboardData.maxRecords);
      setRecentWorkouts(dashboardData.workouts);
      setBodyMeasurements(dashboardData.bodyMeasurements);
      setCount(dashboardData.workouts.length);
      if (activeDraft) {
        const draftDay = restoredProgram.find((item) => item.id === activeDraft.programDayId);
        if (draftDay) {
          setDay(draftDay);
          setExercises(activeDraft.exercises);
          setNotes(activeDraft.notes);
          setWod(activeDraft.wod);
          setHasActiveDraft(true);
          setTab("training");
        } else {
          setHasActiveDraft(false);
        }
      } else {
        setHasActiveDraft(false);
        const todayDay = restoredProgram.find((item) => item.id === getTodayProgramDay().id) ?? getTodayProgramDay();
        setDay(todayDay);
        setExercises(createExercisesForDay(todayDay, dashboardData.maxRecords));
        setNotes("");
        setWod(createEmptyWod());
        setTab("home");
      }
      notify("Sauvegarde restaurée avec succès.", "success");
    } catch (error) {
      notify(error instanceof Error ? error.message : "Fichier de sauvegarde invalide.", "error");
    } finally {
      input.value = "";
    }
  };

  const saveMax = async (): Promise<void> => {
    const load = Number(maxLoad);
    const reps = Number(maxReps);
    const movement = movementOptions.find((item) => item.id === maxExerciseId);
    const maxAllowedReps = movement && isWeightliftingMovement(movement.id) ? 3 : 30;
    if (!movement || !Number.isFinite(load) || load <= 0 || !Number.isInteger(reps) || reps < 1 || reps > maxAllowedReps) {
      notify(isWeightliftingMovement(maxExerciseId) ? "Pour l’haltérophilie, saisis une performance de 1 à 3 répétitions afin de garder une estimation pertinente." : "Vérifie la charge et le nombre de répétitions (1 à 30).", "error");
      return;
    }
    const existing = editingMaxId ? maxes.find((item) => item.id === editingMaxId) : undefined;
    const created = createMaxRecord(movement, load, reps, new Date(maxDate + "T12:00:00").toISOString(), maxNote.trim());
    const record: MaxRecord = existing
      ? { ...created, id: existing.id, source: existing.source }
      : created;
    setSavingMax(true);
    try {
      if (existing) await reviseMaxPerformance(record);
      else await registerMaxPerformance(record);
      const next = [...maxes.filter((item) => item.id !== record.id), record].sort((a, b) => a.recordedAt.localeCompare(b.recordedAt));
      setMaxes(next);
      if (tab !== "training" && day.category === "strength") setExercises(createExercisesForDay(day, next));
      setMaxNote("");
      setEditingMaxId(null);
      notify(existing ? "Performance corrigée." : "Performance maximale enregistrée.", "success");
    } catch {
      notify("Impossible d'enregistrer cette performance.", "error");
    } finally {
      setSavingMax(false);
    }
  };

  const editMax = (record: MaxRecord): void => {
    setMaxExerciseId(record.exerciseId);
    setMaxLoad(String(record.loadKg));
    setMaxReps(String(record.reps));
    setMaxDate(record.recordedAt.slice(0, 10));
    setMaxNote(record.note);
    setEditingMaxId(record.id);
    setTab("progress");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const deleteMax = async (record: MaxRecord): Promise<void> => {
    if (!window.confirm("Supprimer définitivement cette performance ? Cette action est irréversible.")) return;
    try {
      await removeMaxPerformance(record.id);
      const next = maxes.filter((item) => item.id !== record.id);
      setMaxes(next);
      if (tab !== "training" && day.category === "strength") setExercises(createExercisesForDay(day, next));
      if (editingMaxId === record.id) {
        setEditingMaxId(null);
        setMaxNote("");
      }
      notify("Performance supprimée.", "success");
    } catch {
      notify("Impossible de supprimer cette performance.", "error");
    }
  };

  const cancelEditMax = (): void => {
    setEditingMaxId(null);
    setMaxLoad("100");
    setMaxReps("1");
    setMaxDate(new Date().toISOString().slice(0, 10));
    setMaxNote("");
  };

  const homeDay = hasActiveDraft ? day : today;

  return <div className="app-shell">
    <aside className="sidebar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); setTab("home"); }}>
        <span className="brand-mark"><Flame size={21}/></span>FORGE<span className="brand-light">TRACK</span>
      </a>
      <div className="sidebar-label">ESPACE PERSONNEL</div>
      <nav className="side-nav">{nav.map(({ id, label, icon: Icon }) =>
        <button key={id} className={tab === id ? "nav-item active" : "nav-item"} onClick={() => setTab(id)}>
          <Icon size={18}/>{label}
        </button>
      )}</nav>
      <div className="sidebar-bottom">
        <div className="offline-pill"><span/>Données stockées sur l'appareil</div>
      </div>
    </aside>

    <main className="main-content">
      <header className="topbar">
        <div className="mobile-brand"><span className="brand-mark"><Flame size={19}/></span>FORGETRACK</div>
        <div className="topbar-status">
          <span className="local-tag">● LOCAL</span>
          <span className={"update-status update-" + updateStatus}>
            {updateStatus === "checking" ? <><RefreshCw size={13} className="update-spin"/> Vérification…</> :
             updateStatus === "updated" ? <><CheckCircle2 size={13}/> Mise à jour appliquée</> :
             updateStatus === "offline" ? <><WifiOff size={13}/> Hors ligne</> :
             updateStatus === "error" ? <><AlertCircle size={13}/> Vérification impossible</> :
             <><CheckCircle2 size={13}/> Application à jour</>}
          </span>
        </div>
      </header>

      {tab === "home" && <section className="page">
        <div className="eyebrow">TON ESPACE D'ENTRAÎNEMENT</div>
        <h1>Construis ta progression.</h1>
        <p>La régularité forge les résultats. On avance.</p>
        <ReminderCenter day={homeDay} workouts={recentWorkouts} onOpenTraining={() => start(homeDay)} onOpenCoach={() => setTab("coach")}/>
        <div className="hero-card">
          <span className="hero-kicker">{hasActiveDraft ? "SÉANCE EN COURS · BROUILLON SAUVEGARDÉ" : "AUJOURD'HUI · " + homeDay.weekday}</span>
          <h2>{homeDay.category === "rest" ? <>Place à la<br/><em>récupération.</em></> : <>{hasActiveDraft ? "Reprends :" : "Ta séance :"}<br/><em>{homeDay.title}.</em></>}</h2>
          <p>{hasActiveDraft ? "Ta séance inachevée est sauvegardée sur cet appareil. Tu peux la reprendre sans perdre tes séries." : homeDay.category === "rest" ? "Aujourd’hui est un jour de repos prévu dans ton programme. Récupère, tu reprendras demain." : homeDay.focus + ". Les exercices et les séries sont déjà préparés."}</p>
          <button className="primary-button" onClick={() => hasActiveDraft ? setTab("training") : homeDay.category === "rest" ? setTab("calendar") : start(homeDay)}>{hasActiveDraft ? "Reprendre ma séance" : homeDay.category === "rest" ? "Voir mon planning" : "Démarrer ma séance"} <ChevronRight size={17}/></button>
          <Dumbbell className="hero-dumbbell" size={105}/>
        </div>
        <details className="quick-start">
          <summary><span><b>Premiers pas</b><small>Les 4 repères pour bien démarrer</small></span><ChevronRight size={18}/></summary>
          <div className="quick-start-content">
            <article><span>01</span><div><b>Configure ton programme</b><p>Vérifie les 7 jours, les types de séances et les exercices prévus.</p><button className="text-action" onClick={() => setTab("planning")}>Ouvrir Programme <ChevronRight size={14}/></button></div></article>
            <article><span>02</span><div><b>Enregistre tes références</b><p>Ajoute quelques performances récentes pour obtenir des charges cibles indicatives.</p><button className="text-action" onClick={() => setTab("progress")}>Ouvrir Progression <ChevronRight size={14}/></button></div></article>
            <article><span>03</span><div><b>Consigne chaque entraînement</b><p>Valide tes séries et enregistre la séance ; pour le CrossFit, renseigne le WOD et ton ressenti.</p><button className="text-action" onClick={() => setTab("training")}>Ouvrir Séance <ChevronRight size={14}/></button></div></article>
            <article><span>04</span><div><b>Suis tes tendances et protège tes données</b><p>Consulte l'historique, ajoute tes mensurations et exporte régulièrement une sauvegarde.</p><button className="text-action" onClick={() => setTab("history")}>Ouvrir Historique <ChevronRight size={14}/></button></div></article>
          </div>
        </details>
        <div className="section-title"><div className="eyebrow">VUE D'ENSEMBLE</div><h2>Ton activité</h2></div>
        <div className="stats-grid">
          <div className="stat-card"><Activity/><small>SÉANCES ENREGISTRÉES</small><strong>{count}</strong></div>
          <div className="stat-card"><Dumbbell/><small>MUSCULATION</small><strong>{programDays.filter((item) => item.category === "strength").length} <i>/ semaine</i></strong></div>
          <div className="stat-card"><Waves/><small>CROSSFIT</small><strong>{programDays.filter((item) => item.category === "crossfit").length} <i>/ semaine</i></strong></div>
          <div className="stat-card"><Trophy/><small>OBJECTIF</small><strong>Hybride</strong></div>
        </div>
        <div className="section-title"><div className="eyebrow">TES DONNÉES</div><h2>Sauvegarde & continuité</h2></div>
        <div className="backup-panel"><div><b>Garde une copie de tes données</b><p>Export complet des séances, performances et mensurations. Le fichier reste sur ton appareil.</p></div><div className="backup-actions"><button className="secondary-button" onClick={() => void downloadBackup()}><Download size={15}/> Exporter</button><button className="secondary-button" onClick={() => backupInput.current?.click()}><Upload size={15}/> Restaurer</button><input ref={backupInput} type="file" accept="application/json,.json" hidden onChange={(event) => void importBackup(event)}/></div></div>
        <div className="section-title"><div className="eyebrow">TON RYTHME</div><h2>Le programme</h2></div>
        <div className="week-list">{programDays.map((item) => <ProgramRow key={item.id} day={item} onClick={() => start(item)}/>)} </div>
      </section>}

      {tab === "training" && <TrainingPage
        programDays={programDays}
        day={day}
        exercises={exercises}
        recentWorkouts={recentWorkouts}
        notes={notes}
        wod={wod}
        completedSets={completedSets}
        totalSets={totalSets}
        saving={saving}
        onStartRest={startRest}
        onChooseDay={chooseDay}
        onUpdateSet={updateSet}
        onAddSet={addSet}
        onApplyLoad={(exerciseId, loadKg) => setExercises((current) => current.map((item) =>
          item.exerciseId === exerciseId
            ? { ...item, sets: item.sets.map((set) => ({ ...set, loadKg })) }
            : item
        ))}
        onNotesChange={setNotes}
        onWodChange={setWod}
        onSave={saveWorkout}
        onOpenPlanning={() => setTab("calendar")}
      />}
 
      {tab === "calendar" && <CalendarPage days={programDays} workouts={recentWorkouts} onStartDay={start}/>}
      {tab === "planning" && <PlanningPage days={programDays} workouts={recentWorkouts} onSave={persistProgram} onStartDay={start}/>} 

      {tab === "history" && <HistoryPage workouts={recentWorkouts}/>}
      {tab === "body" && <BodyMetricsPage entries={bodyMeasurements} saving={savingBody} onSave={(entry) => void saveBody(entry)}/>}
      {tab === "coach" && <CoachReportPage workouts={recentWorkouts} maxRecords={maxes} bodyMeasurements={bodyMeasurements} program={programDays} onApplyProgram={persistProgram}/>}
      {tab === "progress" && <ProgressionPage
        maxes={maxes}
        movementOptions={movementOptions}
        selectedExerciseId={maxExerciseId}
        load={maxLoad}
        reps={maxReps}
        date={maxDate}
        note={maxNote}
        saving={savingMax}
        onExerciseChange={setMaxExerciseId}
        onLoadChange={setMaxLoad}
        onRepsChange={setMaxReps}
        onDateChange={setMaxDate}
        onNoteChange={setMaxNote}
        onSave={saveMax}
        editingRecordId={editingMaxId}
        onEditRecord={editMax}
        onDeleteRecord={(record) => void deleteMax(record)}
        onCancelEdit={cancelEditMax}
      />}
      {(notice || loadingData || saving || savingMax || savingBody) && <NotificationToast
        kind={notice ? noticeKind : "info"}
        busy={loadingData || saving || savingMax || savingBody}
        message={loadingData ? "Chargement des données locales…" : saving ? "Enregistrement de la séance…" : savingMax ? "Enregistrement de la performance…" : savingBody ? "Enregistrement du bilan…" : notice}
        onDismiss={() => setNotice("")}
      />}
      <footer>FORGETRACK · VERSION 0.5.0 · TES DONNÉES RESTENT SUR TON APPAREIL</footer>
    </main>
    <nav className="mobile-nav">
      {nav.filter(({ id }) => ["home", "training", "calendar", "planning"].includes(id)).map(({ id, label, icon: Icon }) =>
        <button key={id} className={tab === id ? "mobile-active" : ""} onClick={() => { setTab(id); setMoreOpen(false); }}><Icon size={21}/><span>{label === "Accueil" ? "Accueil" : label === "Calendrier" ? "Agenda" : label}</span></button>
      )}
      <button className={moreOpen || ["progress", "history", "body", "coach"].includes(tab) ? "mobile-active" : ""} aria-expanded={moreOpen} onClick={() => setMoreOpen((open) => !open)}><MoreHorizontal size={21}/><span>Plus</span></button>
    </nav>
    {moreOpen && <div className="mobile-more-menu">
      {nav.filter(({ id }) => ["progress", "history", "body", "coach"].includes(id)).map(({ id, label, icon: Icon }) =>
        <button key={id} className={tab === id ? "selected" : ""} onClick={() => { setTab(id); setMoreOpen(false); }}><Icon size={18}/>{label}</button>
      )}
    </div>}
    <RestTimer
      seconds={restSeconds}
      running={restRunning}
      finished={restFinished}
      onToggle={() => setRestRunning((value) => !value)}
      onDismiss={dismissRest}
    />
  </div>;
}

