import { Pause, Play, RotateCcw } from "lucide-react";

interface RestTimerProps {
  seconds: number;
  running: boolean;
  finished: boolean;
  onToggle: () => void;
  onDismiss: () => void;
}

export function RestTimer({ seconds, running, finished, onToggle, onDismiss }: RestTimerProps) {
  if (seconds <= 0 && !finished) return null;
  const display = String(Math.floor(seconds / 60)).padStart(2, "0") + ":" + String(seconds % 60).padStart(2, "0");

  return (
    <div className={finished ? "rest-timer finished" : "rest-timer"} role="timer">
      <div>
        <small>{finished ? "REPOS TERMINÉ" : "REPOS EN COURS"}</small>
        <strong>{finished ? "Prêt !" : display}</strong>
      </div>
      {!finished && <button aria-label={running ? "Mettre en pause" : "Reprendre"} onClick={onToggle}>{running ? <Pause size={17}/> : <Play size={17}/>}</button>}
      <button aria-label="Fermer le chronomètre" onClick={onDismiss}><RotateCcw size={17}/></button>
    </div>
  );
}
