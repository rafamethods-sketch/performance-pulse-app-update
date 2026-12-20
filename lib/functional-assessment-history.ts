import type { AnkleAssessment } from "./ankle-assessment";
import type { HipAssessment, HipStrengthPattern } from "./hip-assessment";
import type { KneeAssessment } from "./knee-assessment";

export type FunctionalAssessmentRegion = "ankle" | "knee" | "hip";
export type FunctionalAssessmentRecord = AnkleAssessment | KneeAssessment | HipAssessment;

export type FunctionalAssessmentMeasure = {
  key: string;
  label: string;
  protocol: string;
  side: "left" | "right";
  unit: string;
  value: number;
};

export type FunctionalAssessmentChange = FunctionalAssessmentMeasure & {
  previousValue: number;
  delta: number;
};

export type FunctionalAssessmentHistoryItem = {
  assessment: FunctionalAssessmentRecord;
  changes: FunctionalAssessmentChange[];
  date: string;
  id: string;
  measures: FunctionalAssessmentMeasure[];
};

export const functionalAssessmentRegionLabels: Record<FunctionalAssessmentRegion, string> = {
  ankle: "Tobillo",
  knee: "Rodilla",
  hip: "Cadera"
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
  definition: { key: string; label: string; protocol: string; unit: string }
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
  addPair(measures, assessment.strength, { key: "heel-raise", label: "Single-Leg Heel Raise", protocol: "ankle-v1:heel-raise", unit: "reps" });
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
  addPair(measures, { left: assessment.rom.flexionLeft, right: assessment.rom.flexionRight }, { key: "flexion", label: "Flexión", protocol: "hip-v1:rom", unit: "°" });
  addPair(measures, { left: assessment.rom.internalRotationLeft, right: assessment.rom.internalRotationRight }, { key: "internal-rotation", label: "Rotación interna", protocol: "hip-v1:rom", unit: "°" });
  addPair(measures, { left: assessment.rom.externalRotationLeft, right: assessment.rom.externalRotationRight }, { key: "external-rotation", label: "Rotación externa", protocol: "hip-v1:rom", unit: "°" });
  addPair(measures, { left: assessment.rom.extensionLeft, right: assessment.rom.extensionRight }, { key: "extension", label: "Extensión", protocol: "hip-v1:rom", unit: "°" });
  (Object.keys(assessment.strength) as HipStrengthPattern[]).forEach((pattern) => {
    const result = assessment.strength[pattern];
    const unit = result.unit?.trim();
    if (!result.method || result.method === "qualitative" || !unit) return;
    addPair(measures, result, { key: `strength-${pattern}`, label: hipStrengthLabels[pattern], protocol: `hip-v1:strength:${pattern}:${result.method}`, unit });
  });
  return measures;
}

export function getFunctionalAssessmentMeasures(region: FunctionalAssessmentRegion, assessment: FunctionalAssessmentRecord) {
  if (region === "ankle") return getAnkleMeasures(assessment as AnkleAssessment);
  if (region === "knee") return getKneeMeasures(assessment as KneeAssessment);
  return getHipMeasures(assessment as HipAssessment);
}

export function getFunctionalAssessmentChanges(
  currentMeasures: readonly FunctionalAssessmentMeasure[],
  previousMeasures: readonly FunctionalAssessmentMeasure[]
) {
  return currentMeasures.flatMap((measure) => {
    const previous = previousMeasures.find((candidate) => (
      candidate.key === measure.key &&
      candidate.protocol === measure.protocol &&
      candidate.side === measure.side &&
      candidate.unit.trim().toLowerCase() === measure.unit.trim().toLowerCase()
    ));
    if (!previous) return [];
    return [{ ...measure, delta: Number((measure.value - previous.value).toFixed(2)), previousValue: previous.value }];
  });
}

function getDateValue(date: string) {
  const value = new Date(`${date}T00:00:00`).getTime();
  return Number.isFinite(value) ? value : 0;
}

export function getFunctionalAssessmentHistory(
  region: FunctionalAssessmentRegion,
  assessments: readonly FunctionalAssessmentRecord[]
): FunctionalAssessmentHistoryItem[] {
  const chronological = assessments
    .map((assessment, sourceIndex) => ({ assessment, sourceIndex }))
    .sort((left, right) => getDateValue(left.assessment.date) - getDateValue(right.assessment.date) || left.sourceIndex - right.sourceIndex)
    .map(({ assessment }) => ({
      assessment,
      changes: [] as FunctionalAssessmentChange[],
      date: assessment.date,
      id: assessment.id,
      measures: getFunctionalAssessmentMeasures(region, assessment)
    }));

  chronological.forEach((item, index) => {
    const previous = chronological[index - 1];
    item.changes = previous ? getFunctionalAssessmentChanges(item.measures, previous.measures) : [];
  });

  return chronological.reverse();
}
