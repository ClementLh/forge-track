import { useMemo, useState } from "react";
import { CalendarDays, ChevronLeft, ChevronRight, Dumbbell, Waves, Moon, CheckCircle2 } from "lucide-react";
import type { StoredWorkout } from "../../data/database";
import type { TrainingDay } from "../../domain/program";

interface CalendarPageProps {
  days: readonly TrainingDay[];
  workouts: readonly StoredWorkout[];
  onStartDay: (day: TrainingDay) => void;
}

const weekdayLabels = ["Lun", "Mar", "Mer", "Jeu", "Ven", "Sam", "Dim"];
const monthLabel = new Intl.DateTimeFormat("fr-FR", { month: "long", year: "numeric" });

function dateKey(date: Date): string {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function localDate(value: string): Date {
  const [year, month, day] = value.split("-").map(Number);
  return new Date(year, month - 1, day);
}

export function CalendarPage({ days, workouts, onStartDay }: CalendarPageProps) {
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [selectedDate, setSelectedDate] = useState(() => dateKey(new Date()));
  const todayKey = dateKey(new Date());

  const calendarDates = useMemo(() => {
    const first = startOfMonth(month);
    const offset = (first.getDay() + 6) % 7;
    const start = new Date(first.getFullYear(), first.getMonth(), 1 - offset);
    return Array.from({ length: 42 }, (_, index) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + index));
  }, [month]);

  const eventsByDate = useMemo(() => {
    const events = new Map<string, { workout?: StoredWorkout; day?: TrainingDay }[]>();
    const add = (key: string, event: { workout?: StoredWorkout; day?: TrainingDay }) => {
      events.set(key, [...(events.get(key) ?? []), event]);
    };

    for (const workout of workouts) {
      const completedDate = new Date(workout.completedAt);
      add(dateKey(completedDate), { workout });
    }

    for (const date of calendarDates) {
      const key = dateKey(date);
      if (key < todayKey || (events.get(key) ?? []).length > 0) continue;
      const weekdayIndex = (date.getDay() + 6) % 7;
      const day = days[weekdayIndex];
      if (day && day.category !== "rest") add(key, { day });
    }
    return events;
  }, [calendarDates, days, workouts, todayKey]);

  const selectedEvents = eventsByDate.get(selectedDate) ?? [];
  const selected = localDate(selectedDate);
  const completedThisMonth = workouts.filter((workout) => {
    const date = new Date(workout.completedAt);
    return date.getFullYear() === month.getFullYear() && date.getMonth() === month.getMonth();
  }).length;
  const upcomingThisMonth = calendarDates.filter((date) => date.getMonth() === month.getMonth() && dateKey(date) >= todayKey)
    .reduce((total, date) => total + ((eventsByDate.get(dateKey(date)) ?? []).filter((event) => event.day).length), 0);

  const moveMonth = (amount: number) => {
    const next = new Date(month.getFullYear(), month.getMonth() + amount, 1);
    setMonth(next);
    setSelectedDate(dateKey(next));
  };

  const iconFor = (category: TrainingDay["category"] | undefined, completed: boolean) => {
    if (completed) return <CheckCircle2 size={13}/>;
    if (category === "crossfit") return <Waves size={13}/>;
    if (category === "rest") return <Moon size={13}/>;
    return <Dumbbell size={13}/>;
  };

  return <section className="page calendar-page">
    <div className="eyebrow">RÉEL & À VENIR</div>
    <h1>Ton calendrier.</h1>
    <p>Les séances terminées viennent de ton historique. Les séances futures sont calculées à partir de ton programme hebdomadaire actuel. Un jour futur reste prévisionnel jusqu'à son enregistrement.</p>

    <div className="calendar-summary">
      <div className="stat-card"><CheckCircle2/><small>FAITES CE MOIS-CI</small><strong>{completedThisMonth}</strong></div>
      <div className="stat-card"><CalendarDays/><small>À VENIR CE MOIS-CI</small><strong>{upcomingThisMonth}</strong></div>
    </div>

    <div className="calendar-panel">
      <div className="calendar-toolbar">
        <button className="calendar-nav-button" aria-label="Mois précédent" onClick={() => moveMonth(-1)}><ChevronLeft size={18}/></button>
        <h2>{monthLabel.format(month)}</h2>
        <button className="calendar-nav-button" aria-label="Mois suivant" onClick={() => moveMonth(1)}><ChevronRight size={18}/></button>
        <button className="calendar-today-button" onClick={() => { setMonth(startOfMonth(new Date())); setSelectedDate(todayKey); }}>Aujourd'hui</button>
      </div>
      <div className="calendar-grid">
        {weekdayLabels.map((label) => <div className="calendar-weekday" key={label}>{label}</div>)}
        {calendarDates.map((date) => {
          const key = dateKey(date);
          const events = eventsByDate.get(key) ?? [];
          const inMonth = date.getMonth() === month.getMonth();
          const isToday = key === todayKey;
          const isSelected = key === selectedDate;
          return <button key={key} className={["calendar-cell", !inMonth ? "outside" : "", isToday ? "today" : "", isSelected ? "selected" : ""].filter(Boolean).join(" ")} onClick={() => setSelectedDate(key)}>
            <span className="calendar-day-number">{date.getDate()}</span>
            <span className="calendar-cell-events">
              {events.slice(0, 2).map((event, index) => <span className={event.workout ? "calendar-event completed" : "calendar-event planned"} key={(event.workout?.id ?? event.day?.id ?? "event") + index}>{iconFor(event.day?.category, Boolean(event.workout))}<span>{event.workout?.title ?? event.day?.title}</span></span>)}
              {events.length > 2 && <small>+{events.length - 2}</small>}
            </span>
          </button>;
        })}
      </div>
      <div className="calendar-legend"><span><i className="legend-dot done"/>Séance enregistrée</span><span><i className="legend-dot planned"/>Séance prévue</span></div>
    </div>

    <div className="calendar-selected">
      <div className="section-title"><div className="eyebrow">JOUR SÉLECTIONNÉ</div><h2>{new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(selected)}</h2></div>
      {selectedEvents.length === 0 ? <div className="workout-panel calendar-empty"><Moon size={19}/><p>Aucune séance enregistrée ou prévue ce jour.</p></div> : <div className="calendar-event-list">
        {selectedEvents.map((event, index) => event.workout ? <article className="calendar-detail-card completed" key={event.workout.id}><div>{iconFor(undefined, true)}<b>{event.workout.title}</b><span>Terminée · enregistrée</span></div><small>{event.workout.wod ? "WOD" : event.workout.exercises.length + " exercices"}</small></article> : event.day ? <article className="calendar-detail-card planned" key={event.day.id + index}><div>{iconFor(event.day.category, false)}<b>{event.day.title}</b><span>{event.day.focus}</span></div><button className="primary-button" onClick={() => onStartDay(event.day!)}>Préparer cette séance</button></article> : null)}
      </div>}
    </div>
    <p className="calendar-footnote">Le calendrier n'invente pas de séances passées manquées. Les séances prévues sont des repères récurrents issus du programme ; seules les séances sauvegardées sont considérées comme réalisées. Préparer une séance future ouvre la séance maintenant : sa date dans l'historique sera celle de son enregistrement réel.</p>
  </section>;
}
