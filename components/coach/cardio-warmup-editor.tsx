import { useState } from "react";
import { ArrowDown, ArrowUp, ChevronDown, Plus, Trash2 } from "lucide-react";
import { cardioActivityTitles, getCardioActivityPartDetails, intensityLabels, moveCardioActivityPart, type CardioActivityPart } from "@/lib/cardio-prescription";
import { searchExercises } from "@/lib/exercises";
import { getResistanceZones, getZoneLabel, type ResistanceZoneId } from "@/lib/resistance-zones";

const inputClass = "mt-1 h-9 w-full min-w-0 rounded-md border border-line bg-white px-2 text-sm text-ink";
const labelClass = "min-w-0 text-xs font-semibold text-ink/70";
const iconButtonClass = "grid size-8 shrink-0 place-items-center rounded text-ink/60 hover:bg-panel disabled:opacity-30";
const measures = [
  ["durationMinutes", "Duración (min)"], ["distanceMeters", "Distancia (m)"],
  ["sets", "Series"], ["repetitions", "Repeticiones"]
] as const;

export function CardioActivityEditor({ parts, onChange, createId, phase = "warmup", allowHold = phase === "cooldown" }: {
  phase?: keyof typeof cardioActivityTitles;
  allowHold?: boolean;
  parts: CardioActivityPart[];
  onChange: (parts: CardioActivityPart[]) => void;
  createId: () => string;
}) {
  const title = cardioActivityTitles[phase];
  const activityMeasures = allowHold ? [...measures, ["holdSeconds", "Mantenimiento isométrico (s)"] as const] : measures;
  const [expandedId, setExpandedId] = useState<string>();
  const update = (id: string, patch: Partial<CardioActivityPart>) =>
    onChange(parts.map((part) => part.id === id ? { ...part, ...patch } : part));

  return (
    <section className={phase === "warmup" ? "mt-4 grid gap-2" : "grid gap-2"} aria-label={title}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {phase === "warmup" ? <h3 className="text-sm font-semibold text-ink">{title} <span className="font-normal text-ink/55">· Opcional</span></h3> : null}
        <button className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1.5 text-xs font-semibold text-ink" onClick={() => {
          const id = createId();
          onChange([...parts, { id, activity: "" }]);
          setExpandedId(id);
        }} type="button"><Plus size={14} aria-hidden="true" /> {phase === "cooldown" ? "Añadir actividad" : "Añadir parte"}</button>
      </div>
      <ol className="grid gap-1.5">
        {parts.map((part, index) => {
          const expanded = expandedId === part.id;
          const matches = expanded && !part.exerciseId && part.activity.trim().length >= 2 ? searchExercises(part.activity).slice(0, 4) : [];
          const intensity = part.intensity;
          const partLabel = part.activity.trim() || `Parte ${index + 1}`;
          return (
            <li className="min-w-0 rounded-md border border-line bg-panel/25" key={part.id}>
              <div className="flex min-w-0 items-center gap-0.5 px-1.5 py-1">
                <button aria-expanded={expanded} className="flex min-w-0 flex-1 items-center gap-1.5 px-1 text-left text-xs" onClick={() => setExpandedId(expanded ? undefined : part.id)} type="button">
                  <ChevronDown className={expanded ? "shrink-0 rotate-180" : "shrink-0"} size={14} aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="block truncate font-semibold text-ink">{partLabel}</span>
                    <span className="block truncate text-ink/60">{getCardioActivityPartDetails(part)}</span>
                  </span>
                </button>
                <button aria-label={`Subir ${partLabel}`} className={iconButtonClass} disabled={index === 0} onClick={() => onChange(moveCardioActivityPart(parts, index, -1))} type="button"><ArrowUp size={14} /></button>
                <button aria-label={`Bajar ${partLabel}`} className={iconButtonClass} disabled={index === parts.length - 1} onClick={() => onChange(moveCardioActivityPart(parts, index, 1))} type="button"><ArrowDown size={14} /></button>
                <button aria-label={`Eliminar ${partLabel}`} className={iconButtonClass} onClick={() => onChange(parts.filter(({ id }) => id !== part.id))} type="button"><Trash2 size={14} /></button>
              </div>
              {expanded ? (
                <div className="grid gap-2 border-t border-line p-2 sm:grid-cols-2 lg:grid-cols-4">
                  <div className="min-w-0 sm:col-span-2 lg:col-span-4">
                    <label className={labelClass}>Actividad o ejercicio
                      <input className={inputClass} value={part.activity} placeholder={phase === "cooldown" ? "Caminata suave, movilidad, respiración…" : "Carrera suave, movilidad, progresiones…"} onChange={(event) => update(part.id, { activity: event.target.value, exerciseId: undefined })} />
                    </label>
                    {matches.length ? (
                      <div className="mt-1 flex flex-wrap gap-1" aria-label="Ejercicios de Biblioteca">
                        {matches.map((exercise) => (
                          <button key={exercise.id} className="rounded border border-line px-2 py-1 text-xs text-moss" onClick={() => update(part.id, { activity: exercise.name, exerciseId: exercise.id })} type="button">{exercise.name}</button>
                        ))}
                      </div>
                    ) : null}
                  </div>
                  {activityMeasures.map(([key, label]) => {
                    const integer = key === "sets" || key === "repetitions";
                    return (
                      <label key={key} className={labelClass}>{label}
                        <input className={inputClass} type="number" min={integer ? 1 : 0} step={integer ? 1 : "any"} value={part[key] ?? ""}
                          onChange={(event) => update(part.id, { [key]: event.target.value === "" ? undefined : Number(event.target.value) })} />
                      </label>
                    );
                  })}
                  <label className={labelClass}>Intensidad
                    <select className={inputClass} value={intensity?.kind ?? ""} onChange={(event) => {
                      const kind = event.target.value as "zone" | "cr10" | "borg" | "";
                      update(part.id, { intensity: kind ? { kind } : undefined });
                    }}>
                      <option value="">Opcional</option><option value="zone">Zona R</option>
                      <option value="cr10">{intensityLabels.cr10}</option><option value="borg">{intensityLabels.borg}</option>
                    </select>
                  </label>
                  {intensity?.kind === "zone" ? <label className={labelClass}>Zona
                    <select className={inputClass} value={intensity.zone ?? ""} onChange={(event) => update(part.id, { intensity: { kind: "zone", zone: event.target.value as ResistanceZoneId || undefined } })}>
                      <option value="">Elegir zona</option>{getResistanceZones().map(({ id }) => <option key={id} value={id}>{getZoneLabel(id)}</option>)}
                    </select>
                  </label> : null}
                  {intensity && intensity.kind !== "zone" ? <label className={labelClass}>{intensityLabels[intensity.kind]}
                    <input className={inputClass} type="number" min={intensity.kind === "cr10" ? 0 : 6} max={intensity.kind === "cr10" ? 10 : 20} step="any"
                      value={intensity.value ?? ""} onChange={(event) => update(part.id, { intensity: { kind: intensity.kind, value: event.target.value === "" ? undefined : Number(event.target.value) } })} />
                  </label> : null}
                  <label className={labelClass + " sm:col-span-2 lg:col-span-4"}>Observaciones
                    <textarea rows={2} className="mt-1 block w-full rounded-md border border-line bg-white px-2 py-1 text-sm text-ink" value={part.notes ?? ""} onChange={(event) => update(part.id, { notes: event.target.value })} />
                  </label>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
