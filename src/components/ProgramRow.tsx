import { ChevronRight, Dumbbell, Waves } from "lucide-react";
import type { TrainingDay } from "../domain/program";

interface ProgramRowProps {
  day: TrainingDay;
  onClick: () => void;
}

export function ProgramRow({ day, onClick }: ProgramRowProps) {
  return (
    <button className="program-row" onClick={onClick}>
      <span className="weekday">{day.weekday}</span>
      <span className="day-icon">{day.category === "crossfit" ? <Waves size={17} /> : <Dumbbell size={17} />}</span>
      <span className="program-info"><b>{day.title}</b><small>{day.focus}</small></span>
      <ChevronRight size={16} />
    </button>
  );
}
