import type { CardioPlan } from "@/lib/cardio-deviation";
import type { ResistanceMethod } from "@/lib/resistance-methods";
import type { ResistanceSport, ResistanceZoneId } from "@/lib/resistance-zones";

export type CardioPrescription = {
  kind: "continuous" | "intervals";
  workSeconds?: number;
  workMeters?: number;
  repetitions?: number;
  sets?: number;
  betweenSetsSeconds?: number;
  recoverySeconds?: number;
  recoveryType?: "active" | "passive";
  recoveryZone?: ResistanceZoneId;
  intensity?: { metric: CardioIntensityMetric; value: string };
};

export const intensityLabels = {
  cr10: "RPE CR10 (0–10)",
  borg: "Borg (6–20)",
  heartRate: "FC (lpm)",
  pace: "Ritmo (min/km)",
  swimPace: "Ritmo (min/100 m)",
  power: "Potencia (W)",
  speed: "Velocidad (km/h)"
} as const;
export type CardioIntensityMetric = keyof typeof intensityLabels;

export function getCardioEditorSteps(type: string) {
  return type === "Cardio" || type === "Mixta" ? [0, 1, 2, 4] : [0, 1, 2, 3, 4];
}

export function getSessionEditorPanel(type: string, step: number) {
  if (type === "Fuerza") return "strength";
  if (type === "Mixta") {
    if (step === 1) return "cardio-warmup";
    if (step === 2) return "mixed";
    if (step === 4) return "mixed-review";
    return null;
  }
  if (type !== "Cardio") return null;
  if (step === 1) return "cardio-warmup";
  if (step === 2) return "cardio-prescription";
  if (step === 4) return "cardio-review";
  return null;
}

export type MixedBlockOrder = "strength-first" | "cardio-first";

export function getMixedBlockOrder(order?: MixedBlockOrder | null) {
  return order === "cardio-first" ? ["cardio", "strength"] as const : ["strength", "cardio"] as const;
}

export function isMixedSessionType(type?: string | null) {
  return /mixta|mixed/i.test(type ?? "");
}

export function isLegacyActivation(exercise: { block?: string | null; section?: string | null; sessionBlock?: string | null }) {
  return (exercise.sessionBlock ?? exercise.block ?? exercise.section)?.toLowerCase() === "activation";
}

export function getCardioResultMeasurements(
  recorded: { durationMinutes: string; perceivedRpe: string },
  total: { durationMinutes: number; perceivedRpe: number },
  mixed: boolean,
  separateCardioPhases: boolean
) {
  return {
    durationMinutes: mixed || separateCardioPhases ? recorded.durationMinutes : String(total.durationMinutes),
    perceivedRpe: mixed ? recorded.perceivedRpe : String(total.perceivedRpe)
  };
}

export function canLoadSessionTemplate(type: string, templateType: string) {
  if (type === "Cardio" || templateType === "Mixta") return type === templateType;
  return true;
}

export function getMethodWorkZones(method?: ResistanceMethod): ResistanceZoneId[] {
  return method?.zones.map((zone) => zone.replace("+", "_PLUS") as ResistanceZoneId) ?? [];
}

type MethodSelection = { zone: ResistanceZoneId | ""; requiresZone: boolean };

export function changeMethodZone(method: ResistanceMethod | undefined, previous: ResistanceZoneId | ""): MethodSelection {
  if (!method) return { zone: previous, requiresZone: false };
  const available = getMethodWorkZones(method);
  const compatible = previous && available.includes(previous);
  return { zone: compatible ? previous : "", requiresZone: Boolean(previous && !compatible && available.length) };
}

const supportedObjectives: Record<string, string> = {
  aerobic_base: "ce",
  threshold: "iel",
  aerobic_power_vam: "iem"
};

export function suggestResistanceMethod(goal: string | undefined, catalog: ResistanceMethod[]) {
  return goal ? catalog.find((method) => method.status === "complete" && method.id === supportedObjectives[goal]) : undefined;
}

export function getCardioMethodKind(method: ResistanceMethod): CardioPrescription["kind"] {
  return method.family === "Métodos continuos" ? "continuous" : "intervals";
}

function exactPositive(value: string) {
  return /^\d+$/.test(value.trim()) && Number(value) > 0 ? Number(value) : undefined;
}

function exactSeconds(value: string) {
  const match = /^(\d+)\s*(s|seg|min|h)$/i.exec(value.trim());
  if (!match || Number(match[1]) <= 0) return undefined;
  return Number(match[1]) * (match[2] === "h" ? 3600 : match[2] === "min" ? 60 : 1);
}

export function getMethodTemplate(method: ResistanceMethod, zone: ResistanceZoneId | "") {
  const zones = getMethodWorkZones(method);
  const kind = getCardioMethodKind(method);
  const duration = exactSeconds(method.sessionDuration);
  const prescription: CardioPrescription = { kind };
  if (kind === "intervals") {
    prescription.repetitions = exactPositive(method.repetitions);
    prescription.sets = exactPositive(method.series);
    prescription.workSeconds = exactSeconds(method.repetitionDuration);
    prescription.recoverySeconds = exactSeconds(method.recoveryBetweenRepetitions);
    prescription.betweenSetsSeconds = exactSeconds(method.recoveryBetweenSeries);
  }
  return {
    prescription,
    zone: zone && zones.includes(zone) ? zone : zones.length === 1 ? zones[0] : "" as const,
    durationMinutes: duration === undefined ? undefined : duration / 60
  };
}

export function getTemplateUpdates<T extends CardioPrescription>(current: T | undefined, offered: CardioPrescription) {
  const changes = Object.fromEntries(Object.entries(offered).filter(([, value]) => value !== undefined)) as CardioPrescription;
  if (changes.workSeconds !== undefined && current?.workMeters !== undefined) changes.workMeters = undefined;
  if (changes.workMeters !== undefined && current?.workSeconds !== undefined) changes.workSeconds = undefined;
  const wouldReplace = Object.entries(changes).some(([key, value]) => {
    const saved = current?.[key as keyof CardioPrescription];
    return saved !== undefined && saved !== value;
  });
  return { prescription: { ...current, ...changes }, wouldReplace };
}

export function isCardioIntensityValid(intensity?: CardioPrescription["intensity"]) {
  if (!intensity?.value.trim()) return true;
  if (intensity.metric === "cr10" || intensity.metric === "borg") {
    const number = Number(intensity.value.replace(",", "."));
    return Number.isFinite(number) && (intensity.metric === "cr10" ? number >= 0 && number <= 10 : number >= 6 && number <= 20);
  }
  if (intensity.metric === "pace" || intensity.metric === "swimPace") return /^\d+:[0-5]\d$/.test(intensity.value.trim());
  return Number.isFinite(Number(intensity.value.replace(",", "."))) && Number(intensity.value.replace(",", ".")) > 0;
}

export function getCardioPrescriptionLines(prescription?: CardioPrescription) {
  if (!prescription) return [];
  const { kind, repetitions, sets, workMeters, workSeconds, recoverySeconds, recoveryType, recoveryZone, betweenSetsSeconds, intensity } = prescription;
  const work = [workSeconds && `${workSeconds} s`, workMeters && `${workMeters} m`].filter(Boolean).join(" / ");
  const recovery = [recoverySeconds && `${recoverySeconds} s`, recoveryType === "active" && "activa", recoveryType === "passive" && "pasiva", recoveryType === "active" && recoveryZone?.replace("_PLUS", "+")].filter(Boolean).join(" · ");
  return [
    kind === "intervals" && [sets && `${sets} series`, repetitions && `${repetitions} intervalos por serie`, work].filter(Boolean).join(" · "),
    kind === "intervals" && recovery && `Recuperación entre intervalos · ${recovery}`,
    kind === "intervals" && sets && sets > 1 && betweenSetsSeconds && `Entre series · ${betweenSetsSeconds} s`,
    intensity?.value && `${intensityLabels[intensity.metric]} · ${intensity.value}`
  ].filter((line): line is string => typeof line === "string" && Boolean(line));
}

export type CardioActivityPart = {
  id: string;
  activity: string;
  exerciseId?: string;
  durationMinutes?: number;
  distanceMeters?: number;
  sets?: number;
  repetitions?: number;
  holdSeconds?: number;
  intensity?: { kind: "zone"; zone?: ResistanceZoneId } | { kind: "cr10" | "borg"; value?: number };
  notes?: string;
};

function hasActivityIntensity(intensity: CardioActivityPart["intensity"]) {
  return intensity?.kind === "zone" ? Boolean(intensity.zone) : intensity?.value !== undefined;
}

export const cardioActivityTitles = { warmup: "Calentamiento", cooldown: "Vuelta a la calma" } as const;

export function hasSeparateCardioPhases(plan?: Pick<CardioPlan, "warmup" | "cooldown">) {
  return Boolean(plan?.warmup?.some((part) => part.activity.trim()) || plan?.cooldown?.some((part) => part.activity.trim()));
}

export function getCardioActivityError(parts: readonly CardioActivityPart[] = [], phase: keyof typeof cardioActivityTitles = "warmup") {
  for (const [index, part] of parts.entries()) {
    const { activity, durationMinutes, distanceMeters, sets, repetitions, holdSeconds, intensity, notes } = part;
    const label = `${cardioActivityTitles[phase]} · parte ${index + 1}`;
    const measures = [durationMinutes, distanceMeters, sets, repetitions];
    if (!activity.trim() && (notes?.trim() || holdSeconds !== undefined || measures.some((value) => value !== undefined) || hasActivityIntensity(intensity))) {
      return `${label}: indica la actividad.`;
    }
    if (measures.some((value) => value !== undefined && (!Number.isFinite(value) || value <= 0)) ||
        [sets, repetitions].some((value) => value !== undefined && !Number.isInteger(value))) {
      return `${label}: revisa la duración, distancia, series o repeticiones.`;
    }
    if (holdSeconds !== undefined && (!Number.isFinite(holdSeconds) || holdSeconds <= 0)) {
      return `${label}: revisa el tiempo de mantenimiento.`;
    }
    if (intensity && intensity.kind !== "zone" && intensity.value !== undefined &&
        !isCardioIntensityValid({ metric: intensity.kind, value: String(intensity.value) })) {
      return `${label}: revisa el valor de RPE y su escala.`;
    }
  }
  return "";
}

export function getCardioActivityPartDetails(part: CardioActivityPart) {
  const { durationMinutes, distanceMeters, sets, repetitions, holdSeconds, intensity } = part;
  return [
    durationMinutes && `${durationMinutes} min`,
    distanceMeters && `${distanceMeters} m`,
    sets && repetitions ? `${sets} × ${repetitions}` : sets ? `${sets} series` : repetitions && `${repetitions} repeticiones`,
    holdSeconds && `Mantener ${holdSeconds} s`,
    intensity?.kind === "zone" ? intensity.zone?.replace("_PLUS", "+")
      : intensity?.value !== undefined ? `${intensityLabels[intensity.kind]} · ${intensity.value}` : undefined
  ].filter(Boolean).join(" · ");
}

export function moveCardioActivityPart(parts: CardioActivityPart[], index: number, direction: -1 | 1) {
  const destination = index + direction;
  if (index < 0 || index >= parts.length || destination < 0 || destination >= parts.length) return parts;
  const next = [...parts];
  [next[index], next[destination]] = [next[destination], next[index]];
  return next;
}

export type CardioDraft = {
  notes: string;
  sport: NonNullable<CardioPlan["sport"]>;
  targetDistanceMeters: string;
  targetDurationMinutes: string;
  targetRpeMax: string;
  targetRpeMin: string;
  targetZone: "" | NonNullable<CardioPlan["targetZone"]>;
  prescription?: CardioPrescription;
  warmup?: CardioActivityPart[];
  cooldown?: CardioActivityPart[];
};

function buildCardioActivityParts(parts?: CardioActivityPart[]) {
  return parts?.filter((part) => part.activity.trim()).map((part) => ({
    ...part,
    activity: part.activity.trim(),
    notes: part.notes?.trim() || undefined,
    intensity: hasActivityIntensity(part.intensity) ? part.intensity : undefined
  }));
}

export function buildCardioPlanFromDraft(draft: CardioDraft, method?: ResistanceMethod | null): CardioPlan | undefined {
  const plan: CardioPlan = {};
  const duration = Number(draft.targetDurationMinutes);
  const distance = Number(draft.targetDistanceMeters);
  const goalMin = Number(draft.targetRpeMin);
  const goalMax = Number(draft.targetRpeMax);

  if (draft.sport) plan.sport = draft.sport;
  if (Number.isFinite(duration) && duration > 0) plan.targetDurationMinutes = duration;
  if (draft.targetZone) plan.targetZone = draft.targetZone;
  if (Number.isFinite(goalMin) && draft.targetRpeMin.trim()) plan.targetRpeMin = goalMin;
  if (Number.isFinite(goalMax) && draft.targetRpeMax.trim()) plan.targetRpeMax = goalMax;
  if (Number.isFinite(distance) && distance > 0) plan.targetDistanceMeters = distance;
  if (draft.notes.trim()) plan.notes = draft.notes.trim();
  const warmup = buildCardioActivityParts(draft.warmup);
  const cooldown = buildCardioActivityParts(draft.cooldown);
  if (warmup?.length) plan.warmup = warmup;
  if (cooldown?.length) plan.cooldown = cooldown;
  const kind = method ? getCardioMethodKind(method) : draft.prescription?.kind;
  if (kind === "continuous") plan.prescription = { kind, intensity: draft.prescription?.intensity };
  if (kind === "intervals") {
    plan.prescription = { ...draft.prescription, kind };
  }
  return method || Object.keys(plan).length > 1 ? plan : undefined;
}


export function buildSessionCardioPrescription(
  type: string,
  draft: CardioDraft,
  selection: { method?: ResistanceMethod | null; methodId?: string; sport: ResistanceSport; zone?: ResistanceZoneId | "" },
  previousPlan?: CardioPlan
) {
  if (type === "Cardio" || type === "Mixta") {
    return {
      cardioPlan: buildCardioPlanFromDraft(draft, selection.method) ??
        (type === "Mixta" && draft.sport !== "other" ? { sport: draft.sport } : undefined),
      resistanceMethodId: selection.methodId || undefined,
      resistanceSport: selection.sport,
      targetResistanceZoneId: selection.zone || undefined
    };
  }
  return {
    cardioPlan: previousPlan ?? buildCardioPlanFromDraft({ ...draft, warmup: undefined, cooldown: undefined }),
    resistanceMethodId: undefined,
    resistanceSport: undefined,
    targetResistanceZoneId: undefined
  };
}

export function restoreCardioDraft(plan?: CardioPlan, sport?: ResistanceSport): CardioDraft {
  return {
    notes: plan?.notes ?? "",
    sport: plan?.sport ?? (sport === "running" ? "run" : sport === "cycling" ? "ride" : sport === "swimming" ? "swim" : "other"),
    targetDurationMinutes: String(plan?.targetDurationMinutes ?? ""),
    targetDistanceMeters: String(plan?.targetDistanceMeters ?? ""),
    targetRpeMin: String(plan?.targetRpeMin ?? ""),
    targetRpeMax: String(plan?.targetRpeMax ?? ""),
    targetZone: plan?.targetZone ?? "",
    ...(plan?.prescription ? { prescription: plan.prescription } : {}),
    ...(plan?.warmup?.length ? { warmup: plan.warmup.map((part) => ({ ...part })) } : {}),
    ...(plan?.cooldown?.length ? { cooldown: plan.cooldown.map((part) => ({ ...part })) } : {})
  };
}

export function getCardioInputHints(method?: ResistanceMethod | null) {
  const hint = (value: string | undefined, fallback?: string) => {
    const text = value?.trim();
    return text && text !== "-" ? text.replace(/\s*-\s*/g, "–") : fallback;
  };
  return {
    work: hint(method?.repetitionDuration, "30–60 s"),
    workDistance: "200–400 m",
    repetitions: hint(method?.repetitions),
    sets: hint(method?.series, "3–5"),
    recovery: hint(method?.recoveryBetweenRepetitions, "60–90 s"),
    betweenSets: hint(method?.recoveryBetweenSeries),
    duration: hint(method?.sessionDuration, "20–40 min"),
    distance: "200–400 m"
  };
}
