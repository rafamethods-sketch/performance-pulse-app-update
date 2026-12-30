import type { AssessmentCatalogCategoryId } from "./assessment-catalog";

export const scheduledAssessmentTypes = {
  initial: "Inicial",
  reassessment: "Reevaluación",
  followUp: "Seguimiento"
} as const;

export type ScheduledAssessment = {
  id: string;
  type: keyof typeof scheduledAssessmentTypes;
  date: string;
  categoryId?: AssessmentCatalogCategoryId;
  region?: string;
  testIds?: string[];
  mesocycleId?: string;
  notes?: string;
};

export type ScheduledAssessmentResultLink = { scheduledAssessmentId?: string };

type ScheduledAssessmentClient = {
  id: string;
  name: string;
  planning: { scheduledAssessments?: ScheduledAssessment[]; blocks?: Array<{ id: string; name: string }> };
  assessments?: ScheduledAssessmentResultLink[];
  ankleAssessments?: ScheduledAssessmentResultLink[];
  kneeAssessments?: ScheduledAssessmentResultLink[];
  hipAssessments?: ScheduledAssessmentResultLink[];
  lumbarAssessments?: ScheduledAssessmentResultLink[];
  shoulderAssessments?: ScheduledAssessmentResultLink[];
};

export type ScheduledAssessmentItem = {
  clientId: string;
  clientName: string;
  mesocycle?: string;
  assessment: ScheduledAssessment;
  completed: boolean;
};

export type ScheduledAssessmentStatus = "Planificada" | "Próxima" | "Hoy" | "Atrasada" | "Realizada";

export function getLocalAssessmentDate(date: Date = new Date()) {
  return [date.getFullYear(), String(date.getMonth() + 1).padStart(2, "0"), String(date.getDate()).padStart(2, "0")].join("-");
}

function civilDay(date: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return null;
  const parsed = new Date(date + "T00:00:00Z");
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === date
    ? parsed.getTime() / 86_400_000 : null;
}

export function isScheduledAssessmentDate(date: string) {
  return civilDay(date) !== null;
}

export function getScheduledAssessmentStatus(date: string, today: string, completed: boolean): ScheduledAssessmentStatus {
  if (completed) return "Realizada";
  const day = civilDay(date);
  const localToday = civilDay(today);
  if (day === null || localToday === null) return "Planificada";
  const days = day - localToday;
  if (days < 0) return "Atrasada";
  if (days === 0) return "Hoy";
  return days <= 7 ? "Próxima" : "Planificada";
}

export function formatScheduledAssessmentDate(date: string) {
  if (!isScheduledAssessmentDate(date)) return "Sin fecha";
  const [year, month, day] = date.split("-");
  return [day, month, year].join("/");
}

export function getCompletedScheduledAssessmentIds(client: ScheduledAssessmentClient) {
  return new Set([
    ...(client.assessments ?? []), ...(client.ankleAssessments ?? []),
    ...(client.kneeAssessments ?? []), ...(client.hipAssessments ?? []),
    ...(client.lumbarAssessments ?? []), ...(client.shoulderAssessments ?? [])
  ].flatMap((record) => record.scheduledAssessmentId ? [record.scheduledAssessmentId] : []));
}

export function getScheduledAssessmentItemKey(item: ScheduledAssessmentItem) {
  return item.clientId + ":" + item.assessment.id;
}

export function getScheduledAssessmentItems(clients: readonly ScheduledAssessmentClient[]): ScheduledAssessmentItem[] {
  const keys = new Set<string>();
  return clients.flatMap((client) => {
    const completed = getCompletedScheduledAssessmentIds(client);
    return (client.planning.scheduledAssessments ?? []).flatMap((assessment) => {
      const item = {
        clientId: client.id,
        clientName: client.name,
        mesocycle: client.planning.blocks?.find((block) => block.id === assessment.mesocycleId)?.name,
        assessment,
        completed: completed.has(assessment.id)
      };
      const key = getScheduledAssessmentItemKey(item);
      if (keys.has(key) || !isScheduledAssessmentDate(assessment.date)) return [];
      keys.add(key);
      return [item];
    });
  }).sort((a, b) => a.assessment.date.localeCompare(b.assessment.date));
}

export function getScheduledAssessmentsForDates(items: readonly ScheduledAssessmentItem[], dates: ReadonlySet<string>) {
  return items.filter(({ assessment }) => dates.has(assessment.date));
}

export function getScheduledAssessmentAlerts(items: readonly ScheduledAssessmentItem[], today: string) {
  return items.flatMap((item) => {
    const status = getScheduledAssessmentStatus(item.assessment.date, today, item.completed);
    return status === "Planificada" || status === "Realizada" ? [] : [{ ...item, status }];
  });
}

export function saveScheduledAssessmentDraft(items: readonly ScheduledAssessment[], blockIds: ReadonlySet<string>) {
  return items.map((item) => ({
    ...item,
    mesocycleId: item.mesocycleId && blockIds.has(item.mesocycleId) ? item.mesocycleId : undefined,
    region: item.region?.trim() || undefined,
    notes: item.notes?.trim() || undefined,
    testIds: item.testIds?.length ? [...new Set(item.testIds)] : undefined
  }));
}

export function linkScheduledAssessmentResult<T extends object>(
  result: T, scheduledId: string | null, plan: readonly ScheduledAssessment[], hasResult: boolean
): T & ScheduledAssessmentResultLink {
  if (!hasResult || !scheduledId || !plan.some(({ id }) => id === scheduledId)) return result;
  return { ...result, scheduledAssessmentId: scheduledId };
}

export function removeDeletedScheduledAssessmentLinks<T extends ScheduledAssessmentResultLink>(results: T[], deletedIds: ReadonlySet<string>) {
  return results.map((result) =>
    result.scheduledAssessmentId && deletedIds.has(result.scheduledAssessmentId)
      ? { ...result, scheduledAssessmentId: undefined }
      : result
  );
}
