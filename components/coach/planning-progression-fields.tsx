import { Check, TrendingUp } from "lucide-react";
import type { PlanningGoalId } from "@/lib/planning-config";
import {
  getPlanningProgressionIds, getPlanningProgressionOptions, maxPlanningProgressionStrategies,
  planningProgressionLabels, togglePlanningProgressionStrategy, type PlanningProgressionId
} from "@/lib/planning-progression";

export function PlanningProgressionChips({ ids }: { ids?: readonly PlanningProgressionId[] }) {
  const selected = getPlanningProgressionIds(ids);
  if (!selected.length) return null;
  return (
    <span className="inline-flex max-w-full flex-wrap gap-1 align-middle">
      {selected.map((id) => <span className="rounded border border-steel/25 bg-panel/45 px-1.5 py-0.5 text-xs font-medium text-ink/75" key={id}>{planningProgressionLabels[id]}</span>)}
    </span>
  );
}

export function PlanningProgressionFields({ goal, ids, onChange }: {
  goal?: PlanningGoalId;
  ids?: readonly PlanningProgressionId[];
  onChange: (ids: PlanningProgressionId[]) => void;
}) {
  const selected = getPlanningProgressionIds(ids);
  const options = getPlanningProgressionOptions(goal);
  const retained = selected.filter((id) => !options.some((option) => option.id === id));
  const limitReached = selected.length >= maxPlanningProgressionStrategies;

  return (
    <details className="rounded-md border border-line bg-panel/25 px-2.5 py-2">
      <summary className="cursor-pointer text-xs font-semibold text-ink">
        <span className="inline-flex flex-wrap items-center gap-1.5 align-middle">
          <TrendingUp className="text-steel" size={14} aria-hidden="true" />
          Estrategia de progresión
          <span className="font-normal text-ink/55">Opcional · {selected.length}/{maxPlanningProgressionStrategies}</span>
        </span>
      </summary>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {[...options, ...retained.map((id) => ({ id, suggested: false }))].map(({ id, suggested }) => {
          const active = selected.includes(id);
          return (
            <button aria-pressed={active} disabled={!active && limitReached}
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-xs font-medium disabled:opacity-45 ${active ? "border-moss/40 bg-mint text-moss" : "border-line bg-white text-ink/75"}`}
              key={id} onClick={() => onChange(togglePlanningProgressionStrategy(selected, id, goal))} type="button">
              {active ? <Check size={12} aria-hidden="true" /> : null}
              {planningProgressionLabels[id]}
              {suggested ? <span className="text-[10px] text-ink/55">Sugerida</span> : null}
              {retained.includes(id) ? <span className="text-[10px] text-ink/55">Selección anterior</span> : null}
            </button>
          );
        })}
      </div>
    </details>
  );
}
