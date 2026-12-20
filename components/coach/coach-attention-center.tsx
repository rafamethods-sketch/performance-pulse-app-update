"use client";

import { functionalAssessmentRegionLabels, getFunctionalAssessmentRegion } from "@/lib/functional-assessment-history";
import { fromSessionCompatibility, type DecisionExplanation } from "@/lib/decision-explanation";
import {
  getNextSessionCompatibility,
  getSessionCompatibilityStyle,
  type SessionCompatibilityLevel
} from "@/lib/session-compatibility";

import { useMemo, useState } from "react";
import { ClipboardCheck } from "lucide-react";
import { ScheduledAssessmentBadge, ScheduledAssessmentDate } from "./scheduled-assessment-fields";
import { getScheduledAssessmentAlerts, getScheduledAssessmentItemKey, scheduledAssessmentTypes, type ScheduledAssessmentItem } from "@/lib/scheduled-assessments";
import type { TargetTrainingSession } from "@/components/coach/types";
import { getExerciseById } from "@/lib/exercises";
import type { IntakeQuestionnaire } from "@/lib/intake-questionnaire";
import { formatAssessmentReassessmentPeriod, getAssessmentReassessmentState, isAssessmentReassessmentDue } from "@/lib/assessment-reassessment";

type AttentionFilter = "all" | "alerts" | "sessions" | "technique" | "wellness" | "management";
type AttentionPeriod = 7 | 14 | 30 | 90;
type AttentionSectionId =
  | "pendingSessions"
  | "sessionCompatibility"
  | "unreviewedVideos"
  | "highPriorityTechnique"
  | "negativeFeedback"
  | "discomfort"
  | "lowReadiness"
  | "expiringAccess"
  | "intakeQuestionnaire"
  | "reassessmentDue"
  | "pinnedPrivateNotes"
  | "pendingOnboarding"
  | "staleTests";

type ClientWellness = {
  calm?: number;
  energy?: number;
  fatigue: number;
  motivation: number;
  recovery?: number;
  sleep: number;
  soreness: number;
  stress: number;
};

type TechniqueVideoView = "front" | "side" | "back" | "other";
type TechniqueReviewStatus = "not_reviewed" | "ok" | "minor_compensation" | "moderate_compensation" | "high_compensation";
type TechniqueGlobalScore = "good" | "acceptable" | "needs_work" | "high_priority";
type TechniquePlanningDecision =
  | ""
  | "keep_progression"
  | "repeat_exercise"
  | "regress"
  | "reduce_load"
  | "change_exercise"
  | "mobility_or_control_focus";

type TechniqueAssessmentItem = {
  label: string;
  severity?: "low" | "moderate" | "high";
  status?: "ok" | "watch" | "issue";
};

type TechniqueReview = {
  checklist?: TechniqueAssessmentItem[];
  globalScore?: TechniqueGlobalScore;
  planningDecision?: TechniquePlanningDecision | null;
  status?: TechniqueReviewStatus;
};

type ConnectedSessionExercise = {
  exerciseId?: string | null;
  exerciseName?: string | null;
  name?: string | null;
  techniqueReview?: TechniqueReview;
  techniqueVideoUrl?: string | null;
  techniqueVideoView?: TechniqueVideoView | null;
};

type ReviewSessionRecord = {
  actualDurationMinutes?: number | string | null;
  athleteQuickFeedback?: "up" | "down" | null;
  athleteQuickFeedbackNote?: string | null;
  cardioPlan?: {
    targetDurationMinutes?: number | string | null;
    targetRpeMax?: number | string | null;
    targetRpeMin?: number | string | null;
  } | null;
  cardioResult?: unknown;
  completed?: boolean;
  discomfort?: {
    bodyArea?: string;
    exerciseName?: string;
    hasDiscomfort?: boolean;
    intensity?: number | string | null;
    notes?: string;
    phase?: string;
  };
  date?: string | null;
  duration?: number | string | null;
  exercises?: ConnectedSessionExercise[];
  finalNotes?: string | null;
  finalRpe?: number | string | null;
  notes?: string | null;
  performedExercises?: ConnectedSessionExercise[];
  plannedExercises?: ConnectedSessionExercise[];
  resistanceMethodId?: string;
  resistanceSport?: string | null;
  reviewStatus?: "pending" | "reviewed";
  rpe?: number | string | null;
  sRPE?: number | string | null;
  srpe?: number | string | null;
  status?: string | null;
  summary?: string | null;
  targetResistanceZoneId?: string | null;
  type?: string | null;
  wellness?: ClientWellness;
};

type CoachClient = {
  accessEndDate?: string;
  assessmentPreferences?: {
    favoriteTests?: string[];
    reassessmentDates?: Record<string, string>;
    reassessmentEndDates?: Record<string, string>;
  };
  assessments?: Array<{
    date?: string;
    name?: string;
    result?: number | string;
    test?: string;
    type?: string;
    unit?: string;
  }>;
  availableEquipment?: string;
  availability?: string | null;
  coachPrivateNotes?: Array<{ pinned?: boolean; text: string; title?: string }>;
  id: string;
  injuries?: string | null;
  intakeQuestionnaire?: IntakeQuestionnaire;
  modality?: string | null;
  name: string;
  nextEvent?: string | null;
  onboarding?: unknown;
  performanceTests?: {
    entries?: Array<{ date?: string; testName?: string }>;
  };
  planning?: {
    eventName?: string;
    primaryGoal?: string;
  };
  sessionRecords?: ReviewSessionRecord[];
  sport?: string | null;
};

type CoachAttentionItem = {
  action: "session" | "details" | "progress" | "assessments";
  assessmentGroupKey?: string;
  ankleRelated?: boolean;
  kneeRelated?: boolean;
  badge?: string;
  clientId: string;
  clientName: string;
  compatibilityLevel?: SessionCompatibilityLevel;
  date?: string | null;
  decisionExplanation?: DecisionExplanation;
  detail?: string;
  id: string;
  meta?: string;
  section: AttentionSectionId;
  sessionIndex?: number;
  suggestedAction?: string;
  title: string;
};

type ClientAttentionGroup = { clientId: string; items: CoachAttentionItem[]; mainItem: CoachAttentionItem };

function groupAttentionItemsByClient(items: CoachAttentionItem[], section: AttentionSectionId): ClientAttentionGroup[] {
  const groups = new Map<string, ClientAttentionGroup>();
  items.forEach((item) => {
    const group = groups.get(item.clientId);
    if (group) group.items.push(item);
    else groups.set(item.clientId, { clientId: item.clientId, items: [item], mainItem: item });
  });
  const clientGroups = [...groups.values()];
  // The existing item order remains the primary order for every other category.
  return section === "pendingSessions"
    ? clientGroups.sort((left, right) => right.items.length - left.items.length)
    : clientGroups;
}

function isAnkleRelatedDiscomfort(discomfort?: ReviewSessionRecord["discomfort"]) {
  const text = [discomfort?.bodyArea, discomfort?.exerciseName, discomfort?.notes].filter(Boolean).join(" ").toLocaleLowerCase("es");
  return ["tobillo", "pie", "gemelo", "aquiles", "pantorrilla", "parte inferior de la pierna"].some((keyword) => text.includes(keyword));
}

function isKneeRelatedDiscomfort(discomfort?: ReviewSessionRecord["discomfort"]) {
  const text = [discomfort?.bodyArea, discomfort?.exerciseName, discomfort?.notes].filter(Boolean).join(" ").toLocaleLowerCase("es");
  return ["rodilla", "rótula", "rotula", "poplíteo", "popliteo", "tibia proximal"].some((keyword) => text.includes(keyword));
}

const attentionFilterLabels: Record<AttentionFilter, string> = {
  alerts: "Avisos",
  all: "Todos",
  management: "Gestión",
  sessions: "Sesiones",
  technique: "Técnica",
  wellness: "Wellness"
};

const attentionFilterOrder: AttentionFilter[] = ["all", "alerts", "sessions", "wellness", "technique", "management"];

const attentionPeriodOptions: AttentionPeriod[] = [7, 14, 30, 90];
const attentionSectionOrder: AttentionSectionId[] = [
  "discomfort",
  "negativeFeedback",
  "sessionCompatibility",
  "pendingSessions",
  "lowReadiness",
  "unreviewedVideos",
  "highPriorityTechnique",
  "intakeQuestionnaire",
  "expiringAccess",
  "reassessmentDue",
  "pinnedPrivateNotes",
  "pendingOnboarding",
  "staleTests"
];

const attentionSectionLabels: Record<AttentionSectionId, { description: string; filter: AttentionFilter; title: string }> = {
  discomfort: {
    description: "Molestias reportadas dentro del seguimiento deportivo.",
    filter: "alerts",
    title: "Molestias o fatiga a vigilar"
  },
  expiringAccess: {
    description: "Clientes con acceso activo próximo a finalizar.",
    filter: "management",
    title: "Accesos próximos a finalizar"
  },
  highPriorityTechnique: {
    description: "Revisiones manuales marcadas con prioridad alta o compensación alta.",
    filter: "technique",
    title: "Técnica con prioridad alta"
  },
  intakeQuestionnaire: {
    description: "Cuestionarios de ingreso pendientes o actualizados por el deportista.",
    filter: "management",
    title: "Cuestionarios de ingreso"
  },
  lowReadiness: {
    description: "Registros recientes de wellness/readiness bajos.",
    filter: "wellness",
    title: "Wellness / readiness bajo"
  },
  negativeFeedback: {
    description: "Feedback rápido negativo enviado por el deportista.",
    filter: "alerts",
    title: "Feedback negativo reciente"
  },
  pendingOnboarding: {
    description: "Fichas iniciales pendientes o incompletas.",
    filter: "management",
    title: "Fichas iniciales pendientes"
  },
  reassessmentDue: {
    description: "Valoraciones principales con fecha de reevaluación vencida o próxima.",
    filter: "management",
    title: "Reevaluaciones de valoraciones"
  },
  pinnedPrivateNotes: {
    description: "Clientes con notas privadas fijadas para tener presentes.",
    filter: "management",
    title: "Notas internas fijadas"
  },
  pendingSessions: {
    description: "Sesiones completadas que todavía necesitan revisión.",
    filter: "sessions",
    title: "Sesiones pendientes de revisar"
  },
  sessionCompatibility: {
    description: "Próximas sesiones cuyo contexto reciente conviene revisar antes de mantenerlas tal como están.",
    filter: "sessions",
    title: "Próximas sesiones a revisar"
  },
  staleTests: {
    description: "Clientes sin tests de referencia o con tests antiguos.",
    filter: "management",
    title: "Tests de rendimiento antiguos o ausentes"
  },
  unreviewedVideos: {
    description: "Vídeos enviados por deportistas que todavía no tienen revisión técnica.",
    filter: "technique",
    title: "Vídeos técnicos sin revisar"
  }
};

const techniqueVideoViewLabels: Record<TechniqueVideoView, string> = {
  back: "Posterior",
  front: "Frontal",
  other: "Otra",
  side: "Lateral"
};

const techniquePlanningDecisionLabels: Record<Exclude<TechniquePlanningDecision, "">, string> = {
  change_exercise: "Cambiar ejercicio",
  keep_progression: "Mantener progresión",
  mobility_or_control_focus: "Enfocar movilidad/control",
  reduce_load: "Reducir carga",
  regress: "Regresar ejercicio",
  repeat_exercise: "Repetir ejercicio"
};

function hasDisplayValue(value: unknown) {
  return value !== null && value !== undefined && `${value}`.trim() !== "";
}

function parseAccessDate(dateKey?: string | null) {
  if (!dateKey) return null;
  const parsed = new Date(`${dateKey}T00:00:00`);
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getTodayDateOnly() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

function formatAccessDate(dateKey?: string | null) {
  const date = parseAccessDate(dateKey);
  if (!date) return "Sin fecha";
  return date.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric" });
}

function formatDisplayDate(value?: string | null, fallback = "Sin fecha") {
  if (!value) return fallback;
  const rawValue = value.trim();
  const isoDateMatch = rawValue.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDateMatch) return `${isoDateMatch[3]}-${isoDateMatch[2]}-${isoDateMatch[1]}`;

  const slashDateMatch = rawValue.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (slashDateMatch) {
    return `${slashDateMatch[1].padStart(2, "0")}-${slashDateMatch[2].padStart(2, "0")}-${slashDateMatch[3]}`;
  }

  return rawValue || fallback;
}

function normalizeAttentionAssessmentCategory(category?: string | null) {
  const value = category?.trim();
  if (!value) return "Otro";
  if (value === "AntropometrÃ­a") return "Antropometría";
  if (value === "Movilidad / FMS" || value === "FMS") return "Movilidad / FMS";
  return value;
}

function normalizeAttentionAssessmentKey(value?: string | null) {
  return (value ?? "")
    .trim()
    .toLocaleLowerCase("es-ES")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function getAttentionAssessmentUnit(assessment: NonNullable<CoachClient["assessments"]>[number]) {
  return assessment.unit?.trim() || "sin-unidad";
}

function getAttentionAssessmentGroupKey(assessment: NonNullable<CoachClient["assessments"]>[number]) {
  return [
    normalizeAttentionAssessmentKey(normalizeAttentionAssessmentCategory(assessment.type)),
    normalizeAttentionAssessmentKey(assessment.name ?? assessment.test),
    normalizeAttentionAssessmentKey(getAttentionAssessmentUnit(assessment))
  ].join("|");
}

function getAttentionAssessmentLabel(client: CoachClient, assessmentKey: string) {
  const region = getFunctionalAssessmentRegion(assessmentKey);
  if (region) return functionalAssessmentRegionLabels[region];
  const assessment = (client.assessments ?? []).find((item) => getAttentionAssessmentGroupKey(item) === assessmentKey);
  if (!assessment) return "Valoración principal";
  const unit = assessment.unit?.trim();
  return `${assessment.name || assessment.test || "Valoración"}${unit ? ` · ${unit}` : ""}`;
}

function getReviewSessionDate(value?: string | null) {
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

function calculateSessionLoad(rpe: number, duration: number) {
  return rpe * duration;
}

function getAttentionDate(value?: string | null) {
  return getReviewSessionDate(value) ?? parseAccessDate(value);
}

function isWithinLastDays(value: string | null | undefined, days: number) {
  const date = getAttentionDate(value);
  if (!date) return false;
  const today = getTodayDateOnly();
  const elapsedDays = Math.floor((today.getTime() - new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime()) / 86400000);
  return elapsedDays >= 0 && elapsedDays <= days;
}

function getAttentionReadinessScore(wellness?: ClientWellness) {
  if (!wellness) return null;
  const values = [
    wellness.sleep,
    wellness.energy ?? Math.max(1, 6 - wellness.fatigue),
    wellness.recovery ?? Math.max(1, 6 - wellness.soreness),
    wellness.calm ?? Math.max(1, 6 - wellness.stress),
    wellness.motivation
  ].filter((value) => Number.isFinite(value) && value > 0);

  if (values.length === 0) return null;
  return values.reduce((total, value) => total + value, 0) / values.length;
}

function getAttentionSectionFilter(section: AttentionSectionId) {
  return attentionSectionLabels[section].filter;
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

function getSessionReviewStatus(session: ReviewSessionRecord): "pending" | "reviewed" | null {
  if (session.reviewStatus === "reviewed") return "reviewed";
  if (hasRealSessionData(session)) return "pending";
  return null;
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

function shouldShowCompatibilityInAttention(compatibility: ReturnType<typeof getNextSessionCompatibility>) {
  if (compatibility.level === "priority") return true;
  if (compatibility.level !== "review") return false;

  const primaryReason = compatibility.primaryReason;
  if (!primaryReason) return false;
  if (["discomfort", "wellness", "recentImpact", "deviation"].includes(primaryReason.type)) return true;

  return primaryReason.type === "plannedImpact" && primaryReason.label === "Faltan datos de la próxima sesión";
}

function getTechniqueReviewSummary(review?: TechniqueReview | null) {
  const checklist = review?.checklist ?? [];
  const issueItems = checklist.filter((item) => item.status === "issue");
  const watchItems = checklist.filter((item) => item.status === "watch");

  return {
    issueCount: issueItems.length,
    mainItems: [...issueItems, ...watchItems].slice(0, 3),
    watchCount: watchItems.length
  };
}

function getTechniquePlanningDecisionLabel(decision?: TechniquePlanningDecision | null) {
  if (!decision) return "";
  return techniquePlanningDecisionLabels[decision] ?? "";
}

function getOnboardingValue(value?: number | string | string[] | null) {
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "";
  if (value === undefined || value === null) return "";
  return `${value}`.trim();
}

function getOnboardingSummary(client: CoachClient) {
  const onboarding = client.onboarding as
    | {
        equipmentAccess?: {
          availableEquipment?: string[];
          gymAccess?: boolean;
          homeTraining?: boolean;
        };
        goals?: {
          mainGoal?: string;
        };
        limitations?: {
          injuries?: string;
          movementLimitations?: string;
        };
        sportProfile?: {
          nextCompetitionName?: string;
          primarySport?: string;
        };
        trainingAvailability?: {
          daysPerWeek?: number | string;
          sessionDurationMinutes?: number | string;
        };
      }
    | undefined;
  const equipment = [
    ...(onboarding?.equipmentAccess?.availableEquipment ?? []),
    onboarding?.equipmentAccess?.gymAccess ? "Gimnasio" : "",
    onboarding?.equipmentAccess?.homeTraining ? "Casa" : ""
  ].filter(Boolean);

  return {
    availability: getOnboardingValue(onboarding?.trainingAvailability?.daysPerWeek)
      ? `${onboarding?.trainingAvailability?.daysPerWeek} días/semana${onboarding?.trainingAvailability?.sessionDurationMinutes ? ` · ${onboarding.trainingAvailability.sessionDurationMinutes} min` : ""}`
      : getOnboardingValue(client.availability),
    equipment: equipment.length > 0 ? equipment.join(", ") : getOnboardingValue(client.availableEquipment),
    limitations: getOnboardingValue(onboarding?.limitations?.injuries || onboarding?.limitations?.movementLimitations || client.injuries),
    mainGoal: getOnboardingValue(onboarding?.goals?.mainGoal || client.planning?.primaryGoal),
    nextEvent: getOnboardingValue(onboarding?.sportProfile?.nextCompetitionName || client.planning?.eventName || client.nextEvent),
    primarySport: getOnboardingValue(onboarding?.sportProfile?.primarySport || client.modality || client.sport)
  };
}

function getOnboardingCompletion(client: CoachClient) {
  const onboarding = client.onboarding as { completed?: boolean } | undefined;
  if (onboarding?.completed) return { isComplete: true };
  const summary = getOnboardingSummary(client);
  const filledCount = Object.values(summary).filter((value) => value && !["Pendiente", "Pendiente de completar.", "Sin evento definido"].includes(value)).length;

  return {
    isComplete: filledCount >= 4
  };
}

function getSortedPerformanceTests(client?: CoachClient | null) {
  return [...(client?.performanceTests?.entries ?? [])].sort((left, right) => {
    const leftTime = parseAccessDate(left.date)?.getTime() ?? 0;
    const rightTime = parseAccessDate(right.date)?.getTime() ?? 0;
    return rightTime - leftTime;
  });
}

function buildCoachAttentionItems(clients: CoachClient[], period: AttentionPeriod): CoachAttentionItem[] {
  const items: CoachAttentionItem[] = [];
  const today = getTodayDateOnly();

  clients.forEach((client) => {
    const sessionRecords = client.sessionRecords ?? [];
    const intakeQuestionnaire = client.intakeQuestionnaire;

    const nextSessionEntry = sessionRecords
      .map((session, sessionIndex) => ({ date: getAttentionDate(session.date), session, sessionIndex }))
      .filter((entry) => entry.date && entry.date >= today && !hasRealSessionData(entry.session))
      .sort((left, right) => (left.date?.getTime() ?? 0) - (right.date?.getTime() ?? 0))[0];

    if (nextSessionEntry) {
      const recentSessions = sessionRecords.filter((session) => session !== nextSessionEntry.session);
      const recentWellness = recentSessions.flatMap((session) => session.wellness
        ? [{ date: session.date, ...session.wellness }]
        : []);
      const compatibility = getNextSessionCompatibility({
        nextSession: nextSessionEntry.session as Parameters<typeof getNextSessionCompatibility>[0]["nextSession"],
        recentSessions: recentSessions as Parameters<typeof getNextSessionCompatibility>[0]["recentSessions"],
        recentWellness
      });

      if (shouldShowCompatibilityInAttention(compatibility)) {
        items.push({
          action: "session",
          badge: compatibility.label,
          clientId: client.id,
          clientName: client.name,
          compatibilityLevel: compatibility.level,
          date: nextSessionEntry.session.date,
          decisionExplanation: fromSessionCompatibility(compatibility),
          detail: compatibility.primaryReason ? `Motivo principal: ${compatibility.primaryReason.label}` : undefined,
          id: `session-compatibility-${client.id}-${nextSessionEntry.sessionIndex}`,
          meta: nextSessionEntry.session.type ?? undefined,
          section: "sessionCompatibility",
          suggestedAction: compatibility.suggestedAction,
          title: nextSessionEntry.session.summary || "Próxima sesión"
        });
      }
    }

    if (intakeQuestionnaire?.required === true && intakeQuestionnaire.completed !== true) {
      items.push({
        action: "details",
        badge: "Pendiente",
        clientId: client.id,
        clientName: client.name,
        date: intakeQuestionnaire.updatedAt,
        detail: "El deportista todavía no ha completado el cuestionario obligatorio.",
        id: `intake-pending-${client.id}`,
        section: "intakeQuestionnaire",
        title: "Cuestionario de ingreso pendiente"
      });
    } else if (intakeQuestionnaire?.completed === true && intakeQuestionnaire.needsCoachReview === true) {
      items.push({
        action: "details",
        badge: "Actualizado",
        clientId: client.id,
        clientName: client.name,
        date: intakeQuestionnaire.updatedAt ?? intakeQuestionnaire.completedAt,
        detail: "El deportista ha enviado o actualizado el cuestionario.",
        id: `intake-updated-${client.id}`,
        section: "intakeQuestionnaire",
        title: "Cuestionario de ingreso actualizado"
      });
    }

    sessionRecords.forEach((session, sessionIndex) => {
      const sessionInPeriod = isWithinLastDays(session.date, period);

      if (getSessionReviewStatus(session) === "pending") {
        const srpe = getSessionSrpe(session);
        items.push({
          action: "session",
          badge: "Revisión pendiente",
          clientId: client.id,
          clientName: client.name,
          date: session.date,
          detail: srpe !== null ? `Carga interna ${srpe} UA` : "Carga interna pendiente",
          id: `pending-session-${client.id}-${sessionIndex}`,
          meta: session.type ?? undefined,
          section: "pendingSessions",
          sessionIndex,
          title: session.summary || "Sesión completada"
        });
      }

      if (session.athleteQuickFeedback === "down" && sessionInPeriod) {
        const srpe = getSessionSrpe(session);
        items.push({
          action: "session",
          badge: "Feedback negativo",
          clientId: client.id,
          clientName: client.name,
          date: session.date,
          detail: session.athleteQuickFeedbackNote || (srpe !== null ? `Carga interna ${srpe} UA` : "Sin comentario"),
          id: `negative-feedback-${client.id}-${sessionIndex}`,
          meta: session.type ?? undefined,
          section: "negativeFeedback",
          sessionIndex,
          title: session.summary || "Sesión con feedback negativo"
        });
      }

      if ((session.discomfort?.hasDiscomfort || session.discomfort?.notes) && sessionInPeriod) {
        const discomfort = session.discomfort;
        items.push({
          action: "session",
          ankleRelated: isAnkleRelatedDiscomfort(discomfort),
          kneeRelated: isKneeRelatedDiscomfort(discomfort),
          badge: discomfort?.intensity ? `${discomfort.intensity}/10` : "Molestia",
          clientId: client.id,
          clientName: client.name,
          date: session.date,
          detail: [discomfort?.bodyArea, discomfort?.exerciseName, discomfort?.phase, discomfort?.notes].filter(Boolean).join(" · "),
          id: `discomfort-${client.id}-${sessionIndex}`,
          meta: session.type ?? undefined,
          section: "discomfort",
          sessionIndex,
          title: discomfort?.bodyArea || "Molestia reportada"
        });
      }

      if (session.wellness && sessionInPeriod) {
        const readiness = getAttentionReadinessScore(session.wellness);
        if (readiness !== null && readiness <= 2.8) {
          items.push({
            action: "session",
            badge: `${readiness.toFixed(1)}/5`,
            clientId: client.id,
            clientName: client.name,
            date: session.date,
            detail: `Sueño ${session.wellness.sleep}/5 · Energía ${session.wellness.energy ?? Math.max(1, 6 - session.wellness.fatigue)}/5 · Recuperación ${session.wellness.recovery ?? Math.max(1, 6 - session.wellness.soreness)}/5`,
            id: `low-readiness-${client.id}-${sessionIndex}`,
            meta: session.type ?? undefined,
            section: "lowReadiness",
            sessionIndex,
            title: "Readiness bajo"
          });
        }
      }

      (session.performedExercises ?? []).forEach((exercise, exerciseIndex) => {
        const videoUrl = `${exercise.techniqueVideoUrl ?? ""}`.trim();
        if (!videoUrl) return;

        const exerciseName =
          exercise.exerciseName ||
          exercise.name ||
          getExerciseById(exercise.exerciseId || "")?.name ||
          "Ejercicio sin especificar";
        const review = exercise.techniqueReview;
        const isUnreviewed = !review || !review.status || review.status === "not_reviewed";
        const summary = getTechniqueReviewSummary(review);
        const mainIssue = summary.mainItems[0];
        const hasHighChecklistSeverity = (review?.checklist ?? []).some((item) => item.severity === "high");
        const isHighPriority =
          review?.status === "high_compensation" ||
          review?.globalScore === "high_priority" ||
          hasHighChecklistSeverity;

        if (isUnreviewed) {
          items.push({
            action: "session",
            badge: "Sin revisar",
            clientId: client.id,
            clientName: client.name,
            date: session.date,
            detail: `Vista: ${techniqueVideoViewLabels[exercise.techniqueVideoView ?? "other"]}`,
            id: `unreviewed-video-${client.id}-${sessionIndex}-${exerciseIndex}`,
            meta: exerciseName,
            section: "unreviewedVideos",
            sessionIndex,
            title: exerciseName
          });
        }

        if (isHighPriority) {
          const planningDecision = getTechniquePlanningDecisionLabel(review?.planningDecision);
          items.push({
            action: "session",
            badge: review?.globalScore === "high_priority" ? "Prioridad alta" : "Técnica",
            clientId: client.id,
            clientName: client.name,
            date: session.date,
            detail: [mainIssue?.label, planningDecision].filter(Boolean).join(" · ") || "Revisión técnica marcada para vigilar",
            id: `high-technique-${client.id}-${sessionIndex}-${exerciseIndex}`,
            meta: exerciseName,
            section: "highPriorityTechnique",
            sessionIndex,
            title: exerciseName
          });
        }
      });
    });

    const accessEndDate = parseAccessDate(client.accessEndDate);
    if (accessEndDate) {
      const daysRemaining = Math.ceil((accessEndDate.getTime() - today.getTime()) / 86400000);
      if (daysRemaining >= 0 && daysRemaining <= 14) {
        items.push({
          action: "details",
          badge: `${daysRemaining} días`,
          clientId: client.id,
          clientName: client.name,
          date: client.accessEndDate,
          detail: `Acceso activo hasta ${formatAccessDate(client.accessEndDate)}`,
          id: `access-${client.id}`,
          section: "expiringAccess",
          title: client.name
        });
      }
    }

    const pinnedNotes = (client.coachPrivateNotes ?? []).filter((note) => note.pinned && note.text.trim());
    if (pinnedNotes.length > 0) {
      items.push({
        action: "details",
        badge: `${pinnedNotes.length} fijadas`,
        clientId: client.id,
        clientName: client.name,
        detail: pinnedNotes.slice(0, 2).map((note) => note.title || note.text).join(" · "),
        id: `pinned-private-notes-${client.id}`,
        meta: "Solo entrenador",
        section: "pinnedPrivateNotes",
        title: client.name
      });
    }

    Object.entries(client.assessmentPreferences?.reassessmentDates ?? {}).forEach(([assessmentKey, reassessmentDate]) => {
      const reassessmentEndDate = client.assessmentPreferences?.reassessmentEndDates?.[assessmentKey];
      if (!isAssessmentReassessmentDue(reassessmentDate, reassessmentEndDate, today)) return;
      const reassessmentState = getAssessmentReassessmentState(reassessmentDate, reassessmentEndDate, today);

      items.push({
        action: "assessments",
        assessmentGroupKey: assessmentKey,
        badge: reassessmentState.label,
        clientId: client.id,
        clientName: client.name,
        date: reassessmentDate,
        detail: `Periodo objetivo: ${formatAssessmentReassessmentPeriod(reassessmentDate, reassessmentEndDate, formatDisplayDate)}`,
        id: `reassessment-${client.id}-${assessmentKey}`,
        meta: client.sport || client.modality || undefined,
        section: "reassessmentDue",
        title: getAttentionAssessmentLabel(client, assessmentKey)
      });
    });

    const onboardingCompletion = getOnboardingCompletion(client);
    if (!onboardingCompletion.isComplete) {
      const onboardingSummary = getOnboardingSummary(client);
      const missingFields = [
        onboardingSummary.primarySport ? "" : "deporte",
        onboardingSummary.mainGoal ? "" : "objetivo",
        onboardingSummary.availability ? "" : "disponibilidad",
        onboardingSummary.limitations ? "" : "limitaciones"
      ].filter(Boolean);

      items.push({
        action: "details",
        badge: "Ficha inicial pendiente",
        clientId: client.id,
        clientName: client.name,
        detail: missingFields.length > 0 ? `Pendiente: ${missingFields.join(", ")}` : "Ficha inicial por completar",
        id: `onboarding-${client.id}`,
        meta: onboardingSummary.primarySport || client.modality || client.sport || undefined,
        section: "pendingOnboarding",
        title: client.name
      });
    }

    const performanceTests = getSortedPerformanceTests(client);
    const latestTest = performanceTests[0];
    const latestTestDate = latestTest ? parseAccessDate(latestTest.date) : null;
    const daysSinceLatestTest = latestTestDate ? Math.floor((today.getTime() - latestTestDate.getTime()) / 86400000) : null;

    if (!latestTest || (daysSinceLatestTest !== null && daysSinceLatestTest > 90)) {
      items.push({
        action: "progress",
        badge: latestTest ? "Tests antiguos" : "Sin tests",
        clientId: client.id,
        clientName: client.name,
        date: latestTest?.date,
        detail: latestTest ? `Último test: ${latestTest.testName} · ${formatDisplayDate(latestTest.date)}` : "Sin tests de referencia registrados",
        id: `tests-${client.id}`,
        section: "staleTests",
        title: client.name
      });
    }
  });

  return items.sort((left, right) => {
    if (left.section === "sessionCompatibility" && right.section === "sessionCompatibility") {
      const compatibilityOrder = { priority: 0, review: 1 } as const;
      const levelDifference = compatibilityOrder[left.compatibilityLevel as keyof typeof compatibilityOrder]
        - compatibilityOrder[right.compatibilityLevel as keyof typeof compatibilityOrder];
      if (levelDifference) return levelDifference;
      const leftTime = getAttentionDate(left.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const rightTime = getAttentionDate(right.date)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return leftTime - rightTime;
    }
    const leftTime = getAttentionDate(left.date)?.getTime() ?? 0;
    const rightTime = getAttentionDate(right.date)?.getTime() ?? 0;
    return rightTime - leftTime;
  });
}

export function CoachAttentionCenter({
  clients,
  scheduledAssessments,
  assessmentToday,
  onOpenScheduledAssessment,
  onOpenClientAssessments,
  onOpenClientDetails,
  onOpenClientProgress,
  onOpenTrainingSession
}: {
  clients: CoachClient[];
  scheduledAssessments: readonly ScheduledAssessmentItem[];
  assessmentToday: string;
  onOpenScheduledAssessment: (clientId: string, assessmentId: string) => void;
  onOpenAnkleAssessment: (clientId: string) => void;
  onOpenKneeAssessment: (clientId: string) => void;
  onOpenClientAssessments: (clientId: string, assessmentGroupKeys: string[]) => void;
  onOpenClientDetails: (clientId: string) => void;
  onOpenClientProgress: (clientId: string) => void;
  onOpenTrainingSession: (clientId: string, target?: TargetTrainingSession) => void;
}) {
  const [activeFilter, setActiveFilter] = useState<AttentionFilter>("all");
  const [period, setPeriod] = useState<AttentionPeriod>(14);
  const assessmentAlerts = getScheduledAssessmentAlerts(scheduledAssessments, assessmentToday);
  const scheduledAlerts = activeFilter === "all" || activeFilter === "alerts" ? assessmentAlerts : [];
  const items = useMemo(() => buildCoachAttentionItems(clients, period), [clients, period]);
  const visibleItems = items.filter((item) => activeFilter === "all" || getAttentionSectionFilter(item.section) === activeFilter);
  const visibleSections = attentionSectionOrder
    .map((section) => ({
      items: visibleItems.filter((item) => item.section === section),
      section
    }))
    .filter((group) => group.items.length > 0);
  const counters: Record<AttentionFilter, number> = {
    alerts: assessmentAlerts.length + items.filter((item) => getAttentionSectionFilter(item.section) === "alerts").length,
    all: assessmentAlerts.length + items.length,
    management: items.filter((item) => getAttentionSectionFilter(item.section) === "management").length,
    sessions: items.filter((item) => getAttentionSectionFilter(item.section) === "sessions").length,
    technique: items.filter((item) => getAttentionSectionFilter(item.section) === "technique").length,
    wellness: items.filter((item) => getAttentionSectionFilter(item.section) === "wellness").length
  };
  const pendingReviewCount = items.filter((item) => item.section === "pendingSessions").length;
  const upcomingReviewCount = items.filter((item) => item.section === "sessionCompatibility").length;
  const priorityCount = items.filter((item) =>
    item.section === "highPriorityTechnique" ||
    (item.section === "sessionCompatibility" && item.compatibilityLevel === "priority")
  ).length;
  const clientsWithAttention = new Set(
    items
      .filter((item) => ["discomfort", "highPriorityTechnique", "lowReadiness", "negativeFeedback", "sessionCompatibility"].includes(item.section))
      .map((item) => item.clientId)
  ).size;

  function openItem(item: CoachAttentionItem) {
    if (item.action === "details") {
      onOpenClientDetails(item.clientId);
      return;
    }

    if (item.action === "progress") {
      onOpenClientProgress(item.clientId);
      return;
    }

    if (item.action === "assessments") {
      onOpenClientAssessments(item.clientId, item.assessmentGroupKey ? [item.assessmentGroupKey] : []);
      return;
    }

    onOpenTrainingSession(item.clientId, {
      clientId: item.clientId,
      sessionDate: item.date ?? undefined,
      sessionIndex: item.sessionIndex
    });
  }

  return (
    <div className="mt-6 grid gap-5">
      <section className="coach-surface rounded-md p-4 sm:p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-moss">Vista entrenador</p>
            <h2 className="mt-2 text-xl font-semibold text-ink sm:text-2xl">Centro de control</h2>
            <p className="mt-2 text-sm text-ink/60">
              Revisa qué clientes necesitan atención, por qué y cuál es la próxima acción disponible.
            </p>
          </div>
          <span className="w-fit rounded-md border border-line bg-panel/60 px-3 py-2 text-xs font-semibold text-ink/55">
            Lectura orientativa · {period} días
          </span>
        </div>

        <div className="mt-5 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          <article className="rounded-md border border-line bg-panel/45 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">Clientes con atención</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{clientsWithAttention}</p>
            <p className="mt-1 text-xs text-ink/50">de {clients.length} en seguimiento</p>
          </article>
          <article className="rounded-md border border-line bg-panel/45 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">Sesiones que revisar</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{pendingReviewCount}</p>
            <p className="mt-1 text-xs text-ink/50">completadas y pendientes</p>
          </article>
          <article className="rounded-md border border-line bg-panel/45 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">Prioridades</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{priorityCount}</p>
            <p className="mt-1 text-xs text-ink/50">{priorityCount > 0 ? "para revisar primero" : "sin prioridades urgentes"}</p>
          </article>
          <article className="rounded-md border border-line bg-panel/45 p-3.5">
            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">Próximas sesiones</p>
            <p className="mt-2 text-2xl font-semibold text-ink">{upcomingReviewCount}</p>
            <p className="mt-1 text-xs text-ink/50">con contexto a revisar</p>
          </article>
        </div>

        <div className="mt-5 border-t border-line pt-4">
          <div className="flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h3 className="font-semibold text-ink">Prioridades de hoy</h3>
              <p className="mt-1 text-sm text-ink/55">Filtra el centro de control según el tipo de seguimiento.</p>
            </div>
          </div>
        </div>

        <div className="mt-3 flex flex-col gap-3 rounded-md border border-line bg-panel/35 p-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="grid gap-2 sm:grid-cols-2 lg:flex lg:flex-wrap">
            {attentionFilterOrder.map((filter) => (
              <button
                className={`rounded-md border px-3 py-2 text-left text-sm font-semibold transition ${
                  activeFilter === filter ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/65 hover:bg-panel"
                }`}
                key={filter}
                onClick={() => setActiveFilter(filter)}
                type="button"
              >
                {attentionFilterLabels[filter]} <span className="text-xs opacity-70">· {counters[filter]}</span>
              </button>
            ))}
          </div>
          <label className="flex w-fit items-center gap-2 text-sm font-semibold text-ink/60">
            Periodo
            <select
              className="h-10 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
              onChange={(event) => setPeriod(Number(event.target.value) as AttentionPeriod)}
              value={period}
            >
              {attentionPeriodOptions.map((option) => (
                <option key={option} value={option}>{option} días</option>
              ))}
            </select>
          </label>
        </div>
      </section>

      {scheduledAlerts.length ? (
        <section className="rounded-md border border-line bg-white p-3" aria-label="Próximas valoraciones">
          <h3 className="text-sm font-semibold text-ink">Próximas valoraciones</h3>
          <ul className="mt-1 divide-y divide-line">
            {scheduledAlerts.map((item) => (
              <li key={getScheduledAssessmentItemKey(item)}>
                <button className="flex w-full flex-wrap items-center gap-x-2 gap-y-1 px-1 py-2 text-left text-xs text-ink/75 hover:bg-panel/45"
                  onClick={() => onOpenScheduledAssessment(item.clientId, item.assessment.id)} type="button">
                  <ClipboardCheck size={15} aria-hidden="true" className="shrink-0 text-steel" />
                  <strong className="min-w-0 break-words text-ink">{item.clientName}</strong>
                  <span>{scheduledAssessmentTypes[item.assessment.type]}</span>
                  <ScheduledAssessmentDate date={item.assessment.date} />
                  <ScheduledAssessmentBadge status={item.status} />
                </button>
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      {visibleSections.length === 0 && !scheduledAlerts.length ? (
        <section className="rounded-md border border-line bg-white p-6 text-center shadow-soft">
          <h3 className="text-lg font-semibold text-ink">Todo al día.</h3>
          <p className="mt-2 text-sm text-ink/55">No hay pendientes relevantes con los filtros actuales.</p>
        </section>
      ) : (
        visibleSections.map(({ items: sectionItems, section }) => {
          const sectionMeta = attentionSectionLabels[section];
          const clientGroups = groupAttentionItemsByClient(sectionItems, section);
          const sectionCountLabel = section === "pendingSessions" || section === "sessionCompatibility"
            ? sectionItems.length === 1 ? "sesión" : "sesiones"
            : section === "unreviewedVideos" ? sectionItems.length === 1 ? "vídeo" : "vídeos"
            : sectionItems.length === 1 ? "incidencia" : "incidencias";

          return (
            <section className="coach-surface rounded-md p-3 sm:p-4" key={section}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h3 className="font-semibold text-ink">{sectionMeta.title}</h3>
                  <p className="mt-0.5 text-xs text-ink/55">{sectionMeta.description}</p>
                </div>
                <span className="w-fit rounded-md border border-line bg-panel/60 px-3 py-1 text-xs font-semibold text-ink/60">
                  {sectionItems.length} {sectionCountLabel} · {clientGroups.length} {clientGroups.length === 1 ? "cliente" : "clientes"}
                </span>
              </div>
              <div className="mt-3 grid gap-1.5">
                {clientGroups.map((group) => {
                  const item = group.mainItem;
                  const compatibilityStyle = item.compatibilityLevel
                    ? getSessionCompatibilityStyle(item.compatibilityLevel)
                    : null;
                  const itemCount = group.items.length;
                  const countLabel = section === "pendingSessions"
                    ? `${itemCount} ${itemCount === 1 ? "sesión pendiente" : "sesiones pendientes"}`
                    : itemCount > 1 ? `${itemCount} incidencias` : item.badge || item.title;
                  const actionLabel = section === "pendingSessions" ? "Revisar sesiones"
                    : item.action === "session" ? "Ver detalle"
                    : item.action === "progress" ? "Ver progreso"
                    : item.action === "assessments" ? "Ver valoración" : "Ver cliente";

                  return (
                  <article className="flex min-w-0 flex-col gap-2 rounded-md border border-line bg-panel/35 px-3 py-2 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between" key={`${section}-${group.clientId}`}>
                    <div className="flex min-w-0 flex-1 items-start gap-2.5">
                      <span aria-hidden="true" className={`mt-1.5 size-2 shrink-0 rounded-full ${item.compatibilityLevel === "priority" || section === "highPriorityTechnique" ? "bg-coral" : section === "discomfort" || section === "negativeFeedback" || section === "lowReadiness" ? "bg-clay" : "bg-steel"}`} />
                      <div className="min-w-0">
                        <h4 className="break-words text-sm font-semibold text-ink">{item.clientName}</h4>
                        <p className="truncate text-xs text-ink/55" title={item.detail || item.title}>{section === "pendingSessions" ? "Revisión de sesiones completadas" : item.title}</p>
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center justify-between gap-2 sm:justify-end">
                      <span className={`w-fit rounded-md px-2 py-0.5 text-xs font-semibold ${compatibilityStyle?.badgeClassName ?? "border border-line bg-white text-ink/65"}`}>{countLabel}</span>
                      <button
                        className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink transition hover:bg-panel"
                        onClick={() => section === "pendingSessions"
                          ? onOpenTrainingSession(item.clientId)
                          : section === "reassessmentDue"
                            ? onOpenClientAssessments(item.clientId, group.items.flatMap((groupItem) => groupItem.assessmentGroupKey ? [groupItem.assessmentGroupKey] : []))
                            : openItem(item)}
                        type="button"
                      >
                        {actionLabel}
                      </button>
                    </div>
                    {item.decisionExplanation ? (
                      <AttentionDecisionContext explanation={item.decisionExplanation} />
                    ) : null}
                  </article>
                  );
                })}
              </div>
            </section>
          );
        })
      )}
    </div>
  );
}

function AttentionDecisionContext({ explanation }: { explanation: DecisionExplanation }) {
  const evidence = explanation.supportingEvidence.slice(0, 3);
  const missingData = explanation.missingData.slice(0, 2);
  if (evidence.length === 0 && missingData.length === 0) return null;

  const confidenceLabel = explanation.confidence === "high" ? "alta" : explanation.confidence === "medium" ? "media" : "baja";

  return (
    <details className="min-w-0 w-full rounded-md border border-line/70 bg-panel/35 px-3 py-2">
      <summary className="cursor-pointer text-xs font-semibold text-ink/65 transition hover:text-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-steel">
        Ver contexto usado
      </summary>
      <div className="mt-2 space-y-2 break-words text-xs text-ink/65">
        {evidence.length > 0 ? (
          <div>
            <p className="font-semibold text-ink">Se basa en</p>
            <ul className="mt-1 space-y-1">
              {evidence.map((item) => (
                <li key={item.label}>
                  {item.label}{item.value ? <span className="font-medium text-ink">: {item.value}</span> : null}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        {missingData.length > 0 ? (
          <div>
            <p className="font-semibold text-ink">Datos incompletos</p>
            <ul className="mt-1 list-disc space-y-1 pl-4">
              {missingData.map((item) => <li key={item.label}>{item.label}</li>)}
            </ul>
          </div>
        ) : null}
        <p className="text-ink/50">Confianza {confidenceLabel} · Lectura orientativa</p>
      </div>
    </details>
  );
}
