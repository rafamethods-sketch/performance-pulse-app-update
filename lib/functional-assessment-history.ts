import type { AnkleAssessment } from "./ankle-assessment";
import type { HipAssessment, HipMeasureContext, HipRomMovement, HipStrengthPattern } from "./hip-assessment";
import type { KneeAssessment } from "./knee-assessment";
import { getComparableLumbarMeasurement, lumbarInstruments, lumbarMovementIds, lumbarMovements, lumbarPositions, type LumbarAssessment } from "./lumbar-assessment";

import {
  getComparableShoulderMeasurement, shoulderInstruments, shoulderMovementIds, shoulderMovements, shoulderPositions,
  shoulderSideIds, type ShoulderAssessment
} from "./shoulder-assessment";

export type FunctionalAssessmentRegion = "ankle" | "knee" | "hip" | "lumbar" | "shoulder";
export type FunctionalAssessmentRecord = AnkleAssessment | KneeAssessment | HipAssessment | LumbarAssessment | ShoulderAssessment;

export type FunctionalAssessmentMeasure = {
  key: string;
  label: string;
  protocol: string;
  side?: "left" | "right";
  unit: string;
  value: number;
  context?: HipMeasureContext;
  preferHigher?: boolean;
};

export type FunctionalAssessmentChange = FunctionalAssessmentMeasure & {
  previousValue: number;
  previousDate?: string;
  delta: number;
};

export type FunctionalAssessmentHistoryItem = {
  assessment: FunctionalAssessmentRecord;
  changes: FunctionalAssessmentChange[];
  date: string;
  id: string;
  measures: FunctionalAssessmentMeasure[];
};

export type FunctionalAssessmentSeries = {
  id: string;
  measure: FunctionalAssessmentMeasure;
  entries: { date: string; parsedValue: number }[];
};

export const functionalAssessmentRegionLabels: Record<FunctionalAssessmentRegion, string> = {
  ankle: "Tobillo",
  knee: "Rodilla",
  hip: "Cadera",
  lumbar: "Lumbar",
  shoulder: "Hombro y escápula"
};

export function getFunctionalAssessmentGroupKey(region: FunctionalAssessmentRegion) {
  return `functional-assessment|${region}`;
}

export function getFunctionalAssessmentRegion(groupKey: string): FunctionalAssessmentRegion | undefined {
  return (Object.keys(functionalAssessmentRegionLabels) as FunctionalAssessmentRegion[])
    .find((region) => getFunctionalAssessmentGroupKey(region) === groupKey);
}

function addPair(
  measures: FunctionalAssessmentMeasure[],
  values: { left?: number | null; right?: number | null },
  definition: Omit<FunctionalAssessmentMeasure, "side" | "value">
) {
  (["right", "left"] as const).forEach((side) => {
    const value = values[side];
    if (typeof value !== "number" || !Number.isFinite(value)) return;
    measures.push({ ...definition, key: `${definition.key}:${side}`, side, value });
  });
}

function getAnkleMeasures(assessment: AnkleAssessment) {
  const measures: FunctionalAssessmentMeasure[] = [];
  addPair(measures, assessment.rom, { key: "knee-to-wall", label: "Knee-to-Wall", protocol: "ankle-v1:knee-to-wall", unit: "cm" });
  addPair(measures, assessment.strength, { key: "heel-raise", label: "Single-Leg Heel Raise", protocol: "ankle-v1:heel-raise", unit: "reps", preferHigher: true });
  addPair(measures, { left: assessment.control.anteriorLeft, right: assessment.control.anteriorRight }, { key: "y-balance-anterior", label: "Y-Balance anterior", protocol: "ankle-v1:y-balance", unit: "cm" });
  addPair(measures, { left: assessment.control.posteromedialLeft, right: assessment.control.posteromedialRight }, { key: "y-balance-posteromedial", label: "Y-Balance posteromedial", protocol: "ankle-v1:y-balance", unit: "cm" });
  addPair(measures, { left: assessment.control.posterolateralLeft, right: assessment.control.posterolateralRight }, { key: "y-balance-posterolateral", label: "Y-Balance posterolateral", protocol: "ankle-v1:y-balance", unit: "cm" });
  return measures;
}

function getKneeMeasures(assessment: KneeAssessment) {
  const measures: FunctionalAssessmentMeasure[] = [];
  if (assessment.rom.romMethod !== "visual") {
    addPair(measures, { left: assessment.rom.extensionLeft, right: assessment.rom.extensionRight }, { key: "extension", label: "Extensión", protocol: "knee-v1:rom-measured", unit: "°" });
    addPair(measures, { left: assessment.rom.flexionLeft, right: assessment.rom.flexionRight }, { key: "flexion", label: "Flexión", protocol: "knee-v1:rom-measured", unit: "°" });
    addPair(measures, { left: assessment.rom.rotationInternalLeft, right: assessment.rom.rotationInternalRight }, { key: "tibial-rotation-internal", label: "Rotación tibial interna", protocol: "knee-v1:rom-measured", unit: "°" });
    addPair(measures, { left: assessment.rom.rotationExternalLeft, right: assessment.rom.rotationExternalRight }, { key: "tibial-rotation-external", label: "Rotación tibial externa", protocol: "knee-v1:rom-measured", unit: "°" });
  }
  const strengthUnit = assessment.strength.unit?.trim();
  if (assessment.strength.method && strengthUnit) {
    addPair(measures, assessment.strength, { key: "extensor-strength", label: "Fuerza extensora", protocol: `knee-v1:extensor:${assessment.strength.method}`, unit: strengthUnit });
  }
  const flexorUnit = assessment.strength.flexorUnit?.trim();
  if (assessment.strength.flexorMethod && flexorUnit) {
    addPair(measures, { left: assessment.strength.flexorLeft, right: assessment.strength.flexorRight }, { key: "flexor-strength", label: "Fuerza flexora", protocol: `knee-v1:flexor:${assessment.strength.flexorMethod}`, unit: flexorUnit });
  }
  return measures;
}

const hipStrengthLabels: Record<HipStrengthPattern, string> = {
  abduction: "Fuerza de abducción",
  adduction: "Fuerza de aducción",
  extension: "Fuerza de extensión",
  flexion: "Fuerza de flexión"
};

function getHipMeasures(assessment: HipAssessment) {
  const measures: FunctionalAssessmentMeasure[] = [];
  const romTests = [
    { movement: "flexion", key: "flexion", label: "Flexión" },
    { movement: "internalRotation", key: "internal-rotation", label: "Rotación interna" },
    { movement: "externalRotation", key: "external-rotation", label: "Rotación externa" },
    { movement: "extension", key: "extension", label: "Extensión" }
  ] as const satisfies readonly { movement: HipRomMovement; key: string; label: string }[];
  for (const { movement, key, label } of romTests) {
    addPair(measures, { left: assessment.rom[`${movement}Left`], right: assessment.rom[`${movement}Right`] }, {
      key, label, protocol: "hip-v1:rom", unit: "°", context: assessment.rom.context?.[movement] ?? {}
    });
  }
  (Object.keys(assessment.strength) as HipStrengthPattern[]).forEach((pattern) => {
    const result = assessment.strength[pattern];
    const unit = result.unit?.trim();
    if (!result.method || result.method === "qualitative" || !unit) return;
    addPair(measures, result, { key: `strength-${pattern}`, label: hipStrengthLabels[pattern], protocol: `hip-v1:strength:${pattern}:${result.method}`, unit, context: result.context ?? {} });
  });
  return measures;
}

function getLumbarMeasures(assessment: LumbarAssessment): FunctionalAssessmentMeasure[] {
  return lumbarMovementIds.flatMap((id) => {
    const measurement = getComparableLumbarMeasurement(assessment.movements[id]);
    if (!measurement) return [];
    const movement = lumbarMovements[id];
    return [{
      key: id,
      label: movement.label,
      side: "side" in movement ? movement.side : undefined,
      protocol: `lumbar-v1:active:${id}:${measurement.position}`,
      unit: measurement.unit,
      value: measurement.value,
      context: {
        position: `${lumbarPositions[measurement.position]} · ${measurement.setup.trim()}`,
        instrument: lumbarInstruments[measurement.instrument].label
      }
    }];
  });
}

function getShoulderMeasures(assessment: ShoulderAssessment): FunctionalAssessmentMeasure[] {
  return shoulderMovementIds.flatMap((id) => shoulderSideIds.flatMap((side) => {
    const measurement = getComparableShoulderMeasurement(assessment.mobility[id]?.[side]);
    if (!measurement) return [];
    return [{
      key: `${id}:${side}`,
      label: shoulderMovements[id],
      side,
      protocol: `shoulder-v1:active:${id}:${measurement.position}:${measurement.method}`,
      unit: "°",
      value: measurement.degrees,
      context: {
        position: `${shoulderPositions[measurement.position]} · ${measurement.protocol}`,
        instrument: shoulderInstruments[measurement.instrument]
      }
    }];
  }));
}

export function getFunctionalAssessmentMeasures(region: FunctionalAssessmentRegion, assessment: FunctionalAssessmentRecord) {
  if (region === "ankle") return getAnkleMeasures(assessment as AnkleAssessment);
  if (region === "knee") return getKneeMeasures(assessment as KneeAssessment);
  if (region === "hip") return getHipMeasures(assessment as HipAssessment);
  if (region === "lumbar") return getLumbarMeasures(assessment as LumbarAssessment);
  return getShoulderMeasures(assessment as ShoulderAssessment);
}

function normalize(value?: string) {
  return value?.trim().toLowerCase().replace(/\s+/g, " ") ?? "";
}

function getMeasureIdentity(measure: FunctionalAssessmentMeasure) {
  const unit = normalize(measure.unit);
  const position = normalize(measure.context?.position);
  const instrument = normalize(measure.context?.instrument);
  if (!unit || (measure.context && (!position || !instrument))) return undefined;
  return JSON.stringify([measure.key, measure.protocol, measure.side, unit, position, instrument]);
}

function getChange(measure: FunctionalAssessmentMeasure, previousValue: number, previousDate?: string): FunctionalAssessmentChange {
  return { ...measure, delta: Number((measure.value - previousValue).toFixed(2)), previousValue, previousDate };
}

export function getFunctionalAssessmentChanges(
  currentMeasures: readonly FunctionalAssessmentMeasure[],
  previousMeasures: readonly FunctionalAssessmentMeasure[]
) {
  const previousByIdentity = new Map(previousMeasures.map((measure) => [getMeasureIdentity(measure), measure]));
  return currentMeasures.flatMap((measure) => {
    const identity = getMeasureIdentity(measure);
    const previous = identity && previousByIdentity.get(identity);
    return previous ? [getChange(measure, previous.value)] : [];
  });
}

function getDateValue(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return Number.NaN;
  const parsed = new Date(`${date}T00:00:00Z`);
  const value = parsed.getTime();
  return Number.isFinite(value) && parsed.toISOString().slice(0, 10) === date ? value : Number.NaN;
}

export function getFunctionalAssessmentHistory(
  region: FunctionalAssessmentRegion,
  assessments: readonly FunctionalAssessmentRecord[]
): FunctionalAssessmentHistoryItem[] {
  const chronological = assessments
    .map((assessment, sourceIndex) => ({ assessment, sourceIndex }))
    // The editor prepends records. Use that order when recordings share a date.
    .sort((left, right) => (getDateValue(left.assessment.date) || 0) - (getDateValue(right.assessment.date) || 0) || right.sourceIndex - left.sourceIndex)
    .map(({ assessment }) => ({
      assessment,
      changes: [] as FunctionalAssessmentChange[],
      date: assessment.date,
      id: assessment.id,
      measures: getFunctionalAssessmentMeasures(region, assessment)
    }));

  const latestByMeasure = new Map<string, { value: number; date: string }>();
  for (const item of chronological) {
    if (!Number.isFinite(getDateValue(item.date))) continue;
    for (const measure of item.measures) {
      const identity = getMeasureIdentity(measure);
      if (!identity) continue;
      const previous = latestByMeasure.get(identity);
      if (previous) item.changes.push(getChange(measure, previous.value, previous.date));
      latestByMeasure.set(identity, { value: measure.value, date: item.date });
    }
  }

  return chronological.reverse();
}

export function getFunctionalAssessmentSeries(history: readonly FunctionalAssessmentHistoryItem[]): FunctionalAssessmentSeries[] {
  const seriesByMeasure = new Map<string, FunctionalAssessmentSeries>();
  // The regional history is newest first; append points to each series in ascending order.
  for (const item of [...history].reverse()) {
    if (!Number.isFinite(getDateValue(item.date))) continue;
    for (const measure of item.measures) {
      const id = getMeasureIdentity(measure);
      if (!id) continue;
      const previous = seriesByMeasure.get(id);
      const entry = { date: item.date, parsedValue: measure.value };
      if (previous) previous.entries.push(entry);
      else seriesByMeasure.set(id, { id, measure, entries: [entry] });
    }
  }
  return [...seriesByMeasure.values()].sort((left, right) =>
    right.entries.length - left.entries.length || left.measure.label.localeCompare(right.measure.label, "es"));
}
