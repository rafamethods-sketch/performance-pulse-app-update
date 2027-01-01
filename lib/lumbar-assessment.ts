import type { ScheduledAssessment } from "./scheduled-assessments";

export const lumbarPainLocationLabels = {
  left: "Zona lumbar izquierda",
  center: "Zona lumbar central",
  right: "Zona lumbar derecha"
} as const;

export type LumbarPainLocation = keyof typeof lumbarPainLocationLabels;

export const lumbarPainLocationIds = Object.keys(lumbarPainLocationLabels) as LumbarPainLocation[];

export const lumbarMovements = {
  flexion: { label: "Flexión de tronco" },
  extension: { label: "Extensión" },
  sideBendRight: { label: "Inclinación lateral", side: "right" },
  sideBendLeft: { label: "Inclinación lateral", side: "left" },
  rotationRight: { label: "Rotación", side: "right" },
  rotationLeft: { label: "Rotación", side: "left" }
} as const satisfies Record<string, { label: string; side?: "right" | "left" }>;

export const lumbarTasks = {
  hinge: "Bisagra de cadera",
  squat: "Sentadilla",
  sitToStand: "Sentarse y levantarse de una silla",
  other: "Otra tarea"
} as const;

export const lumbarTolerance = {
  comfortable: "Sin molestias",
  discomfort: "Con molestias",
  stopped: "Interrumpida"
} as const;

export const lumbarPositions = {
  standing: "De pie",
  seated: "Sentado",
  lying: "Tumbado",
  other: "Otra posición"
} as const;

export const lumbarInstruments = {
  inclinometer: { label: "Inclinómetro", unit: "°" },
  goniometer: { label: "Goniómetro", unit: "°" },
  tape: { label: "Cinta métrica", unit: "cm" }
} as const;

export type LumbarMovement = keyof typeof lumbarMovements;
export type LumbarTask = keyof typeof lumbarTasks;
export type LumbarTolerance = keyof typeof lumbarTolerance;

export type LumbarMeasurement = {
  value?: number;
  instrument?: keyof typeof lumbarInstruments;
  unit?: typeof lumbarInstruments[keyof typeof lumbarInstruments]["unit"];
  position?: keyof typeof lumbarPositions;
  setup?: string;
};

export type LumbarMovementResult = {
  performed?: boolean;
  tolerance?: LumbarTolerance;
  limitations?: string;
  discomfort?: string;
  measurement?: LumbarMeasurement;
};

export type LumbarTaskResult = {
  name?: string;
  tolerance?: LumbarTolerance;
  loadKg?: number;
  repetitions?: number;
  heightCm?: number;
  setup?: string;
  modifications?: string;
  response?: string;
};

export type LumbarAssessment = {
  id: string;
  date: string;
  painLocations?: LumbarPainLocation[];
  movements: Partial<Record<LumbarMovement, LumbarMovementResult>>;
  tasks: Partial<Record<LumbarTask, LumbarTaskResult>>;
  alarmReported?: boolean;
  alarmNotes?: string;
  notes?: string;
};

export const lumbarMovementIds = Object.keys(lumbarMovements) as LumbarMovement[];
export const lumbarTaskIds = Object.keys(lumbarTasks) as LumbarTask[];

export function updateLumbarPainLocations<T extends LumbarAssessment>(assessment: T, locations: readonly LumbarPainLocation[]): T {
  const selection = lumbarPainLocationIds.filter((location) => locations.includes(location));
  return { ...assessment, painLocations: selection.length ? selection : undefined };
}

export function getLumbarMovementLabel(id: LumbarMovement) {
  const movement = lumbarMovements[id];
  if (!("side" in movement)) return movement.label;
  return movement.side === "right" ? movement.label + " derecha" : movement.label + " izquierda";
}

export function getComparableLumbarMeasurement(result?: LumbarMovementResult) {
  const measurement = result?.measurement;
  if (!result?.performed || result.tolerance === "stopped" || !measurement) return undefined;
  const { position, instrument, unit, value, setup } = measurement;
  if (!position || !lumbarPositions[position] || !instrument || lumbarInstruments[instrument]?.unit !== unit ||
    !unit || !setup?.trim() || typeof value !== "number" || !Number.isFinite(value) || value < 0) return undefined;
  return { position, instrument, unit, value, setup };
}

export function hasLumbarAssessmentResult(assessment: LumbarAssessment) {
  return lumbarMovementIds.some((id) => {
    const result = assessment.movements[id];
    if (!result?.performed || result.tolerance === "stopped") return false;
    return Boolean(result.tolerance || result.limitations?.trim() || result.discomfort?.trim() || getComparableLumbarMeasurement(result));
  }) || lumbarTaskIds.some((id) => {
    const result = assessment.tasks[id];
    return Boolean(result && result.tolerance !== "stopped" &&
      (id !== "other" || result.name?.trim()) && (result.tolerance || result.response?.trim()));
  });
}

export function canSaveLumbarAssessment(assessment: LumbarAssessment) {
  if (assessment.tasks.other && !assessment.tasks.other.name?.trim()) return false;
  if (assessment.painLocations?.length || assessment.alarmReported || assessment.notes?.trim()) return true;
  return lumbarMovementIds.some((id) => {
    const result = assessment.movements[id];
    return typeof result?.performed === "boolean" || Boolean(result?.tolerance || result?.limitations?.trim() || result?.discomfort?.trim());
  }) || lumbarTaskIds.some((id) => {
    const result = assessment.tasks[id];
    return Boolean(result?.tolerance || result?.modifications?.trim() || result?.response?.trim());
  });
}

export function isLumbarOnlySchedule(schedule: ScheduledAssessment) {
  const tests = new Set(schedule.testIds ?? []);
  if (tests.size) return tests.size === 1 && tests.has("lumbar");
  return (!schedule.categoryId || schedule.categoryId === "functionality") && schedule.region?.trim().toLowerCase() === "lumbar";
}

export function describeLumbarAssessment(assessment: LumbarAssessment) {
  const movements = lumbarMovementIds.flatMap((id) => {
    const result = assessment.movements[id];
    if (!result) return [];
    const measurement = result.performed ? result.measurement : undefined;
    const details = [
      result.performed === true ? "Realizado" : result.performed === false ? "No realizado" : "",
      result.tolerance ? lumbarTolerance[result.tolerance] : "",
      measurement?.value !== undefined && measurement.unit ? `${measurement.value} ${measurement.unit}` : "",
      result.limitations?.trim(),
      result.discomfort?.trim()
    ].filter(Boolean);
    return details.length ? [{ id, label: getLumbarMovementLabel(id), details: details.join(" · ") }] : [];
  });
  const tasks = lumbarTaskIds.flatMap((id) => {
    const result = assessment.tasks[id];
    if (!result) return [];
    const details = [
      result.tolerance ? lumbarTolerance[result.tolerance] : "",
      result.loadKg !== undefined ? `${result.loadKg} kg de carga externa` : "",
      result.repetitions !== undefined ? `${result.repetitions} rep` : "",
      result.heightCm !== undefined ? `${result.heightCm} cm de altura` : "",
      result.setup?.trim(),
      result.modifications?.trim(),
      result.response?.trim()
    ].filter(Boolean);
    return details.length ? [{ id, label: id === "other" ? result.name?.trim() || lumbarTasks.other : lumbarTasks[id], details: details.join(" · ") }] : [];
  });
  const locations = (assessment.painLocations ?? []).map((location) => lumbarPainLocationLabels[location]).filter(Boolean);
  return [
    ...movements,
    ...tasks,
    ...(locations.length ? [{ id: "pain-locations", label: "Localización", details: locations.join(" · ") }] : [])
  ];
}
