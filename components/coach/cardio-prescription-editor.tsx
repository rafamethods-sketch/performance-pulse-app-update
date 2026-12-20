import { getCardioInputHints, getCardioMethodKind, getMethodWorkZones, hasSeparateCardioPhases, intensityLabels, type CardioIntensityMetric, type CardioDraft, type CardioPrescription } from "@/lib/cardio-prescription";
import type { ResistanceMethod } from "@/lib/resistance-methods";
import { getSportZoneProfile, type ResistanceSport, type ResistanceZoneId } from "@/lib/resistance-zones";

const sports: Record<CardioDraft["sport"], string> = {
  run: "Carrera", ride: "Ciclismo", swim: "Natación", row: "Remo", walk: "Marcha", other: "Otra"
};

const inputClass = "mt-1 h-10 w-full min-w-0 rounded-md border border-line bg-white px-2 text-sm text-ink";
const labelClass = "min-w-0 text-xs font-semibold text-ink/70";
const genericZones = getSportZoneProfile("generic").zones;

function NumberField({ label, value, onChange, integer, placeholder }: {
  label: string;
  value?: number | string;
  onChange: (value: string) => void;
  integer?: boolean;
  placeholder?: string;
}) {
  return (
    <label className={labelClass}>{label}
      <input className={`${inputClass} placeholder:text-ink/40`} min={integer ? 1 : 0} step={integer ? 1 : "any"} type="number" placeholder={placeholder} value={value ?? ""}
        onChange={(event) => onChange(event.target.value)} />
    </label>
  );
}

export function CardioPrescriptionEditor({
  draft,
  mixed = false, methods, method, suggested, workZone, sport, notice, onMethod, onSport, onZone, onChange, onTemplate
}: {
  draft: CardioDraft;
  mixed?: boolean;
  methods: ResistanceMethod[];
  method?: ResistanceMethod | null;
  suggested?: ResistanceMethod;
  workZone: ResistanceZoneId | "";
  sport: ResistanceSport;
  notice: string;
  onMethod: (id: string) => void;
  onSport: (sport: CardioDraft["sport"]) => void;
  onZone: (zone: ResistanceZoneId | "") => void;
  onChange: (patch: Partial<CardioDraft>) => void;
  onTemplate: () => void;
}) {
  const profile = getSportZoneProfile(sport);
  const allowed = method ? getMethodWorkZones(method) : genericZones.map((zone) => zone.id);
  const zoneLabel = (id: ResistanceZoneId) =>
    profile.zones.find((zone) => zone.id === id)?.shortLabel ?? id.replace("_PLUS", "+");
  const kind = method ? getCardioMethodKind(method) : draft.prescription?.kind ?? "continuous";
  const prescription = draft.prescription;
  const setPrescription = (patch: Partial<CardioPrescription>) =>
    onChange({ prescription: { ...prescription, ...patch, kind } });
  const numeric = (value: string) => Number(value) > 0 ? Number(value) : undefined;
  const intensity = prescription?.intensity;
  const hints = getCardioInputHints(method);
  const hasCardioPhases = hasSeparateCardioPhases(draft);

  return (
    <section className="mt-4 grid gap-3 rounded-md border border-line bg-panel/30 p-4" aria-label="Prescripción de cardio">
      <h3 className="font-semibold text-ink">Cardio / resistencia</h3>
      <div className="grid gap-3 sm:grid-cols-3">
        <label className={labelClass}>Modalidad
          <select className={inputClass} value={draft.sport} onChange={(event) => onSport(event.target.value as CardioDraft["sport"])}>
            {Object.entries(sports).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
          </select>
        </label>
        <label className={labelClass}>Método
          <select className={inputClass} value={method?.id ?? ""} onChange={(event) => onMethod(event.target.value)}>
            <option value="">Sin método</option>
            {methods.map((item) => <option key={item.id} value={item.id}>{item.method} · {item.name}</option>)}
          </select>
        </label>
        <label className={labelClass}>Zona objetivo del trabajo
          <select className={inputClass} value={workZone} disabled={!allowed.length} onChange={(event) => onZone(event.target.value as ResistanceZoneId | "")}>
            <option value="">{allowed.length ? "Seleccionar zona" : "Sin zona R documentada"}</option>
            {workZone && !allowed.includes(workZone) ? <option value={workZone} disabled>{zoneLabel(workZone)} · anterior</option> : null}
            {allowed.map((id) => <option key={id} value={id}>{zoneLabel(id)}</option>)}
          </select>
        </label>
      </div>
      {notice ? <p className="text-xs font-semibold text-clay" role="status">{notice}</p> : null}
      {suggested && method?.id !== suggested.id ? <button className="justify-self-start text-xs font-semibold text-moss underline" onClick={() => onMethod(suggested.id)} type="button">Probar {suggested.method} · {suggested.name}</button> : null}
      {method ? <button className="justify-self-start rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink" onClick={onTemplate} type="button">Usar como plantilla</button> : null}
      {kind === "intervals" ? (
        <fieldset className="grid gap-3 rounded-md border border-line p-3 sm:grid-cols-2 lg:grid-cols-3">
          <legend className="px-1 text-xs font-semibold text-ink">Intervalos</legend>
          <NumberField label="Duración del intervalo (s)" placeholder={hints.work} value={prescription?.workSeconds} onChange={(value) => setPrescription({ workSeconds: numeric(value), workMeters: undefined })} />
          <NumberField label="Distancia del intervalo (m)" placeholder={hints.workDistance} value={prescription?.workMeters} onChange={(value) => setPrescription({ workMeters: numeric(value), workSeconds: undefined })} />
          <NumberField label="Intervalos por serie" placeholder={hints.repetitions} value={prescription?.repetitions} integer onChange={(value) => setPrescription({ repetitions: numeric(value) })} />
          <NumberField label="Series" placeholder={hints.sets} value={prescription?.sets} integer onChange={(value) => setPrescription({ sets: numeric(value) })} />
          <NumberField label="Recuperación entre intervalos (s)" placeholder={hints.recovery} value={prescription?.recoverySeconds} onChange={(value) => setPrescription({ recoverySeconds: numeric(value) })} />
          <label className={labelClass}>Tipo de recuperación
            <select className={inputClass} value={prescription?.recoveryType ?? ""} onChange={(event) => {
              const recoveryType = event.target.value as CardioPrescription["recoveryType"] | "";
              setPrescription({ recoveryType: recoveryType || undefined, recoveryZone: recoveryType === "active" ? prescription?.recoveryZone : undefined });
            }}>
              <option value="">Sin especificar</option><option value="active">Activa</option><option value="passive">Pasiva</option>
            </select>
          </label>
          {prescription?.recoveryType === "active" ? <label className={labelClass}>Zona de recuperación
            <select className={inputClass} value={prescription.recoveryZone ?? ""} onChange={(event) => setPrescription({ recoveryZone: (event.target.value || undefined) as ResistanceZoneId | undefined })}>
              <option value="">Sin especificar</option>
              {genericZones.map((zone) => <option key={zone.id} value={zone.id}>{zoneLabel(zone.id)}</option>)}
            </select>
          </label> : null}
          {(prescription?.sets ?? 0) > 1 ? <NumberField label="Recuperación entre series (s)" placeholder={hints.betweenSets} value={prescription?.betweenSetsSeconds} onChange={(value) => setPrescription({ betweenSetsSeconds: numeric(value) })} /> : null}
        </fieldset>
      ) : null}
      <div className="grid gap-3 sm:grid-cols-2">
        <NumberField label={mixed ? "Duración de Cardio (min)" : hasCardioPhases ? "Duración del bloque principal (min)" : "Duración total (min)"} placeholder={hints.duration} value={draft.targetDurationMinutes} onChange={(targetDurationMinutes) => onChange({ targetDurationMinutes })} />
        <NumberField label={mixed ? "Distancia de Cardio (m)" : hasCardioPhases ? "Distancia del bloque principal (m)" : "Distancia total (m)"} placeholder={hints.distance} value={draft.targetDistanceMeters} onChange={(targetDistanceMeters) => onChange({ targetDistanceMeters })} />
      </div>
      <details className="rounded-md border border-line bg-white p-3">
        <summary className="cursor-pointer text-sm font-semibold text-ink">Intensidad prescrita y notas</summary>
        <div className="mt-2 grid gap-3 sm:grid-cols-2">
          <label className={labelClass}>Métrica de intensidad
            <select className={inputClass} value={intensity?.metric ?? ""} onChange={(event) => {
              const metric = event.target.value as CardioIntensityMetric | "";
              setPrescription({ intensity: metric ? { metric, value: "" } : undefined });
            }}>
              <option value="">Sin intensidad cuantificada</option>
              {Object.entries(intensityLabels).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          </label>
          {intensity ? <label className={labelClass}>Valor · {intensityLabels[intensity.metric]}
            <input className={inputClass} value={intensity.value} onChange={(event) => setPrescription({ intensity: { ...intensity, value: event.target.value } })} />
          </label> : null}
          {draft.targetRpeMin || draft.targetRpeMax || draft.targetZone ? <>
            <NumberField label="RPE CR10 histórico mínimo (0–10)" value={draft.targetRpeMin} onChange={(targetRpeMin) => onChange({ targetRpeMin })} />
            <NumberField label="RPE CR10 histórico máximo (0–10)" value={draft.targetRpeMax} onChange={(targetRpeMax) => onChange({ targetRpeMax })} />
            {draft.targetZone ? <p className="text-xs text-ink/65 sm:col-span-2">Zona histórica · {draft.targetZone.toUpperCase()}</p> : null}
          </> : null}
          <label className={labelClass + " sm:col-span-2"}>Observaciones de cardio para el deportista
            <textarea className="mt-1 min-h-16 w-full rounded-md border border-line bg-white p-2 text-sm text-ink" value={draft.notes} onChange={(event) => onChange({ notes: event.target.value })} />
          </label>
        </div>
      </details>
    </section>
  );
}
