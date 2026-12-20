import type { PlanningSessionOrigin } from "@/lib/planning-session-guide";

export type TargetTrainingSession = {
  clientId?: string;
  choosePlanningGuide?: boolean;
  draftPlanningOrigin?: PlanningSessionOrigin;
  draftPlanningWeek?: number;
  draftSessionSummary?: string;
  draftSessionType?: string;
  sessionDate?: string;
  sessionId?: string;
  sessionIndex?: number;
  viewSessionOnly?: boolean;
};

export type CoachDecisionLogEntry = {
  id: string;
  date: string;
  title: string;
  decision: string;
  reason?: string;
  source?: "weeklyReview" | "compatibility" | "manual";
  context?: {
    type: "weeklyReview" | "compatibility" | "manual";
    weekStart?: string;
    weekEnd?: string;
    sessionDate?: string;
    sessionSummary?: string;
    reviewLevel?: string;
    primaryReason?: string;
    confidence?: string;
  };
};

export type CoachSessionRecordForViews = {
  actualDurationMinutes?: number | string | null;
  athleteQuickFeedback?: "up" | "down" | null;
  athleteQuickFeedbackNote?: string | null;
  cardioResult?: unknown;
  completed?: boolean;
  date: string;
  discomfort?: unknown;
  duration?: number | string | null;
  finalNotes?: string | null;
  finalRpe?: number | string | null;
  notes?: string | null;
  performedExercises?: Array<{
    techniqueVideoNote?: string | null;
    techniqueVideoUrl?: string | null;
  }>;
  reviewStatus?: "pending" | "reviewed";
  rpe?: number | string | null;
  sRPE?: number | string | null;
  srpe?: number | string | null;
  status?: string | null;
  summary: string;
  time?: string | null;
  type: string;
  wellness?: {
    calm?: number;
    energy?: number;
    fatigue?: number;
    motivation?: number;
    recovery?: number;
    sleep?: number;
    sleepQuality?: number;
    soreness?: number;
    stress?: number;
  } | null;
};

export type CoachCalendarEventForViews = {
  clientId?: string;
  clientName?: string;
  date: string;
  id: string;
  notes?: string;
  status: "planned" | "active";
  time?: string;
  title: string;
  type: string;
};

export type CoachClientForViews = {
  calendarEvents?: CoachCalendarEventForViews[];
  id: string;
  injuries?: string | null;
  modality?: string | null;
  name: string;
  nextEvent?: string | null;
  planning: {
    currentBlock: string;
    currentWeek: string;
    eventDate?: string;
    eventName?: string;
    nextSessions?: string[];
  };
  sessionRecords?: CoachSessionRecordForViews[];
  sport?: string | null;
};
