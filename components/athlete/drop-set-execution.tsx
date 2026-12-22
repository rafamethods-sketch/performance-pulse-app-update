"use client";

import { useState } from "react";
import { formatDropSetCount, formatDropSetPlanList, formatSetTargets, getDropSegmentError, getDropSetState, readDropSegments, type DropSegmentResult, type DropSetPlan } from "@/lib/session-set-methods";

const inputClass = "h-9 min-w-0 w-full rounded-md border border-line bg-panel/25 px-2 text-sm text-ink";

export function DropSetExecution({ plan, recorded, elastic, canEdit, onChange, next }: {
  plan: DropSetPlan;
  recorded?: DropSegmentResult[];
  canEdit: boolean;
  elastic: boolean;
  onChange: (segments: DropSegmentResult[]) => void;
  next?: { label: string; onSelect: () => void };
}) {
  const segments = readDropSegments(plan, recorded);
  const state = getDropSetState(segments);
  const planLabels = formatDropSetPlanList(plan.segments);
  const [draft, setDraft] = useState<DropSegmentResult | null>(null);
  const [error, setError] = useState("");

  function change(segment: DropSegmentResult) {
    onChange(segments.map((current) => current.id === segment.id ? segment : current));
    setDraft(null);
    setError("");
  }

  return (
    <div className="grid gap-2 border-b border-line px-3 py-2 last:border-b-0">
      <p className="text-sm font-bold text-ink">S{plan.setNumber} · Drop set</p>
      <p className="text-xs text-ink/60">{formatDropSetCount(segments)} · {{ pending: "Pendiente", partial: "Parcial", completed: "Completada", omitted: "Omitida" }[state]}</p>
      {segments.map((segment, index) => {
        const planned = plan.segments.findIndex(({ id }) => id === segment.id);
        const editing = draft?.id === segment.id;
        return (
          <div className="grid gap-1 border-t border-line/60 pt-2" key={segment.id}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-xs text-ink/70">
                <p className="font-semibold">{planLabels[planned] ?? (index ? `Reducción ${index}` : "Inicial")}</p>
                <p>{segment.status === "performed" ? `Real · ${formatSetTargets(segment)}` : segment.status === "omitted" ? "Omitido" : "Pendiente"}</p>
              </div>
              {canEdit && !editing ? <div className="flex gap-3 text-xs font-semibold">
                <button className="min-h-8 text-moss" type="button" onClick={() => { setError(""); setDraft({ ...segment }); }}>{segment.status === "performed" ? "Corregir" : "Registrar"}</button>
                {segment.status !== "omitted" ? <button className="min-h-8 text-clay" type="button" onClick={() => change({ id: segment.id, status: "omitted" })}>Omitir</button> : null}
              </div> : null}
            </div>
            {editing && draft ? (
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {(["load", "reps", "rir", "rpe"] as const).map((field) => (
                  <label className="text-xs text-ink/65" key={field}>
                    {{ load: elastic ? "Carga adicional (kg)" : "Carga real (kg)", reps: "Reps reales", rir: "RIR (0–10)", rpe: "RPE (1–10)" }[field]}
                    <input className={inputClass} inputMode={field === "reps" ? "numeric" : "decimal"} value={draft[field] ?? ""} onChange={(event) => {
                      setError("");
                      setDraft({ ...draft, [field]: event.target.value });
                    }} />
                  </label>
                ))}
                {error ? <p role="alert" className="col-span-full text-xs text-clay">{error}</p> : null}
                <div className="col-span-full flex gap-3 text-xs font-semibold">
                  <button className="min-h-8 rounded-md bg-ink px-3 text-white" type="button" onClick={() => {
                    const validation = getDropSegmentError(draft);
                    if (validation) setError(validation);
                    else change({ ...draft, status: "performed" });
                  }}>Guardar segmento</button>
                  <button className="min-h-8 text-ink/65" type="button" onClick={() => setDraft(null)}>Cancelar</button>
                </div>
              </div>
            ) : null}
          </div>
        );
      })}
      {(state === "completed" || state === "omitted") && next ? <button className="min-h-8 w-fit text-left text-xs font-semibold text-moss" type="button" onClick={next.onSelect}>{next.label}</button> : null}
    </div>
  );
}
