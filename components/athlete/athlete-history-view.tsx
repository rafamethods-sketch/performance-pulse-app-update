"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, Bike, Dumbbell, History } from "lucide-react";
import { calculateSessionLoad } from "@/lib/client-metrics";
import { getSessionImpact, getSessionImpactStyle } from "@/lib/session-impact";
import { formatDropSetCount, formatDropSetResult, formatExternalVolume, formatSetTargets, getDropSetCompanionTargets, getExternalVolume, getPrescribedSetCount, getRecordedSetReps, getSetTargets, isCompletedSet, isProgressiveMethod, type SetRecord, type SetStructure } from "@/lib/session-set-methods";
import { analyzeCardioDeviation, type CardioPlan, type CardioResult } from "@/lib/cardio-deviation";
import { getCardioPrescriptionLines, hasSeparateCardioPhases, isLegacyActivation, isMixedSessionType, type MixedBlockOrder } from "@/lib/cardio-prescription";
import { CardioPhaseSummary } from "@/components/shared/cardio-warmup-summary";
import { MixedSessionBlocks } from "@/components/shared/mixed-session-blocks";
import { AthleteExerciseOptions, AthleteObservation, AthleteSessionObservations } from "@/components/shared/athlete-exercise-options";
import type { ExerciseTempo } from "@/lib/exercise-tempo";
import { getExerciseById } from "@/lib/exercises";
import { formatExerciseElasticResistance, getExerciseSelectionDisplay } from "@/lib/exercise-variant-options";
import { getExecutionMaterialLabel } from "@/lib/session-execution-material";
import { formatBalanceExerciseConfiguration, type BalanceExerciseConfiguration } from "@/lib/exercise-balance-configuration";
import { getResistanceMethodById, type ResistanceMethod } from "@/lib/resistance-methods";
import { getSportZoneProfile, type ResistanceSport, type ResistanceZone } from "@/lib/resistance-zones";
import { groupSessionsByBlockAndWeek } from "@/lib/session-grouping";
import { getSessionExerciseExecutionMode, type SessionExerciseCompletion, type SessionExerciseEffort, type SessionExerciseExecutionMode } from "@/lib/session-execution";

type ResistanceCardioResult = CardioResult & {
  intensityCompleted?: string;
  intervalsCompleted?: string;
  notes?: string;
  recoveryCompleted?: string;
};

type AthleteWellness = {
  calm?: number;
  energy?: number;
  fatigue?: number;
  motivation?: number;
  recovery?: number;
  sleep?: number;
  soreness?: number;
  stress?: number;
};

import type { SetMethod } from "@/lib/training-prescription";

type ReviewSessionExercise = SetStructure & {
  materialSubstituted?: boolean;
  selectedVariantId?: string | null;
  setMethod?: SetMethod | null;
  balanceConfiguration?: BalanceExerciseConfiguration | null;
  actualRest?: number | string | null;
  athleteNotes?: string | null;
  bandColor?: string | null;
  bandResistance?: string | null;
  block?: string | null;
  completion?: SessionExerciseCompletion | null;
  executionMode?: SessionExerciseExecutionMode | null;
  exerciseId?: string | null;
  exerciseName?: string | null;
  exerciseRpe?: number | string | null;
  exerciseEffort?: SessionExerciseEffort | null;
  id?: string | null;
  load?: number | string | null;
  name?: string | null;
  omittedSetNumbers?: number[] | null;
  notes?: string | null;
  athleteObservation?: string | null;
  tempo?: ExerciseTempo | null;
  observation?: string | null;
  plannedLoad?: number | string | null;
  plannedReps?: number | string | null;
  plannedRest?: number | string | null;
  plannedRir?: number | string | null;
  plannedSets?: number | string | null;
  reps?: number | string | null;
  rest?: number | string | null;
  rir?: number | string | null;
  section?: string | null;
  selectedEquipment?: string | null;
  selectedVariantName?: string | null;
  sets?: number | string | null;
  setDetails?: SetRecord[];
  targetRir?: number | string | null;
  techniqueReview?: {
    checklist?: Array<{
      id: string;
      label: string;
      note?: string;
      severity?: "low" | "moderate" | "high";
      side?: "left" | "right" | "both" | "not_applicable";
      status: "ok" | "watch" | "issue";
    }>;
    coachFeedback?: string;
    compensationTags?: string[];
    globalScore?: "good" | "acceptable" | "needs_work" | "high_priority";
    markedAsReference?: boolean;
    planningDecision?: "keep_progression" | "repeat_exercise" | "regress" | "reduce_load" | "change_exercise" | "mobility_or_control_focus" | "";
    status?: "not_reviewed" | "ok" | "minor_compensation" | "moderate_compensation" | "high_compensation";
  };
  techniqueVideoNote?: string | null;
  techniqueVideoUrl?: string | null;
  techniqueVideoView?: "front" | "side" | "back" | "other" | null;
  videoNote?: string | null;
  videoUrl?: string | null;
  sessionBlock?: string | null;
};

type ReviewSessionRecord = {
  athleteObservation?: string | null;
  mixedBlockOrder?: MixedBlockOrder;
  actualDurationMinutes?: number | string | null;
  athleteQuickFeedback?: "up" | "down" | null;
  athleteQuickFeedbackNote?: string | null;
  block?: string | null;
  blockName?: string | null;
  cardioPlan?: CardioPlan;
  cardioResult?: ResistanceCardioResult;
  completed?: boolean;
  date: string;
  discomfort?: {
    bodyArea?: string;
    exerciseId?: string;
    exerciseName?: string;
    hasDiscomfort: boolean;
    intensity?: number;
    notes?: string;
    phase?: string;
  };
  duration?: number | string | null;
  exercises?: ReviewSessionExercise[];
  finalNotes?: string | null;
  finalRpe?: number | string | null;
  mesocycle?: string | null;
  mesocycleName?: string | null;
  notes?: string | null;
  performedExercises?: ReviewSessionExercise[];
  plannedExercises?: ReviewSessionExercise[];
  resistanceMethodId?: string;
  resistanceSport?: ResistanceSport;
  reviewedAt?: string;
  reviewNotes?: string;
  reviewStatus?: "pending" | "reviewed";
  rpe?: number | string | null;
  srpe?: number | string | null;
  sRPE?: number | string | null;
  status?: string | null;
  summary: string;
  sessionNumber?: number | string | null;
  targetResistanceZoneId?: ResistanceZone["id"];
  type: string;
  week?: number | string | null;
  weekLabel?: string | null;
  weekNumber?: number | string | null;
  wellness?: AthleteWellness;
};

const techniqueVideoViewLabels = {
  back: "Posterior",
  front: "Frontal",
  other: "Otra",
  side: "Lateral"
} as const;

const techniqueGlobalScoreLabels = {
  acceptable: "Aceptable",
  good: "Bien",
  high_priority: "Prioridad alta",
  needs_work: "Necesita trabajo"
} as const;

const athleteTechniquePlanningDecisionLabels = {
  change_exercise: "Tu entrenador valorará cambiar el ejercicio.",
  keep_progression: "Puedes mantener la progresión indicada por tu entrenador.",
  mobility_or_control_focus: "Tu entrenador quiere reforzar movilidad o control.",
  reduce_load: "Tu entrenador valorará reducir la carga.",
  regress: "Tu entrenador valorará una versión más sencilla.",
  repeat_exercise: "Tu entrenador quiere repetir este ejercicio."
} as const;

type AthleteHistoryClient = {
  name: string;
  sessionRecords?: ReviewSessionRecord[];
};

function hasDisplayValue(value: unknown) {
  return value !== null && value !== undefined && `${value}`.trim() !== "";
}

function displayValue(value: unknown, fallback = "Sin especificar") {
  return hasDisplayValue(value) ? `${value}` : fallback;
}

function getTechniqueReviewMainItems(review?: ReviewSessionExercise["techniqueReview"]) {
  return (review?.checklist ?? [])
    .filter((item) => item.status === "issue" || item.status === "watch")
    .slice(0, 3);
}

function parsePositiveNumber(value: unknown) {
  const parsed = Number(`${value ?? ""}`.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function invertReadinessScore(value?: number) {
  return value && value >= 1 && value <= 5 ? 6 - value : 0;
}

function getPositiveWellnessValue(wellness: AthleteWellness | undefined, key: "sleep" | "energy" | "recovery" | "calm" | "motivation") {
  if (!wellness) return 0;
  if (key === "energy") return wellness.energy ?? invertReadinessScore(wellness.fatigue);
  if (key === "recovery") return wellness.recovery ?? invertReadinessScore(wellness.soreness);
  if (key === "calm") return wellness.calm ?? invertReadinessScore(wellness.stress);
  return wellness[key] ?? 0;
}

function getAverageReadiness(wellness?: AthleteWellness) {
  const values = (["sleep", "energy", "recovery", "calm", "motivation"] as const)
    .map((key) => getPositiveWellnessValue(wellness, key))
    .filter((value) => value > 0);
  if (values.length === 0) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function getSetDetailsReps(entry?: ReviewSessionExercise) {
  return (entry?.setDetails ?? [])
    .map(getRecordedSetReps)
    .filter((reps): reps is number => reps !== null);
}

function getSetDetailsRepSum(entry?: ReviewSessionExercise) {
  return getSetDetailsReps(entry).reduce((total, reps) => total + reps, 0);
}

function getReviewExercises(session: ReviewSessionRecord) {
  const plannedExercises = session.plannedExercises ?? session.exercises ?? [];
  const performedExercises = session.performedExercises ?? [];

  return {
    plannedExercises,
    performedExercises
  };
}

function getExerciseLabel(entry?: ReviewSessionExercise) {
  if (!entry) return "Ejercicio sin especificar";
  if (entry.exerciseName) return entry.exerciseName;
  if (entry.name) return entry.name;
  if (entry.exerciseId) return getExerciseById(entry.exerciseId)?.name ?? entry.exerciseId;
  return "Ejercicio sin especificar";
}

function getExerciseMetaLabel(entry?: ReviewSessionExercise) {
  const bandSummary = formatExerciseElasticResistance(entry);
  const selectionDisplay = getExerciseSelectionDisplay(getExerciseById(entry?.exerciseId ?? ""), entry ?? {});
  const balanceSummary = formatBalanceExerciseConfiguration(entry?.balanceConfiguration);
  return [
    hasDisplayValue(selectionDisplay.equipment) ? `${getExecutionMaterialLabel(entry)}: ${selectionDisplay.equipment}` : "",
    hasDisplayValue(selectionDisplay.variant) ? `Variante: ${selectionDisplay.variant}` : "",
    bandSummary,
    balanceSummary ? `Configuración: ${balanceSummary}` : ""
  ].filter(Boolean).join(" · ");
}

function getPlannedValue(entry: ReviewSessionExercise | undefined, field: "sets" | "reps" | "load" | "rest" | "rir") {
  if (!entry) return undefined;

  switch (field) {
    case "sets":
      return entry.plannedSets ?? entry.sets;
    case "reps":
      return entry.plannedReps ?? entry.reps;
    case "load":
      return entry.plannedLoad ?? entry.load;
    case "rest":
      return entry.plannedRest ?? entry.rest;
    case "rir":
      return entry.plannedRir ?? entry.targetRir ?? entry.rir;
  }
}

function getPerformedValue(entry: ReviewSessionExercise | undefined, field: "sets" | "reps" | "load" | "rest" | "rir") {
  if (!entry) return undefined;

  switch (field) {
    case "sets":
      return entry.sets;
    case "reps":
      return getSetDetailsRepSum(entry) || entry.reps;
    case "load":
      return entry.load;
    case "rest":
      return entry.actualRest ?? entry.rest;
    case "rir":
      return entry.rir ?? entry.targetRir;
  }
}

function formatExerciseRest(value: unknown) {
  if (!hasDisplayValue(value)) return "";
  const rawValue = `${value}`.trim();
  const normalizedValue = rawValue.replace(",", ".").toLowerCase();
  const colonMatch = normalizedValue.match(/^(\d{1,2}):(\d{1,2})$/);
  if (colonMatch) return `${colonMatch[1].padStart(2, "0")}:${colonMatch[2].padStart(2, "0")}`;
  const secondsMatch = normalizedValue.match(/^(\d+(?:\.\d+)?)\s*(s|seg|sec|")?$/);
  if (!secondsMatch) return rawValue;
  const totalSeconds = Number(secondsMatch[1]);
  if (!Number.isFinite(totalSeconds)) return rawValue;
  return `${Math.floor(totalSeconds / 60).toString().padStart(2, "0")}:${Math.round(totalSeconds % 60).toString().padStart(2, "0")}`;
}

function formatExerciseLoad(value: unknown) {
  if (!hasDisplayValue(value)) return "";
  const numericValue = Number(`${value}`.replace(",", "."));
  if (Number.isFinite(numericValue)) return numericValue > 0 ? `${value} kg` : "";
  return `${value}`;
}

function getExerciseSummary(entry: ReviewSessionExercise | undefined, mode: "planned" | "performed") {
  if (!entry) return "";
  if (mode === "planned" && (entry.setMethod === "drop_set" || isProgressiveMethod(entry.setMethod))) {
    const sets = getPrescribedSetCount(entry);
    return entry.setMethod === "drop_set"
      ? [`${sets} series`, ...(entry.dropSets ?? []).map((set) => `S${set.setNumber} · ${formatDropSetCount(set.segments)}`),
        ...getDropSetCompanionTargets(entry).map(({ setNumber, target }) => `S${setNumber} · ${target}`)].join(" · ")
      : Array.from({ length: sets }, (_, index) => {
        const target = formatSetTargets(getSetTargets(entry, index + 1));
        return target ? `S${index + 1} · ${target}` : `S${index + 1} · Sin objetivo específico`;
      }).join(" / ");
  }
  if (mode === "performed" && entry.setDetails?.some(({ segments }) => segments?.length)) {
    return `${entry.setDetails.filter(isCompletedSet).length} series realizadas · ${getSetDetailsRepSum(entry)} reps totales`;
  }
  const setDetails = getSetDetailsReps(entry);
  const sets = mode === "planned"
    ? getPlannedValue(entry, "sets")
    : entry.setDetails?.length ? entry.setDetails.filter(isCompletedSet).length : getPerformedValue(entry, "sets");
  const reps = mode === "planned"
    ? getPlannedValue(entry, "reps")
    : setDetails.length > 0 && setDetails.every((value) => value === setDetails[0])
      ? setDetails[0]
      : entry.reps;
  const load = mode === "planned" ? getPlannedValue(entry, "load") : getPerformedValue(entry, "load");
  const rest = mode === "planned" ? getPlannedValue(entry, "rest") : getPerformedValue(entry, "rest");
  const rir = mode === "planned" ? getPlannedValue(entry, "rir") : getPerformedValue(entry, "rir");
  const intensity = entry.exerciseEffort
    ? `${entry.exerciseEffort.type.toUpperCase()} ${entry.exerciseEffort.value}`
    : hasDisplayValue(entry.exerciseRpe)
      ? `RPE ${entry.exerciseRpe}`
    : hasDisplayValue(rir) ? `RIR ${rir}` : "";
  const volume = hasDisplayValue(sets) && hasDisplayValue(reps) ? `${sets}x${reps}` : "";

  return [
    volume,
    formatExerciseLoad(load),
    formatExerciseRest(rest),
    intensity
  ].filter(Boolean).join(" · ");
}

function getExerciseBlock(entry?: ReviewSessionExercise) {
  const block = `${entry?.block ?? entry?.section ?? ""}`.trim().toLowerCase();
  if (entry && isLegacyActivation(entry)) return { key: "activation", label: "Activación", order: 0 };
  if (block === "auxiliary" || block === "accessory") return { key: "auxiliary", label: "Accesorios", order: 2 };
  return { key: block || "main", label: block && block !== "main" ? entry?.block ?? entry?.section ?? "Bloque principal" : "Bloque principal", order: 1 };
}

function formatHistoryWeekDate(date: Date) {
  const month = date.toLocaleDateString("es-ES", { month: "short" }).replace(".", "");
  return `${date.getDate()}-${month} ${date.getFullYear()}`;
}

function getHistoryWeekHeading(
  week: ReturnType<typeof groupSessionsByBlockAndWeek<ReviewSessionRecord>>[number]["weeks"][number],
  weekIndex: number
) {
  const explicitWeek = week.sessions
    .map(({ session }) => Number(session.weekNumber ?? session.week))
    .find((value) => Number.isFinite(value) && value > 0);
  const dates = week.sessions
    .map(({ session }) => getAthleteDate(session.date))
    .filter((date): date is Date => Boolean(date));
  const firstDate = dates.sort((left, right) => left.getTime() - right.getTime())[0];
  if (!firstDate) return `Semana ${explicitWeek ?? weekIndex + 1}`;
  const monday = new Date(firstDate.getFullYear(), firstDate.getMonth(), firstDate.getDate());
  monday.setDate(monday.getDate() - ((monday.getDay() + 6) % 7));
  return `Semana ${explicitWeek ?? weekIndex + 1} · ${formatHistoryWeekDate(monday)}`;
}

function hasRealSessionData(session: ReviewSessionRecord) {
  return Boolean(
    session.completed ||
    hasDisplayValue(session.duration) ||
    hasDisplayValue(session.rpe) ||
    hasDisplayValue(session.finalRpe) ||
    hasDisplayValue(session.actualDurationMinutes) ||
    hasDisplayValue(session.sRPE) ||
    hasDisplayValue(session.srpe) ||
    hasDisplayValue(session.finalNotes) ||
    hasDisplayValue(session.notes) ||
    (session.performedExercises?.length ?? 0) > 0
  );
}

function getSessionSrpe(session: ReviewSessionRecord) {
  if (hasDisplayValue(session.sRPE)) {
    const parsedSrpe = Number(session.sRPE);
    return Number.isFinite(parsedSrpe) ? parsedSrpe : null;
  }
  if (hasDisplayValue(session.srpe)) {
    const parsedSrpe = Number(session.srpe);
    return Number.isFinite(parsedSrpe) ? parsedSrpe : null;
  }

  const duration = Number(session.actualDurationMinutes ?? session.duration);
  const rpe = Number(session.finalRpe ?? session.rpe);

  if (!Number.isFinite(duration) || !Number.isFinite(rpe) || duration <= 0 || rpe <= 0) return null;
  return calculateSessionLoad(rpe, duration);
}

function getSessionHistoryKey(session: ReviewSessionRecord, sessionIndex: number) {
  return `${session.date}-${session.summary}-${sessionIndex}`;
}

function getAthleteSessionDuration(session: ReviewSessionRecord) {
  return session.actualDurationMinutes ?? session.duration ?? null;
}

function getAthleteSessionRpe(session: ReviewSessionRecord) {
  return session.finalRpe ?? session.rpe ?? null;
}

function getAthleteSessionNotes(session: ReviewSessionRecord) {
  return session.finalNotes ?? (isMixedSessionType(session.type) ? "" : session.notes ?? "");
}

function getAthleteSessionReviewLabel(session: ReviewSessionRecord) {
  if (hasRealSessionData(session)) return "Completada";
  return "Pendiente";
}

function getAthleteResistanceMethodLabel(method?: ResistanceMethod | null) {
  return method ? `${method.method} · ${method.name}` : "";
}

const athleteHistoryResistanceZoneMetricLabels: Array<{ key: keyof NonNullable<ResistanceZone["metrics"]>; label: string }> = [
  { key: "masPercent", label: "MAS" },
  { key: "mapPercent", label: "MAP" },
  { key: "vo2maxPercent", label: "VO2max" },
  { key: "hrMaxPercent", label: "HRmax" },
  { key: "hrrPercent", label: "HRR" },
  { key: "mlssPowerPercent", label: "W-MLSS" },
  { key: "rpe", label: "RPE" }
];

function getAthleteHistoryResistanceZoneGuide(sport?: ResistanceSport, zoneId?: string | null) {
  const profile = getSportZoneProfile(sport ?? "generic");
  const zone = profile.zones.find((item) => item.id === zoneId)
    ?? getSportZoneProfile("generic").zones.find((item) => item.id === zoneId) ?? null;
  const metrics = zone
    ? athleteHistoryResistanceZoneMetricLabels
        .map((metric) => {
          const value = zone.metrics?.[metric.key];
          return value ? `${metric.label} ${value}` : "";
        })
        .filter(Boolean)
    : [];

  return { metrics, profile, zone };
}

function formatCardioZoneMinutes(timeInZones?: CardioResult["timeInZones"]) {
  if (!timeInZones) return [];
  return (["z1", "z2", "z3", "z4", "z5"] as const)
    .map((zone) => ({
      label: zone.toUpperCase(),
      minutes: Math.round((timeInZones[zone] ?? 0) / 60)
    }))
    .filter((zone) => zone.minutes > 0);
}

function formatResistanceDistance(distanceMeters?: number | string | null) {
  const meters = parsePositiveNumber(distanceMeters);
  if (meters <= 0) return "Sin registrar";
  const kilometers = meters / 1000;
  const formattedKilometers = kilometers >= 10
    ? Math.round(kilometers).toString()
    : kilometers.toFixed(1).replace(".", ",");
  return `${formattedKilometers} km`;
}

function hasResistancePerformedData(session: ReviewSessionRecord) {
  return Boolean(
    session.cardioResult ||
    session.cardioPlan ||
    hasDisplayValue(session.resistanceMethodId) ||
    hasDisplayValue(session.resistanceSport) ||
    hasDisplayValue(session.targetResistanceZoneId)
  );
}

function getAthleteDate(value?: string | null) {
  if (!value) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    const parsed = new Date(`${value}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const dateMatch = value.match(/(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!dateMatch) return null;

  const [, day, month, year] = dateMatch;
  const parsed = new Date(Number(year), Number(month) - 1, Number(day));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function ClientInfoCard({ className = "", label, value }: { className?: string; label: string; value: string }) {
  return (
    <div className={`rounded-md border border-line bg-panel/35 px-3 py-2 ${className}`}>
      <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

function getHistoryBadgeClass(label: string) {
  if (label === "Completada") return "bg-mint text-moss";
  if (label === "Pendiente") return "bg-wheat text-clay";
  return "bg-mint text-moss";
}

function getAthleteQuickFeedbackLabel(value?: "up" | "down" | null) {
  if (value === "up") return "Buenas sensaciones";
  if (value === "down") return "Sensaciones a comentar";
  return "";
}

function AthleteEmptyState({ clientName, message }: { clientName?: string; message: string }) {
  return (
    <div className="mt-5 rounded-md border border-dashed border-line bg-white p-8 text-center shadow-soft">
      <h2 className="text-lg font-semibold text-ink">Historial</h2>
      {clientName ? <p className="mt-1 text-sm font-medium text-ink/70">{clientName}</p> : null}
      <p className="mt-3 text-sm text-ink/60">{message}</p>
    </div>
  );
}

export function AthleteHistoryView({ client }: { client: AthleteHistoryClient | null }) {
  const [openSessionKey, setOpenSessionKey] = useState("");
  const [openBlockStates, setOpenBlockStates] = useState<Record<string, boolean>>({});
  const sessions = useMemo(
    () => ((client?.sessionRecords ?? []) as ReviewSessionRecord[])
      .filter((session) => hasRealSessionData(session))
      .sort((a, b) => (getAthleteDate(b.date)?.getTime() ?? 0) - (getAthleteDate(a.date)?.getTime() ?? 0)),
    [client?.sessionRecords]
  );
  const sessionGroups = useMemo(() => groupSessionsByBlockAndWeek(sessions), [sessions]);

  useEffect(() => {
    if (!openSessionKey) return;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setOpenSessionKey("");
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [openSessionKey]);

  if (!client) {
    return <AthleteEmptyState message="No hay deportista seleccionado." />;
  }

  return (
    <section className="mt-4 w-full min-w-0 sm:mt-5">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-white p-4 shadow-soft sm:p-6">
        <div className="min-w-0">
          <p className="text-xs font-bold uppercase tracking-wide text-moss">Historial</p>
          <h2 className="mt-2 text-2xl font-semibold tracking-tight text-ink">Tus sesiones completadas</h2>
          <p className="mt-2 text-sm text-ink/60">Lo esencial de tu entrenamiento, con el detalle cuando lo necesites.</p>
        </div>
        <div className="flex items-center gap-3 rounded-xl bg-panel/60 px-4 py-3">
          <History aria-hidden="true" className="text-moss" size={22} />
          <div>
            <p className="text-xl font-bold text-ink">{sessions.length}</p>
            <p className="text-xs font-medium text-ink/55">sesiones completadas</p>
          </div>
        </div>
      </div>

      {sessions.length > 0 ? (
        <div className="mt-4 grid gap-4 sm:mt-5">
          {sessionGroups.map((blockGroup, blockIndex) => {
            const blockSessions = blockGroup.weeks.flatMap((week) => week.sessions.map(({ session }) => session));
            const blockDates = blockSessions
              .map((session) => getAthleteDate(session.date))
              .filter((date): date is Date => Boolean(date))
              .sort((left, right) => left.getTime() - right.getTime());
            const firstBlockDate = blockDates[0];
            const lastBlockDate = blockDates.at(-1);
            const blockDateRange = firstBlockDate && lastBlockDate
              ? `${firstBlockDate.toLocaleDateString("es-ES", { day: "numeric", month: "short" })} – ${lastBlockDate.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}`
              : "";

            return (
            <details
              className="min-w-0 rounded-2xl border border-line bg-white p-3 shadow-soft sm:p-4"
              key={blockGroup.label}
              onToggle={(event) => {
                const isOpen = event.currentTarget.open;
                setOpenBlockStates((current) => current[blockGroup.label] === isOpen
                  ? current
                  : { ...current, [blockGroup.label]: isOpen });
              }}
              open={openBlockStates[blockGroup.label] ?? blockIndex === 0}
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-ink/45">Mesociclo / bloque</p>
                  <h3 className="mt-1 break-words text-base font-semibold text-ink sm:text-lg">{blockGroup.label}</h3>
                  <p className="mt-1 text-xs font-medium text-ink/55">
                    {blockGroup.weeks.length} {blockGroup.weeks.length === 1 ? "semana" : "semanas"} · {blockSessions.length} {blockSessions.length === 1 ? "sesión" : "sesiones"} · {blockSessions.length} {blockSessions.length === 1 ? "completada" : "completadas"}
                  </p>
                  {blockDateRange ? <p className="mt-1 text-xs text-ink/45">{blockDateRange}</p> : null}
                </div>
                <span className="shrink-0 rounded-full bg-mint px-2.5 py-1 text-xs font-semibold text-moss">
                  {blockIndex === 0 ? "Bloque reciente" : "Ver bloque"}
                </span>
              </summary>
              <div className="mt-3 grid gap-3">
                {blockGroup.weeks.map((weekGroup, weekIndex) => {
                  const weekSessionCount = weekGroup.sessions.length;
                  return (
                  <section className="min-w-0 rounded-xl border border-line bg-panel/25 p-3" key={`${blockGroup.label}-${weekGroup.label}`}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-2">
                      <h4 className="text-sm font-semibold text-ink sm:text-base">{getHistoryWeekHeading(weekGroup, weekIndex)}</h4>
                      <p className="text-xs font-medium text-ink/50">
                        {weekSessionCount} {weekSessionCount === 1 ? "sesión" : "sesiones"} · {weekSessionCount} {weekSessionCount === 1 ? "completada" : "completadas"}
                      </p>
                    </div>
                    <div className="grid gap-2">
          {weekGroup.sessions.map(({ session, originalIndex: index }) => {
            const sessionKey = getSessionHistoryKey(session, index);
            const isOpen = openSessionKey === sessionKey;
            const duration = getAthleteSessionDuration(session);
            const rpe = getAthleteSessionRpe(session);
            const srpe = getSessionSrpe(session);
            const impact = getSessionImpact(session);
            const impactStyle = getSessionImpactStyle(impact.level);
            const notes = getAthleteSessionNotes(session);
            const { plannedExercises, performedExercises } = getReviewExercises(session);
            const exerciseCount = Math.max(plannedExercises.length, performedExercises.length);
            const resistanceMethod = getResistanceMethodById(session.resistanceMethodId);
            const cardioDeviation = session.cardioPlan || session.cardioResult
              ? analyzeCardioDeviation(session.cardioPlan, session.cardioResult)
              : null;
            const cardioZones = formatCardioZoneMinutes(session.cardioResult?.timeInZones);
            const hasResistanceData = hasResistancePerformedData(session);
            const isMixed = isMixedSessionType(session.type);
            const hasCardioPhases = session.type === "Cardio" && hasSeparateCardioPhases(session.cardioPlan);
            const resistanceDuration = session.cardioResult?.durationMinutes ?? (isMixed || hasCardioPhases ? undefined : session.actualDurationMinutes);
            const detailRows = Array.from({ length: exerciseCount }, (_, exerciseIndex) => ({
              performed: performedExercises[exerciseIndex],
              planned: plannedExercises[exerciseIndex]
            }));
            const exerciseGroups = [...detailRows.reduce((groups, row) => {
              const block = getExerciseBlock(row.performed ?? row.planned);
              const current = groups.get(block.key) ?? { ...block, rows: [] as typeof detailRows };
              current.rows.push(row);
              groups.set(block.key, current);
              return groups;
            }, new Map<string, { key: string; label: string; order: number; rows: typeof detailRows }>()).values()]
              .sort((left, right) => left.order - right.order);
            const averageReadiness = getAverageReadiness(session.wellness);
            const resistanceZoneGuide = getAthleteHistoryResistanceZoneGuide(session.resistanceSport, session.targetResistanceZoneId);
            const sentTechniqueVideos = performedExercises.filter((exercise) => hasDisplayValue(exercise.techniqueVideoUrl));
            const quickFeedbackLabel = getAthleteQuickFeedbackLabel(session.athleteQuickFeedback);
            const mainExerciseNames = (performedExercises.length > 0 ? performedExercises : plannedExercises)
              .map(getExerciseLabel)
              .filter(Boolean)
              .slice(0, 3);
            const distance = session.cardioResult?.distanceMeters;
            const sessionType = session.type?.toLowerCase() ?? "";
            const activityLabel = isMixed ? "Mixta" : hasResistanceData || /cardio|resistencia/.test(sessionType)
              ? "Resistencia"
              : /fuerza/.test(sessionType) ? "Fuerza" : "Sesión";
            const ActivityIcon = activityLabel === "Resistencia" ? Bike : activityLabel === "Fuerza" ? Dumbbell : Activity;
            const dateLabel = getAthleteDate(session.date)?.toLocaleDateString("es-ES", {
              day: "numeric", month: "short", year: "numeric"
            }) ?? displayValue(session.date, "Sin fecha");

            const cardioSummary = hasResistanceData || isMixed ? (
<div className="rounded-md border border-line bg-panel/35 p-3 text-sm text-ink/65">
                        <p className="font-semibold text-ink">{isMixed ? "Cardio" : hasCardioPhases ? "Bloque principal realizado" : "Resistencia realizada"}</p>
                        <div className="mt-2 grid gap-2 sm:grid-cols-2">
                          <p>Duración realizada: <span className="font-semibold text-ink">{hasDisplayValue(resistanceDuration) ? `${resistanceDuration} min` : "Sin registrar"}</span></p>
                          <p>Distancia: <span className="font-semibold text-ink">{formatResistanceDistance(session.cardioResult?.distanceMeters)}</span></p>
                          <p>{isMixed ? "RPE de Cardio" : "Esfuerzo global"}: <span className="font-semibold text-ink">{hasDisplayValue(isMixed ? session.cardioResult?.perceivedRpe : session.finalRpe) ? `${isMixed ? session.cardioResult?.perceivedRpe : session.finalRpe}/10` : "Sin registrar"}</span></p>
                          <p>Deporte: <span className="font-semibold text-ink">{resistanceZoneGuide.zone ? resistanceZoneGuide.profile.name : "Sin especificar"}</span></p>
                          <p>Zona objetivo: <span className="font-semibold text-ink">{resistanceZoneGuide.zone?.label ?? session.cardioPlan?.targetZone?.toUpperCase() ?? "Sin especificar"}</span></p>
                          {getCardioPrescriptionLines(session.cardioPlan?.prescription).map((line) => <p key={line}>{line}</p>)}
                          {session.cardioResult?.intervalsCompleted ? (
                            <p>Repeticiones / intervalos: <span className="font-semibold text-ink">{session.cardioResult.intervalsCompleted}</span></p>
                          ) : null}
                          {session.cardioResult?.intensityCompleted ? (
                            <p>Intensidad realizada: <span className="font-semibold text-ink">{session.cardioResult.intensityCompleted}</span></p>
                          ) : null}
                          {session.cardioResult?.recoveryCompleted ? (
                            <p>Recuperación realizada: <span className="font-semibold text-ink">{session.cardioResult.recoveryCompleted}</span></p>
                          ) : null}
                        </div>
                        {session.cardioResult?.notes ? (
                          <p className="mt-3 rounded-md border border-line bg-white px-3 py-2">{session.cardioResult.notes}</p>
                        ) : null}
                        {cardioZones.length > 0 ? (
                          <div className="mt-3 flex flex-wrap gap-2">
                            {cardioZones.map((zone) => (
                              <span className="rounded-md bg-white px-3 py-1 text-xs font-semibold text-ink/65" key={zone.label}>
                                {zone.label}: {zone.minutes} min
                              </span>
                            ))}
                          </div>
                        ) : null}
                        {cardioDeviation ? <p className="mt-3 rounded-md bg-white px-3 py-2">{cardioDeviation.reading}</p> : null}
                      </div>
            ) : null;
            const renderExerciseGroups = (groups: typeof exerciseGroups) => groups.length ? (
<div className="grid gap-3">
                        {groups.map((group) => (
                          <section className="rounded-md border border-line bg-panel/25 p-3" key={`${sessionKey}-${group.key}`}>
                            <h4 className="text-xs font-semibold uppercase tracking-wide text-ink/55">{group.label}</h4>
                            <div className="mt-2 grid gap-2">
                            {group.rows.map(({ planned, performed }, exerciseIndex) => {
                              const plannedSummary = getExerciseSummary(planned, "planned");
                              const completionOnly = getSessionExerciseExecutionMode(planned ?? performed) === "completion_only";
                              const performedSummary = completionOnly
                                ? (performed?.completion?.completed ? "✓ Completado" : "No completado")
                                : getExerciseSummary(performed, "performed");
                              const hasExtraDetail = Boolean(
                                hasDisplayValue(performed?.athleteNotes) ||
                                (!completionOnly && Boolean(performed?.setDetails?.length)) ||
                                (!completionOnly && Boolean(performed?.omittedSetNumbers?.length)) ||
                                (!completionOnly && Boolean(performed?.exerciseEffort)) ||
                                performed?.techniqueVideoUrl
                              );
                              return (
                          <article className="rounded-md border border-line bg-white px-3 py-2.5" key={`${sessionKey}-${group.key}-${exerciseIndex}`}>
                            <p className="font-semibold text-ink">{getExerciseLabel(performed ?? planned)}</p>
                            {getExerciseMetaLabel(performed ?? planned) ? (
                              <p className="mt-1 text-xs font-semibold text-ink/45">{getExerciseMetaLabel(performed ?? planned)}</p>
                            ) : null}
                            <div className="mt-2 grid gap-1 text-sm text-ink/65">
                              {plannedSummary ? <p><span className="font-semibold text-ink">Plan:</span> {plannedSummary}</p> : null}
                              {performedSummary ? <p><span className="font-semibold text-ink">Real:</span> {performedSummary}</p> : null}
                            </div>
                            <AthleteObservation observation={(planned ?? performed)?.athleteObservation} />
                            <AthleteExerciseOptions exercise={planned ?? performed} />
                            {hasExtraDetail ? (
                              <details className="mt-2 border-t border-line pt-2 text-sm text-ink/65">
                                <summary className="cursor-pointer text-xs font-semibold text-ink/60">{completionOnly ? "Detalles de ejecución" : "Detalle por serie"}</summary>
                                {hasDisplayValue(performed?.athleteNotes) ? <p className="mt-2">{performed?.athleteNotes}</p> : null}
                                {performed?.setDetails?.filter(({ segments }) => segments?.length).map((detail, index) => (
                                  <p className="mt-2 text-xs" key={detail.setNumber ?? index}>Serie {detail.setNumber ?? index + 1} · Drop set · {formatDropSetResult(detail)}</p>
                                ))}
                                {performed && formatExternalVolume(getExternalVolume(performed)) ? <p className="mt-1 text-xs">{formatExternalVolume(getExternalVolume(performed))}</p> : null}
                                {getSetDetailsReps(performed).length > 0 ? (
                                  <p className="mt-2"><span className="font-semibold text-ink">Detalle por serie: </span>{getSetDetailsReps(performed).join(" / ")} reps</p>
                                ) : null}
                                {performed?.omittedSetNumbers?.length ? <p className="mt-2"><span className="font-semibold text-ink">Series no realizadas: </span>{performed.omittedSetNumbers.join(", ")}</p> : null}
                                {performed?.exerciseEffort ? <p className="mt-2"><span className="font-semibold text-ink">{performed.exerciseEffort.type.toUpperCase()} del ejercicio: </span>{performed.exerciseEffort.value}</p> : null}
                            {performed?.techniqueVideoUrl ? (
                              <div className="mt-3 rounded-md border border-line bg-white p-3 text-sm text-ink/65">
                                <p className="font-semibold text-ink">Vídeo de técnica enviado</p>
                                <p className="mt-1">Vista: {techniqueVideoViewLabels[performed.techniqueVideoView ?? "other"]}</p>
                                {performed.techniqueVideoNote ? <p className="mt-1">Nota: {performed.techniqueVideoNote}</p> : null}
                                <a
                                  className="mt-2 inline-flex min-h-9 items-center rounded-md border border-line bg-panel/60 px-3 py-1.5 text-xs font-semibold text-ink"
                                  href={performed.techniqueVideoUrl}
                                  rel="noreferrer"
                                  target="_blank"
                                >
                                  Abrir vídeo
                                </a>
                                {(performed.techniqueReview?.coachFeedback || performed.techniqueReview?.globalScore || performed.techniqueReview?.planningDecision || getTechniqueReviewMainItems(performed.techniqueReview).length > 0) ? (
                                  <div className="mt-3 rounded-md border border-line bg-panel/35 p-3">
                                    <p className="font-semibold text-ink">Revisión manual del entrenador.</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {performed.techniqueReview?.globalScore ? (
                                        <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/65">
                                          Valoración: {techniqueGlobalScoreLabels[performed.techniqueReview.globalScore]}
                                        </span>
                                      ) : null}
                                      {performed.techniqueReview?.planningDecision ? (
                                        <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/65">
                                          {athleteTechniquePlanningDecisionLabels[performed.techniqueReview.planningDecision]}
                                        </span>
                                      ) : null}
                                    </div>
                                    {performed.techniqueReview?.coachFeedback ? (
                                      <p className="mt-3 text-sm text-ink/70">{performed.techniqueReview.coachFeedback}</p>
                                    ) : null}
                                    {getTechniqueReviewMainItems(performed.techniqueReview).length > 0 ? (
                                      <div className="mt-3 grid gap-1 text-xs font-semibold text-ink/55">
                                        {getTechniqueReviewMainItems(performed.techniqueReview).map((item) => (
                                          <p key={item.id}>Punto a revisar: {item.label}</p>
                                        ))}
                                      </div>
                                    ) : null}
                                  </div>
                                ) : null}
                              </div>
                            ) : null}
                              </details>
                            ) : null}
                          </article>
                              );
                            })}
                            </div>
                          </section>
                        ))}
                      </div>
            ) : null;

            return (
              <article className="min-w-0 rounded-xl border border-line bg-white p-3 sm:p-4" key={sessionKey}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs font-medium text-ink/55">
                      <span className="inline-flex items-center gap-1.5 rounded-full bg-panel px-2.5 py-1 text-ink">
                        <ActivityIcon aria-hidden="true" size={15} />
                        {activityLabel}
                      </span>
                      <span>{dateLabel}</span>
                      <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 font-semibold ${impactStyle.badgeClassName}`}>
                        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${impactStyle.dotClassName}`} />
                        {impact.label}
                      </span>
                    </div>
                    <h3 className="mt-3 break-words font-semibold text-ink">{displayValue(session.summary, "Sesión registrada")}</h3>
                  </div>
                  <span className={`w-fit rounded-md px-2 py-1 text-xs font-semibold ${getHistoryBadgeClass(getAthleteSessionReviewLabel(session))}`}>
                    {getAthleteSessionReviewLabel(session)}
                  </span>
                </div>
                <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-md">
                  <ClientInfoCard label="Duración" value={hasDisplayValue(duration) ? `${duration} min` : "Pendiente"} />
                  <ClientInfoCard label="Esfuerzo · RPE" value={hasDisplayValue(rpe) ? `${rpe}/10` : "Pendiente"} />
                </div>
                <div className="mt-3 flex flex-wrap gap-2 text-xs font-medium text-ink/65">
                  {session.reviewStatus ? (
                    <span className="rounded-full bg-panel/60 px-3 py-1">
                      {session.reviewStatus === "reviewed" ? "Revisada por tu entrenador" : "Pendiente de revisión"}
                    </span>
                  ) : null}
                  {session.discomfort?.hasDiscomfort ? (
                    <span className="rounded-full bg-wheat px-3 py-1 text-clay">Molestia registrada</span>
                  ) : null}
                {quickFeedbackLabel ? (
                  <p className="rounded-full bg-panel/60 px-3 py-1">
                    {quickFeedbackLabel}
                  </p>
                ) : null}
                </div>
                <button
                  className="mt-4 min-h-11 w-full rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white transition hover:bg-ink/85 sm:w-auto"
                  onClick={() => setOpenSessionKey(sessionKey)}
                  aria-haspopup="dialog"
                  type="button"
                >
                  Ver detalle
                </button>

                {isOpen ? (
                  <div
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-end justify-center bg-ink/55 p-2 backdrop-blur-sm sm:items-center sm:p-4"
                    onClick={() => setOpenSessionKey("")}
                    role="dialog"
                  >
                    <div
                      className="max-h-[94dvh] w-full max-w-5xl overflow-x-hidden overflow-y-auto rounded-2xl border border-line bg-white p-4 shadow-soft sm:max-h-[90vh] sm:p-5"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="mb-4 flex items-start justify-between gap-3 border-b border-line pb-4">
                        <div className="min-w-0">
                          <p className="text-xs font-bold uppercase tracking-wide text-ink/45">Detalle de sesión</p>
                          <h3 className="mt-1 break-words text-xl font-semibold text-ink">{displayValue(session.summary, "Sesión registrada")}</h3>
                          <p className="mt-1 text-sm text-ink/55">{dateLabel} · {activityLabel}</p>
                        </div>
                        <button
                          aria-label="Cerrar detalle"
                          className="grid size-10 shrink-0 place-items-center rounded-md border border-line bg-panel text-xl font-semibold text-ink transition hover:bg-mint"
                          onClick={() => setOpenSessionKey("")}
                          type="button"
                        >
                          ×
                        </button>
                      </div>
                      <div className="grid min-w-0 gap-3">
                    {impact.reasons.length > 0 ? (
                      <div className="rounded-md border border-line bg-panel/35 p-3 text-sm text-ink/70">
                        <h4 className="font-semibold text-ink">Motivos de impacto</h4>
                        <ul className="mt-2 list-disc space-y-1 pl-5">
                          {impact.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                        </ul>
                      </div>
                    ) : null}
                    <div className="grid grid-cols-2 gap-2">
                      <ClientInfoCard label="Carga interna" value={srpe !== null ? `${srpe} UA` : "Pendiente"} />
                      {hasDisplayValue(distance) ? <ClientInfoCard label="Distancia" value={formatResistanceDistance(distance)} /> : null}
                    </div>
                    <p className="text-sm text-ink/60">Tipo registrado: {displayValue(session.type, "Sesión")}</p>
                    {mainExerciseNames.length > 0 ? (
                      <p className="text-sm text-ink/60">Principales: {mainExerciseNames.join(" · ")}</p>
                    ) : null}
                    {sentTechniqueVideos.length > 0 ? (
                      <p className="text-xs font-semibold text-ink/60">Vídeo de técnica enviado</p>
                    ) : null}
                    <ClientInfoCard
                      className="sm:max-w-xs"
                      label="Readiness medio"
                      value={averageReadiness !== null ? `${averageReadiness.toFixed(1)}/5` : "Sin datos de readiness"}
                    />
                    {resistanceMethod ? (
                      <div className="rounded-md border border-line bg-panel/35 p-3 text-sm text-ink/65">
                        <p className="font-semibold text-ink">Método de resistencia</p>
                        <p className="mt-1">{getAthleteResistanceMethodLabel(resistanceMethod)}</p>
                      </div>
                    ) : null}
                    {resistanceZoneGuide.zone ? (
                      <div className="rounded-md border border-line bg-panel/35 p-3 text-sm text-ink/65">
                        <p className="font-semibold text-ink">Zona objetivo planificada</p>
                        <p className="mt-1">{resistanceZoneGuide.profile.name} · {resistanceZoneGuide.zone.label}</p>
                        <div className="mt-2 flex flex-wrap gap-2">
                          {resistanceZoneGuide.metrics.length > 0 ? resistanceZoneGuide.metrics.map((metric) => (
                            <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/60" key={metric}>
                              {metric}
                            </span>
                          )) : (
                            <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/55">
                              Sin porcentajes añadidos todavía.
                            </span>
                          )}
                          <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/60">
                            {resistanceZoneGuide.profile.mainReferenceMetric}
                          </span>
                        </div>
                      </div>
                    ) : null}
                    {session.discomfort?.hasDiscomfort ? (
                      <div className="rounded-md border border-clay/25 bg-wheat p-3 text-sm text-ink/80">
                        <p className="font-semibold">Molestia reportada</p>
                        <p className="mt-1">Zona corporal: {session.discomfort.bodyArea || "Sin especificar"}</p>
                        {session.discomfort.exerciseName ? <p className="mt-1">Ejercicio: {session.discomfort.exerciseName}</p> : null}
                        <p className="mt-1">Fase: {session.discomfort.phase || "Sin especificar"}</p>
                        <p className="mt-1">Intensidad: {session.discomfort.intensity ?? "Sin especificar"}/10</p>
                        {session.discomfort.notes ? <p className="mt-1">{session.discomfort.notes}</p> : null}
                      </div>
                    ) : null}
                    {isMixed ? (
                      <>
                        <AthleteSessionObservations observation={session.athleteObservation} cardioNotes={session.cardioPlan?.notes} />
                        {exerciseGroups.some((group) => group.key === "activation") ? (
                          <section aria-label="Calentamiento">
                            <h4 className="mb-1 text-sm font-semibold text-ink">Calentamiento</h4>
                            <CardioPhaseSummary parts={session.cardioPlan?.warmup} hideHeading />
                            {renderExerciseGroups(exerciseGroups.filter((group) => group.key === "activation"))}
                          </section>
                        ) : <CardioPhaseSummary parts={session.cardioPlan?.warmup} />}
                        <MixedSessionBlocks
                          order={session.mixedBlockOrder}
                          strength={renderExerciseGroups(exerciseGroups.filter((group) => group.key !== "activation"))}
                          cardio={cardioSummary}
                        />
                        <CardioPhaseSummary phase="cooldown" parts={session.cardioPlan?.cooldown} />
                      </>
                    ) : (
                      <>
                        {session.type === "Cardio" ? <CardioPhaseSummary parts={session.cardioPlan?.warmup} /> : null}
                        {cardioSummary}
                        {session.type === "Cardio" ? <CardioPhaseSummary phase="cooldown" parts={session.cardioPlan?.cooldown} /> : null}
                        {renderExerciseGroups(exerciseGroups)}
                        {!exerciseCount && !hasResistanceData ? (
                          <p className="rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm text-ink/55">
                            Sin datos de ejercicios para esta sesión.
                          </p>
                        ) : null}
                      </>
                    )}
                    {(notes || quickFeedbackLabel) ? (
                      <div className="rounded-md border border-line bg-panel/35 p-3 text-sm text-ink/65">
                        <p className="font-semibold text-ink">Notas del deportista</p>
                        {notes ? <p className="mt-1">{notes}</p> : null}
                        {quickFeedbackLabel ? <p className="mt-1">{quickFeedbackLabel}{session.athleteQuickFeedbackNote ? ` · ${session.athleteQuickFeedbackNote}` : ""}</p> : null}
                      </div>
                    ) : null}
                    {session.reviewStatus === "reviewed" ? (
                      <div className="rounded-md border border-line bg-mint/50 p-3 text-sm text-ink/70">
                        <p className="font-semibold text-ink">Feedback del entrenador</p>
                        <p className="mt-1">{session.reviewNotes || "Sesión revisada por tu entrenador."}</p>
                      </div>
                    ) : session.reviewStatus === "pending" ? (
                      <p className="rounded-md border border-line bg-panel/35 px-3 py-2 text-sm font-medium text-ink/55">
                        Pendiente de revisión
                      </p>
                    ) : null}
                      </div>
                    </div>
                  </div>
                ) : null}
              </article>
            );
          })}
                    </div>
                  </section>
                  );
                })}
              </div>
            </details>
            );
          })}
        </div>
      ) : (
        <div className="mt-5 rounded-md border border-dashed border-line bg-panel/35 p-6 text-center text-sm font-semibold text-ink/55">
          <p className="text-base text-ink">Tu historial empieza con tu próxima sesión.</p>
          <p className="mt-2 font-medium">Cuando completes una sesión, podrás consultarla aquí.</p>
        </div>
      )}
    </section>
  );
}
