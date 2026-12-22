import type { SetMethod } from "@/lib/training-prescription";
import { getPrescribedSetCount, getSetTargets, isProgressiveMethod, updateSeriesTarget, type DropSegmentPlan, type SetStructure } from "@/lib/session-set-methods";

const inputClass = "h-8 min-w-0 w-full rounded-md border border-line bg-panel/25 px-2 text-xs text-ink";

export function SetMethodFields({ exercise, elastic, onChange }: {
  exercise: SetStructure & { sets?: string; load?: string; reps?: string; setMethod?: SetMethod };
  elastic: boolean;
  onChange: (changes: SetStructure) => void;
}) {
  const count = Math.max(1, getPrescribedSetCount(exercise));
  function renderTargets(setNumber: number) {
    const targets = getSetTargets(exercise, setNumber);
    return (["load", "reps"] as const).map((field) => (
      <label className="text-xs text-ink/60" key={field}>
        {field === "load" ? (elastic ? "Carga adicional (kg)" : "Carga (kg)") : "Reps"}
        <input className={inputClass} inputMode={field === "load" ? "decimal" : "text"} value={targets[field] ?? ""} onChange={(event) => {
          onChange({
            ...updateSeriesTarget(exercise, setNumber, field, event.target.value),
            ...(isProgressiveMethod(exercise.setMethod) ? { progressionVariable: exercise.progressionVariable ?? "reps" } : {})
          });
        }} />
      </label>
    ));
  }
  if (isProgressiveMethod(exercise.setMethod)) {
    return (
      <div className="mt-3 grid gap-2">
        <label className="flex items-center gap-2 text-xs font-semibold text-ink/65">
          Progresión
          <select className="h-8 rounded-md border border-line bg-panel/25 px-2" value={exercise.progressionVariable ?? "reps"} onChange={(event) => onChange({ progressionVariable: event.target.value === "load" ? "load" : "reps" })}>
            <option value="reps">Repeticiones</option>
            <option value="load">Carga</option>
          </select>
        </label>
        {Array.from({ length: count }, (_, index) => (
          <div className="grid grid-cols-[auto_1fr_1fr] items-end gap-2" key={index}>
            <span className="pb-2 text-xs font-semibold">Serie {index + 1}</span>
            {renderTargets(index + 1)}
          </div>
        ))}
      </div>
    );
  }
  if (exercise.setMethod !== "drop_set") return null;
  const dropSets = exercise.dropSets ?? [];
  const visibleCount = Math.max(count, ...dropSets.map(({ setNumber }) => setNumber));
  return (
    <div className="mt-3 grid gap-2">
      {Array.from({ length: visibleCount }, (_, index) => {
        const setNumber = index + 1;
        const plan = dropSets.find((set) => set.setNumber === setNumber);
        const change = (segments: DropSegmentPlan[]) => onChange({
          dropSets: [...dropSets.filter((set) => set.setNumber !== setNumber), ...(segments.length ? [{ setNumber, segments }] : [])].sort((a, b) => a.setNumber - b.setNumber)
        });
        return (
          <div className="grid gap-2 rounded-md border border-line p-2" key={setNumber}>
            <label className="flex items-center gap-2 text-xs font-semibold">
              <input checked={Boolean(plan)} disabled={setNumber > count && !plan} type="checkbox" onChange={(event) => change(event.target.checked ? [{ id: crypto.randomUUID() }, { id: crypto.randomUUID() }] : [])} />
              Serie {setNumber} · Drop set
            </label>
            {!plan && setNumber <= count ? <div className="grid grid-cols-2 gap-2">{renderTargets(setNumber)}</div> : null}
            {plan?.segments.map((segment, segmentIndex) => (
              <div className="grid grid-cols-2 items-end gap-2 sm:grid-cols-[auto_1fr_1fr_1fr_auto]" key={segment.id}>
                <span className="col-span-2 text-xs font-semibold sm:col-span-1 sm:pb-2">{segmentIndex ? `Reducción ${segmentIndex}` : "Inicial"}</span>
                {(["load", "reps", "effort"] as const).map((field) => (
                  <label className="text-xs text-ink/60" key={field}>
                    {field === "load" ? (elastic ? "Carga adicional (kg)" : "Carga (kg)") : field === "reps" ? "Reps o rango" : "RIR, RPE o criterio"}
                    <input className={inputClass} inputMode={field === "load" ? "decimal" : "text"} value={segment[field] ?? ""} onChange={(event) => change(plan.segments.map((current) => current.id === segment.id ? { ...current, [field]: event.target.value } : current))} />
                  </label>
                ))}
                {segmentIndex > 0 && plan.segments.length > 2 ? <button className="h-8 text-xs font-semibold text-clay" type="button" onClick={() => change(plan.segments.filter(({ id }) => id !== segment.id))}>Quitar</button> : null}
              </div>
            ))}
            {plan ? <button className="w-fit text-xs font-semibold text-steel" type="button" onClick={() => change([...plan.segments, { id: crypto.randomUUID() }])}>+ Reducción</button> : null}
          </div>
        );
      })}
    </div>
  );
}
