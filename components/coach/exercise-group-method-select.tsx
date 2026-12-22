import { Info } from "lucide-react";
import { getExerciseGroupMethodHelp, getExerciseGroupMethodLabel, type ExerciseGroupMethod } from "@/lib/session-exercise-groups";

export function ExerciseGroupMethodSelect({ count, method, onChange }: {
  count: number;
  method: ExerciseGroupMethod;
  onChange: (method: ExerciseGroupMethod) => void;
}) {
  return (
    <div className="flex items-center gap-1">
      <select aria-label="Método de agrupación" className="h-8 rounded-md border border-line bg-panel/35 px-2 text-xs font-semibold text-ink" value={method} onChange={(event) => onChange(event.target.value as ExerciseGroupMethod)}>
        {method === "circuit" ? <option value="circuit">Circuito · histórico</option> : null}
        <option value="series">Agrupación normal{count >= 3 ? ` · ${getExerciseGroupMethodLabel("series", count)}` : ""}</option>
        <option disabled={count !== 2} value="superset">Biserie</option>
        <option value="alternating">Alternado</option>
        <option disabled={count !== 2} value="contrast">Contraste</option>
      </select>
      <details className="relative">
        <summary aria-label="Información del método de agrupación" className="grid size-8 cursor-pointer list-none place-items-center rounded text-ink/60 hover:bg-panel marker:hidden">
          <Info aria-hidden="true" size={14} />
        </summary>
        <p className="absolute right-0 z-10 mt-1 w-48 rounded-md border border-line bg-white p-2 text-left text-xs text-ink/70 shadow-sm">{getExerciseGroupMethodHelp(method)}</p>
      </details>
    </div>
  );
}
