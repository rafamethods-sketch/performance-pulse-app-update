import { linkScheduledAssessmentResult, type ScheduledAssessment, type ScheduledAssessmentResultLink } from "./scheduled-assessments";

export const shoulderMovements = {
  flexion: "Flexión",
  abduction: "Abducción",
  internalRotation: "Rotación interna",
  externalRotation: "Rotación externa",
  extension: "Extensión (opcional)"
} as const;

export const shoulderSides = { right: "Derecha", left: "Izquierda" } as const;

export const shoulderTolerance = {
  comfortable: "Sin molestias",
  discomfort: "Con molestias",
  stopped: "Interrumpida"
} as const;

export const shoulderMethods = { free: "Activa libre", stabilized: "Activa con estabilización" } as const;

export const shoulderInstruments = { goniometer: "Goniómetro", inclinometer: "Inclinómetro" } as const;

export const shoulderPositions = {
  standing: "De pie",
  seated: "Sentado",
  supine: "Tumbado boca arriba",
  prone: "Tumbado boca abajo",
  other: "Otra posición"
} as const;

export const scapularProtocols = {
  "sdt-loaded-v1": "Protocolo con carga (estándar)",
  "sdt-unloaded-v1": "Variante sin carga"
} as const;

export const scapularMovements = { flexion: "Flexión bilateral", abduction: "Abducción bilateral" } as const;
export const scapularRepetitions = 5;

export const scapularOutcomes = {
  none: "Sin alteración visible",
  visible: "Alteración visible",
  inconclusive: "No concluyente"
} as const;

export const scapularFindings = {
  medialBorder: "Prominencia del borde medial",
  inferiorAngle: "Prominencia del ángulo inferior",
  motion: "Alteración del movimiento"
} as const;

export type ShoulderSide = keyof typeof shoulderSides;
export type ShoulderMovement = keyof typeof shoulderMovements;
export type ShoulderMeasurement = {
  degrees?: number;
  method?: keyof typeof shoulderMethods;
  instrument?: keyof typeof shoulderInstruments;
  position?: keyof typeof shoulderPositions;
  protocol?: string;
};

export type ShoulderMobilityResult = {
  tolerance?: keyof typeof shoulderTolerance;
  limitations?: string;
  measurement?: ShoulderMeasurement;
};

export type ScapularMovement = keyof typeof scapularMovements;
export type ScapularObservation = {
  outcome?: keyof typeof scapularOutcomes;
  findings?: Array<keyof typeof scapularFindings>;
  notes?: string;
};

export type ScapularMovementObservation = {
  repetitions?: number;
  sides: Partial<Record<ShoulderSide, ScapularObservation>>;
};

export type ScapularAssessment = {
  protocol: keyof typeof scapularProtocols;
  loadLbPerHand?: 0 | 3 | 5;
  movements: Partial<Record<ScapularMovement, ScapularMovementObservation>>;
};

export type ShoulderAssessment = {
  id: string;
  date: string;
  mobility: Partial<Record<ShoulderMovement, Partial<Record<ShoulderSide, ShoulderMobilityResult>>>>;
  scapular?: ScapularAssessment;
  notes?: string;
} & ScheduledAssessmentResultLink;

export const shoulderMovementIds = Object.keys(shoulderMovements) as ShoulderMovement[];
export const shoulderSideIds = Object.keys(shoulderSides) as ShoulderSide[];
export const scapularMovementIds = Object.keys(scapularMovements) as ScapularMovement[];

function hasRecordedDegrees(value?: number): value is number {
  return typeof value === "number" && Number.isFinite(value) && value >= 0;
}

export function getComparableShoulderMeasurement(result?: ShoulderMobilityResult) {
  if (!result?.measurement || result.tolerance === "stopped") return undefined;
  const { degrees, method, instrument, position, protocol } = result.measurement;
  if (!hasRecordedDegrees(degrees) || !method || !shoulderMethods[method] || !instrument || !shoulderInstruments[instrument] ||
    !position || !shoulderPositions[position] || !protocol?.trim()) return undefined;
  return { degrees, method, instrument, position, protocol: protocol.trim() };
}

export function hasShoulderMobilityData(result?: ShoulderMobilityResult) {
  return Boolean(result?.tolerance || result?.limitations?.trim() || hasRecordedDegrees(result?.measurement?.degrees));
}

function hasScapularObservation(observation?: ScapularObservation) {
  return Boolean(observation?.outcome || observation?.findings?.length || observation?.notes?.trim());
}

export function isScapularAssessmentComplete(assessment?: ScapularAssessment) {
  if (!assessment) return false;
  const { protocol, loadLbPerHand, movements } = assessment;
  const loadIsValid = protocol === "sdt-unloaded-v1" ? loadLbPerHand === 0 :
    protocol === "sdt-loaded-v1" && (loadLbPerHand === 3 || loadLbPerHand === 5);
  return loadIsValid && scapularMovementIds.every((id) => {
    const movement = movements[id];
    return movement?.repetitions === scapularRepetitions &&
      shoulderSideIds.every((side) => Boolean(movement.sides[side]?.outcome));
  });
}

export function hasShoulderAssessmentResult(assessment: ShoulderAssessment) {
  return isScapularAssessmentComplete(assessment.scapular) || shoulderMovementIds.some((id) =>
    shoulderSideIds.some((side) => {
      const result = assessment.mobility[id]?.[side];
      return result?.tolerance === "comfortable" || result?.tolerance === "discomfort" ||
        Boolean(getComparableShoulderMeasurement(result));
    }));
}

export function canSaveShoulderAssessment(assessment: ShoulderAssessment) {
  return Boolean(assessment.notes?.trim()) ||
    shoulderMovementIds.some((id) => shoulderSideIds.some((side) => hasShoulderMobilityData(assessment.mobility[id]?.[side]))) ||
    scapularMovementIds.some((id) => {
      const movement = assessment.scapular?.movements[id];
      return movement !== undefined && (movement.repetitions !== undefined ||
        shoulderSideIds.some((side) => hasScapularObservation(movement.sides[side])));
    });
}

export function saveShoulderAssessment(
  records: readonly ShoulderAssessment[],
  draft: ShoulderAssessment,
  scheduledId: string | null,
  plan: readonly ScheduledAssessment[]
) {
  if (!canSaveShoulderAssessment(draft)) return undefined;
  const hasResult = hasShoulderAssessmentResult(draft);
  const existing = records.find(({ id }) => id === draft.id);
  if (!existing) return [linkScheduledAssessmentResult(draft, scheduledId, plan, hasResult), ...records];
  if (existing.scheduledAssessmentId && !hasResult) return undefined;
  const updated = { ...draft, date: existing.date, scheduledAssessmentId: existing.scheduledAssessmentId };
  return records.map((record) => record.id === existing.id ? updated : record);
}

export function isShoulderOnlySchedule(schedule: ScheduledAssessment) {
  const tests = new Set(schedule.testIds ?? []);
  if (tests.size) return tests.size === 1 && tests.has("shoulder");
  const region = schedule.region?.normalize("NFD").replace(/\p{Diacritic}/gu, "").trim().toLowerCase();
  return (!schedule.categoryId || schedule.categoryId === "functionality") &&
    (region === "hombro" || region === "escapula" || region === "hombro y escapula");
}

export function describeShoulderAssessment(assessment: ShoulderAssessment) {
  const mobility = shoulderMovementIds.flatMap((id) => shoulderSideIds.flatMap((side) => {
    const result = assessment.mobility[id]?.[side];
    if (!result || !hasShoulderMobilityData(result)) return [];
    return [{
      id: `${id}:${side}`,
      label: `${shoulderMovements[id]} · ${shoulderSides[side]}`,
      details: [
        hasRecordedDegrees(result.measurement?.degrees) ? `${result.measurement.degrees}°` : "",
        result.tolerance ? shoulderTolerance[result.tolerance] : "",
        result.limitations?.trim()
      ].filter(Boolean).join(" · ")
    }];
  }));
  const scapular = assessment.scapular;
  if (!scapular) return mobility;
  const load = scapular.loadLbPerHand === 0 ? "" : scapular.loadLbPerHand ? `${scapular.loadLbPerHand} lb por mano` : "Carga sin registrar";
  return [...mobility, ...scapularMovementIds.flatMap((id) => {
    const movement = scapular.movements[id];
    if (!movement) return [];
    const sides = shoulderSideIds.flatMap((side) => {
      const observation = movement.sides[side];
      if (!observation || !hasScapularObservation(observation)) return [];
      const details = [
        observation.outcome ? scapularOutcomes[observation.outcome] : "",
        ...(observation.findings ?? []).map((finding) => scapularFindings[finding]),
        observation.notes?.trim()
      ].filter(Boolean).join(", ");
      return [`${shoulderSides[side]}: ${details}`];
    });
    if (!sides.length && movement.repetitions === undefined) return [];
    return [{
      id: `scapular:${id}`,
      label: `Escápula · ${scapularMovements[id]}`,
      details: [
        scapularProtocols[scapular.protocol], load,
        movement.repetitions !== undefined ? `${movement.repetitions}/${scapularRepetitions} rep` : "",
        ...sides
      ].filter(Boolean).join(" · ")
    }];
  })];
}
