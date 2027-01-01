"use client";

import { useState, type ReactNode } from "react";
import { controlClass, FunctionalAssessmentDialog, labelClass, readNumber, SelectionChip, TextField } from "@/components/coach/functional-assessment-form";
import { FunctionalPainMap } from "@/components/coach/functional-pain-map";
import {
  canSaveLumbarAssessment,
  getLumbarMovementLabel,
  hasLumbarAssessmentResult,
  lumbarInstruments,
  lumbarMovementIds,
  lumbarPainLocationIds,
  lumbarPainLocationLabels,
  lumbarPositions,
  lumbarTaskIds,
  lumbarTasks,
  lumbarTolerance,
  updateLumbarPainLocations,
  type LumbarAssessment,
  type LumbarMeasurement,
  type LumbarMovementResult,
  type LumbarPainLocation,
  type LumbarTaskResult,
  type LumbarTolerance
} from "@/lib/lumbar-assessment";
import { getLocalAssessmentDate } from "@/lib/scheduled-assessments";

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

type LumbarPainDiagram = {
  posteriorImageSrc: string;
  points: readonly {
    location: LumbarPainLocation;
    x: number;
    y: number;
    width: number;
    height: number;
  }[];
};

function LumbarPainLocations({ values, readOnly, diagram, onChange }: {
  values: readonly LumbarPainLocation[];
  readOnly: boolean;
  diagram?: LumbarPainDiagram;
  onChange: (locations: LumbarPainLocation[]) => void;
}) {
  const selectedLabels = values.map((location) => lumbarPainLocationLabels[location]);
  return (
    <>
      {readOnly ? (
        <p className="text-sm text-ink/70">{selectedLabels.length ? selectedLabels.join(" · ") : "Sin localización registrada"}</p>
      ) : (
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Zonas lumbares">
          {lumbarPainLocationIds.map((location) => (
            <SelectionChip active={values.includes(location)} key={location} onClick={() =>
              onChange(values.includes(location) ? values.filter((value) => value !== location) : [...values, location])
            }>{lumbarPainLocationLabels[location]}</SelectionChip>
          ))}
        </div>
      )}
      {diagram ? (
        <FunctionalPainMap
          disabled={readOnly}
          imageAlt="Mapa orientativo lumbar"
          onValuesChange={(labels) => onChange(lumbarPainLocationIds.filter((location) => labels.includes(lumbarPainLocationLabels[location])))}
          points={diagram.points.map(({ location, ...position }) => ({
            ...position, label: lumbarPainLocationLabels[location], view: "posterior"
          }))}
          posteriorImageSrc={diagram.posteriorImageSrc}
          values={selectedLabels}
        />
      ) : null}
    </>
  );
}

export function CoachLumbarAssessment({ assessment, clientName, createId, evolution, locationDiagram, onClose, onSave, scheduled = false }: {
  assessment?: LumbarAssessment;
  clientName: string;
  createId: () => string;
  evolution?: ReactNode;
  locationDiagram?: LumbarPainDiagram;
  onClose: () => void;
  onSave: (value: LumbarAssessment) => void;
  scheduled?: boolean;
}) {
  const [draft, setDraft] = useState<LumbarAssessment>(() => assessment ?? {
    id: createId(), date: getLocalAssessmentDate(), movements: {}, tasks: {}
  });
  const [editingLocations, setEditingLocations] = useState(false);
  const readOnly = Boolean(assessment);
  const locations = draft.painLocations ?? [];
  const originalLocations = assessment?.painLocations ?? [];
  const locationsChanged = locations.length !== originalLocations.length ||
    locations.some((location) => !originalLocations.includes(location));
  const update = (patch: Partial<LumbarAssessment>) => setDraft((current) => ({ ...current, ...patch }));
  const selectedMovements = lumbarMovementIds.filter((id) => draft.movements[id]);
  const selectedTasks = lumbarTaskIds.filter((id) => draft.tasks[id]);

  return (
    <FunctionalAssessmentDialog
      canSave={editingLocations ? locationsChanged : canSaveLumbarAssessment(draft)}
      date={draft.date}
      label="Valoración funcional lumbar"
      onClose={onClose}
      onSave={() => onSave(draft)}
      pending={scheduled && canSaveLumbarAssessment(draft) && !hasLumbarAssessmentResult(draft)}
      readOnly={readOnly && !editingLocations}
      title={`Lumbar · ${clientName}`}
    >
      {readOnly ? evolution : null}
      <section className="grid gap-2 rounded-md border border-line bg-panel/25 p-2.5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="text-sm font-semibold text-ink">Localización lumbar</h3>
          {assessment ? editingLocations ? (
            <button type="button" className="text-xs font-semibold text-ink/70" onClick={() => {
              setDraft(assessment);
              setEditingLocations(false);
            }}>Cancelar edición</button>
          ) : (
            <button type="button" className="text-xs font-semibold text-moss" onClick={() => setEditingLocations(true)}>Editar localización</button>
          ) : null}
        </div>
        <LumbarPainLocations
          diagram={locationDiagram}
          onChange={(selection) => setDraft((current) => updateLumbarPainLocations(current, selection))}
          readOnly={readOnly && !editingLocations}
          values={locations}
        />
      </section>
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
    </FunctionalAssessmentDialog>
  );
}
