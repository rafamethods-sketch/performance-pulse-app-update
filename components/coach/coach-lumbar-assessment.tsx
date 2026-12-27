"use client";

import { useState, type ReactNode } from "react";
import { X } from "lucide-react";
import {
  canSaveLumbarAssessment,
  getLumbarMovementLabel,
  hasLumbarAssessmentResult,
  lumbarInstruments,
  lumbarMovementIds,
  lumbarPositions,
  lumbarTaskIds,
  lumbarTasks,
  lumbarTolerance,
  type LumbarAssessment,
  type LumbarMeasurement,
  type LumbarMovementResult,
  type LumbarTaskResult,
  type LumbarTolerance
} from "@/lib/lumbar-assessment";
import { formatScheduledAssessmentDate, getLocalAssessmentDate } from "@/lib/scheduled-assessments";

const controlClass = "h-9 w-full min-w-0 rounded-md border border-line bg-white px-2 text-sm font-normal text-ink";
const labelClass = "grid min-w-0 gap-1 text-xs font-semibold text-ink/70";

function readNumber(value: string) {
  const number = Number(value);
  return value.trim() && Number.isFinite(number) && number >= 0 ? number : undefined;
}

function TextField({ label, value, onChange, readOnly }: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}) {
  if (readOnly && !value?.trim()) return null;
  return (
    <label className={labelClass}>{label}
      <input className={controlClass} onChange={(event) => onChange(event.target.value)} readOnly={readOnly} value={value ?? ""} />
    </label>
  );
}

function ToleranceField({ value, onChange, readOnly }: {
  value?: LumbarTolerance;
  onChange: (value: LumbarTolerance | undefined) => void;
  readOnly: boolean;
}) {
  return (
    <label className={labelClass}>Tolerancia
      <select className={controlClass} disabled={readOnly} onChange={(event) => onChange((event.target.value || undefined) as LumbarTolerance | undefined)} value={value ?? ""}>
        <option value="">Sin registrar</option>
        {Object.entries(lumbarTolerance).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
    </label>
  );
}

function MeasurementFields({ value, onChange, readOnly }: {
  value?: LumbarMeasurement;
  onChange: (value: LumbarMeasurement) => void;
  readOnly: boolean;
}) {
  if (readOnly && !value) return null;
  return (
    <details className="rounded-md border border-line bg-white px-2.5 py-2" open={readOnly ? true : undefined}>
      <summary className="cursor-pointer text-xs font-semibold text-ink/70">Medición opcional</summary>
      <div className="mt-2 grid gap-2 sm:grid-cols-2">
        <label className={labelClass}>Instrumento
          <select className={controlClass} disabled={readOnly} onChange={(event) => {
            const instrument = (event.target.value || undefined) as LumbarMeasurement["instrument"];
            onChange({ ...value, instrument, unit: instrument ? lumbarInstruments[instrument].unit : undefined, value: undefined });
          }} value={value?.instrument ?? ""}>
            <option value="">Seleccionar</option>
            {Object.entries(lumbarInstruments).map(([id, { label }]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className={labelClass}>{value?.unit === "cm" ? "Distancia" : "Amplitud"} {value?.unit ? `(${value.unit})` : ""}
          <input className={controlClass} disabled={!value?.instrument} min="0" onChange={(event) => onChange({ ...value, value: readNumber(event.target.value) })} readOnly={readOnly} step="any" type="number" value={value?.value ?? ""} />
        </label>
        <label className={labelClass}>Posición del protocolo
          <select className={controlClass} disabled={readOnly} onChange={(event) => onChange({ ...value, position: (event.target.value || undefined) as LumbarMeasurement["position"] })} value={value?.position ?? ""}>
            <option value="">Sin registrar</option>
            {Object.entries(lumbarPositions).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <TextField label="Montaje o puntos de referencia" onChange={(setup) => onChange({ ...value, setup })} readOnly={readOnly} value={value?.setup} />
      </div>
      {!readOnly ? <p className="mt-2 text-xs text-ink/55">Repite el instrumento, la posición y el montaje para comparar la medida.</p> : null}
    </details>
  );
}

function MovementFields({ label, result, onChange, readOnly }: {
  label: string;
  result: LumbarMovementResult;
  onChange: (result: LumbarMovementResult) => void;
  readOnly: boolean;
}) {
  return (
    <fieldset className="grid min-w-0 gap-2 rounded-md border border-line bg-panel/25 p-2.5">
      <legend className="px-1 text-sm font-semibold text-ink">{label}</legend>
      <div className="grid gap-2 sm:grid-cols-2">
        <label className={labelClass}>Movimiento
          <select className={controlClass} disabled={readOnly} onChange={(event) => onChange({
            ...result, performed: event.target.value === "" ? undefined : event.target.value === "yes"
          })} value={result.performed === undefined ? "" : result.performed ? "yes" : "no"}>
            <option value="">Sin registrar</option>
            <option value="yes">Realizado</option>
            <option value="no">No realizado</option>
          </select>
        </label>
        <ToleranceField onChange={(tolerance) => onChange({ ...result, tolerance })} readOnly={readOnly} value={result.tolerance} />
        <TextField label="Limitaciones observadas" onChange={(limitations) => onChange({ ...result, limitations })} readOnly={readOnly} value={result.limitations} />
        <TextField label="Molestias" onChange={(discomfort) => onChange({ ...result, discomfort })} readOnly={readOnly} value={result.discomfort} />
      </div>
      {result.performed ? <MeasurementFields onChange={(measurement) => onChange({ ...result, measurement })} readOnly={readOnly} value={result.measurement} /> : null}
    </fieldset>
  );
}

const taskNumbers = [
  { field: "loadKg", label: "Carga externa (kg)" },
  { field: "repetitions", label: "Repeticiones" },
  { field: "heightCm", label: "Altura (cm)" }
] as const;

function TaskFields({ custom, label, result, onChange, readOnly }: {
  custom: boolean;
  label: string;
  result: LumbarTaskResult;
  onChange: (result: LumbarTaskResult) => void;
  readOnly: boolean;
}) {
  return (
    <fieldset className="grid min-w-0 gap-2 rounded-md border border-line bg-panel/25 p-2.5">
      <legend className="px-1 text-sm font-semibold text-ink">{label}</legend>
      {custom ? <TextField label="Nombre de la tarea (obligatorio)" onChange={(name) => onChange({ ...result, name })} readOnly={readOnly} value={result.name} /> : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <ToleranceField onChange={(tolerance) => onChange({ ...result, tolerance })} readOnly={readOnly} value={result.tolerance} />
        <TextField label="Configuración de la tarea" onChange={(setup) => onChange({ ...result, setup })} readOnly={readOnly} value={result.setup} />
      </div>
      <div className="grid gap-2 sm:grid-cols-3">
        {taskNumbers.filter(({ field }) => !readOnly || result[field] !== undefined).map(({ field, label }) => (
          <label className={labelClass} key={field}>{label}
            <input className={controlClass} min="0" onChange={(event) => {
              const value = readNumber(event.target.value);
              if (field !== "repetitions" || value === undefined || Number.isInteger(value)) onChange({ ...result, [field]: value });
            }} readOnly={readOnly} step={field === "repetitions" ? 1 : "any"} type="number" value={result[field] ?? ""} />
          </label>
        ))}
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <TextField label="Modificaciones necesarias" onChange={(modifications) => onChange({ ...result, modifications })} readOnly={readOnly} value={result.modifications} />
        <TextField label="Respuesta observada" onChange={(response) => onChange({ ...result, response })} readOnly={readOnly} value={result.response} />
      </div>
    </fieldset>
  );
}

function SelectionChip({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button aria-pressed={active} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${active ? "border-moss/35 bg-mint text-moss" : "border-line bg-white text-ink/65"}`} onClick={onClick} type="button">
      {children}
    </button>
  );
}

export function CoachLumbarAssessment({ assessment, clientName, createId, evolution, onClose, onSave, scheduled = false }: {
  assessment?: LumbarAssessment;
  clientName: string;
  createId: () => string;
  evolution?: ReactNode;
  onClose: () => void;
  onSave: (value: LumbarAssessment) => void;
  scheduled?: boolean;
}) {
  const [draft, setDraft] = useState<LumbarAssessment>(() => assessment ?? {
    id: createId(), date: getLocalAssessmentDate(), movements: {}, tasks: {}
  });
  const readOnly = Boolean(assessment);
  const update = (patch: Partial<LumbarAssessment>) => setDraft((current) => ({ ...current, ...patch }));
  const selectedMovements = lumbarMovementIds.filter((id) => draft.movements[id]);
  const selectedTasks = lumbarTaskIds.filter((id) => draft.tasks[id]);

  return (
    <div aria-label="Valoración funcional lumbar" aria-modal="true" className="assessment-modal-overlay" role="dialog">
      <section className="assessment-modal-panel max-h-[92vh] max-w-3xl overflow-y-auto">
        <header className="assessment-modal-header sticky top-0 z-10 flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-lg font-semibold text-ink">Lumbar · {clientName}</h2>
            <p className="text-xs text-ink/60">{formatScheduledAssessmentDate(draft.date)}</p>
          </div>
          <button aria-label="Cerrar valoración lumbar" className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-white" onClick={onClose} type="button"><X size={18} /></button>
        </header>
        <div className="assessment-modal-body grid gap-4 px-4 py-4 sm:px-5">
          {readOnly ? evolution : null}
          {!readOnly || draft.alarmReported !== undefined ? (
            <section className="grid gap-2 rounded-md border border-line bg-panel/25 p-2.5">
              <label className={labelClass}>Síntomas de alarma comunicados
                <select className={controlClass} disabled={readOnly} onChange={(event) => update({
                  alarmReported: event.target.value === "" ? undefined : event.target.value === "yes"
                })} value={draft.alarmReported === undefined ? "" : draft.alarmReported ? "yes" : "no"}>
                  <option value="">Sin registrar</option><option value="no">No</option><option value="yes">Sí</option>
                </select>
              </label>
              {draft.alarmReported ? <>
                <p className="rounded-md border border-coral/25 bg-coral/10 p-2 text-xs font-semibold text-ink" role="status">
                  Interrumpe las pruebas y solicita valoración sanitaria. Si hay cambios nuevos en el control de vejiga o intestino, o entumecimiento en la zona genital o anal, solicita atención urgente.
                </p>
                <TextField label="Observaciones sobre los síntomas" onChange={(alarmNotes) => update({ alarmNotes })} readOnly={readOnly} value={draft.alarmNotes} />
              </> : null}
            </section>
          ) : null}
          {!readOnly || selectedMovements.length ? (
            <section className="grid gap-2" aria-label="Movilidad activa">
              <h3 className="text-sm font-semibold text-ink">Movilidad activa</h3>
              {!readOnly ? <div className="flex flex-wrap gap-1.5">
                {lumbarMovementIds.map((id) => <SelectionChip active={Boolean(draft.movements[id])} key={id} onClick={() => update({
                  movements: { ...draft.movements, [id]: draft.movements[id] ? undefined : {} }
                })}>{getLumbarMovementLabel(id)}</SelectionChip>)}
              </div> : null}
              {selectedMovements.map((id) => <MovementFields key={id} label={getLumbarMovementLabel(id)} onChange={(result) => update({
                movements: { ...draft.movements, [id]: result }
              })} readOnly={readOnly} result={draft.movements[id]!} />)}
            </section>
          ) : null}
          {!readOnly || selectedTasks.length ? (
            <section className="grid gap-2" aria-label="Tareas funcionales">
              <h3 className="text-sm font-semibold text-ink">Tareas funcionales</h3>
              {!readOnly ? <div className="flex flex-wrap gap-1.5">
                {lumbarTaskIds.map((id) => <SelectionChip active={Boolean(draft.tasks[id])} key={id} onClick={() => update({
                  tasks: { ...draft.tasks, [id]: draft.tasks[id] ? undefined : {} }
                })}>{lumbarTasks[id]}</SelectionChip>)}
              </div> : null}
              {selectedTasks.map((id) => <TaskFields custom={id === "other"} key={id} label={lumbarTasks[id]} onChange={(result) => update({
                tasks: { ...draft.tasks, [id]: result }
              })} readOnly={readOnly} result={draft.tasks[id]!} />)}
            </section>
          ) : null}
          {!readOnly || draft.notes ? <label className={labelClass}>Observaciones
            <textarea className="min-w-0 rounded-md border border-line bg-white p-2 text-sm font-normal text-ink" onChange={(event) => update({ notes: event.target.value })} readOnly={readOnly} rows={2} value={draft.notes ?? ""} />
          </label> : null}
          {scheduled && canSaveLumbarAssessment(draft) && !hasLumbarAssessmentResult(draft) ? (
            <p className="text-xs text-ink/60">La valoración programada seguirá pendiente hasta registrar un resultado funcional.</p>
          ) : null}
          <div className="flex flex-wrap justify-end gap-2">
            <button className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink" onClick={onClose} type="button">Cerrar</button>
            {!readOnly ? <button className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-45" disabled={!canSaveLumbarAssessment(draft)} onClick={() => onSave(draft)} type="button">Guardar valoración</button> : null}
          </div>
        </div>
      </section>
    </div>
  );
}
