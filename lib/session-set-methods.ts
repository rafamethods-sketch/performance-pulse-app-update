import type { SetMethod } from "./training-prescription";

type SetValue = number | string | null | undefined;

export type ProgressionVariable = "load" | "reps";

export type DropSegmentPlan = {
  id: string;
  load?: SetValue;
  reps?: SetValue;
  effort?: string;
};

export type DropSetPlan = { setNumber: number; segments: DropSegmentPlan[] };

export type DropSegmentResult = {
  id: string;
  status: "pending" | "performed" | "omitted";
  load?: SetValue;
  reps?: SetValue;
  rir?: SetValue;
  rpe?: SetValue;
};

export type SetRecord = {
  setNumber?: number | null;
  load?: SetValue;
  reps?: SetValue;
  rir?: SetValue;
  rpe?: SetValue;
  percent1RM?: SetValue;
  velocity?: SetValue;
  segments?: DropSegmentResult[];
};

export type SetStructure = {
  dropSets?: DropSetPlan[] | null;
  dropSetOrdinaryTargets?: Array<{ load?: SetValue; reps?: SetValue } | null> | null;
  plannedSetLoads?: SetValue[] | null;
  plannedSetReps?: SetValue[] | null;
  progressionVariable?: ProgressionVariable | null;
  seriesTargetsExplicit?: boolean | null;
};

type ExerciseSets = SetStructure & {
  executionMode?: string | null;
  setMethod?: SetMethod | null;
  setDetails?: readonly SetRecord[] | null;
  load?: SetValue;
  plannedLoad?: SetValue;
  plannedReps?: SetValue;
  plannedSets?: SetValue;
  reps?: SetValue;
  sets?: SetValue;
  selectedEquipment?: string | null;
};

export function hasSetValue(value: SetValue) {
  return value != null && String(value).trim() !== "";
}

export function readSetNumber(value: SetValue) {
  if (!hasSetValue(value)) return null;
  const text = String(value).trim().replace(",", ".");
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  const number = Number(text);
  return Number.isFinite(number) ? number : null;
}

function readRepBounds(value: SetValue): [number, number] | null {
  const values = String(value ?? "").split(/[-–]/).map((part) => readSetNumber(part));
  const [first, second = first] = values;
  return values.length <= 2 && first != null && second != null && first > 0 && second >= first
    && Number.isInteger(first) && Number.isInteger(second) ? [first, second] : null;
}

export function isProgressiveMethod(method?: SetMethod | null) {
  return method === "ascending" || method === "descending";
}

export function getPrescribedSetCount(exercise?: ExerciseSets) {
  if (!exercise) return 0;
  const count = Math.trunc(readSetNumber(exercise.plannedSets ?? exercise.sets) ?? 0);
  if (exercise.setMethod === "cluster" || exercise.setMethod === "straight") return count;
  if (exercise.setMethod === "drop_set" || exercise.progressionVariable && isProgressiveMethod(exercise.setMethod)) return count;
  return Math.max(count, exercise.plannedSetReps?.length ?? 0);
}

export function getDropSetPlan(exercise: ExerciseSets | undefined, setNumber: number) {
  return exercise?.setMethod === "drop_set" ? exercise.dropSets?.find((set) => set.setNumber === setNumber) : undefined;
}

export function getGeneralSetFieldVisibility(method?: SetMethod | null) {
  const perSeries = isProgressiveMethod(method) || method === "drop_set";
  return { reps: !perSeries && method !== "cluster", load: !perSeries };
}

export function getSetTargets(exercise: ExerciseSets | undefined, setNumber: number) {
  const index = setNumber - 1;
  const progressive = isProgressiveMethod(exercise?.setMethod);
  const legacySequence = exercise?.setMethod == null;
  if (exercise?.setMethod === "drop_set" && exercise.dropSetOrdinaryTargets) {
    return exercise.dropSetOrdinaryTargets[index] ?? {};
  }
  if (exercise?.seriesTargetsExplicit && progressive) {
    return { load: exercise.plannedSetLoads?.[index], reps: exercise.plannedSetReps?.[index] };
  }
  return {
    load: progressive && exercise?.plannedSetLoads?.some(hasSetValue)
      ? exercise.plannedSetLoads[index] : exercise?.plannedLoad ?? exercise?.load,
    reps: (progressive || legacySequence) && exercise?.plannedSetReps?.some(hasSetValue)
      ? exercise.plannedSetReps[index] : exercise?.plannedReps ?? exercise?.reps
  };
}

export function updateSeriesTarget(exercise: ExerciseSets, setNumber: number, field: "load" | "reps", value: string): SetStructure {
  const count = Math.max(setNumber, getPrescribedSetCount(exercise));
  const targets = Array.from({ length: count }, (_, index) => getSetTargets(exercise, index + 1));
  if (exercise.setMethod === "drop_set") {
    const ordinary = [...(exercise.dropSetOrdinaryTargets ?? targets)];
    ordinary[setNumber - 1] = { ...targets[setNumber - 1], [field]: value };
    return { dropSetOrdinaryTargets: ordinary };
  }
  const plannedSetLoads = exercise.seriesTargetsExplicit ? [...(exercise.plannedSetLoads ?? [])] : targets.map(({ load }) => load);
  const plannedSetReps = exercise.seriesTargetsExplicit ? [...(exercise.plannedSetReps ?? [])] : targets.map(({ reps }) => reps);
  const values = field === "load" ? plannedSetLoads : plannedSetReps;
  values[setNumber - 1] = value;
  return { plannedSetLoads, plannedSetReps, seriesTargetsExplicit: true };
}

export function getDropSetCompanionTargets(exercise: ExerciseSets) {
  return Array.from({ length: getPrescribedSetCount(exercise) }, (_, index) => {
    const setNumber = index + 1;
    return { setNumber, dropSet: getDropSetPlan(exercise, setNumber), target: formatSetTargets(getSetTargets(exercise, setNumber)) };
  }).filter(({ dropSet, target }) => !dropSet && Boolean(target));
}

export function getSetStructureError(exercise: ExerciseSets) {
  const count = getPrescribedSetCount(exercise);
  if ((exercise.setMethod === "drop_set" || exercise.progressionVariable && isProgressiveMethod(exercise.setMethod))
    && (!Number.isInteger(readSetNumber(exercise.plannedSets ?? exercise.sets)) || count < 1)) return "Indica un número entero de series.";
  if (isProgressiveMethod(exercise.setMethod)) {
    const variable = exercise.progressionVariable ?? "reps";
    const loads = (exercise.plannedSetLoads ?? []).slice(0, count).filter(hasSetValue);
    const reps = (exercise.plannedSetReps ?? []).slice(0, count).filter(hasSetValue);
    const loadValues = loads.map(readSetNumber);
    if (loadValues.some((value) => value === null)) return "Introduce cargas válidas en las filas de serie.";
    if (reps.some((value) => !readRepBounds(value))) return "Introduce repeticiones enteras o un rango válido.";
    const values = variable === "load" ? (loadValues as number[]).map((value) => [value, value]) : reps.map((value) => readRepBounds(value)!);
    if (!exercise.progressionVariable) return "";
    if (values.length < 2) return "Indica al menos dos valores para la variable de progresión.";
    const direction = exercise.setMethod === "ascending" ? 1 : -1;
    const differences = values.slice(1).map((value, index) => value.map((bound, position) => direction * (bound - values[index][position])));
    if (differences.some((value) => value.some((delta) => delta < 0)) || !differences.some((value) => value.some((delta) => delta > 0))) {
      return exercise.setMethod === "ascending" ? "La variable elegida debe aumentar." : "La variable elegida debe disminuir.";
    }
  }
  if (exercise.setMethod === "drop_set") {
    const sets = exercise.dropSets ?? [];
    if (!sets.length) return "Selecciona al menos una serie para el drop set.";
    if (exercise.dropSetOrdinaryTargets) {
      for (let setNumber = 1; setNumber <= count; setNumber++) {
        if (getDropSetPlan(exercise, setNumber)) continue;
        const { load, reps } = getSetTargets(exercise, setNumber);
        if (hasSetValue(load) && readSetNumber(load) === null) return "Introduce una carga válida en la serie normal.";
        if (hasSetValue(reps) && !readRepBounds(reps)) return "Introduce repeticiones enteras o un rango válido en la serie normal.";
      }
    }
    if (sets.some((set) => set.setNumber > count || set.setNumber < 1)) return "Quita el drop set de las series fuera del número indicado.";
    for (const { segments } of sets) {
      if (segments.length < 2) return "Añade al menos una reducción.";
      if (segments.some(({ reps }) => hasSetValue(reps) && !readRepBounds(reps))) return "Introduce repeticiones enteras o un rango válido.";
      const loads = segments.filter(({ load }) => hasSetValue(load)).map(({ load }) => readSetNumber(load));
      if (loads.some((load, index) => load === null || (index > 0 && load >= (loads[index - 1] ?? Infinity)))) {
        return "Las cargas indicadas en el drop set deben disminuir.";
      }
    }
  }
  return "";
}

export function readDropSegments(plan: DropSetPlan, recorded: readonly DropSegmentResult[] = []): DropSegmentResult[] {
  return [
    ...plan.segments.map(({ id }) => recorded.find((segment) => segment.id === id) ?? { id, status: "pending" as const }),
    ...recorded.filter(({ id }) => !plan.segments.some((segment) => segment.id === id))
  ];
}

export function getDropSegmentError(segment: DropSegmentResult) {
  const reps = readSetNumber(segment.reps);
  if (reps === null || !Number.isInteger(reps)) return "Introduce las repeticiones realizadas.";
  if (hasSetValue(segment.load) && readSetNumber(segment.load) === null) return "Introduce una carga válida.";
  for (const [value, minimum] of [[segment.rir, 0], [segment.rpe, 1]] as const) {
    const effort = readSetNumber(value);
    if (hasSetValue(value) && (effort === null || effort < minimum || effort > 10)) return "Revisa la escala de esfuerzo.";
  }
  return "";
}

export function getDropSetState(segments: readonly DropSegmentResult[]) {
  if (segments.every(({ status }) => status === "pending")) return "pending";
  if (segments.every(({ status }) => status === "omitted")) return "omitted";
  return segments.some(({ status }) => status === "pending") ? "partial" : "completed";
}

export function isOmittedDropSet(detail?: SetRecord) {
  return Boolean(detail?.segments?.length && getDropSetState(detail.segments) === "omitted");
}

export function isCompletedSet(detail?: SetRecord) {
  if (detail?.segments?.length) return getDropSetState(detail.segments) === "completed";
  return [detail?.load, detail?.reps, detail?.rir, detail?.rpe, detail?.percent1RM, detail?.velocity].some(hasSetValue);
}

export function getRecordedSetReps(detail: SetRecord) {
  if (!detail.segments?.length) return readSetNumber(detail.reps);
  const performed = detail.segments.filter(({ status }) => status === "performed");
  return performed.length ? performed.reduce((total, segment) => total + (readSetNumber(segment.reps) ?? 0), 0) : null;
}

export function getPrescribedRepsBounds(exercise: ExerciseSets) {
  const sets = getPrescribedSetCount(exercise);
  if (!sets) return null;
  let minimum = 0;
  let maximum = 0;
  for (let setNumber = 1; setNumber <= sets; setNumber++) {
    const plan = getDropSetPlan(exercise, setNumber);
    const values = plan?.segments.map(({ reps }) => reps) ?? [getSetTargets(exercise, setNumber).reps];
    for (const value of values) {
      const bounds = readRepBounds(value);
      if (!bounds) return null;
      minimum += bounds[0];
      maximum += bounds[1];
    }
  }
  return { minimum, maximum };
}

export function getExternalVolume(exercise: ExerciseSets) {
  let total = 0;
  let complete = true;
  let measured = false;
  const nonExternalMaterial = /banda|goma|super ?band|mini ?band|peso corporal|sin material/i.test(exercise.selectedEquipment ?? "");
  function count(repsValue: SetValue, loadValue: SetValue, requiresLoad: boolean) {
    const reps = readSetNumber(repsValue);
    const load = readSetNumber(loadValue);
    if (reps === 0 || (load === null && nonExternalMaterial && !requiresLoad && !hasSetValue(loadValue))) return;
    if (reps === null || load === null) {
      complete = false;
      return;
    }
    total += reps * load;
    measured = true;
  }
  if (exercise.executionMode !== "completion_only") {
    if (exercise.setDetails?.length) {
      for (const detail of exercise.setDetails) {
        if (detail.segments?.length) {
          for (const segment of detail.segments) {
            if (segment.status === "performed") count(segment.reps, segment.load, true);
          }
        } else if (isCompletedSet(detail)) {
          count(detail.reps, detail.load, false);
        }
      }
    } else if (hasSetValue(exercise.sets) && hasSetValue(exercise.reps)) {
      const sets = readSetNumber(exercise.sets);
      const reps = readSetNumber(exercise.reps);
      count(sets === null || reps === null ? null : sets * reps, exercise.load, false);
    }
  }
  return { complete, measured, total };
}

export function sumExternalVolume(exercises: readonly ExerciseSets[]) {
  return exercises.map(getExternalVolume).reduce((total, exercise) => ({
    complete: total.complete && exercise.complete,
    measured: total.measured || exercise.measured,
    total: total.total + exercise.total
  }), { complete: true, measured: false, total: 0 });
}

export function formatExternalVolume(result: ReturnType<typeof getExternalVolume>) {
  if (!result.complete) return "Volumen-carga incompleto";
  return result.measured ? `${new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(result.total)} kg de volumen-carga` : "";
}

export function formatSetTargets(target: { load?: SetValue; reps?: SetValue }) {
  return [hasSetValue(target.load) ? `${target.load} kg` : "", hasSetValue(target.reps) ? `${target.reps} reps` : ""].filter(Boolean).join(" × ");
}

export function formatDropSetCount(segments: readonly unknown[]) {
  const drops = Math.max(0, segments.length - 1);
  return `${segments.length} segmentos · ${drops} ${drops === 1 ? "reducción" : "reducciones"}`;
}

export function formatDropSetPlanList(segments: readonly DropSegmentPlan[]) {
  return segments.map((segment, index) => {
    const label = index ? `Reducción ${index}` : "Inicial";
    return [label, formatSetTargets(segment), segment.effort].filter(Boolean).join(" · ");
  });
}

export function formatDropSetResult({ segments }: SetRecord) {
  if (!segments?.length) return "";
  const state = getDropSetState(segments);
  const label = { completed: "Completada", omitted: "Omitida", partial: "Parcial", pending: "Pendiente" }[state];
  return `${label} · ${formatDropSetCount(segments)} · ${segments.map((segment, index) => {
    const value = segment.status === "performed" ? [formatSetTargets(segment), hasSetValue(segment.rir) ? `RIR ${segment.rir}` : "", hasSetValue(segment.rpe) ? `RPE ${segment.rpe}` : ""].filter(Boolean).join(" · ")
      : segment.status === "omitted" ? "Omitido" : "Pendiente";
    return `${index ? `Red. ${index}` : "Inicial"}: ${value}`;
  }).join(" / ")}`;
}
