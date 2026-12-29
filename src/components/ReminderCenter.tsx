import { useEffect, useMemo, useState } from "react";
import { Bell, BellRing, CalendarCheck, MessageCircle } from "lucide-react";
import type { StoredWorkout } from "../data/database";
import type { TrainingDay } from "../domain/program";

interface ReminderCenterProps {
  day: TrainingDay;
  workouts: readonly StoredWorkout[];
  onOpenTraining: () => void;
  onOpenCoach: () => void;
}

function localDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function ReminderCenter({ day, workouts, onOpenTraining, onOpenCoach }: ReminderCenterProps) {
  const [permission, setPermission] = useState<NotificationPermission | "unsupported">(
    typeof Notification === "undefined" ? "unsupported" : Notification.permission
  );
  const [reminderDue, setReminderDue] = useState(false);
  const [reminderEnabled, setReminderEnabled] = useState(() => {
    try { return localStorage.getItem("forgetrack-reminders-enabled") === "true"; }
    catch { return false; }
  });

  const completedToday = useMemo(() => {
    const today = localDateKey(new Date());
    return workouts.some((workout) => localDateKey(new Date(workout.completedAt)) === today);
  }, [workouts]);

  useEffect(() => {
    const checkReminder = (): void => {
      const now = new Date();
      const today = localDateKey(now);
      const due = now.getHours() >= 20 && day.category !== "rest" && !completedToday;
      setReminderDue(due);
      if (!due || !reminderEnabled || typeof Notification === "undefined" || Notification.permission !== "granted") return;
      const key = "forgetrack-reminder-sent-" + today;
      try {
        if (localStorage.getItem(key) === "true") return;
        new Notification("ForgeTrack · Séance à renseigner", {
          body: day.category === "crossfit"
            ? "Ton WOD du jour n'est pas encore renseigné. Pense à noter le contenu et ton ressenti."
            : "Ta séance du jour n'est pas encore enregistrée. Pense à renseigner tes séries.",
          icon: "./forge-icon.svg",
          tag: "forgetrack-daily-" + today
        });
        localStorage.setItem(key, "true");
      } catch {
        // Notifications can be blocked by browser or device settings.
      }
    };
    checkReminder();
    const timer = window.setInterval(checkReminder, 60_000);
    const onVisible = (): void => { if (document.visibilityState === "visible") checkReminder(); };
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [day.category, day.id, day.title, completedToday, reminderEnabled]);

  const enableReminders = async (): Promise<void> => {
    if (typeof Notification === "undefined") {
      setPermission("unsupported");
      return;
    }
    const result = await Notification.requestPermission();
    setPermission(result);
    const enabled = result === "granted";
    setReminderEnabled(enabled);
    try { localStorage.setItem("forgetrack-reminders-enabled", String(enabled)); } catch { /* local storage unavailable */ }
  };

  return (
    <section className="reminder-center">
      <div className="reminder-row">
        <div className="reminder-copy">
          <span className="reminder-icon"><BellRing size={18}/></span>
          <div><b>Rappel quotidien · 20 h</b><p>{reminderEnabled && permission === "granted"
            ? "Rappel activé sur cet appareil lorsque ForgeTrack est ouvert ou actif."
            : permission === "unsupported"
              ? "Les notifications ne sont pas prises en charge par ce navigateur."
              : "Active les notifications pour recevoir un rappel si ta séance ou ton WOD n'est pas renseigné."}</p></div>
        </div>
        <button className="secondary-button" onClick={() => void enableReminders()} disabled={permission === "unsupported" || (reminderEnabled && permission === "granted")}>
          <Bell size={15}/>{reminderEnabled && permission === "granted" ? "Activé" : "Activer"}
        </button>
      </div>
      {reminderDue && <div className="reminder-due">
        <span>Ta journée d'entraînement n'est pas encore renseignée.</span>
        <button className="text-action" onClick={onOpenTraining}>Renseigner maintenant</button>
      </div>}
      {new Date().getDay() === 0 && <div className="weekly-review">
        <div className="reminder-copy"><span className="reminder-icon"><CalendarCheck size={18}/></span><div><b>Ton bilan du dimanche</b><p>Prépare ton rapport et ton export JSON pour demander l'analyse hebdomadaire à ChatGPT.</p></div></div>
        <button className="primary-button" onClick={onOpenCoach}><MessageCircle size={16}/>Préparer mon bilan</button>
      </div>}
    </section>
  );
}
