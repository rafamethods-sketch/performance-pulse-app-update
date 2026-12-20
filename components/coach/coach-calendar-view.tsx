"use client";

import { useState, type DragEvent } from "react";
import {
  Activity,
  AlertTriangle,
  Camera,
  ClipboardCheck,
  Dumbbell,
  FileText,
  Flag,
  Gauge,
  Paperclip,
  Repeat2,
  Trash2,
  Ruler,
  Target,
  TrendingUp,
  Zap
} from "lucide-react";
import { ScheduledAssessmentBadge, ScheduledAssessmentDate, getScheduledAssessmentScope } from "./scheduled-assessment-fields";
import { getScheduledAssessmentItemKey, getScheduledAssessmentStatus, getScheduledAssessmentsForDates, scheduledAssessmentTypes, type ScheduledAssessmentItem } from "@/lib/scheduled-assessments";
import type { CoachCalendarEventForViews, CoachClientForViews, CoachSessionRecordForViews, TargetTrainingSession } from "./types";

const primaryCardClass = "mt-6 rounded-md border border-line bg-white p-4 shadow-soft sm:p-5";
const primaryButtonClass = "rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white transition hover:bg-ink/90";
const secondaryButtonClass = "rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70 transition hover:bg-panel/60";
const emptyStateClass = "rounded-md border border-dashed border-line bg-panel/35 p-6 text-center text-sm font-semibold text-ink/55";
const compactChipClass = "flex min-w-0 items-center gap-1.5 rounded-md border px-2 py-1 text-left text-xs font-semibold transition hover:-translate-y-0.5 hover:shadow-soft";

function parseDateValue(value?: string | null) {
  if (!value || value === "sin fecha") return null;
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

function formatDateShort(value?: string | null) {
  const date = parseDateValue(value);
  if (!date) return value ?? "Sin fecha";

  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
}

type WeeklyCalendarSession = {
  block?: string;
  calendarEventId?: string;
  clientId?: string;
  clientName?: string;
  date: Date;
  eventKind?: string;
  itemKind?: "session" | "event" | "assessment";
  scheduledAssessment?: ScheduledAssessmentItem;
  rpeTarget?: string;
  sessionDate?: string;
  sessionIndex?: number;
  sessionNumber?: string;
  status: "Planificada" | "Completada" | "Pendiente" | "Pendiente de revisar";
  summary: string;
  time?: string | null;
  type: string;
  week?: string;
};

type CalendarSessionAction = "duplicate" | "move" | "recurring";
type CalendarDraftKind = "session" | "event";
type CalendarPaletteItem = {
  Icon: typeof Dumbbell;
  className: string;
  draftType: string;
  kind: CalendarDraftKind;
  label: string;
  planSessionType?: "Fuerza" | "Cardio" | "Mixta";
};

type CalendarDraftSelection = {
  className: string;
  clientId?: string;
  clientName?: string;
  date: Date;
  draftType: string;
  kind: CalendarDraftKind;
  label: string;
  planSessionType?: "Fuerza" | "Cardio" | "Mixta";
  time?: string;
};

const defaultCalendarStartHour = 6;
const defaultCalendarEndHour = 22;

const calendarEventActionLabels: Record<string, string> = {
  "Test fuerza": "Añadir test de fuerza",
  "Test resistencia": "Añadir test de resistencia",
  "Test salto": "Añadir test de salto",
  "Competición": "Añadir competición",
  "Lesión": "Registrar lesión",
  "Nota": "Añadir nota",
  "Foto": "Añadir foto",
  "Archivo": "Añadir archivo"
};

function getCalendarHour(value?: string | null) {
  const match = `${value ?? ""}`.match(/^(\d{1,2}):([0-5]\d)/);
  if (!match) return null;
  const hour = Number(match[1]);
  return hour >= 0 && hour <= 23 ? hour : null;
}

const calendarDragDataType = "application/rac-calendar-palette";
const calendarTrashDataType = "application/rac-calendar-trash";

type CalendarTrashPayload =
  | { kind: "draft" }
  | { clientId?: string; eventId?: string; kind: "event"; summary: string }
  | { clientId?: string; kind: "session"; sessionIndex?: number; status: WeeklyCalendarSession["status"]; summary: string };

const configurableEventLabels = new Set(["Test fuerza", "Test resistencia", "Test salto", "Competición", "Lesión", "Nota"]);
const pendingEventLabels = new Set(["Foto", "Archivo"]);

const recurringWeekdayOptions = [
  { label: "Lunes", value: 0 },
  { label: "Martes", value: 1 },
  { label: "Miércoles", value: 2 },
  { label: "Jueves", value: 3 },
  { label: "Viernes", value: 4 },
  { label: "Sábado", value: 5 },
  { label: "Domingo", value: 6 }
];

function addCalendarDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + days);
  return nextDate;
}

function getWeekStartDate(date: Date) {
  const weekStart = new Date(date);
  const day = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - day);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

function getDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function getCalendarWeekdayIndex(date: Date) {
  return (date.getDay() + 6) % 7;
}

function getWeekdayLabel(date: Date) {
  return recurringWeekdayOptions[getCalendarWeekdayIndex(date)]?.label ?? "";
}

function hasDisplayValue(value: unknown) {
  return value !== null && value !== undefined && `${value}`.trim() !== "";
}

function getWeeklySessionStatus(session: CoachSessionRecordForViews): WeeklyCalendarSession["status"] {
  if (hasDisplayValue(session.duration) && hasDisplayValue(session.rpe) && hasDisplayValue(session.notes)) {
    return "Pendiente de revisar";
  }
  if (hasDisplayValue(session.duration) && hasDisplayValue(session.rpe)) return "Completada";
  return "Pendiente";
}

function getCalendarStatusClass(status: WeeklyCalendarSession["status"]) {
  switch (status) {
    case "Completada":
      return "border-moss/25 bg-mint text-moss";
    case "Pendiente de revisar":
      return "border-clay/25 bg-wheat text-clay";
    case "Pendiente":
      return "border-line bg-panel text-ink/60";
    case "Planificada":
    default:
      return "border-steel/25 bg-sky text-steel";
  }
}

function getCalendarStatusDotClass(status: WeeklyCalendarSession["status"]) {
  switch (status) {
    case "Completada":
      return "bg-moss";
    case "Pendiente de revisar":
      return "bg-clay";
    case "Pendiente":
      return "bg-ink/35";
    case "Planificada":
    default:
      return "bg-steel";
  }
}

function getCalendarTypeConfig(session: Pick<WeeklyCalendarSession, "eventKind" | "summary" | "type">) {
  const label = `${session.type} ${session.summary} ${session.eventKind ?? ""}`.toLowerCase();

  if (label.includes("lesi")) {
    return { Icon: AlertTriangle, className: "border-coral/30 bg-coral/10 text-coral", label: "Lesión" };
  }
  if (label.includes("foto")) {
    return { Icon: Camera, className: "border-line bg-panel/60 text-ink/55", label: "Foto" };
  }
  if (label.includes("archivo")) {
    return { Icon: Paperclip, className: "border-line bg-panel/60 text-ink/55", label: "Archivo" };
  }
  if (label.includes("nota")) {
    return { Icon: FileText, className: "border-line bg-panel/60 text-ink/55", label: "Nota" };
  }
  if (label.includes("compet")) {
    return { Icon: Flag, className: "border-clay/25 bg-wheat text-clay", label: "Competición" };
  }
  if (label.includes("antrop")) {
    return { Icon: Ruler, className: "border-violet/40 bg-violet text-ink", label: "Antropometría" };
  }
  if (label.includes("salto") || label.includes("jump")) {
    return { Icon: TrendingUp, className: "border-violet/40 bg-violet/20 text-ink", label: "Test salto" };
  }
  if (label.includes("test") && (label.includes("resistencia") || label.includes("aerob") || label.includes("cardio"))) {
    return { Icon: Activity, className: "border-cyan-300/50 bg-cyan-100 text-cyan-800", label: "Test resistencia" };
  }
  if (label.includes("test")) {
    return { Icon: Gauge, className: "border-amber-300/60 bg-amber-100 text-amber-800", label: "Test fuerza" };
  }
  if (label.includes("concurrent") || label.includes("mixto")) {
    return { Icon: Repeat2, className: "border-orange-300/60 bg-orange-100 text-orange-800", label: "Concurrente" };
  }
  if (label.includes("resistencia") || label.includes("cardio") || label.includes("aerob") || label.includes("umbral")) {
    return { Icon: Zap, className: "border-steel/25 bg-sky text-steel", label: "Resistencia" };
  }
  if (label.includes("fuerza") || label.includes("strength")) {
    return { Icon: Dumbbell, className: "border-indigo-300/50 bg-indigo-100 text-indigo-800", label: "Fuerza" };
  }

  return { Icon: Target, className: "border-line bg-white text-ink/70", label: "Sesión" };
}

function getCalendarSessionDetail(session: WeeklyCalendarSession) {
  return [
    `Deportista: ${session.clientName}`,
    `Fecha: ${formatDateShort(getDateKey(session.date))}`,
    `Hora: ${session.time || "Sin hora"}`,
    `Estado: ${session.status}`,
    `Tipo: ${session.type}`,
    `Sesión: ${session.summary}`,
    `Bloque: ${session.block ?? "Sin asignar"}`,
    `Semana y sesión: ${[session.week, session.sessionNumber].filter(Boolean).join(" - ") || "Sin especificar"}`,
    `RPE objetivo: ${session.rpeTarget ?? "Sin especificar"}`
  ].join("\n");
}

function buildWeeklyCalendarSessions(clients: CoachClientForViews[], weekDates: Date[], scheduledAssessments: readonly ScheduledAssessmentItem[]) {
  const weekDateKeys = new Set(weekDates.map(getDateKey));
  const sessionsFromRecords: WeeklyCalendarSession[] = clients.flatMap((listedClient) =>
    (listedClient.sessionRecords ?? []).flatMap((session, sessionIndex) => {
      const date = parseDateValue(session.date);
      if (!date || !weekDateKeys.has(getDateKey(date))) return [];

      return [{
        block: listedClient.planning.currentBlock,
        clientId: listedClient.id,
        clientName: listedClient.name,
        date,
        itemKind: "session",
        sessionDate: session.date,
        sessionIndex,
        status: getWeeklySessionStatus(session),
        summary: session.summary,
        time: session.time,
        type: session.type,
        week: listedClient.planning.currentWeek
      } satisfies WeeklyCalendarSession];
    })
  );
  const sessionsFromEvents: WeeklyCalendarSession[] = clients.flatMap((listedClient) =>
    (listedClient.calendarEvents ?? []).flatMap((calendarEvent) => {
      const date = parseDateValue(calendarEvent.date);
      if (!date || !weekDateKeys.has(getDateKey(date))) return [];

      return [{
        calendarEventId: calendarEvent.id,
        clientId: calendarEvent.clientId ?? listedClient.id,
        clientName: calendarEvent.clientName ?? listedClient.name,
        date,
        eventKind: calendarEvent.type,
        itemKind: "event",
        status: "Planificada" as const,
        summary: calendarEvent.title,
        time: calendarEvent.time,
        type: calendarEvent.type
      } satisfies WeeklyCalendarSession];
    })
  );
  const sessionsFromPlanning: WeeklyCalendarSession[] = clients.flatMap((listedClient) =>
    (listedClient.planning.nextSessions ?? []).map((sessionName, index) => ({
      block: listedClient.planning.currentBlock,
      clientId: listedClient.id,
      clientName: listedClient.name,
      date: weekDates[index % weekDates.length],
      itemKind: "session" as const,
      rpeTarget: "Sin especificar",
      sessionNumber: `Sesión ${index + 1}`,
      status: "Planificada" as const,
      summary: sessionName,
      type: listedClient.sport ?? listedClient.modality ?? "Sesión",
      week: listedClient.planning.currentWeek
    }))
  );

  const clientIds = new Set(clients.map(({ id }) => id));
  const assessments: WeeklyCalendarSession[] = getScheduledAssessmentsForDates(scheduledAssessments, weekDateKeys).flatMap((item) => {
    const date = parseDateValue(item.assessment.date);
    if (!date || !clientIds.has(item.clientId)) return [];
    return [{
      clientId: item.clientId,
      clientName: item.clientName,
      date,
      itemKind: "assessment",
      scheduledAssessment: item,
      status: item.completed ? "Completada" : "Planificada",
      summary: scheduledAssessmentTypes[item.assessment.type],
      type: "Valoración"
    } satisfies WeeklyCalendarSession];
  });
  return [...sessionsFromRecords, ...sessionsFromEvents, ...sessionsFromPlanning, ...assessments].sort((a, b) => a.date.getTime() - b.date.getTime());
}

function ClientInfoCard({ className = "", label, value }: { className?: string; label: string; value: string }) {
  return (
    <div className={`rounded-md bg-panel/45 px-3 py-2 ${className}`}>
      <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
    </div>
  );
}

type CalendarViewProps = {
  client?: CoachClientForViews | null;
  clients: CoachClientForViews[];
  draftClient?: CoachClientForViews | null;
  onCreateCalendarEvent: (clientId: string, event: Omit<CoachCalendarEventForViews, "id">) => CoachCalendarEventForViews;
  onCreateRecurringSessions: (clientId: string, sessionIndex: number, dates: string[], time?: string) => number;
  onDeleteCalendarEvent: (clientId: string, eventId: string) => { ok: boolean; message: string };
  onDuplicateSession: (clientId: string, sessionIndex: number, newDate: string, newTime?: string) => void;
  onMoveSession: (clientId: string, sessionIndex: number, newDate: string, newTime?: string) => void;
  onMoveCalendarEvent: (clientId: string, eventId: string, newDate: string) => { ok: boolean; message: string };
  onMoveSessionFromCalendar: (clientId: string, sessionIndex: number, newDate: string) => { ok: boolean; message: string };
  onUpdateCalendarEventTime: (clientId: string, eventId: string, time?: string) => { ok: boolean; message: string };
  onDeleteSession: (clientId: string, sessionIndex: number) => { ok: boolean; message: string };
  scheduledAssessments: readonly ScheduledAssessmentItem[];
  assessmentToday: string;
  onOpenScheduledAssessment: (clientId: string, assessmentId: string) => void;
  onEditScheduledAssessment: (clientId: string, assessmentId: string) => void;
  onOpenTrainingDraft: (target: TargetTrainingSession) => void;
  onOpenTrainingSession: (clientId: string, target?: TargetTrainingSession) => void;
};

export function CalendarView({ client, clients, draftClient, onCreateCalendarEvent, onCreateRecurringSessions, onDeleteCalendarEvent, onDeleteSession, onDuplicateSession, onMoveCalendarEvent, onMoveSession, onMoveSessionFromCalendar, onOpenTrainingDraft, onOpenTrainingSession, onUpdateCalendarEventTime, scheduledAssessments, assessmentToday, onOpenScheduledAssessment, onEditScheduledAssessment }: CalendarViewProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const [selectedSession, setSelectedSession] = useState<WeeklyCalendarSession | null>(null);
  const [selectedDraft, setSelectedDraft] = useState<CalendarDraftSelection | null>(null);
  const [draggedOverDateKey, setDraggedOverDateKey] = useState<string | null>(null);
  const [isTrashActive, setIsTrashActive] = useState(false);
  const [trashMessage, setTrashMessage] = useState("");
  const [sessionAction, setSessionAction] = useState<CalendarSessionAction | null>(null);
  const [actionDate, setActionDate] = useState("");
  const [actionTime, setActionTime] = useState("");
  const [recurringEndDate, setRecurringEndDate] = useState("");
  const [recurringMessage, setRecurringMessage] = useState("");
  const [eventTimeMessage, setEventTimeMessage] = useState("");
  const [recurringWeekdays, setRecurringWeekdays] = useState<number[]>([]);
  const [recurringWeeks, setRecurringWeeks] = useState("4");
  const baseWeekStart = getWeekStartDate(new Date());
  const selectedWeekStart = addCalendarDays(baseWeekStart, weekOffset * 7);
  const weekDates = Array.from({ length: 7 }, (_, index) => addCalendarDays(selectedWeekStart, index));
  const weekLabels = ["Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado", "Domingo"];
  const visibleClients = client ? [client] : clients;
  const associatedDraftClient = client ?? draftClient ?? null;
  const weeklySessions = buildWeeklyCalendarSessions(visibleClients, weekDates, scheduledAssessments);
  const selectedAssessment = selectedSession?.scheduledAssessment;
  const liveAssessment = selectedAssessment
    ? scheduledAssessments.find((item) => getScheduledAssessmentItemKey(item) === getScheduledAssessmentItemKey(selectedAssessment))
    : undefined;
  const timedSessionHours = weeklySessions.map((session) => getCalendarHour(session.time)).filter((hour): hour is number => hour !== null);
  const visibleStartHour = Math.min(defaultCalendarStartHour, ...timedSessionHours);
  const visibleEndHour = Math.max(defaultCalendarEndHour, ...timedSessionHours);
  const calendarHours = Array.from({ length: visibleEndHour - visibleStartHour + 1 }, (_, index) => visibleStartHour + index);
  const sessionsByDay = weekDates.map((date) => ({
    date,
    label: weekLabels[(date.getDay() + 6) % 7],
    sessions: weeklySessions.filter((session) => getDateKey(session.date) === getDateKey(date))
  }));
  const sessionsWithoutTimeByDay = sessionsByDay.map((day) => ({
    ...day,
    sessions: day.sessions.filter((session) => getCalendarHour(session.time) === null)
  }));
  const weekEnd = weekDates[6];
  const weekRangeLabel = `Semana del ${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long" }).format(selectedWeekStart)} al ${new Intl.DateTimeFormat("es-ES", { day: "numeric", month: "long" }).format(weekEnd)}`;
  const sessionLegendItems = [
    { Icon: Dumbbell, className: "border-indigo-300/50 bg-indigo-100 text-indigo-800", label: "Fuerza" },
    { Icon: Zap, className: "border-steel/25 bg-sky text-steel", label: "Resistencia" },
    { Icon: Repeat2, className: "border-clay/25 bg-wheat text-clay", label: "Concurrente" }
  ];
  const eventLegendItems = [
    { Icon: Gauge, className: "border-amber-300/60 bg-amber-100 text-amber-800", label: "Test fuerza" },
    { Icon: Activity, className: "border-cyan-300/50 bg-cyan-100 text-cyan-800", label: "Test resistencia" },
    { Icon: TrendingUp, className: "border-violet/40 bg-violet/20 text-ink", label: "Test salto" },
    { Icon: Flag, className: "border-clay/25 bg-wheat text-clay", label: "Competición" },
    { Icon: AlertTriangle, className: "border-coral/25 bg-coral/10 text-coral", label: "Lesión" },
    { Icon: FileText, className: "border-line bg-panel/60 text-ink/55", label: "Nota" },
    { Icon: Camera, className: "border-line bg-panel/60 text-ink/55", label: "Foto" },
    { Icon: Paperclip, className: "border-line bg-panel/60 text-ink/55", label: "Archivo" }
  ];
  const draggableSessionItems: CalendarPaletteItem[] = [
    ...sessionLegendItems.map((item) => ({
      ...item,
      draftType: item.label === "Fuerza" ? "strength" : item.label === "Resistencia" ? "resistance" : "concurrent",
      kind: "session" as const,
      planSessionType: item.label === "Fuerza" ? "Fuerza" as const : item.label === "Resistencia" ? "Cardio" as const : "Mixta" as const
    })),
    { Icon: Activity, className: "border-moss/25 bg-mint text-moss", draftType: "active_recovery", kind: "session", label: "Descanso activo", planSessionType: "Cardio" }
  ];
  const draggableEventItems: CalendarPaletteItem[] = eventLegendItems.map((item) => ({
    ...item,
    draftType: item.label.toLowerCase().replace(/\s+/g, "_"),
    kind: "event" as const
  }));
  const recurringDates = getRecurringDates();

  function openCalendarSession(session: WeeklyCalendarSession) {
    if (!session.clientId || session.itemKind === "event") return;

    if (session.sessionIndex !== undefined || session.sessionDate) {
      onOpenTrainingSession(session.clientId, {
        clientId: session.clientId,
        sessionDate: session.sessionDate ?? getDateKey(session.date),
        sessionIndex: session.sessionIndex
      });
      return;
    }

    onOpenTrainingSession(session.clientId, { clientId: session.clientId });
  }

  function openSessionAction(action: CalendarSessionAction, session: WeeklyCalendarSession) {
    if (!session.clientId) return;

    setSelectedSession(session);
    setSelectedDraft(null);
    setSessionAction(action);
    setActionDate(getDateKey(session.date));
    setActionTime(session.time ?? "");
    setRecurringEndDate("");
    setRecurringMessage("");
    setRecurringWeekdays([getCalendarWeekdayIndex(session.date)]);
    setRecurringWeeks("4");
  }

  function handlePaletteDragStart(event: DragEvent<HTMLElement>, item: CalendarPaletteItem) {
    event.dataTransfer.effectAllowed = "copy";
    event.dataTransfer.setData(calendarDragDataType, JSON.stringify({
      className: item.className,
      draftType: item.draftType,
      kind: item.kind,
      label: item.label,
      planSessionType: item.planSessionType
    }));
  }

  function handleCalendarItemDragStart(event: DragEvent<HTMLElement>, payload: CalendarTrashPayload) {
    event.dataTransfer.effectAllowed = "move";
    event.dataTransfer.setData(calendarTrashDataType, JSON.stringify(payload));
  }

  function handleTrashDragOver(event: DragEvent<HTMLElement>) {
    if (!event.dataTransfer.types.includes(calendarTrashDataType)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = "move";
    setIsTrashActive(true);
  }

  function handleTrashDrop(event: DragEvent<HTMLElement>) {
    const rawItem = event.dataTransfer.getData(calendarTrashDataType);
    if (!rawItem) return;

    event.preventDefault();
    setIsTrashActive(false);

    try {
      const payload = JSON.parse(rawItem) as CalendarTrashPayload;

      if (payload.kind === "draft") {
        setSelectedDraft(null);
        setTrashMessage("Borrador eliminado del calendario.");
        return;
      }

      if (payload.kind === "event") {
        if (!payload.clientId || !payload.eventId) {
          setTrashMessage("Este evento no se puede eliminar desde la papelera.");
          return;
        }

        if (!window.confirm("¿Eliminar este evento del calendario?")) return;
        const result = onDeleteCalendarEvent(payload.clientId, payload.eventId);
        setTrashMessage(result.message);
        if (result.ok) setSelectedSession(null);
        return;
      }

      if (payload.sessionIndex === undefined) {
        setTrashMessage("Esta sesión no se puede eliminar desde la papelera.");
        return;
      }

      if (!payload.clientId) {
        setTrashMessage("Esta sesión no se puede eliminar desde la papelera.");
        return;
      }

      if (payload.status === "Completada" || payload.status === "Pendiente de revisar") {
        setTrashMessage("No se puede eliminar desde papelera una sesión con datos registrados.");
        return;
      }

      if (!window.confirm("¿Seguro que quieres eliminar esta sesión del calendario?")) return;

      const result = onDeleteSession(payload.clientId, payload.sessionIndex);
      setTrashMessage(result.message);
      if (result.ok) setSelectedSession(null);
    } catch {
      setTrashMessage("No se ha podido leer el elemento arrastrado.");
    }
  }
  function handleDayDragOver(event: DragEvent<HTMLElement>, date: Date) {
    if (!event.dataTransfer.types.includes(calendarDragDataType) && !event.dataTransfer.types.includes(calendarTrashDataType)) return;
    event.preventDefault();
    event.dataTransfer.dropEffect = event.dataTransfer.types.includes(calendarTrashDataType) ? "move" : "copy";
    setDraggedOverDateKey(getDateKey(date));
  }

  function handleDayDrop(event: DragEvent<HTMLElement>, date: Date) {
    const rawItem = event.dataTransfer.getData(calendarDragDataType);
    const rawCalendarItem = event.dataTransfer.getData(calendarTrashDataType);
    if (!rawItem && !rawCalendarItem) return;

    event.preventDefault();
    setDraggedOverDateKey(null);

    try {
      if (rawCalendarItem) {
        const payload = JSON.parse(rawCalendarItem) as CalendarTrashPayload;
        if (payload.kind === "event") {
          if (!payload.clientId || !payload.eventId) return;
          if (!window.confirm("¿Mover este evento al día seleccionado?")) return;
          const result = onMoveCalendarEvent(payload.clientId, payload.eventId, getDateKey(date));
          setTrashMessage(result.message);
          if (result.ok) {
            setSelectedSession(null);
            setSelectedDraft(null);
          }
          return;
        }
        if (payload.kind !== "session" || payload.sessionIndex === undefined || !payload.clientId) return;

        if (payload.status === "Completada" || payload.status === "Pendiente de revisar") {
          setTrashMessage("No se puede mover desde el calendario una sesión con datos registrados.");
          return;
        }

        if (!window.confirm("¿Mover esta sesión al día seleccionado?")) return;
        const result = onMoveSessionFromCalendar(payload.clientId, payload.sessionIndex, getDateKey(date));
        setTrashMessage(result.message);
        if (result.ok) {
          setSelectedSession(null);
          setSelectedDraft(null);
        }
        return;
      }

      const item = JSON.parse(rawItem) as Omit<CalendarDraftSelection, "date">;
      setSelectedSession(null);
      setSelectedDraft({ ...item, clientId: associatedDraftClient?.id, clientName: associatedDraftClient?.name, date });
    } catch {
      setSelectedDraft(null);
    }
  }

  function openDraftPlanning() {
    if (!selectedDraft || selectedDraft.kind !== "session") return;

    onOpenTrainingDraft({
      clientId: selectedDraft.clientId,
      draftSessionSummary: selectedDraft.label,
      draftSessionType: selectedDraft.planSessionType,
      sessionDate: getDateKey(selectedDraft.date)
    });
  }

  function createDraftEvent() {
    if (!selectedDraft || selectedDraft.kind !== "event" || !selectedDraft.clientId) return;
    if (!configurableEventLabels.has(selectedDraft.label)) return;

    const createdEvent = onCreateCalendarEvent(selectedDraft.clientId, {
      clientId: selectedDraft.clientId,
      clientName: selectedDraft.clientName,
      date: getDateKey(selectedDraft.date),
      notes: "",
      status: "planned",
      time: selectedDraft.time || undefined,
      title: selectedDraft.label,
      type: selectedDraft.label
    });

    setEventTimeMessage("");
    setSelectedDraft(null);
    setSelectedSession({
      calendarEventId: createdEvent.id,
      clientId: createdEvent.clientId,
      clientName: createdEvent.clientName,
      date: parseDateValue(createdEvent.date) ?? selectedDraft.date,
      eventKind: createdEvent.type,
      itemKind: "event",
      status: "Planificada",
      summary: createdEvent.title,
      time: createdEvent.time,
      type: createdEvent.type
    });
  }

  function deleteSelectedEvent() {
    if (!selectedSession?.clientId || !selectedSession.calendarEventId) return;
    if (!window.confirm("¿Eliminar este evento del calendario?")) return;

    const result = onDeleteCalendarEvent(selectedSession.clientId, selectedSession.calendarEventId);
    setTrashMessage(result.message);
    if (result.ok) setSelectedSession(null);
  }

  function saveSelectedEventTime() {
    if (!selectedSession?.clientId || !selectedSession.calendarEventId) return;

    const result = onUpdateCalendarEventTime(
      selectedSession.clientId,
      selectedSession.calendarEventId,
      selectedSession.time || undefined
    );
    setEventTimeMessage(result.message);
  }

  function closeSessionAction() {
    setSessionAction(null);
    setActionDate("");
    setActionTime("");
    setRecurringEndDate("");
    setRecurringMessage("");
    setRecurringWeekdays([]);
    setRecurringWeeks("4");
  }

  function getRecurringDates() {
    if (sessionAction !== "recurring") return [];
    const startDate = parseDateValue(actionDate);
    if (!startDate || recurringWeekdays.length === 0) return [];

    const weekCount = Math.max(1, Number.parseInt(recurringWeeks, 10) || 1);
    const explicitEndDate = parseDateValue(recurringEndDate);
    const endDate = explicitEndDate ?? addCalendarDays(startDate, (weekCount * 7) - 1);
    const dates: Date[] = [];
    const cursor = new Date(startDate);
    cursor.setHours(0, 0, 0, 0);
    endDate.setHours(0, 0, 0, 0);

    while (cursor <= endDate) {
      if (recurringWeekdays.includes(getCalendarWeekdayIndex(cursor))) {
        dates.push(new Date(cursor));
      }
      cursor.setDate(cursor.getDate() + 1);
    }

    return dates;
  }

  function toggleRecurringWeekday(weekday: number) {
    setRecurringWeekdays((current) =>
      current.includes(weekday)
        ? current.filter((value) => value !== weekday)
        : [...current, weekday].sort((a, b) => a - b)
    );
    setRecurringMessage("");
  }

  function submitSessionAction() {
    if (!selectedSession || !selectedSession.clientId || selectedSession.sessionIndex === undefined || !actionDate) return;

    if (sessionAction === "duplicate") {
      onDuplicateSession(selectedSession.clientId, selectedSession.sessionIndex, actionDate, actionTime);
      closeSessionAction();
      return;
    }

    if (sessionAction === "recurring") {
      const dates = recurringDates.map(getDateKey);
      if (dates.length === 0) {
        setRecurringMessage("Selecciona al menos un día y un rango válido.");
        return;
      }
      const createdCount = onCreateRecurringSessions(selectedSession.clientId, selectedSession.sessionIndex, dates, actionTime);
      setRecurringMessage(
        createdCount > 0
          ? `Se han creado ${createdCount} sesiones recurrentes.`
          : "No se han creado sesiones recurrentes."
      );
      return;
    }

    if (sessionAction === "move") {
      const isCompleted = selectedSession.status === "Completada" || selectedSession.status === "Pendiente de revisar";
      if (isCompleted && !window.confirm("Esta sesión ya está completada. ¿Seguro que quieres moverla?")) return;
      onMoveSession(selectedSession.clientId, selectedSession.sessionIndex, actionDate, actionTime);
      setSelectedSession({
        ...selectedSession,
        date: parseDateValue(actionDate) ?? selectedSession.date,
        sessionDate: actionDate,
        time: actionTime || undefined
      });
      closeSessionAction();
    }
  }

  function renderCalendarItem(session: WeeklyCalendarSession, key: string) {
    if (session.scheduledAssessment) {
      const item = session.scheduledAssessment;
      const scope = getScheduledAssessmentScope(item.assessment);
      const label = [item.clientName, scheduledAssessmentTypes[item.assessment.type], formatDateShort(item.assessment.date), scope].filter(Boolean).join(" · ");
      return (
        <button aria-label={label} className={`${compactChipClass} w-full border-steel/25 bg-sky text-steel`}
          key={getScheduledAssessmentItemKey(item)} title={label} type="button" onClick={() => {
            setSelectedDraft(null);
            setSessionAction(null);
            setSelectedSession(session);
          }}>
          <ClipboardCheck className="shrink-0" size={14} aria-hidden="true" />
          <span className="min-w-0">
            <span className="block truncate">{item.clientName} · {scheduledAssessmentTypes[item.assessment.type]}</span>
            {scope ? <span className="block truncate text-[10px] font-normal">{scope}</span> : null}
          </span>
        </button>
      );
    }
    const typeConfig = getCalendarTypeConfig(session);
    const Icon = typeConfig.Icon;
    const detail = getCalendarSessionDetail(session);

    return (
      <button
        aria-label={detail}
        className={`${compactChipClass} w-full ${typeConfig.className}`}
        draggable={session.sessionIndex !== undefined || Boolean(session.calendarEventId)}
        key={key}
        onDragStart={(event) => handleCalendarItemDragStart(event, session.itemKind === "event"
          ? { clientId: session.clientId, eventId: session.calendarEventId, kind: "event", summary: session.summary }
          : { clientId: session.clientId, kind: "session", sessionIndex: session.sessionIndex, status: session.status, summary: session.summary })}
        onClick={() => {
          setSelectedDraft(null);
          setSelectedSession(session);
          setEventTimeMessage("");
        }}
        title={detail}
        type="button"
      >
        <Icon className="shrink-0" size={13} />
        <span className={`size-1.5 shrink-0 rounded-full ${getCalendarStatusDotClass(session.status)}`} />
        {session.time ? <span className="shrink-0 text-[10px] opacity-70">{session.time}</span> : null}
        <span className="truncate">{client || session.itemKind === "event" ? session.summary : session.clientName}</span>
      </button>
    );
  }

  return (
    <section className={primaryCardClass}>
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">
            {client ? "Semana del cliente" : "Semana de trabajo"}
          </h2>
          <p className="mt-1 text-sm text-ink/55">
            {client ? "Vista semanal de sesiones del deportista seleccionado." : "Vista semanal de sesiones de todos los deportistas."}
          </p>
          <p className="mt-2 text-sm font-semibold text-moss">{weekRangeLabel}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            className={secondaryButtonClass}
            onClick={() => setWeekOffset((current) => current - 1)}
            type="button"
          >
            Semana anterior
          </button>
          <button
            className={primaryButtonClass}
            onClick={() => setWeekOffset(0)}
            type="button"
          >
            Esta semana
          </button>
          <button
            className={secondaryButtonClass}
            onClick={() => setWeekOffset((current) => current + 1)}
            type="button"
          >
            Semana siguiente
          </button>
        </div>
      </div>

      {client ? (
        <div className="mt-5 grid gap-3 md:grid-cols-3">
          <ClientInfoCard label="Evento objetivo" value={client.nextEvent ?? "Sin especificar"} />
          <ClientInfoCard label="Bloque / mesociclo" value={client.planning.currentBlock} />
          <ClientInfoCard label="Semana" value={client.planning.currentWeek} />
        </div>
      ) : null}

      {weeklySessions.length === 0 ? (
        <div className={`mt-5 ${emptyStateClass}`}>
          No hay sesiones programadas esta semana. Arrastra una etiqueta sobre un día para preparar un borrador.
        </div>
      ) : null}

      <div className="mt-5 rounded-md border border-line bg-panel/35 p-3">
        <div className="grid gap-3 lg:grid-cols-2">
          <CalendarLegendGroup items={draggableSessionItems} onDragStart={handlePaletteDragStart} title="Sesiones" />
          <CalendarLegendGroup items={draggableEventItems} onDragStart={handlePaletteDragStart} title="Eventos" />
        </div>
      </div>

      <div className="mt-6 overflow-x-auto rounded-md border border-line">
        <div className="min-w-[980px]">
          <div className="grid grid-cols-[64px_repeat(7,minmax(126px,1fr))] border-b border-line bg-panel/55">
            <div className="sticky left-0 z-20 border-r border-line bg-panel/95 px-2 py-3 text-[10px] font-semibold uppercase tracking-wide text-ink/45">Hora</div>
            {sessionsByDay.map(({ date, label }) => (
              <div className="border-r border-line px-2 py-2 text-center last:border-r-0" key={getDateKey(date)}>
                <p className="text-xs font-semibold text-ink">{label}</p>
                <p className="mt-0.5 text-sm font-semibold text-moss">{new Intl.DateTimeFormat("es-ES", { day: "2-digit", month: "short" }).format(date)}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-[64px_repeat(7,minmax(126px,1fr))] border-b border-line bg-white">
            <div className="sticky left-0 z-20 border-r border-line bg-white px-2 py-3 text-[10px] font-semibold uppercase text-ink/45">Sin hora</div>
            {sessionsWithoutTimeByDay.map(({ date, sessions }) => {
              const dateKey = getDateKey(date);
              const dayDraft = selectedDraft && getDateKey(selectedDraft.date) === dateKey ? selectedDraft : null;
              return (
                <div
                  className={`min-h-20 border-r border-line p-1.5 transition last:border-r-0 ${draggedOverDateKey === dateKey ? "bg-mint/35 ring-2 ring-inset ring-moss/20" : ""}`}
                  key={dateKey}
                  onDragLeave={() => setDraggedOverDateKey((current) => current === dateKey ? null : current)}
                  onDragOver={(event) => handleDayDragOver(event, date)}
                  onDrop={(event) => handleDayDrop(event, date)}
                >
                  <div className="grid gap-1">
                    {sessions.map((session, index) => renderCalendarItem(session, `unscheduled-${session.calendarEventId ?? session.clientId}-${index}`))}
                    {dayDraft ? (
                      <button className={`${compactChipClass} ${dayDraft.className} border-dashed`} draggable onDragStart={(event) => handleCalendarItemDragStart(event, { kind: "draft" })} onClick={() => { setSelectedSession(null); setSelectedDraft(dayDraft); }} type="button">
                        <span className="size-1.5 shrink-0 rounded-full bg-moss" />
                        <span className="truncate">Borrador · {dayDraft.label}</span>
                      </button>
                    ) : null}
                    {sessions.length === 0 && !dayDraft ? <span className="px-1 py-2 text-[10px] font-medium text-ink/30">Sin elementos</span> : null}
                  </div>
                </div>
              );
            })}
          </div>

          {calendarHours.map((hour) => (
            <div className="grid grid-cols-[64px_repeat(7,minmax(126px,1fr))] border-b border-line/70 last:border-b-0" key={hour}>
              <div className="sticky left-0 z-20 border-r border-line bg-white px-2 py-2 text-right text-[10px] font-semibold text-ink/40">{String(hour).padStart(2, "0")}:00</div>
              {sessionsByDay.map(({ date, sessions }) => {
                const hourSessions = sessions.filter((session) => getCalendarHour(session.time) === hour);
                return (
                  <div className="min-h-16 border-r border-line/70 p-1 last:border-r-0" key={getDateKey(date)}>
                    <div className={`grid gap-1 ${hourSessions.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                      {hourSessions.map((session, index) => renderCalendarItem(session, `${hour}-${session.calendarEventId ?? session.clientId}-${index}`))}
                    </div>
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      <section
        className={`mt-4 rounded-md border border-dashed p-3 transition ${isTrashActive ? "border-coral bg-coral/10" : "border-line bg-panel/35"}`}
        onDragLeave={() => setIsTrashActive(false)}
        onDragOver={handleTrashDragOver}
        onDrop={handleTrashDrop}
      >
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-center gap-2 text-sm font-semibold text-ink/65">
            <Trash2 size={16} />
            <span>Papelera</span>
          </div>
          <p className="text-sm text-ink/55">Arrastra aquí para eliminar borradores o sesiones planificadas sin datos registrados.</p>
        </div>
        {trashMessage ? <p className="mt-2 text-sm font-semibold text-ink/65">{trashMessage}</p> : null}
      </section>

      {selectedDraft ? (
        <section className="mt-5 rounded-md border border-line bg-white p-4 shadow-soft">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-moss">Detalle seleccionado</p>
              <h3 className="mt-1 text-base font-semibold text-ink">{selectedDraft.label}</h3>
              <p className="mt-1 text-sm text-ink/55">{formatDateShort(getDateKey(selectedDraft.date))} · Borrador</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${selectedDraft.className}`}>
                Borrador
              </span>
              {selectedDraft.kind === "session" ? (
                <button className={primaryButtonClass} onClick={openDraftPlanning} type="button">
                  Planificar sesión
                </button>
              ) : pendingEventLabels.has(selectedDraft.label) ? (
                <button className={secondaryButtonClass} disabled type="button">
                  Pendiente de configurar
                </button>
              ) : (
                <button className={primaryButtonClass} disabled={!selectedDraft.clientId} onClick={createDraftEvent} type="button">
                  {calendarEventActionLabels[selectedDraft.label] ?? "Crear evento"}
                </button>
              )}
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            <ClientInfoCard label={selectedDraft.kind === "session" ? "Tipo de sesión" : "Tipo de evento"} value={selectedDraft.label} />
            <ClientInfoCard label="Deportista" value={selectedDraft.clientName ?? "Sin deportista asignado"} />
            <ClientInfoCard label="Fecha" value={formatDateShort(getDateKey(selectedDraft.date))} />
            <ClientInfoCard label="Hora" value={selectedDraft.time || "Sin hora"} />
            <ClientInfoCard label="Estado" value="Borrador" />
          </div>
          {selectedDraft.kind === "event" ? (
            <div className="mt-3 grid max-w-2xl gap-3 sm:grid-cols-2">
              <label className="space-y-2 text-sm font-semibold text-ink/70">
                Deportista
                <select
                  className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                  onChange={(event) => {
                    const selectedClient = clients.find((listedClient) => listedClient.id === event.target.value);
                    setSelectedDraft((current) => current ? { ...current, clientId: selectedClient?.id, clientName: selectedClient?.name } : current);
                  }}
                  value={selectedDraft.clientId ?? ""}
                >
                  <option value="">Seleccionar deportista</option>
                  {clients.map((listedClient) => <option key={listedClient.id} value={listedClient.id}>{listedClient.name}</option>)}
                </select>
              </label>
              <label className="space-y-2 text-sm font-semibold text-ink/70">
                Hora opcional
                <input
                  className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                  onChange={(event) => setSelectedDraft((current) => current ? { ...current, time: event.target.value } : current)}
                  type="time"
                  value={selectedDraft.time ?? ""}
                />
              </label>
            </div>
          ) : null}
          {selectedDraft.kind === "event" && !selectedDraft.clientName ? (
            <p className="mt-3 rounded-md border border-line bg-panel/35 px-3 py-2 text-sm font-semibold text-ink/60">Selecciona un deportista para configurar este evento.</p>
          ) : null}
          {selectedDraft.kind === "event" && pendingEventLabels.has(selectedDraft.label) ? (
            <p className="mt-3 rounded-md border border-line bg-panel/35 px-3 py-2 text-sm font-semibold text-ink/60">Esta acción se configurará más adelante.</p>
          ) : null}
        </section>
      ) : null}

      {liveAssessment ? (
        <section className="mt-5 grid gap-2 rounded-md border border-line bg-white p-3" aria-label="Detalle de valoración programada">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
            <ClipboardCheck size={16} aria-hidden="true" className="text-steel" />
            <strong>{liveAssessment.clientName} · {scheduledAssessmentTypes[liveAssessment.assessment.type]}</strong>
            <ScheduledAssessmentDate date={liveAssessment.assessment.date} />
            <ScheduledAssessmentBadge status={getScheduledAssessmentStatus(liveAssessment.assessment.date, assessmentToday, liveAssessment.completed)} />
          </div>
          {[getScheduledAssessmentScope(liveAssessment.assessment), liveAssessment.mesocycle].filter(Boolean).length ? (
            <p className="text-xs text-ink/70">{[getScheduledAssessmentScope(liveAssessment.assessment), liveAssessment.mesocycle].filter(Boolean).join(" · ")}</p>
          ) : null}
          {liveAssessment.assessment.notes ? <p className="whitespace-pre-wrap text-xs text-ink/65">{liveAssessment.assessment.notes}</p> : null}
          <div className="flex flex-wrap gap-2">
            <button className={primaryButtonClass} onClick={() => onOpenScheduledAssessment(liveAssessment.clientId, liveAssessment.assessment.id)} type="button">Ir a Valoraciones</button>
            <button className={secondaryButtonClass} onClick={() => onEditScheduledAssessment(liveAssessment.clientId, liveAssessment.assessment.id)} type="button">Editar en Planificación</button>
          </div>
        </section>
      ) : null}

      {selectedSession && !selectedSession.scheduledAssessment ? (
        <section className="mt-5 rounded-md border border-line bg-white p-4 shadow-soft">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-moss">Detalle seleccionado</p>
              <h3 className="mt-1 text-base font-semibold text-ink">{selectedSession.summary}</h3>
              <p className="mt-1 text-sm text-ink/55">{selectedSession.clientName ?? "Sin deportista asignado"} - {formatDateShort(getDateKey(selectedSession.date))}</p>
            </div>
            <div className="flex flex-wrap gap-2">
              <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${getCalendarStatusClass(selectedSession.status)}`}>
                {selectedSession.itemKind === "event" ? "Planificado" : selectedSession.status}
              </span>
              {selectedSession.itemKind === "event" ? (
                <button className={secondaryButtonClass} onClick={deleteSelectedEvent} type="button">
                  Eliminar evento
                </button>
              ) : (
                <button className={primaryButtonClass} onClick={() => openCalendarSession(selectedSession)} type="button">
                  Ver sesión
                </button>
              )}
              {selectedSession.itemKind !== "event" && selectedSession.sessionIndex !== undefined ? (
                <>
                  <button className={secondaryButtonClass} onClick={() => openSessionAction("duplicate", selectedSession)} type="button">
                    Duplicar sesión
                  </button>
                  <button className={secondaryButtonClass} onClick={() => openSessionAction("move", selectedSession)} type="button">
                    Mover sesión
                  </button>
                  <button className={secondaryButtonClass} onClick={() => openSessionAction("recurring", selectedSession)} type="button">
                    Crear recurrencia
                  </button>
                </>
              ) : null}
            </div>
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-5">
            {selectedSession.itemKind === "event" ? (
              <>
                <ClientInfoCard label="Tipo de evento" value={selectedSession.type || "Sin especificar"} />
                <ClientInfoCard label="Deportista" value={selectedSession.clientName ?? "Sin deportista asignado"} />
                <ClientInfoCard label="Fecha" value={formatDateShort(getDateKey(selectedSession.date))} />
                <ClientInfoCard label="Hora" value={selectedSession.time || "Sin hora"} />
                <ClientInfoCard label="Estado" value="Planificado" />
              </>
            ) : (
              <>
                <ClientInfoCard label="Tipo" value={selectedSession.type || "Sin especificar"} />
                <ClientInfoCard label="Hora" value={selectedSession.time || "Sin hora"} />
                <ClientInfoCard label="Bloque / mesociclo" value={selectedSession.block ?? "Sin asignar"} />
                <ClientInfoCard label="Semana y sesión" value={[selectedSession.week, selectedSession.sessionNumber].filter(Boolean).join(" - ") || "Sin especificar"} />
                <ClientInfoCard label="RPE objetivo" value={selectedSession.rpeTarget ?? "Sin especificar"} />
              </>
            )}
          </div>
          {selectedSession.itemKind === "event" ? (
            <div className="mt-4 flex max-w-sm flex-col gap-3 sm:flex-row sm:items-end">
              <label className="flex-1 space-y-2 text-sm font-semibold text-ink/70">
                Hora
                <input
                  className="h-10 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                  onChange={(event) => {
                    setSelectedSession((current) => current ? { ...current, time: event.target.value || undefined } : current);
                    setEventTimeMessage("");
                  }}
                  type="time"
                  value={selectedSession.time ?? ""}
                />
              </label>
              <button className={primaryButtonClass} onClick={saveSelectedEventTime} type="button">
                Guardar cambio
              </button>
            </div>
          ) : null}
          {eventTimeMessage ? <p className="mt-2 text-sm font-semibold text-moss">{eventTimeMessage}</p> : null}
        </section>
      ) : null}

      {sessionAction && selectedSession ? (
        <div
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm"
          onClick={closeSessionAction}
          role="dialog"
        >
          <section
            className="w-full max-w-lg rounded-md border border-line bg-white p-5 shadow-soft"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase text-moss">
                  {sessionAction === "duplicate" ? "Duplicar sesión" : sessionAction === "move" ? "Mover sesión" : "Crear recurrencia"}
                </p>
                <h3 className="mt-1 text-lg font-semibold text-ink">{selectedSession.summary}</h3>
                <p className="mt-1 text-sm text-ink/55">{selectedSession.clientName}</p>
              </div>
              <button
                aria-label="Cerrar"
                className="rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink"
                onClick={closeSessionAction}
                type="button"
              >
                Cerrar
              </button>
            </div>
            {sessionAction === "recurring" ? (
              <div className="mt-4 grid gap-4">
                <div className="grid gap-3 sm:grid-cols-2">
                  <ClientInfoCard label="Fecha de inicio" value={formatDateShort(actionDate)} />
                  <ClientInfoCard label="Frecuencia" value="Semanal" />
                </div>
                <label className="space-y-2 text-sm font-semibold text-ink/70">
                  Fecha de inicio
                  <input
                    className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => {
                      setActionDate(event.target.value);
                      setRecurringMessage("");
                    }}
                    type="date"
                    value={actionDate}
                  />
                </label>
                <div>
                  <p className="text-sm font-semibold text-ink/70">Días de la semana</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recurringWeekdayOptions.map((weekday) => (
                      <button
                        aria-pressed={recurringWeekdays.includes(weekday.value)}
                        className={`rounded-md border px-3 py-2 text-sm font-semibold ${
                          recurringWeekdays.includes(weekday.value) ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/70"
                        }`}
                        key={weekday.value}
                        onClick={() => toggleRecurringWeekday(weekday.value)}
                        type="button"
                      >
                        {weekday.label}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="space-y-2 text-sm font-semibold text-ink/70">
                    Número de semanas
                    <input
                      className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                      inputMode="numeric"
                      onChange={(event) => {
                        setRecurringWeeks(event.target.value);
                        setRecurringMessage("");
                      }}
                      type="text"
                      value={recurringWeeks}
                    />
                  </label>
                  <label className="space-y-2 text-sm font-semibold text-ink/70">
                    O fecha final
                    <input
                      className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                      onChange={(event) => {
                        setRecurringEndDate(event.target.value);
                        setRecurringMessage("");
                      }}
                      type="date"
                      value={recurringEndDate}
                    />
                  </label>
                </div>
                {selectedSession.time || actionTime ? (
                  <label className="flex items-center gap-2 text-sm font-semibold text-ink/70">
                    <input
                      checked={Boolean(actionTime)}
                      onChange={(event) => setActionTime(event.target.checked ? selectedSession.time ?? "" : "")}
                      type="checkbox"
                    />
                    Mantener misma hora{selectedSession.time ? ` (${selectedSession.time})` : ""}
                  </label>
                ) : null}
                <div className="coach-subtle-card rounded-md p-3">
                  <p className="text-sm font-semibold text-ink">
                    Se crearán {recurringDates.length} sesiones para {selectedSession.clientName}
                    {recurringDates.length > 0 ? ` entre ${formatDateShort(getDateKey(recurringDates[0]))} y ${formatDateShort(getDateKey(recurringDates[recurringDates.length - 1]))}.` : "."}
                  </p>
                  {recurringDates.length > 0 ? (
                    <div className="mt-3 grid max-h-44 gap-2 overflow-y-auto">
                      {recurringDates.map((date) => (
                        <div className="flex items-center justify-between gap-3 rounded-md border border-line bg-white px-3 py-2 text-sm" key={getDateKey(date)}>
                          <span className="font-semibold text-ink">{formatDateShort(getDateKey(date))}</span>
                          <span className="text-ink/55">{getWeekdayLabel(date)}</span>
                          <span className="truncate text-ink/65">{selectedSession.summary || selectedSession.type}</span>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 text-sm text-ink/50">Selecciona días y rango para ver el resumen.</p>
                  )}
                </div>
              </div>
            ) : (
              <>
                <div className="mt-4 grid gap-3">
                  <ClientInfoCard label="Fecha actual" value={formatDateShort(getDateKey(selectedSession.date))} />
                  <label className="space-y-2 text-sm font-semibold text-ink/70">
                    Nueva fecha
                    <input
                      className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                      onChange={(event) => setActionDate(event.target.value)}
                      type="date"
                      value={actionDate}
                    />
                  </label>
                  {selectedSession.time || actionTime ? (
                    <label className="space-y-2 text-sm font-semibold text-ink/70">
                      Nueva hora
                      <input
                        className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                        onChange={(event) => setActionTime(event.target.value)}
                        type="time"
                        value={actionTime}
                      />
                    </label>
                  ) : null}
                </div>
                {sessionAction === "duplicate" ? (
                  <p className="mt-3 rounded-md border border-line bg-panel/35 px-3 py-2 text-sm text-ink/60">
                    Se duplicará solo la planificación. No se copiarán registros realizados, vídeos enviados ni revisiones.
                  </p>
                ) : null}
              </>
            )}
            {recurringMessage ? (
              <p className="mt-3 rounded-md border border-line bg-panel/35 px-3 py-2 text-sm font-semibold text-ink/65">
                {recurringMessage}
              </p>
            ) : null}
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button className={secondaryButtonClass} onClick={closeSessionAction} type="button">
                Cancelar
              </button>
              <button
                className={primaryButtonClass}
                disabled={!actionDate || (sessionAction === "recurring" && recurringDates.length === 0)}
                onClick={submitSessionAction}
                type="button"
              >
                {sessionAction === "duplicate" ? "Duplicar" : sessionAction === "move" ? "Mover" : "Crear sesiones"}
              </button>
            </div>
          </section>
        </div>
      ) : null}
    </section>
  );
}

function CalendarLegendGroup({
  items,
  onDragStart,
  title
}: {
  items: CalendarPaletteItem[];
  onDragStart: (event: DragEvent<HTMLElement>, item: CalendarPaletteItem) => void;
  title: string;
}) {
  return (
    <div>
      <p className="text-xs font-semibold uppercase text-ink/45">{title}</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {items.map((item) => {
          const { Icon, className, label } = item;

          return (
            <span
              className={`inline-flex cursor-grab items-center gap-1.5 rounded-md border px-2 py-1 text-xs font-semibold active:cursor-grabbing ${className}`}
              draggable
              key={label}
              onDragStart={(event) => onDragStart(event, item)}
              title="Arrastra al calendario"
            >
              <Icon size={13} />
              {label}
            </span>
          );
        })}
      </div>
    </div>
  );
}
