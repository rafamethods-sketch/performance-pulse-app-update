"use client";

import { useState, type ReactNode } from "react";
import { controlClass, FunctionalAssessmentDialog, labelClass, readNumber, TextField } from "@/components/coach/functional-assessment-form";
import { getLocalAssessmentDate } from "@/lib/scheduled-assessments";
import {
  canSaveShoulderAssessment, hasShoulderAssessmentResult, hasShoulderMobilityData,
  scapularFindings, scapularMovementIds, scapularMovements, scapularOutcomes, scapularProtocols, scapularRepetitions,
  shoulderInstruments, shoulderMethods, shoulderMovementIds, shoulderMovements, shoulderPositions,
  shoulderSideIds, shoulderSides, shoulderTolerance,
  type ScapularAssessment, type ScapularMovementObservation, type ScapularObservation,
  type ShoulderAssessment, type ShoulderMeasurement, type ShoulderMobilityResult
} from "@/lib/shoulder-assessment";

function Choice<K extends string>({ label, options, value, readOnly, onChange }: {
  label: string;
  options: Record<K, string>;
  value?: K;
  readOnly: boolean;
  onChange: (value: K | undefined) => void;
}) {
  return (
    <label className={labelClass}>{label}
      <select className={controlClass} disabled={readOnly} onChange={(event) => onChange((event.target.value || undefined) as K | undefined)} value={value ?? ""}>
        <option value="">Sin registrar</option>
        {Object.keys(options).map((id) => <option key={id} value={id}>{options[id as K]}</option>)}
      </select>
    </label>
  );
}

function MobilityFields({ label, result, readOnly, onChange }: {
  label: string;
  result: ShoulderMobilityResult;
  readOnly: boolean;
  onChange: (value: ShoulderMobilityResult) => void;
}) {
  const measurement = result.measurement;
  const update = (patch: Partial<ShoulderMeasurement>) => onChange({ ...result, measurement: { ...measurement, ...patch } });
  return (
    <fieldset className="grid min-w-0 content-start gap-2 rounded-md border border-line p-2">
      <legend className="px-1 text-xs font-semibold">{label}</legend>
      <Choice label="Tolerancia" onChange={(tolerance) => onChange({ ...result, tolerance })} options={shoulderTolerance} readOnly={readOnly} value={result.tolerance} />
      <TextField label="Limitaciones observadas" onChange={(limitations) => onChange({ ...result, limitations })} readOnly={readOnly} value={result.limitations} />
      {!readOnly || measurement ? (
        <details className="rounded-md border border-line bg-white p-2" open={readOnly ? true : undefined}>
          <summary className="cursor-pointer text-xs font-semibold text-ink/70">Medición opcional</summary>
          <div className="mt-2 grid gap-2 sm:grid-cols-2">
            <label className={labelClass}>Amplitud (°)
              <input className={controlClass} min="0" onChange={(event) => update({ degrees: readNumber(event.target.value) })} readOnly={readOnly} step="any" type="number" value={measurement?.degrees ?? ""} />
            </label>
            <Choice label="Método" onChange={(method) => update({ method })} options={shoulderMethods} readOnly={readOnly} value={measurement?.method} />
            <Choice label="Instrumento" onChange={(instrument) => update({ instrument })} options={shoulderInstruments} readOnly={readOnly} value={measurement?.instrument} />
            <Choice label="Posición" onChange={(position) => update({ position })} options={shoulderPositions} readOnly={readOnly} value={measurement?.position} />
            <div className="sm:col-span-2"><TextField label="Montaje o referencia del protocolo" onChange={(protocol) => update({ protocol })} readOnly={readOnly} value={measurement?.protocol} /></div>
          </div>
          {!readOnly ? <p className="mt-2 text-xs text-ink/55">Completa estos datos para comparar. Repite el montaje y la posición del brazo en la siguiente valoración.</p> : null}
        </details>
      ) : null}
    </fieldset>
  );
}

function ScapularSideFields({ label, observation, readOnly, onChange }: {
  label: string;
  observation: ScapularObservation;
  readOnly: boolean;
  onChange: (observation: ScapularObservation) => void;
}) {
  const findings = observation.findings ?? [];
  const findingIds = Object.keys(scapularFindings) as NonNullable<ScapularObservation["findings"]>;
  return (
    <fieldset className="grid min-w-0 content-start gap-2 rounded-md border border-line p-2">
      <legend className="px-1 text-xs font-semibold">{label}</legend>
      <Choice label="Resultado observado" onChange={(outcome) => onChange({ ...observation, outcome })} options={scapularOutcomes} readOnly={readOnly} value={observation.outcome} />
      {!readOnly || findings.length || observation.notes ? (
        <details open={readOnly ? true : undefined}>
          <summary className="cursor-pointer text-xs font-semibold text-ink/70">Observaciones</summary>
          <div className="mt-2 grid gap-2">
            {findingIds.filter((id) => !readOnly || findings.includes(id)).map((id) => (
              <label className="flex items-start gap-2 text-xs text-ink/70" key={id}>
                <input checked={findings.includes(id)} disabled={readOnly} onChange={(event) => onChange({
                  ...observation, findings: event.target.checked ? [...findings, id] : findings.filter((item) => item !== id)
                })} type="checkbox" />
                {scapularFindings[id]}
              </label>
            ))}
            <TextField label="Nota" onChange={(notes) => onChange({ ...observation, notes })} readOnly={readOnly} value={observation.notes} />
          </div>
        </details>
      ) : null}
    </fieldset>
  );
}

function ScapularFields({ value, readOnly, onChange }: {
  value?: ScapularAssessment;
  readOnly: boolean;
  onChange: (value: ScapularAssessment | undefined) => void;
}) {
  const [resetPending, setResetPending] = useState(false);
  const hasObservations = Boolean(value && Object.keys(value.movements).length);
  const hasLoad = value?.protocol === "sdt-unloaded-v1" || value?.loadLbPerHand !== undefined;
  return (
    <section aria-label="Observación escapular" className="grid min-w-0 gap-2 rounded-md border border-line bg-panel/25 p-2.5">
      <h3 className="text-sm font-semibold">Observación escapular · SDT</h3>
      {!readOnly ? (
        <details className="text-xs text-ink/65">
          <summary className="cursor-pointer font-semibold">Cómo realizar la prueba</summary>
          <p className="mt-1">Observa desde atrás. Con codos extendidos y pulgares hacia arriba, eleva y baja ambos brazos a la vez. Haz {scapularRepetitions} repeticiones de flexión y {scapularRepetitions} de abducción en el plano frontal. Cuenta 3 segundos para subir y 3 para bajar. Ante molestias que impidan continuar, detén la prueba y registra las repeticiones realizadas.</p>
          <p className="mt-1">Protocolo con carga por mano: 3 lb (1,4 kg) por debajo de 68,1 kg de peso corporal y 5 lb (2,3 kg) a partir de ese peso.</p>
        </details>
      ) : null}
      <div className="grid gap-2 sm:grid-cols-2">
        <Choice label="Variante del protocolo" onChange={(protocol) => onChange(protocol ? {
          protocol, movements: {}, loadLbPerHand: protocol === "sdt-unloaded-v1" ? 0 : undefined
        } : undefined)} options={scapularProtocols} readOnly={readOnly || hasObservations} value={value?.protocol} />
        {value?.protocol === "sdt-loaded-v1" ? (
          <label className={labelClass}>Carga por mano
            <select className={controlClass} disabled={readOnly || hasObservations} onChange={(event) => {
              const amount = event.target.value;
              onChange({ ...value, loadLbPerHand: amount === "3" ? 3 : amount === "5" ? 5 : undefined });
            }} value={value.loadLbPerHand ?? ""}>
              <option value="">Sin registrar</option><option value="3">3 lb (1,4 kg)</option><option value="5">5 lb (2,3 kg)</option>
            </select>
          </label>
        ) : null}
      </div>
      {hasObservations && !readOnly ? (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {resetPending ? <>
            <span>Se borrarán las observaciones de escápula de este borrador.</span>
            <button className="font-semibold text-coral" onClick={() => { onChange(undefined); setResetPending(false); }} type="button">Confirmar borrado</button>
            <button className="font-semibold text-ink/70" onClick={() => setResetPending(false)} type="button">Cancelar</button>
          </> : <button className="font-semibold text-moss" onClick={() => setResetPending(true)} type="button">Reiniciar para cambiar protocolo o carga</button>}
        </div>
      ) : null}
      {value && !readOnly && !hasLoad ? <p className="text-xs text-ink/55">Selecciona la carga utilizada para registrar la observación.</p> : null}
      {value && (readOnly || hasLoad) ? scapularMovementIds.map((id) => {
        const movement = value.movements[id];
        if (readOnly && !movement) return null;
        const update = (patch: Partial<ScapularMovementObservation>) =>
          onChange({ ...value, movements: { ...value.movements, [id]: { sides: {}, ...movement, ...patch } } });
        return (
          <details className="rounded-md border border-line bg-white p-2" key={id} open={readOnly ? true : undefined}>
            <summary className="cursor-pointer text-sm font-semibold">{scapularMovements[id]}</summary>
            <div className="mt-2 grid gap-2">
              <label className={`${labelClass} max-w-48`}>Repeticiones realizadas
                <select className={controlClass} disabled={readOnly} onChange={(event) => update({ repetitions: readNumber(event.target.value) })} value={movement?.repetitions ?? ""}>
                  <option value="">Sin registrar</option>
                  {Array.from({ length: scapularRepetitions + 1 }, (_, index) => <option key={index} value={index}>{index} / {scapularRepetitions}</option>)}
                </select>
              </label>
              <div className="grid min-w-0 gap-2 sm:grid-cols-2">
                {shoulderSideIds.filter((side) => !readOnly || movement?.sides[side]).map((side) => (
                  <ScapularSideFields key={side} label={shoulderSides[side]} observation={movement?.sides[side] ?? {}} onChange={(observation) => update({
                    sides: { ...movement?.sides, [side]: observation }
                  })} readOnly={readOnly} />
                ))}
              </div>
            </div>
          </details>
        );
      }) : null}
    </section>
  );
}

export function CoachShoulderAssessment({ assessment, clientName, createId, evolution, onClose, onSave, scheduled = false }: {
  assessment?: ShoulderAssessment;
  clientName: string;
  createId: () => string;
  evolution?: ReactNode;
  onClose: () => void;
  onSave: (value: ShoulderAssessment) => void;
  scheduled?: boolean;
}) {
  const [draft, setDraft] = useState<ShoulderAssessment>(() => assessment ?? { id: createId(), date: getLocalAssessmentDate(), mobility: {} });
  const [editing, setEditing] = useState(false);
  const readOnly = Boolean(assessment) && !editing;
  const hasResult = hasShoulderAssessmentResult(draft);
  const linkedResultRequired = Boolean(assessment?.scheduledAssessmentId);
  const canSave = canSaveShoulderAssessment(draft);
  const visibleMovements = shoulderMovementIds.filter((id) =>
    !readOnly || shoulderSideIds.some((side) => hasShoulderMobilityData(draft.mobility[id]?.[side])));
  return (
    <FunctionalAssessmentDialog
      canSave={canSave && (!linkedResultRequired || hasResult)}
      date={draft.date}
      label="Valoración funcional de hombro y escápula"
      onClose={onClose}
      onSave={() => onSave(draft)}
      pending={!linkedResultRequired && scheduled && canSave && !hasResult}
      readOnly={readOnly}
      title={`Hombro y escápula · ${clientName}`}
    >
      {assessment ? (
        <div className="flex flex-wrap items-center justify-between gap-2">
          {readOnly ? (
            <button className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-moss" onClick={() => setEditing(true)} type="button">Editar valoración</button>
          ) : (
            <button className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/70" onClick={() => { setDraft(assessment); setEditing(false); }} type="button">Cancelar edición</button>
          )}
          {editing && linkedResultRequired && !hasResult ? <p className="text-xs text-ink/65">Conserva un resultado funcional para mantener el vínculo con la cita.</p> : null}
        </div>
      ) : null}
      {readOnly ? evolution : null}
      {visibleMovements.length ? (
        <section aria-label="Movilidad activa de hombro" className="grid gap-1.5">
          <h3 className="text-sm font-semibold">Movilidad activa</h3>
          {visibleMovements.map((id) => {
            const movement = draft.mobility[id];
            return (
              <details className="rounded-md border border-line bg-panel/25 p-2" key={id} open={readOnly ? true : undefined}>
                <summary className="cursor-pointer text-sm font-semibold">{shoulderMovements[id]}</summary>
                <div className="mt-2 grid min-w-0 gap-2 sm:grid-cols-2">
                  {shoulderSideIds.filter((side) => !readOnly || hasShoulderMobilityData(movement?.[side])).map((side) => (
                    <MobilityFields key={side} label={shoulderSides[side]} onChange={(result) => setDraft((current) => ({
                      ...current, mobility: { ...current.mobility, [id]: { ...current.mobility[id], [side]: result } }
                    }))} readOnly={readOnly} result={movement?.[side] ?? {}} />
                  ))}
                </div>
              </details>
            );
          })}
        </section>
      ) : null}
      {!readOnly || draft.scapular ? <ScapularFields key={readOnly ? "view" : "edit"} onChange={(scapular) => setDraft((current) => ({ ...current, scapular }))} readOnly={readOnly} value={draft.scapular} /> : null}
      {!readOnly || draft.notes ? <label className={labelClass}>Observaciones generales
        <textarea className="min-w-0 rounded-md border border-line bg-white p-2 text-sm font-normal text-ink" onChange={(event) => setDraft((current) => ({ ...current, notes: event.target.value }))} readOnly={readOnly} rows={2} value={draft.notes ?? ""} />
      </label> : null}
    </FunctionalAssessmentDialog>
  );
}
