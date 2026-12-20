import type { PlanningProgressionId } from "@/lib/planning-progression";
import type { PlanningSessionGoalId, PlanningSessionTypeId } from "@/lib/planning-config";

export const planningWeekdayLabels = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];

type WeeklyTemplateEntry = {
  id?: string;
  dayIndex: number;
  emphasis?: string;
  guidance?: string;
  notes: string;
  sessionGoal?: string;
  sessionGoalId?: string;
  sessionName: string;
  sessionType: string;
  sessionTypeId?: string;
};

export type PlanningSessionGuide = {
  blockName: string;
  progressionStrategyIds?: PlanningProgressionId[];
  sessionName: string;
  sessionType: string;
  sessionGoal: string;
  sessionGoalId?: PlanningSessionGoalId;
  sessionTypeId?: PlanningSessionTypeId;
  emphasis?: string;
  guidance?: string;
  notes?: string;
};

export type PlanningSessionOrigin = {
  blockId: string;
  templateDayIndex: number;
  weekNumber: number;
  templateSessionId?: string;
  weekInBlock?: number;
  guide?: PlanningSessionGuide;
};

const legacyTemplateId = (dayIndex: number, ordinal: number) => `legacy-day-${dayIndex}-${ordinal}`;

export function getWeeklyGuideRows<T extends WeeklyTemplateEntry>(entries: readonly T[] = []) {
  const legacyOrdinals = new Map<number, number>();
  return entries
    .filter((entry) =>
      Number.isInteger(entry.dayIndex) &&
      entry.dayIndex >= 0 &&
      entry.dayIndex < planningWeekdayLabels.length &&
      Boolean(entry.id || entry.sessionName.trim() || entry.sessionType.trim() || entry.sessionTypeId ||
        entry.sessionGoal?.trim() || entry.sessionGoalId || entry.emphasis?.trim() || entry.guidance?.trim() || entry.notes.trim())
    )
    .map((entry) => {
      if (entry.id) return { ...entry, id: entry.id };
      const ordinal = legacyOrdinals.get(entry.dayIndex) ?? 0;
      legacyOrdinals.set(entry.dayIndex, ordinal + 1);
      return { ...entry, id: legacyTemplateId(entry.dayIndex, ordinal) };
    })
    .sort((left, right) => left.dayIndex - right.dayIndex);
}

export function buildPlanningRoadmap<T extends { durationWeeks: number }>(blocks: readonly T[]) {
  let startWeek = 1;
  return blocks.map((block) => {
    const endWeek = startWeek + block.durationWeeks - 1;
    const entry = { ...block, startWeek, endWeek };
    startWeek = endWeek + 1;
    return entry;
  });
}

const dayMs = 86_400_000;

function parseCalendarDay(value?: string) {
  if (!value || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return null;
  const time = Date.parse(`${value}T00:00:00Z`);
  if (!Number.isFinite(time) || new Date(time).toISOString().slice(0, 10) !== value) return null;
  return time;
}

function calendarMonday(time: number) {
  return time - ((new Date(time).getUTCDay() + 6) % 7) * dayMs;
}

export function getPlanningWeekOffset(date: string, startDate: string) {
  const dateTime = parseCalendarDay(date);
  const startTime = parseCalendarDay(startDate);
  if (dateTime === null || startTime === null) return null;
  return (calendarMonday(dateTime) - calendarMonday(startTime)) / (7 * dayMs);
}

export function resolvePlanningWeek(date: string, startDate: string | undefined, recordedWeek: number) {
  if (!startDate) return Number.isInteger(recordedWeek) && recordedWeek > 0 ? recordedWeek : null;
  const dateTime = parseCalendarDay(date);
  const startTime = parseCalendarDay(startDate);
  if (dateTime === null || startTime === null || dateTime < startTime) return null;
  return (getPlanningWeekOffset(date, startDate) ?? 0) + 1;
}

export function getPlanningGuideDate(startDate: string | undefined, weekNumber: number, dayIndex: number) {
  const startTime = parseCalendarDay(startDate);
  if (startTime === null) return "";
  const time = calendarMonday(startTime) + ((weekNumber - 1) * 7 + dayIndex) * dayMs;
  return time < startTime ? "" : new Date(time).toISOString().slice(0, 10);
}

export function findLinkedPlanningSession<T extends { id?: string; planningOrigin?: PlanningSessionOrigin }>(
  sessions: readonly T[],
  slot: PlanningSessionOrigin,
  editingId?: string | null
) {
  return sessions.find(({ id, planningOrigin }) => {
    if ((editingId && id === editingId) || !planningOrigin || planningOrigin.blockId !== slot.blockId) return false;
    const sameWeek = planningOrigin.weekInBlock !== undefined && slot.weekInBlock !== undefined
      ? planningOrigin.weekInBlock === slot.weekInBlock
      : planningOrigin.weekNumber === slot.weekNumber;
    const priorId = planningOrigin.templateSessionId ?? legacyTemplateId(planningOrigin.templateDayIndex, 0);
    const slotId = slot.templateSessionId ?? legacyTemplateId(slot.templateDayIndex, 0);
    return sameWeek && priorId === slotId;
  });
}

type PlanningOccurrence = {
  status?: string | null;
  completed?: boolean;
  actualDurationMinutes?: number | string | null;
  duration?: number | string | null;
  rpe?: number | string | null;
  finalRpe?: number | string | null;
  cardioResult?: { durationMinutes?: number; distanceMeters?: number; perceivedRpe?: number } | null;
  plannedExercises?: readonly unknown[];
};

export function getPlanningOccurrenceStatus(session?: PlanningOccurrence) {
  if (!session) return "Pendiente";
  if (
    session.completed || session.status === "Completada" || session.status === "Realizada" ||
    [session.actualDurationMinutes, session.duration, session.finalRpe, session.rpe,
      session.cardioResult?.durationMinutes, session.cardioResult?.distanceMeters, session.cardioResult?.perceivedRpe
    ].some((value) => Number(value) > 0)
  ) return "Realizada";
  if (session.status === "Planificada" || (session.plannedExercises?.length ?? 0) > 0) return "Planificada";
  return "Pendiente";
}

export function preserveLegacyPlanningOrigins<T extends { planningOrigin?: PlanningSessionOrigin }>(
  sessions: T[],
  previousBlocks: ReadonlyArray<{ id: string; durationWeeks: number }>,
  nextBlocks: ReadonlyArray<{ id: string; durationWeeks: number }>
) {
  const previousRoadmap = buildPlanningRoadmap(previousBlocks);
  const nextRoadmap = buildPlanningRoadmap(nextBlocks);
  if (!previousRoadmap.some((block) =>
    nextRoadmap.find((next) => next.id === block.id)?.startWeek !== block.startWeek
  )) return sessions;

  return sessions.map((session) => {
    const origin = session.planningOrigin;
    if (!origin || origin.weekInBlock !== undefined) return session;
    const previousBlock = previousRoadmap.find((block) => block.id === origin.blockId);
    const nextBlock = nextRoadmap.find((block) => block.id === origin.blockId);
    if (!previousBlock || !nextBlock || previousBlock.startWeek === nextBlock.startWeek ||
        origin.weekNumber < previousBlock.startWeek || origin.weekNumber > previousBlock.endWeek) return session;
    return {
      ...session,
      planningOrigin: { ...origin, weekInBlock: origin.weekNumber - previousBlock.startWeek + 1 }
    };
  });
}

export function preparePlanningGuideSave<
  B extends { id: string; durationWeeks: number },
  P extends { blocks?: B[] },
  S extends { planningOrigin?: PlanningSessionOrigin }
>(planning: P, blocks: B[], sessionRecords: S[]) {
  return {
    planning: { ...planning, blocks },
    sessionRecords: preserveLegacyPlanningOrigins(sessionRecords, planning.blocks ?? [], blocks)
  };
}

export const planningWeekdayInitials = ["L", "M", "X", "J", "V", "S", "D"] as const;

export function getWeeklyGuidance(guide: { guidance?: string; emphasis?: string; notes?: string }) {
  const { emphasis, notes } = getWeeklyGuideText(guide);
  return [emphasis.trim(), notes.trim()].filter(Boolean).join("\n\n");
}

export const planningWizardSteps = ["Contexto", "Mesociclos", "Semana tipo", "Revisión"] as const;

export function getWeeklyGuideDays<T extends WeeklyTemplateEntry>(rows: readonly T[]) {
  return planningWeekdayLabels.map((label, dayIndex) => ({
    label,
    initial: planningWeekdayInitials[dayIndex],
    sessions: rows.filter((row) => row.dayIndex === dayIndex)
  }));
}

export function updateWeeklyGuideSession<T extends WeeklyTemplateEntry>(
  entries: readonly T[] | undefined,
  sessionId: string,
  updates: Partial<T>
) {
  return getWeeklyGuideRows(entries).map((day) => day.id === sessionId ? { ...day, ...updates, id: day.id } : day);
}

export function getWeeklyGuideText(guide: { guidance?: string; emphasis?: string; notes?: string }) {
  // A combined entry replaced the two older fields when it was saved.
  if (guide.guidance !== undefined) return { emphasis: "", notes: guide.guidance };
  return { emphasis: guide.emphasis ?? "", notes: guide.notes ?? "" };
}

export function getPlanningDisplayWeek(block: { startWeek: number; endWeek: number }, currentWeek: number | null) {
  return currentWeek !== null && currentWeek >= block.startWeek && currentWeek <= block.endWeek
    ? currentWeek
    : block.startWeek;
}
