"use client";

import {
  BarChart3,
  BookOpen,
  CalendarDays,
  CircleCheck,
  ClipboardCheck,
  Clock3,
  Dumbbell,
  LogOut,
  Moon,
  Plus,
  Search,
  Send,
  Settings2,
  Sun,
  Target,
  Trash2,
  X,
} from "lucide-react";
import Image from "next/image";
import type { Dispatch, ReactNode, SetStateAction } from "react";
import { useCallback, useMemo, useRef, useState } from "react";
import { useEffect } from "react";
import { MobileNav } from "@/components/mobile-nav";
import { Sidebar } from "@/components/sidebar";
import { AthleteCalendarView } from "@/components/athlete/athlete-calendar-view";
import { AthleteHistoryView } from "@/components/athlete/athlete-history-view";
import { getExecutionMaterialLabel } from "@/lib/session-execution-material";
import { AthleteIntakeQuestionnaire } from "@/components/athlete/athlete-intake-questionnaire";
import { AthletePlanningView } from "@/components/athlete/athlete-planning-view";
import { AthleteProfileView } from "@/components/athlete/athlete-profile-view";
import { AthleteTodayView } from "@/components/athlete/athlete-today-view";
import { AthleteWeeklyLoadView } from "@/components/athlete/athlete-weekly-load-view";
import { CalendarView } from "@/components/coach/coach-calendar-view";
import { ScheduledAssessmentBadge, ScheduledAssessmentDate, ScheduledAssessmentFields, ScheduledAssessmentSummary, getScheduledAssessmentScope } from "@/components/coach/scheduled-assessment-fields";
import {
  getCompletedScheduledAssessmentIds, getLocalAssessmentDate, getScheduledAssessmentItems, getScheduledAssessmentStatus,
  isScheduledAssessmentDate, linkScheduledAssessmentResult, removeDeletedScheduledAssessmentLinks, saveScheduledAssessmentDraft,
  scheduledAssessmentTypes, type ScheduledAssessment, type ScheduledAssessmentResultLink
} from "@/lib/scheduled-assessments";
import { PlanningProgressionChips, PlanningProgressionFields } from "@/components/coach/planning-progression-fields";
import { getPlanningProgressionIds, type PlanningProgressionId } from "@/lib/planning-progression";
import { CoachAttentionCenter } from "@/components/coach/coach-attention-center";
import { CoachAnkleAssessment } from "@/components/coach/coach-ankle-assessment";
import { CoachHipAssessment } from "@/components/coach/coach-hip-assessment";
import { CoachLumbarAssessment } from "@/components/coach/coach-lumbar-assessment";
import { CoachShoulderAssessment } from "@/components/coach/coach-shoulder-assessment";
import { CoachKneeAssessment } from "@/components/coach/coach-knee-assessment";
import { CoachAnalyticsView } from "@/components/coach/coach-analytics-view";
import { ClientDashboardView } from "@/components/coach/client-dashboard-view";
import { CoachMessagesView } from "@/components/coach/coach-messages-view";
import { ExerciseLibraryView } from "@/components/coach/exercise-library-view";
import { CoachResourcesView, type ResourceLink } from "@/components/coach/coach-resources-view";
import { CoachTodayView } from "@/components/coach/coach-today-view";
import { ResistanceMethodsView } from "@/components/coach/resistance-methods-view";
import { RepetitionSpectrum } from "@/components/shared/repetition-spectrum";
import { AthleteSessionPlan } from "@/components/shared/athlete-session-plan";
import { SetMethodFields } from "@/components/coach/set-method-fields";
import { ExerciseGroupMethodSelect } from "@/components/coach/exercise-group-method-select";
import { formatDropSetCount, formatDropSetResult, formatExternalVolume, formatSetTargets, getDropSetCompanionTargets, getExternalVolume, getGeneralSetFieldVisibility, getPrescribedRepsBounds, getPrescribedSetCount, getRecordedSetReps, getSetStructureError, getSetTargets, isCompletedSet, isProgressiveMethod, type SetRecord, type SetStructure } from "@/lib/session-set-methods";
import { AthleteObservation, AthleteSessionObservations } from "@/components/shared/athlete-exercise-options";
import { ExerciseTempoEditor } from "@/components/shared/exercise-tempo-editor";
import { getSessionPlanVsActualProgress, SessionPlanVsActual, type SessionComparisonBlock } from "@/components/shared/session-plan-vs-actual";
import { CardioPrescriptionEditor } from "@/components/coach/cardio-prescription-editor";
import { CardioActivityEditor } from "@/components/coach/cardio-warmup-editor";
import { MixedSessionBlocks } from "@/components/shared/mixed-session-blocks";
import { MixedSessionPlan } from "@/components/shared/mixed-session-plan";
import { CardioPhaseSummary } from "@/components/shared/cardio-warmup-summary";
import {
  buildCardioPlanFromDraft, buildSessionCardioPrescription, canLoadSessionTemplate, changeMethodZone, getCardioEditorSteps, getSessionEditorPanel, getCardioMethodKind, getCardioPrescriptionLines,
  getCardioActivityError, hasSeparateCardioPhases, getMethodTemplate, getMethodWorkZones, getTemplateUpdates, isCardioIntensityValid, restoreCardioDraft, suggestResistanceMethod, isLegacyActivation, isMixedSessionType, type CardioDraft, type MixedBlockOrder
} from "@/lib/cardio-prescription";
import type { CoachDecisionLogEntry, TargetTrainingSession } from "@/components/coach/types";
import {
  buildPlanningRoadmap,
  findLinkedPlanningSession,
  getPlanningGuideDate,
  getWeeklyGuideText,
  getWeeklyGuideDays,
  planningWizardSteps,
  updateWeeklyGuideSession,
  getPlanningOccurrenceStatus,
  getPlanningDisplayWeek,
  getPlanningWeekOffset,
  getWeeklyGuideRows,
  planningWeekdayLabels,
  preparePlanningGuideSave,
  preserveLegacyPlanningOrigins,
  resolvePlanningWeek,
  type PlanningSessionGuide,
  type PlanningSessionOrigin
} from "@/lib/planning-session-guide";
import { ankleStatusLabels, getAnkleDomainStatuses, type AnkleAssessment, type AnkleDomainStatus } from "@/lib/ankle-assessment";
import { getKneeDomainStatuses, kneeStatusLabels, type KneeAssessment, type KneeDomainStatus } from "@/lib/knee-assessment";
import { getHipDomainStatuses, hipStatusLabels, type HipAssessment, type HipDomainStatus } from "@/lib/hip-assessment";
import { canSaveLumbarAssessment, describeLumbarAssessment, hasLumbarAssessmentResult, isLumbarOnlySchedule, updateLumbarPainLocations, type LumbarAssessment } from "@/lib/lumbar-assessment";
import { describeShoulderAssessment, isShoulderOnlySchedule, saveShoulderAssessment, shoulderMethods, type ShoulderAssessment } from "@/lib/shoulder-assessment";
import {
  acwrRanges,
  calculateACWR,
  calculateHooperIndex,
  calculateMonotony,
  calculateSessionLoad,
  calculateStrain,
  calculateWeeklyLoad,
  getMetricStatus,
  monotonyRanges,
  strainRanges
} from "@/lib/client-metrics";
import { getSessionImpact, getSessionImpactStyle } from "@/lib/session-impact";
import {
  assessmentAnalysisRequirements,
  assessmentCatalog,
  getAssessmentCatalogTest,
  getBilateralAssessmentResult,
  getAssessmentCatalogCategory,
  getNormalizedAssessmentMetric,
  type AssessmentCatalogCategoryId,
  type AssessmentMetricValue,
  type AssessmentCatalogTest,
  type LoadVelocityPoint,
  type LoadVelocityProfile
} from "@/lib/assessment-catalog";
import { formatAssessmentAge } from "@/lib/assessment-age";
import { formatAssessmentReassessmentPeriod, getAssessmentReassessmentState } from "@/lib/assessment-reassessment";
import {
  functionalAssessmentRegionLabels,
  getFunctionalAssessmentGroupKey,
  getFunctionalAssessmentHistory,
  getFunctionalAssessmentRegion,
  getFunctionalAssessmentSeries,
  type FunctionalAssessmentHistoryItem,
  type FunctionalAssessmentRecord,
  type FunctionalAssessmentRegion
} from "@/lib/functional-assessment-history";
import { groupSessionsByBlockAndWeek } from "@/lib/session-grouping";
import { formatRepetitionTotal, getPlannedRepetitionTotal, parseClusterRepsInput, type ClusterConfig, type SetMethod } from "@/lib/training-prescription";
import { formatExerciseTempo, isCompleteExerciseTempo, normalizeExerciseTempo, type ExerciseTempo } from "@/lib/exercise-tempo";
import { formatPrescriptionRest, getContextualPrescriptionRules, isContextualPrescriptionComplete, isPrescriptionIntensityInputAllowed } from "@/lib/session-prescription";
import { getContextualExerciseRest, getExerciseGroupRestDefaults, refreshAutomaticGroupRests, type SessionRestSource } from "@/lib/session-rest-defaults";
import {
  balanceAdditionalTaskLabels,
  balanceConfigurationRequiresSupervision,
  balanceDirectionLabels,
  balanceDualTaskLabels,
  balanceMovementOptionLabels,
  balanceMovementPatternLabels,
  balancePositionLabels,
  balanceSurfaceLabels,
  getCompatibleBalanceAxisValues,
  getDefaultBalanceExerciseConfiguration,
  normalizeBalanceExerciseConfiguration,
  sanitizeBalanceExerciseConfiguration,
  type BalanceExerciseConfiguration
} from "@/lib/exercise-balance-configuration";
import {
  cleanupOrphanGroups,
  getExerciseGroupMethodLabel,
  getExerciseGroupPosition,
  getExercisesForGroup,
  getExplicitGroupsForSection,
  getGroupLabel,
  groupExercises,
  isExerciseGroupCardinalityValid,
  ungroupExercises,
  type ExerciseGroup,
  type ExerciseGroupMethod
} from "@/lib/session-exercise-groups";
import {
  getWeeklyCoachReview,
  getWeeklyReviewStyle,
  type WeeklyReviewSession
} from "@/lib/weekly-review";
import {
  getPlanningGoal,
  getPlanningMethodDescription,
  getPlanningMethodLabel,
  getPlanningPhase,
  getContextualStrengthPreset,
  getContextualStrengthRole,
  getDefinedBlockGoal,
  getMissingSessionFields,
  getSessionGoalChoice,
  getSessionPrescriptionKind,
  getSessionTypeId,
  getCoachDraftSessionType,
  getPlanningSessionGoal,
  getPlanningSessionType,
  planningConfig,
  planningGoalGroups,
  planningPhaseOptions,
  planningSessionGoalsByType,
  planningSessionTypeOptions,
  type PlanningGoalId,
  type PlanningEffortScale,
  type PlanningMethod,
  type PlanningPhaseId,
  type PlanningPrescriptionPreset,
  type PlanningSessionGoalId,
  type PlanningSessionTypeId,
  type WeeklyDistribution
} from "@/lib/planning-config";
import {
  bodyRegionLabels,
  bodyRegions,
  exercisePatterns,
  exerciseLibrary,
  getExerciseById,
  getExercisePatternsByBodyRegion,
  getExercisesByPattern,
  patternBodyRegions,
  searchExercises,
  type BodyRegion,
  type ExerciseDefinition,
  type ExercisePattern,
  type ExerciseType,
  type ExerciseVariant,
  type ExerciseVariantDifficulty,
  type ExerciseVariantType
} from "@/lib/exercises";
import {
  formatExerciseElasticResistance,
  getExerciseSelectionAfterMaterialChange,
  getExerciseSelectionAfterTechnicalVariantChange,
  getExerciseSelectionDisplay,
  getExerciseVariantOptions,
  isElasticExerciseMaterial,
  materialsMatch
} from "@/lib/exercise-variant-options";
import {
  hasPlyometricProfile,
  plyometricDemandLabels,
  plyometricDirectionLabels,
  plyometricSupportLabels,
  plyometricTypeLabels
} from "@/lib/plyometric-profile";
import {
  getOlympicNextSteps,
  getOlympicPrerequisites,
  isOlympicExercise,
  olympicCatchLabels,
  olympicFamilyLabels,
  olympicStageLabels,
  olympicStartPositionLabels
} from "@/lib/olympic-progression";
import {
  calculateWeeklyPlyometricVolume,
  filterSessionsInWeek
} from "@/lib/plyometric-volume";
import {
  calculatePlyometricWeeklyTrend,
  formatPlyometricTrend
} from "@/lib/plyometric-trends";
import {
  calculateExternalLoadByPattern,
  calculateSessionExternalLoad,
  calculateSessionMuscleSets,
  calculateWeeklyExternalLoad,
  calculateWeeklyExternalLoadByPattern,
  calculateWeeklyMuscleSets,
  type SessionExerciseInput,
  type TrainingSessionInput
} from "@/lib/session-load";
import {
  getDefaultSessionExerciseExecutionMode,
  getSessionExerciseExecutionMode,
  type SessionExerciseExecutionMode
} from "@/lib/session-execution";
import type { CardioActivitySummary, CardioConnectionStatus } from "@/lib/cardio-activities";
import {
  analyzeCardioDeviation,
  generateCardioFeedbackSuggestion,
  getCardioCompletionLabel,
  type CardioPlan,
  type CardioResult,
  type CardioZone
} from "@/lib/cardio-deviation";
import { calculateSessionDeviation, type SessionDiscomfort } from "@/lib/session-deviation";
import {
  getCompleteResistanceMethods,
  getResistanceMethodById,
  resistanceMethods,
  type ResistanceMethod
} from "@/lib/resistance-methods";
import {
  getSportZoneProfile,
  type ResistanceSport,
  type ResistanceZone
} from "@/lib/resistance-zones";
import {
  estimateMenstrualPhase,
  getCycleTrainingContext,
  getLatestMenstrualEntry,
  getMenstrualSymptomSummary,
  type ClientSex,
  type MenstrualTracking
} from "@/lib/menstrual-cycle";
import {
  buildInitialIntakeQuestionnaire,
  getIntakeAnswerLabel,
  intakeRestrictionLabels,
  intakeSessionDurationLabels,
  intakeSleepLabels,
  intakeStrengthExperienceLabels,
  intakeStressLabels,
  intakeTrainingLocationLabels,
  intakeYesNoLabels,
  isIntakeRequiredAndIncomplete,
  mergeIntakeAnswers,
  type IntakeQuestionnaire
} from "@/lib/intake-questionnaire";
import { supabase } from "@/lib/supabase";
import {
  coachClients,
  decisionDashboard,
  fatigueLegend,
  plannedSession,
  type SheetId,
  type UserRole
} from "@/lib/data";

type ResistanceCardioResult = CardioResult & {
  intensityCompleted?: string;
  intervalsCompleted?: string;
  notes?: string;
  recoveryCompleted?: string;
};

type PlannedResistanceZoneId = ResistanceZone["id"] | "";

type TrainingAvailability = {
  consecutiveDays: boolean;
  daysPerWeek: number;
};
type TrainerClientPanel = "list" | "dashboard" | "details";
type ManagementSection = "clients" | "metrics" | "access";
type ThemePreference = "light" | "dark";

const themeStorageKey = "coach_theme_preference";

export default function ClientsPage() {
  const [role, setRole] = useState<UserRole | null>(null);
  const [activeSheet, setActiveSheet] = useState<SheetId>("attention");
  const [managementSection, setManagementSection] = useState<ManagementSection>("clients");
  const [trainerClientPanel, setTrainerClientPanel] = useState<TrainerClientPanel>("list");
  const [clients, setClients] = useState<CoachClient[]>([]);
  const [selectedClientId, setSelectedClientId] = useState("");
  const [scopedClientId, setScopedClientId] = useState("");
  const [targetTrainingSession, setTargetTrainingSession] = useState<TargetTrainingSession | null>(null);
  const [ankleAssessmentClientId, setAnkleAssessmentClientId] = useState("");
  const [kneeAssessmentClientId, setKneeAssessmentClientId] = useState("");
  const [assessmentFocusRequest, setAssessmentFocusRequest] = useState<AssessmentFocusRequest | null>(null);
  const [scheduledPlanningFocus, setScheduledPlanningFocus] = useState<{ clientId: string; assessmentId: string } | null>(null);
  const [assessmentToday, setAssessmentToday] = useState(getLocalAssessmentDate);
  const scheduledAssessmentItems = useMemo(() => getScheduledAssessmentItems(clients), [clients]);

  useEffect(() => {
    const refresh = () => setAssessmentToday(getLocalAssessmentDate());
    const timer = window.setInterval(refresh, 60_000);
    window.addEventListener("focus", refresh);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [coachDataHydrated, setCoachDataHydrated] = useState(false);
  const [resources, setResources] = useState<ResourceLink[]>([]);
  const [resourcesHydrated, setResourcesHydrated] = useState(false);
  const [sessionTemplates, setSessionTemplates] = useState<SessionTemplate[]>([]);
  const [themeHydrated, setThemeHydrated] = useState(false);
  const [themePreference, setThemePreference] = useState<ThemePreference>("light");
  const [trainingAvailability] = useState<TrainingAvailability>({
    consecutiveDays: true,
    daysPerWeek: 2
  });

  useEffect(() => {
    if (!supabase) return;

    supabase.auth.getSession().then(({ data }) => {
      const email = data.session?.user.email ?? null;
      if (email) {
        setRole("coach");
        setActiveSheet("attention");
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      const email = session?.user.email ?? null;
      if (email) {
        setRole("coach");
        setActiveSheet("attention");
      } else {
        setRole(null);
      }
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    const stored = window.localStorage.getItem("rafa-methods-sidebar-collapsed");
    if (stored) {
      setIsSidebarCollapsed(stored === "true");
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("rafa-methods-sidebar-collapsed", String(isSidebarCollapsed));
  }, [isSidebarCollapsed]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedTheme = window.localStorage.getItem(themeStorageKey);
    const nextTheme = storedTheme === "dark" || storedTheme === "light" ? storedTheme : "light";
    document.documentElement.dataset.theme = nextTheme;
    setThemePreference(nextTheme);
    setThemeHydrated(true);
  }, []);

  useEffect(() => {
    if (!themeHydrated || typeof window === "undefined") return;
    document.documentElement.dataset.theme = themePreference;
    window.localStorage.setItem(themeStorageKey, themePreference);
  }, [themeHydrated, themePreference]);

  useEffect(() => {
    if (typeof window === "undefined") return;

    const storedClients = window.localStorage.getItem("coach_clients_v1");
    if (storedClients) {
      try {
        const parsedClients = JSON.parse(storedClients);
        if (Array.isArray(parsedClients)) {
          setClients(parsedClients);
        }
      } catch {
        setClients([]);
      }
    }

    const storedSessionTemplates = window.localStorage.getItem("coach_session_templates_v1");
    if (storedSessionTemplates) {
      try {
        const parsedSessionTemplates = JSON.parse(storedSessionTemplates);
        if (Array.isArray(parsedSessionTemplates)) {
          setSessionTemplates(parsedSessionTemplates);
        }
      } catch {
        setSessionTemplates([]);
      }
    }

    setCoachDataHydrated(true);
  }, []);

  useEffect(() => {
    if (!coachDataHydrated || typeof window === "undefined") return;
    window.localStorage.setItem("coach_clients_v1", JSON.stringify(clients));
  }, [clients, coachDataHydrated]);

  useEffect(() => {
    if (!coachDataHydrated || typeof window === "undefined") return;
    window.localStorage.setItem("coach_session_templates_v1", JSON.stringify(sessionTemplates));
  }, [sessionTemplates, coachDataHydrated]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const storedResources = window.localStorage.getItem("coach_resources_v1");
    if (storedResources) {
      try {
        const parsedResources = JSON.parse(storedResources);
        if (Array.isArray(parsedResources)) {
          setResources(parsedResources);
        }
      } catch {
        setResources([]);
      }
    }
    setResourcesHydrated(true);
  }, []);

  useEffect(() => {
    if (!resourcesHydrated || typeof window === "undefined") return;
    window.localStorage.setItem("coach_resources_v1", JSON.stringify(resources));
  }, [resources, resourcesHydrated]);

  function activateDemoAthlete() {
    const demoClient = buildDemoClient();

    setClients((currentClients) => [
      demoClient,
      ...currentClients.filter((listedClient) => !isDemoClient(listedClient))
    ]);
    setSelectedClientId(demoClient.id);
    setRole("athlete");
    setActiveSheet("today");
  }

  function handleLogin(nextRole: UserRole) {
    if (nextRole === "athlete") {
      activateDemoAthlete();
      return;
    }

    setRole(nextRole);
    setActiveSheet("attention");
  }

  if (!role) {
    return (
      <div className="theme-shell min-h-screen" data-theme={themePreference}>
        <LoginCover
          onLogin={handleLogin}
          onThemeChange={setThemePreference}
          themePreference={themePreference}
        />
      </div>
    );
  }

  const selectedClient =
    clients.find((client) => client.id === selectedClientId) ?? null;
  const scopedClient =
    clients.find((client) => client.id === scopedClientId) ?? null;
  const athleteClient = selectedClient ?? clients[0] ?? null;
  const athleteNeedsIntake = role === "athlete" && isIntakeRequiredAndIncomplete(athleteClient?.intakeQuestionnaire);

  function handleSheetChange(sheet: SheetId) {
    setAssessmentFocusRequest(null);
    setScheduledPlanningFocus(null);
    setActiveSheet(sheet);
    setScopedClientId("");
    if (sheet === "management") {
      setManagementSection("clients");
      setTrainerClientPanel("list");
    }
    if (sheet === "clients") {
      setTrainerClientPanel("list");
    }
  }

  function returnToManagement() {
    setActiveSheet("management");
    setManagementSection("clients");
    setTrainerClientPanel("list");
    setScopedClientId("");
  }

  async function handleLogout() {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setRole(null);
    setActiveSheet("attention");
    setManagementSection("clients");
    setTrainerClientPanel("list");
    setSelectedClientId("");
    setScopedClientId("");
    setTargetTrainingSession(null);
  }

  function openClientPanel(clientId: string, panel: Exclude<TrainerClientPanel, "list">) {
    setSelectedClientId(clientId);
    setTrainerClientPanel(panel);
    setManagementSection("clients");
    setActiveSheet("management");
  }

  function openClientSheet(clientId: string, sheet: SheetId, assessmentGroupKeys: string[] = [], scheduledAssessmentId?: string) {
    setScheduledPlanningFocus(null);
    setAssessmentFocusRequest(sheet === "assessments" && (assessmentGroupKeys.length > 0 || scheduledAssessmentId)
      ? { clientId, groupKeys: [...new Set(assessmentGroupKeys)], scheduledAssessmentId, nonce: Date.now() }
      : null);
    setScopedClientId(clientId);
    setActiveSheet(sheet);
  }

  function openScheduledAssessment(clientId: string, assessmentId: string) {
    openClientSheet(clientId, "assessments", [], assessmentId);
  }

  function editScheduledAssessment(clientId: string, assessmentId: string) {
    openClientSheet(clientId, "planning");
    setScheduledPlanningFocus({ clientId, assessmentId });
  }

  function openTrainingSession(clientId: string, target?: TargetTrainingSession) {
    setTargetTrainingSession(target ?? null);
    openClientSheet(clientId, "training");
  }

  function openAnkleAssessment(clientId: string) {
    setAnkleAssessmentClientId(clientId);
    openClientSheet(clientId, "assessments");
  }

  function openKneeAssessment(clientId: string) {
    setKneeAssessmentClientId(clientId);
    openClientSheet(clientId, "assessments");
  }

  function openTrainingDraft(target: TargetTrainingSession) {
    setTargetTrainingSession(target);
    setScopedClientId(target.clientId ?? "");
    setActiveSheet("training");
  }

  function getPlannedSessionCopy(session: ClientSessionRecord) {
    const legacyExercises = (session as ClientSessionRecord & { exercises?: ConnectedSessionExercise[] }).exercises ?? [];
    const sourceExercises = (session.plannedExercises?.length ? session.plannedExercises : legacyExercises) ?? [];

    return sourceExercises.map((exercise) => ({
      ...exercise,
      actualRest: undefined,
      athleteNotes: undefined,
      completion: undefined,
      exerciseEffort: undefined,
      exerciseRpe: undefined,
      omittedSetNumbers: undefined,
      performedRpe: undefined,
      planningSlotId: undefined,
      setDetails: undefined,
      techniqueReview: undefined,
      techniqueVideoNote: undefined,
      techniqueVideoUrl: undefined,
      techniqueVideoView: undefined
    }));
  }

  function createPlannedSessionCopy(sourceSession: ClientSessionRecord, date: string, time?: string, idSuffix = `${Date.now()}`): ClientSessionRecord {
    return {
      ...sourceSession,
      actualDurationMinutes: undefined,
      athleteQuickFeedback: null,
      athleteQuickFeedbackNote: undefined,
      cardioResult: undefined,
      completed: false,
      date,
      discomfort: undefined,
      duration: undefined,
      finalNotes: undefined,
      finalRpe: undefined,
      id: `session-${idSuffix}`,
      linkedCardioActivityId: undefined,
      notes: undefined,
      performedExercises: [],
      plannedExercises: getPlannedSessionCopy(sourceSession),
      planningOrigin: undefined,
      reviewedAt: undefined,
      reviewNotes: undefined,
      reviewStatus: undefined,
      rpe: undefined,
      sRPE: undefined,
      srpe: undefined,
      status: "Planificada",
      time: time || sourceSession.time || undefined,
      wellness: undefined,
      wellnessConfirmedAt: undefined
    };
  }

  function duplicateCalendarSession(clientId: string, sessionIndex: number, newDate: string, newTime?: string) {
    setClients((currentClients) =>
      currentClients.map((listedClient) => {
        if (listedClient.id !== clientId) return listedClient;
        const sourceSession = listedClient.sessionRecords?.[sessionIndex];
        if (!sourceSession) return listedClient;
        const duplicatedSession = createPlannedSessionCopy(sourceSession, newDate, newTime);

        return {
          ...listedClient,
          sessionRecords: [duplicatedSession, ...(listedClient.sessionRecords ?? [])]
        };
      })
    );
  }

  function moveCalendarSession(clientId: string, sessionIndex: number, newDate: string, newTime?: string) {
    setClients((currentClients) =>
      currentClients.map((listedClient) =>
        listedClient.id === clientId
          ? {
              ...listedClient,
              sessionRecords: (listedClient.sessionRecords ?? []).map((session, index) =>
                index === sessionIndex
                  ? {
                      ...session,
                      date: newDate,
                      time: newTime || session.time || undefined
                    }
                  : session
              )
            }
          : listedClient
      )
    );
  }

  function moveCalendarSessionFromCalendar(clientId: string, sessionIndex: number, newDate: string) {
    const clientForMove = clients.find((listedClient) => listedClient.id === clientId);
    const session = clientForMove?.sessionRecords?.[sessionIndex];
    if (!clientForMove || !session) return { ok: false, message: "No se ha encontrado la sesión." };

    if (hasCalendarSessionRegisteredData(session)) {
      return { ok: false, message: "No se puede mover desde el calendario una sesión con datos registrados." };
    }

    setClients((currentClients) =>
      currentClients.map((listedClient) =>
        listedClient.id === clientId
          ? {
              ...listedClient,
              sessionRecords: (listedClient.sessionRecords ?? []).map((listedSession, index) =>
                index === sessionIndex
                  ? {
                      ...listedSession,
                      date: newDate
                    }
                  : listedSession
              )
            }
          : listedClient
      )
    );

    return { ok: true, message: "Sesión movida al día seleccionado." };
  }

  function deleteCalendarSession(clientId: string, sessionIndex: number) {
    const clientForDelete = clients.find((listedClient) => listedClient.id === clientId);
    const session = clientForDelete?.sessionRecords?.[sessionIndex];
    if (!clientForDelete || !session) return { ok: false, message: "No se ha encontrado la sesión." };

    if (hasCalendarSessionRegisteredData(session)) {
      return { ok: false, message: "No se puede eliminar desde papelera una sesión con datos registrados." };
    }

    setClients((currentClients) =>
      currentClients.map((listedClient) =>
        listedClient.id === clientId
          ? {
              ...listedClient,
              sessionRecords: (listedClient.sessionRecords ?? []).filter((_, index) => index !== sessionIndex)
            }
          : listedClient
      )
    );

    return { ok: true, message: "Sesión eliminada del calendario." };
  }

  function createCalendarEvent(clientId: string, event: Omit<CoachCalendarEvent, "id">) {
    const createdEvent: CoachCalendarEvent = {
      ...event,
      clientId,
      id: `calendar-event-${Date.now()}`
    };

    setClients((currentClients) =>
      currentClients.map((listedClient) =>
        listedClient.id === clientId
          ? {
              ...listedClient,
              calendarEvents: [createdEvent, ...(listedClient.calendarEvents ?? [])]
            }
          : listedClient
      )
    );

    return createdEvent;
  }

  function deleteCalendarEvent(clientId: string, eventId: string) {
    setClients((currentClients) =>
      currentClients.map((listedClient) =>
        listedClient.id === clientId
          ? {
              ...listedClient,
              calendarEvents: (listedClient.calendarEvents ?? []).filter((event) => event.id !== eventId)
            }
          : listedClient
      )
    );

    return { ok: true, message: "Evento eliminado del calendario." };
  }

  function moveCalendarEvent(clientId: string, eventId: string, newDate: string) {
    setClients((currentClients) =>
      currentClients.map((listedClient) => listedClient.id === clientId
        ? { ...listedClient, calendarEvents: (listedClient.calendarEvents ?? []).map((event) => event.id === eventId ? { ...event, date: newDate } : event) }
        : listedClient)
    );
    return { ok: true, message: "Evento movido en el calendario." };
  }

  function updateCalendarEventTime(clientId: string, eventId: string, time?: string) {
    setClients((currentClients) =>
      currentClients.map((listedClient) => listedClient.id === clientId
        ? {
            ...listedClient,
            calendarEvents: (listedClient.calendarEvents ?? []).map((event) =>
              event.id === eventId ? { ...event, time: time || undefined } : event
            )
          }
        : listedClient)
    );
    return { ok: true, message: time ? "Hora del evento actualizada." : "Evento movido a Sin hora." };
  }

  function createRecurringCalendarSessions(clientId: string, sessionIndex: number, dates: string[], time?: string) {
    const clientForCheck = clients.find((listedClient) => listedClient.id === clientId);
    const sourceSession = clientForCheck?.sessionRecords?.[sessionIndex];
    if (!clientForCheck || !sourceSession || dates.length === 0) return 0;

    const duplicateCount = dates.filter((date) =>
      (clientForCheck.sessionRecords ?? []).some((session) =>
        session.date === date &&
        session.summary === sourceSession.summary &&
        session.type === sourceSession.type
      )
    ).length;

    if (
      duplicateCount > 0 &&
      !window.confirm("Ya existe una sesión parecida en alguna fecha seleccionada. ¿Quieres crearla igualmente?")
    ) {
      return 0;
    }

    const createdSessions = dates.map((date, index) =>
      createPlannedSessionCopy(sourceSession, date, time, `${Date.now()}-${index}`)
    );

    setClients((currentClients) =>
      currentClients.map((listedClient) =>
        listedClient.id === clientId
          ? {
              ...listedClient,
              sessionRecords: [...createdSessions, ...(listedClient.sessionRecords ?? [])]
            }
          : listedClient
      )
    );

    return createdSessions.length;
  }

  const activeClientForTitle =
    scopedClient ??
    (((activeSheet === "clients" || activeSheet === "management") && trainerClientPanel !== "list") ? selectedClient : null);
  const pageTitle = (() => {
    if (activeSheet === "today") return role === "coach" ? "Resumen del día" : "Hoy";
    if (activeSheet === "clients" || activeSheet === "management") {
      if (role === "coach" && trainerClientPanel === "dashboard") return `Resumen - ${selectedClient?.name ?? "cliente"}`;
      if (role === "coach" && trainerClientPanel === "details") return `Información - ${selectedClient?.name ?? "cliente"}`;
      return "Gestión";
    }
    if (activeSheet === "attention") return "Centro de control";
    if (activeSheet === "analytics") return "Métricas";
    if (activeSheet === "training") return role === "coach" && scopedClient ? `Sesiones - ${scopedClient.name}` : role === "coach" ? "Entrenamiento" : "Historial";
    if (activeSheet === "assessments") return role === "coach" && scopedClient ? `Valoraciones - ${scopedClient.name}` : "Valoraciones";
    if (activeSheet === "calendar") return role === "coach" ? "Calendario" : "Semana";
    if (activeSheet === "clientProgress") return role === "coach" && scopedClient ? `Progreso - ${scopedClient.name}` : "Progreso";
    if (activeSheet === "clientWellness") return role === "coach" && scopedClient ? `Bienestar - ${scopedClient.name}` : "Bienestar";
    if (activeSheet === "fatigue") return "Fatiga";
    if (activeSheet === "weeklyLoad") return role === "coach" ? "Métricas" : "Progreso";
    if (activeSheet === "planning") return role === "coach" && scopedClient ? `Planificación - ${scopedClient.name}` : "Planificación";
    if (activeSheet === "athleteProfile") return "Perfil";
    if (activeSheet === "progressions") return "Biblioteca";
    if (activeSheet === "resources") return "Recursos";
    if (activeSheet === "routines") return "Rutinas";
    if (activeSheet === "messages") return role === "coach" ? "Comunicación" : "Mensajes";
    return "Dashboard";
  })();

  return (
    <main className="theme-shell min-h-screen lg:flex" data-theme={themePreference}>
      <Sidebar
        activeSheet={activeSheet}
        collapsed={isSidebarCollapsed}
        onSheetChange={handleSheetChange}
        onToggleCollapsed={() => setIsSidebarCollapsed((current) => !current)}
        role={role}
      />
      <div className="min-w-0 flex-1">
        <MobileNav activeSheet={activeSheet} onSheetChange={handleSheetChange} role={role} />
        <section
          className="mx-auto w-full max-w-7xl px-3 py-4 sm:px-6 sm:py-6 lg:px-8"
        >
          <div className="flex min-w-0 flex-col gap-4 border-b border-line pb-4 sm:pb-5 xl:flex-row xl:items-center xl:justify-between">
            <div>
              <h1 className="text-xl font-semibold text-ink sm:text-2xl">{pageTitle}</h1>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <ThemeSelector
                onThemeChange={setThemePreference}
                themePreference={themePreference}
              />
                <button
                  className="inline-flex h-10 items-center gap-2 rounded-md border border-line bg-white px-3 text-xs font-semibold text-ink/70 shadow-soft transition hover:text-ink"
                  onClick={handleLogout}
                  type="button"
                >
                  <LogOut size={16} />
                  Cerrar sesión
                </button>
            </div>
          </div>

          {role === "coach" && activeClientForTitle ? (
            <ActiveClientBar
              activeSheet={activeSheet}
              client={activeClientForTitle}
              onBack={returnToManagement}
              onOpenClientSheet={openClientSheet}
              onOpenDashboard={(clientId) => openClientPanel(clientId, "dashboard")}
              onOpenDetails={(clientId) => openClientPanel(clientId, "details")}
              trainerClientPanel={trainerClientPanel}
            />
          ) : null}

          {role === "athlete" && athleteClient && athleteNeedsIntake ? (
            <AthleteIntakeQuestionnaire
              client={athleteClient}
              onUpdateClient={(updatedClient) =>
                setClients((currentClients) =>
                  currentClients.map((listedClient) =>
                    listedClient.id === updatedClient.id ? updatedClient : listedClient
                  )
                )
              }
            />
          ) : activeSheet === "today" ? (
            role === "coach" ? (
              <CoachTodayView clients={clients} onOpenTrainingSession={openTrainingSession} />
            ) : getClientAccessInfo(athleteClient).status === "expired" ? (
              <AthleteAccessEndedNotice
                client={athleteClient}
                onShowHistory={() => setActiveSheet("training")}
                onShowPlanning={() => setActiveSheet("planning")}
              />
            ) : (
              <AthleteTodayView
                client={athleteClient}
                onShowCalendar={() => setActiveSheet("calendar")}
                onShowHistory={() => setActiveSheet("training")}
                onShowPlanning={() => setActiveSheet("planning")}
                onShowProfile={() => setActiveSheet("athleteProfile")}
                onShowWeeklyLoad={() => setActiveSheet("weeklyLoad")}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) =>
                    currentClients.map((listedClient) =>
                      listedClient.id === updatedClient.id ? updatedClient : listedClient
                    )
                  )
                }
              />
            )
          ) : activeSheet === "management" ? (
            role === "coach" ? (
              <CoachManagementView
                activeSection={managementSection}
                client={selectedClient}
                clients={clients}
                onBack={returnToManagement}
                onLoadDemoData={() => {
                  setClients((currentClients) => [
                    buildDemoClient(),
                    ...currentClients.filter((listedClient) => !isDemoClient(listedClient))
                  ]);
                }}
                onOpenClientSheet={openClientSheet}
                onOpenDashboard={(clientId) => openClientPanel(clientId, "dashboard")}
                onOpenDetails={(clientId) => openClientPanel(clientId, "details")}
                onOpenTrainingSession={openTrainingSession}
                onRemoveDemoData={() => {
                  setClients((currentClients) => currentClients.filter((listedClient) => !isDemoClient(listedClient)));
                }}
                onSectionChange={setManagementSection}
                panel={trainerClientPanel}
                setClients={setClients}
              />
            ) : getClientAccessInfo(athleteClient).status === "expired" ? (
              <AthleteAccessEndedNotice
                client={athleteClient}
                onShowHistory={() => setActiveSheet("training")}
                onShowPlanning={() => setActiveSheet("planning")}
              />
            ) : (
              <AthleteTodayView
                client={athleteClient}
                onShowCalendar={() => setActiveSheet("calendar")}
                onShowHistory={() => setActiveSheet("training")}
                onShowPlanning={() => setActiveSheet("planning")}
                onShowProfile={() => setActiveSheet("athleteProfile")}
                onShowWeeklyLoad={() => setActiveSheet("weeklyLoad")}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) =>
                    currentClients.map((listedClient) =>
                      listedClient.id === updatedClient.id ? updatedClient : listedClient
                    )
                  )
                }
              />
            )
          ) : activeSheet === "clients" ? (
            role === "coach" ? (
              <CoachClientsView
                client={selectedClient}
                clients={clients}
                onBack={returnToManagement}
                onLoadDemoData={() => {
                  setClients((currentClients) => [
                    buildDemoClient(),
                    ...currentClients.filter((listedClient) => !isDemoClient(listedClient))
                  ]);
                }}
                onOpenClientSheet={openClientSheet}
                onOpenDashboard={(clientId) => openClientPanel(clientId, "dashboard")}
                onOpenDetails={(clientId) => openClientPanel(clientId, "details")}
                onOpenTrainingSession={openTrainingSession}
                onRemoveDemoData={() => {
                  setClients((currentClients) => currentClients.filter((listedClient) => !isDemoClient(listedClient)));
                }}
                panel={trainerClientPanel}
                setClients={setClients}
              />
            ) : getClientAccessInfo(athleteClient).status === "expired" ? (
              <AthleteAccessEndedNotice
                client={athleteClient}
                onShowHistory={() => setActiveSheet("training")}
                onShowPlanning={() => setActiveSheet("planning")}
              />
            ) : (
              <AthleteTodayView
                client={athleteClient}
                onShowCalendar={() => setActiveSheet("calendar")}
                onShowHistory={() => setActiveSheet("training")}
                onShowPlanning={() => setActiveSheet("planning")}
                onShowProfile={() => setActiveSheet("athleteProfile")}
                onShowWeeklyLoad={() => setActiveSheet("weeklyLoad")}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) =>
                    currentClients.map((listedClient) =>
                      listedClient.id === updatedClient.id ? updatedClient : listedClient
                    )
                  )
                }
              />
            )
          ) : activeSheet === "training" ? (
            role === "coach" ? (
              <CoachTrainingPlanner
                client={scopedClient}
                clients={clients}
                onGoClients={() => setActiveSheet("management")}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) =>
                    currentClients.map((listedClient) =>
                      listedClient.id === updatedClient.id ? updatedClient : listedClient
                    )
                  )
                }
                sessionTemplates={sessionTemplates}
                setSessionTemplates={setSessionTemplates}
                targetTrainingSession={targetTrainingSession}
                onConsumeTargetTrainingSession={() => setTargetTrainingSession(null)}
              />
            ) : (
              <AthleteHistoryView client={athleteClient} />
            )
          ) : activeSheet === "attention" ? (
            role === "coach" ? (
              <CoachAttentionCenter
                clients={clients}
                scheduledAssessments={scheduledAssessmentItems}
                assessmentToday={assessmentToday}
                onOpenScheduledAssessment={openScheduledAssessment}
                onOpenAnkleAssessment={openAnkleAssessment}
                onOpenKneeAssessment={openKneeAssessment}
                onOpenClientAssessments={(clientId, groupKeys) => openClientSheet(clientId, "assessments", groupKeys)}
                onOpenClientDetails={(clientId) => openClientPanel(clientId, "details")}
                onOpenClientProgress={(clientId) => openClientSheet(clientId, "clientProgress")}
                onOpenTrainingSession={openTrainingSession}
              />
            ) : <DecisionDashboardView />
          ) : activeSheet === "analytics" ? (
            role === "coach" ? <CoachAnalyticsView clients={clients} /> : <DecisionDashboardView />
          ) : activeSheet === "assessments" ? (
            <AssessmentsView
              client={role === "coach" ? scopedClient : null}
              focusRequest={scopedClient && assessmentFocusRequest?.clientId === scopedClient.id ? assessmentFocusRequest : null}
              onConsumeAnkleRequest={() => setAnkleAssessmentClientId("")}
              onConsumeKneeRequest={() => setKneeAssessmentClientId("")}
              openAnkleOnLoad={Boolean(scopedClient && ankleAssessmentClientId === scopedClient.id)}
              openKneeOnLoad={Boolean(scopedClient && kneeAssessmentClientId === scopedClient.id)}
              onUpdateClient={(updatedClient) =>
                setClients((currentClients) =>
                  currentClients.map((listedClient) =>
                    listedClient.id === updatedClient.id ? updatedClient : listedClient
                  )
                )
              }
            />
          ) : activeSheet === "clientProgress" ? (
            role === "coach" ? (
              <ClientProgressView
                client={scopedClient}
                onOpenAssessments={(clientId, groupKeys) => openClientSheet(clientId, "assessments", groupKeys)}
                onOpenTraining={(clientId) => openClientSheet(clientId, "training")}
                onOpenWellness={(clientId) => openClientSheet(clientId, "clientWellness")}
              />
            ) : <DecisionDashboardView />
          ) : activeSheet === "clientWellness" ? (
            role === "coach" ? (
              <ClientWellnessView
                client={scopedClient}
                onOpenTrainingSession={openTrainingSession}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) =>
                    currentClients.map((listedClient) =>
                      listedClient.id === updatedClient.id ? updatedClient : listedClient
                    )
                  )
                }
              />
            ) : <DecisionDashboardView />
          ) : activeSheet === "calendar" ? (
            role === "coach" ? (
              <CalendarView
                client={null}
                clients={clients}
                draftClient={scopedClient}
                scheduledAssessments={scheduledAssessmentItems}
                assessmentToday={assessmentToday}
                onOpenScheduledAssessment={openScheduledAssessment}
                onEditScheduledAssessment={editScheduledAssessment}
                onCreateCalendarEvent={createCalendarEvent}
                onCreateRecurringSessions={createRecurringCalendarSessions}
                onDeleteCalendarEvent={deleteCalendarEvent}
                onDeleteSession={deleteCalendarSession}
                onDuplicateSession={duplicateCalendarSession}
                onMoveSession={moveCalendarSession}
                onMoveCalendarEvent={moveCalendarEvent}
                onMoveSessionFromCalendar={moveCalendarSessionFromCalendar}
                onOpenTrainingDraft={openTrainingDraft}
                onOpenTrainingSession={openTrainingSession}
                onUpdateCalendarEventTime={updateCalendarEventTime}
              />
            ) : (
              <AthleteCalendarView client={athleteClient} />
            )
          ) : activeSheet === "fatigue" ? (
            <FatigueMapView />
          ) : activeSheet === "weeklyLoad" ? (
            role === "coach" ? <WeeklyLoadView client={scopedClient} /> : <AthleteWeeklyLoadView client={athleteClient} />
          ) : activeSheet === "planning" ? (
            role === "coach" ? (
              <PlanningView
                client={scopedClient}
                assessmentToday={assessmentToday}
                scheduledAssessmentFocus={scheduledPlanningFocus?.clientId === scopedClient?.id ? scheduledPlanningFocus?.assessmentId : undefined}
                onDeleteSession={deleteCalendarSession}
                onDuplicateSession={duplicateCalendarSession}
                onOpenAssessments={(clientId) => openClientSheet(clientId, "assessments")}
                onOpenTrainingDraft={openTrainingDraft}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) => currentClients.map((listedClient) => listedClient.id === updatedClient.id ? updatedClient : listedClient))
                }
              />
            ) : <AthletePlanningView client={athleteClient} />
          ) : activeSheet === "athleteProfile" ? (
            role === "athlete" ? (
              <AthleteProfileView
                client={athleteClient}
                onUpdateClient={(updatedClient) =>
                  setClients((currentClients) =>
                    currentClients.map((listedClient) =>
                      listedClient.id === updatedClient.id ? updatedClient : listedClient
                    )
                  )
                }
              />
            ) : <DecisionDashboardView />
          ) : activeSheet === "progressions" ? (
            role === "coach" ? <ExerciseProgressionsView client={scopedClient} /> : <DecisionDashboardView />
          ) : activeSheet === "resources" ? (
            role === "coach" ? <CoachResourcesView resources={resources} setResources={setResources} /> : <DecisionDashboardView />
          ) : activeSheet === "routines" ? (
            role === "coach" ? <RoutinesView clients={clients} trainingAvailability={trainingAvailability} /> : <DecisionDashboardView />
          ) : activeSheet === "messages" ? (
            <CoachMessagesView
              key={`${role}-${role === "athlete" ? athleteClient?.id ?? "none" : "coach"}`}
              client={role === "athlete" ? athleteClient : scopedClient}
              clients={clients}
              mode={role}
            />
          ) : (
            <DecisionDashboardView />
          )}
        </section>
      </div>
    </main>
  );
}

function ThemeSelector({
  onThemeChange,
  themePreference
}: {
  onThemeChange: (theme: ThemePreference) => void;
  themePreference: ThemePreference;
}) {
  const themeOptions: Array<{ icon: ReactNode; label: string; value: ThemePreference }> = [
    { icon: <Sun size={14} />, label: "Claro", value: "light" },
    { icon: <Moon size={14} />, label: "Oscuro", value: "dark" }
  ];

  return (
    <div className="flex w-fit items-center gap-2 rounded-md border border-line bg-white px-2 py-1.5 text-xs font-semibold text-ink/65 shadow-soft">
      <span className="hidden text-ink/55 sm:inline">Apariencia</span>
      <div aria-label="Apariencia" className="flex rounded-md border border-line bg-panel/60 p-0.5" role="group">
        {themeOptions.map((option) => {
          const isActive = themePreference === option.value;

          return (
            <button
              aria-pressed={isActive}
              className={`flex min-h-8 items-center gap-1.5 rounded px-2.5 text-xs font-semibold transition ${
                isActive
                  ? "bg-ink text-white shadow-soft"
                  : "text-ink/55 hover:bg-white/70 hover:text-ink"
              }`}
              key={option.value}
              onClick={() => onThemeChange(option.value)}
              title={`Modo ${option.label.toLowerCase()}`}
              type="button"
            >
              {option.icon}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function LoginCover({
  onLogin,
  onThemeChange,
  themePreference
}: {
  onLogin: (role: UserRole) => void;
  onThemeChange: (theme: ThemePreference) => void;
  themePreference: ThemePreference;
}) {
  const [authMessage, setAuthMessage] = useState<string | null>(null);

  async function handleGoogleLogin() {
    if (!supabase) {
      setAuthMessage("Configura NEXT_PUBLIC_SUPABASE_URL y NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY en .env.local.");
      return;
    }

    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: typeof window !== "undefined" ? window.location.origin : undefined
      }
    });

    if (error) {
      setAuthMessage(error.message);
    }
  }

  return (
    <main className="relative min-h-[100dvh] bg-white xl:h-[100dvh] xl:overflow-hidden">
      <div className="absolute right-3 top-3 z-30 sm:right-4 sm:top-4">
        <ThemeSelector onThemeChange={onThemeChange} themePreference={themePreference} />
      </div>

      <section className="grid min-h-[100dvh] xl:h-[100dvh] xl:grid-cols-[minmax(0,1.55fr)_minmax(400px,1fr)]">
        <div className="relative flex min-h-[280px] overflow-hidden bg-slate-950 text-white sm:min-h-[320px] md:min-h-[360px] xl:min-h-[100dvh]">
          <Image
            alt="Entrenamiento de fuerza en gimnasio"
            className="object-cover object-[center_38%]"
            fill
            priority
            sizes="(min-width: 1280px) 61vw, 100vw"
            src="/login/rac-login-hero.png"
          />
          <div className="absolute inset-0 bg-gradient-to-br from-slate-950/78 via-slate-950/38 to-blue-950/65" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-transparent to-slate-950/20" />

          <div className="relative z-10 flex w-full flex-col justify-end px-5 py-6 sm:px-10 sm:py-8 lg:px-12 lg:py-10 xl:px-16 xl:pb-24 xl:pt-14">
            <div className="max-w-2xl">
              <p className="text-[clamp(2rem,5vw,4.8rem)] font-black uppercase leading-[0.94] tracking-[-0.04em] drop-shadow-lg">
                Entrenamiento
                <span className="mt-1 block text-[#2589ff]">inteligente.</span>
                <span className="mt-1 block">Resultados reales.</span>
              </p>
            </div>

            <div className="mt-6 grid max-w-xl grid-cols-3 gap-1.5 border-t border-white/20 pt-4 sm:mt-8 sm:gap-5 sm:pt-5 xl:mt-14">
              {[
                { icon: <CalendarDays size={18} strokeWidth={1.8} />, label: "Planifica" },
                { icon: <BarChart3 size={18} strokeWidth={1.8} />, label: "Monitoriza" },
                { icon: <Target size={18} strokeWidth={1.8} />, label: "Progresa" }
              ].map((item) => (
                <div className="flex items-center gap-1.5 text-[9px] font-bold uppercase tracking-[0.08em] text-white/85 sm:gap-2 sm:text-xs sm:tracking-[0.13em]" key={item.label}>
                  <span className="grid size-7 shrink-0 place-items-center rounded-full border border-white/25 bg-white/10 text-[#4da0ff] backdrop-blur-sm sm:size-8">{item.icon}</span>
                  <span>{item.label}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="absolute inset-x-0 bottom-0 z-20 hidden h-12 items-center border-t border-white/10 bg-slate-950/30 px-8 backdrop-blur-sm xl:flex">
            <p className="w-full truncate text-center text-[10px] font-semibold uppercase tracking-[0.28em] text-white/25">
              RAC System · Train with intelligence · Planifica · Monitoriza · Progresa
            </p>
          </div>
        </div>

        <section className="flex items-center justify-center bg-white px-5 py-10 sm:px-10 sm:py-12 lg:px-14 xl:px-10 xl:py-14 2xl:px-14">
          <div className="w-full max-w-md">
            <div className="flex flex-col items-center text-center">
              <Image
                alt="RAC System"
                className="h-auto w-full max-w-[240px] object-contain sm:max-w-[280px] xl:max-w-[300px]"
                height={724}
                priority
                src="/login/rac-system-logo.png"
                width={2172}
              />
              <p className="mt-3 text-xs font-bold uppercase tracking-[0.3em] text-slate-500 sm:text-sm">
                Train with intelligence
              </p>
            </div>

            <button
              className="mt-9 flex h-12 w-full items-center justify-center gap-3 rounded-xl bg-[#1677ff] px-5 text-sm font-bold text-white shadow-[0_10px_24px_rgba(22,119,255,0.22)] transition hover:bg-[#0f65d9] hover:shadow-[0_12px_28px_rgba(22,119,255,0.28)]"
              onClick={handleGoogleLogin}
              type="button"
            >
              <span className="grid size-7 place-items-center rounded-full bg-white text-xs font-black text-[#1677ff]">G</span>
              Continuar con Google
            </button>
            <p className="mt-3 text-center text-xs leading-relaxed text-slate-500">
              Accede con tu cuenta para guardar tu información y mantener tu progreso.
            </p>

            {authMessage && (
              <p className="mt-3 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
                {authMessage}
              </p>
            )}

            <div className="my-6 flex items-center gap-3">
              <span className="h-px flex-1 bg-slate-200" />
              <span className="text-[11px] font-semibold uppercase tracking-[0.12em] text-slate-400">o prueba la app como</span>
              <span className="h-px flex-1 bg-slate-200" />
            </div>

            <div className="grid gap-3">
              <button
                className="group flex min-h-16 w-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-slate-900 shadow-sm transition hover:border-[#1677ff]/45 hover:bg-blue-50/40 hover:shadow-md"
                onClick={() => onLogin("coach")}
                type="button"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-slate-950 text-white transition group-hover:bg-[#1677ff]">
                  <ClipboardCheck size={20} strokeWidth={1.8} />
                </span>
                <span>
                  <span className="block text-sm font-bold">Ver demo entrenador</span>
                  <span className="mt-0.5 block text-xs text-slate-500">Gestiona planificación, clientes y seguimiento.</span>
                </span>
              </button>

              <button
                className="group flex min-h-16 w-full items-center gap-4 rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-slate-900 shadow-sm transition hover:border-[#1677ff]/45 hover:bg-blue-50/40 hover:shadow-md"
                onClick={() => onLogin("athlete")}
                type="button"
              >
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-blue-50 text-[#1677ff] transition group-hover:bg-[#1677ff] group-hover:text-white">
                  <Dumbbell size={20} strokeWidth={1.8} />
                </span>
                <span>
                  <span className="block text-sm font-bold">Ver demo deportista</span>
                  <span className="mt-0.5 block text-xs text-slate-500">Consulta tu entrenamiento y registra tu progreso.</span>
                </span>
              </button>
            </div>
          </div>
        </section>
      </section>
    </main>
  );
}

type BaseCoachClient = (typeof coachClients)[number];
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
type TechniqueAssessmentStatus = "ok" | "watch" | "issue";
type TechniqueAssessmentSide = "left" | "right" | "both" | "not_applicable";
type TechniqueAssessmentSeverity = "low" | "moderate" | "high";
type TechniqueGlobalScore = "good" | "acceptable" | "needs_work" | "high_priority";
type TechniquePlanningDecision =
  | "keep_progression"
  | "repeat_exercise"
  | "regress"
  | "reduce_load"
  | "change_exercise"
  | "mobility_or_control_focus"
  | "";

type TechniqueAssessmentItem = {
  id: string;
  label: string;
  note?: string;
  severity?: TechniqueAssessmentSeverity;
  side?: TechniqueAssessmentSide;
  status: TechniqueAssessmentStatus;
};

type TechniqueReview = {
  checklist?: TechniqueAssessmentItem[];
  coachFeedback?: string;
  compensationTags?: string[];
  globalScore?: TechniqueGlobalScore;
  markedAsReference?: boolean;
  planningDecision?: TechniquePlanningDecision;
  status?: TechniqueReviewStatus;
};

type CoachPrivateNoteCategory = "training" | "injury" | "communication" | "technical" | "admin" | "other";

type CoachPrivateNote = {
  category?: CoachPrivateNoteCategory;
  createdAt: string;
  id: string;
  pinned?: boolean;
  text: string;
  title?: string;
  updatedAt?: string;
};

type ConnectedSessionExercise = SessionExerciseInput & SetStructure & {
  materialSubstituted?: boolean;
  balanceConfiguration?: BalanceExerciseConfiguration | null;
  actualRest?: number | string | null;
  athleteNotes?: string | null;
  bandColor?: string | null;
  bandResistance?: string | null;
  block?: string | null;
  exerciseRpe?: number | string | null;
  exerciseGroupId?: string | null;
  id?: string | null;
  intensityMethod?: StrengthIntensityMethod | null;
  athleteObservation?: string | null;
  observation?: string | null;
  percent1RM?: number | string | null;
  plannedRest?: number | string | null;
  plannedRir?: number | string | null;
  plannedRpe?: number | string | null;
  planningSlotId?: string | null;
  rest?: number | string | null;
  restSource?: SessionRestSource | null;
  rir?: number | string | null;
  section?: string | null;
  sessionBlock?: "activation" | "main" | "complementary" | null;
  selectedEquipment?: string | null;
  selectedVariantId?: string | null;
  selectedVariantName?: string | null;
  setDetails?: Array<SetRecord & { setNumber: number }>;
  setMethod?: SetMethod | null;
  clusterConfig?: ClusterConfig | null;
  tempo?: ExerciseTempo | null;
  targetVelocity?: string | null;
  targetRir?: number | string | null;
  techniqueReview?: TechniqueReview;
  techniqueVideoNote?: string | null;
  techniqueVideoUrl?: string | null;
  techniqueVideoView?: TechniqueVideoView | null;
  videoNote?: string | null;
  videoUrl?: string | null;
  prescriptionBlockId?: string | null;
  prescriptionRole?: PlanningPrescriptionRole | null;
  prescriptionMode?: "standard" | "custom";
  prescriptionSource?: "default" | "custom" | "legacy" | null;
};
type ClientSessionRecord = Partial<BaseCoachClient["sessionRecords"][number]> & {
  mixedBlockOrder?: MixedBlockOrder;
  athleteObservation?: string | null;
  actualDurationMinutes?: number | string | null;
  athleteQuickFeedback?: "up" | "down" | null;
  athleteQuickFeedbackNote?: string | null;
  block?: string | null;
  cardioPlan?: CardioPlan;
  cardioResult?: ResistanceCardioResult;
  completed?: boolean;
  date: string;
  discomfort?: SessionDiscomfort & { reviewedAt?: string };
  enduranceMethod?: EnduranceIntensityMethod;
  exerciseGroups?: ExerciseGroup[];
  finalNotes?: string | null;
  finalRpe?: number | string | null;
  id?: string;
  isDemo?: boolean;
  linkedCardioActivityId?: string;
  performedExercises?: ConnectedSessionExercise[];
  plannedExercises?: ConnectedSessionExercise[];
  planningOrigin?: PlanningSessionOrigin;
  resistanceMethodId?: string;
  resistanceSport?: ResistanceSport;
  reviewedAt?: string;
  reviewNotes?: string;
  reviewStatus?: "pending" | "reviewed";
  sessionNumber?: number | string | null;
  sessionGoalId?: PlanningSessionGoalId;
  sessionTypeId?: PlanningSessionTypeId;
  srpe?: number | string | null;
  sRPE?: number | string | null;
  status?: string | null;
  strengthMethod?: StrengthIntensityMethod;
  summary: string;
  targetResistanceZoneId?: ResistanceZone["id"];
  targetRpe?: number | string | null;
  time?: string | null;
  type: string;
  week?: number | string | null;
  weekLabel?: string | null;
  wellness?: ClientWellness;
  wellnessConfirmedAt?: string;
};

function hasCalendarSessionRegisteredData(session: ClientSessionRecord) {
  const hasTechniqueVideo = (session.performedExercises ?? []).some((exercise) =>
    hasDisplayValue(exercise.techniqueVideoUrl) || hasDisplayValue(exercise.techniqueVideoNote)
  );

  return Boolean(
    session.completed ||
    session.status === "Completada" ||
    session.reviewStatus === "reviewed" ||
    hasDisplayValue(session.actualDurationMinutes) ||
    hasDisplayValue(session.duration) ||
    hasDisplayValue(session.finalRpe) ||
    hasDisplayValue(session.rpe) ||
    hasDisplayValue(session.sRPE) ||
    hasDisplayValue(session.srpe) ||
    hasDisplayValue(session.finalNotes) ||
    hasDisplayValue(session.notes) ||
    Boolean(session.athleteQuickFeedback) ||
    hasDisplayValue(session.athleteQuickFeedbackNote) ||
    Boolean(session.cardioResult) ||
    Boolean(session.discomfort) ||
    (session.performedExercises?.length ?? 0) > 0 ||
    hasTechniqueVideo
  );
}

type CoachCalendarEvent = {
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
type CoachClient = Omit<BaseCoachClient, "assessments" | "sessionRecords"> & {
  accessEndDate?: string;
  accessStartDate?: string;
  assessmentPreferences?: AssessmentPreferences;
  assessments: Array<BaseCoachClient["assessments"][number] & ScheduledAssessmentResultLink & {
    id?: string;
    isDemo?: boolean;
    metrics?: AssessmentMetricValue[];
    loadVelocityProfile?: LoadVelocityProfile;
    protocolId?: string;
  }>;
  ankleAssessments?: Array<AnkleAssessment & ScheduledAssessmentResultLink>;
  hipAssessments?: Array<HipAssessment & ScheduledAssessmentResultLink>;
  lumbarAssessments?: Array<LumbarAssessment & ScheduledAssessmentResultLink>;
  shoulderAssessments?: ShoulderAssessment[];
  kneeAssessments?: Array<KneeAssessment & ScheduledAssessmentResultLink>;
  availableEquipment?: string;
  business?: ClientBusinessData;
  calendarEvents?: CoachCalendarEvent[];
  cardioActivities?: CardioActivitySummary[];
  cardioConnections?: CardioConnectionStatus[];
  coachPrivateNotes?: CoachPrivateNote[];
  decisionLog?: CoachDecisionLogEntry[];
  intakeQuestionnaire?: IntakeQuestionnaire;
  isDemo?: boolean;
  menstrualTracking?: MenstrualTracking;
  onboarding?: ClientOnboarding;
  performanceTests?: {
    entries: PerformanceTestEntry[];
  };
  planning: BaseCoachClient["planning"] & {
    scheduledAssessments?: ScheduledAssessment[];
    blocks?: EditablePlanningBlock[];
    eventDate?: string;
    eventName?: string;
    eventNotes?: string;
    method?: PlanningMethod;
    planName?: string;
    primaryObjective?: string;
    secondaryObjective?: string;
    startDate?: string;
    weeklyFrequency?: number;
    exerciseSlots?: PlanningExerciseSlot[];
  };
  sex?: ClientSex;
  sessionRecords: ClientSessionRecord[];
};
type ClientAssessment = CoachClient["assessments"][number];

type AssessmentImprovementDirection = "higher_is_better" | "lower_is_better" | "neutral";
type AssessmentPreferences = {
  favoriteTests?: string[];
  reassessmentDates?: Record<string, string>;
  reassessmentEndDates?: Record<string, string>;
};

type AssessmentFocusRequest = {
  clientId: string;
  scheduledAssessmentId?: string;
  groupKeys: string[];
  nonce: number;
};

type ClientBusinessStatus = "active" | "paused" | "inactive";
type ClientAcquisitionSource = "instagram" | "referral" | "website" | "gym" | "event" | "friend" | "other" | "";

type ClientBusinessData = {
  acquisitionSource?: ClientAcquisitionSource;
  acquisitionSourceDetail?: string;
  exitReason?: string;
  joinedAt?: string;
  status?: ClientBusinessStatus;
  statusChangedAt?: string;
};

const coachPrivateNoteCategoryLabels: Record<CoachPrivateNoteCategory, string> = {
  admin: "Gestión",
  communication: "Comunicación",
  injury: "Molestias / lesión",
  other: "Otro",
  technical: "Técnica",
  training: "Entrenamiento"
};

const coachPrivateNoteCategoryOptions: Array<{ label: string; value: CoachPrivateNoteCategory }> = [
  { label: "Entrenamiento", value: "training" },
  { label: "Molestias / lesión", value: "injury" },
  { label: "Comunicación", value: "communication" },
  { label: "Técnica", value: "technical" },
  { label: "Gestión", value: "admin" },
  { label: "Otro", value: "other" }
];

type PerformanceTestCategory =
  | "strength"
  | "endurance"
  | "cycling"
  | "running"
  | "swimming"
  | "jump"
  | "mobility"
  | "body_composition"
  | "other";

type PerformanceTestEntry = {
  category: PerformanceTestCategory;
  date: string;
  id: string;
  notes?: string;
  testName: string;
  unit?: string;
  value: string;
};

type ClientOnboarding = {
  baselineTests?: {
    bodyComposition?: string;
    enduranceTests?: string;
    mobilityTests?: string;
    otherTests?: string;
    strengthTests?: string;
  };
  communication?: {
    feedbackFrequency?: "daily" | "weekly" | "after_session" | "only_when_needed" | "";
    notes?: string;
    preferredContact?: "app" | "whatsapp" | "email" | "in_person" | "";
  };
  completed?: boolean;
  completedAt?: string;
  equipmentAccess?: {
    availableEquipment?: string[];
    equipmentNotes?: string;
    gymAccess?: boolean;
    homeTraining?: boolean;
  };
  goals?: {
    mainGoal?: string;
    notes?: string;
    priority?: "performance" | "health" | "body_composition" | "return_to_play" | "general_fitness" | "";
    secondaryGoal?: string;
    targetDate?: string;
  };
  limitations?: {
    contraindications?: string;
    injuries?: string;
    medicalNotes?: string;
    movementLimitations?: string;
    painAreas?: string[];
  };
  sportProfile?: {
    competitiveLevel?: "beginner" | "intermediate" | "advanced" | "competitive" | "elite" | "";
    nextCompetitionDate?: string;
    nextCompetitionName?: string;
    primarySport?: string;
    secondarySports?: string[];
    sportCategory?: "strength" | "endurance" | "mixed" | "team" | "combat" | "other" | "";
  };
  trainingAvailability?: {
    daysPerWeek?: number;
    preferredTrainingDays?: string[];
    scheduleNotes?: string;
    sessionDurationMinutes?: number;
  };
};

const clientSexLabels: Record<ClientSex, string> = {
  female: "Mujer",
  male: "Hombre",
  other: "Otro",
  prefer_not_to_say: "Prefiero no decirlo"
};

const businessStatusLabels: Record<ClientBusinessStatus, string> = {
  active: "Activo",
  inactive: "Baja",
  paused: "Pausado"
};

const acquisitionSourceLabels: Record<ClientAcquisitionSource, string> = {
  "": "Sin especificar",
  event: "Evento",
  friend: "Amigo / conocido",
  gym: "Centro / gimnasio",
  instagram: "Instagram / redes sociales",
  other: "Otro",
  referral: "Recomendación",
  website: "Web"
};

const acquisitionSourceOptions: Array<{ label: string; value: ClientAcquisitionSource }> = [
  { label: "Sin especificar", value: "" },
  { label: "Instagram / redes sociales", value: "instagram" },
  { label: "Recomendación", value: "referral" },
  { label: "Web", value: "website" },
  { label: "Centro / gimnasio", value: "gym" },
  { label: "Evento", value: "event" },
  { label: "Amigo / conocido", value: "friend" },
  { label: "Otro", value: "other" }
];

const performanceTestCategoryLabels: Record<PerformanceTestCategory, string> = {
  body_composition: "Composición corporal",
  cycling: "Ciclismo",
  endurance: "Resistencia",
  jump: "Saltos",
  mobility: "Movilidad",
  other: "Otros",
  running: "Carrera",
  strength: "Fuerza",
  swimming: "Natación"
};

const performanceTestSuggestions: Record<PerformanceTestCategory, string[]> = {
  body_composition: ["peso", "perímetro cintura", "perímetro cadera", "pliegues", "porcentaje graso si lo aporta un dispositivo"],
  cycling: ["FTP", "MAP", "Test 20 min", "Potencia 5 min", "Potencia 1 min", "FC reposo", "FC máxima"],
  endurance: ["test personalizado"],
  jump: ["CMJ", "SJ", "Drop jump", "RSI", "Salto horizontal"],
  mobility: ["dorsiflexión tobillo", "flexión hombro", "movilidad cadera", "sit and reach"],
  other: ["test personalizado"],
  running: ["VAM", "Cooper 12 min", "Test 6 min", "1000 m", "3000 m", "5 km", "FC reposo", "FC máxima"],
  strength: ["1RM estimado", "3RM", "5RM", "Peso corporal", "Dominadas máximas", "Push-ups máximas"],
  swimming: ["CSS", "400 m", "200 m", "100 m", "Ritmo /100 m"]
};

const performanceTestCategoryOrder: PerformanceTestCategory[] = [
  "strength",
  "endurance",
  "running",
  "cycling",
  "swimming",
  "jump",
  "mobility",
  "body_composition",
  "other"
];

function getClientSexLabel(sex?: ClientSex) {
  return sex ? clientSexLabels[sex] : "Sin especificar";
}

function getClientBusinessStatus(client: CoachClient): ClientBusinessStatus {
  return client.business?.status ?? "active";
}

function getClientJoinedAt(client: CoachClient) {
  const maybeCreatedAt = (client as CoachClient & { createdAt?: string }).createdAt;
  return client.business?.joinedAt || maybeCreatedAt || client.accessStartDate || "";
}

function getClientAcquisitionSource(client: CoachClient): ClientAcquisitionSource {
  return client.business?.acquisitionSource ?? "";
}

function splitOnboardingList(value?: string | string[]) {
  if (Array.isArray(value)) return value.map((item) => item.trim()).filter(Boolean);
  return (value ?? "")
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

function joinOnboardingList(value?: string[]) {
  return (value ?? []).join(", ");
}

function getOnboardingValue(value?: number | string | string[] | null) {
  if (Array.isArray(value)) return value.length > 0 ? value.join(", ") : "";
  if (value === undefined || value === null) return "";
  return `${value}`.trim();
}

function getOnboardingSummary(client: Pick<CoachClient, "availableEquipment" | "availability" | "injuries" | "modality" | "nextEvent" | "onboarding" | "planning" | "sport">) {
  const onboarding = client.onboarding;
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

function getOnboardingCompletion(client: Pick<CoachClient, "availableEquipment" | "availability" | "injuries" | "modality" | "nextEvent" | "onboarding" | "planning" | "sport">) {
  if (client.onboarding?.completed) return { label: "Completa", isComplete: true };
  const summary = getOnboardingSummary(client);
  const filledCount = Object.values(summary).filter((value) => value && !["Pendiente", "Pendiente de completar.", "Sin evento definido"].includes(value)).length;
  return {
    isComplete: filledCount >= 4,
    label: filledCount >= 4 ? "Completa" : "Pendiente"
  };
}

function formatPerformanceTestValue(entry: PerformanceTestEntry) {
  return [entry.value, entry.unit].filter(Boolean).join(" ");
}

function getSortedPerformanceTests(client?: CoachClient | null) {
  return [...(client?.performanceTests?.entries ?? [])].sort((a, b) => {
    const timeA = new Date(a.date).getTime();
    const timeB = new Date(b.date).getTime();
    return (Number.isFinite(timeB) ? timeB : 0) - (Number.isFinite(timeA) ? timeA : 0);
  });
}

// Retained for client-context surfaces even though the session wizard no longer renders that summary.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function getRecentPerformanceTestReferences(client?: CoachClient | null, sessionType?: CoachSessionType, sport?: ResistanceSport) {
  const entries = getSortedPerformanceTests(client);
  const sportCategories: PerformanceTestCategory[] =
    sport === "running" ? ["running", "endurance"] :
    sport === "cycling" ? ["cycling", "endurance"] :
    sport === "swimming" ? ["swimming", "endurance"] :
    ["endurance", "running", "cycling", "swimming"];
  const preferredCategories: PerformanceTestCategory[] =
    sessionType === "Fuerza" ? ["strength", "jump", "body_composition"] :
    sessionType === "Cardio" ? [...sportCategories, "body_composition"] :
    ["strength", "jump", ...sportCategories, "body_composition"];

  return entries.filter((entry) => preferredCategories.includes(entry.category)).slice(0, 5);
}

function getCoachIntakeStatusLabel(intake?: IntakeQuestionnaire) {
  if (!intake?.required) return "No requerido";
  if (intake.completed !== true) return "Pendiente";
  if (intake.needsCoachReview) return "Actualizado por revisar";
  if (intake.lastReviewedAt) return "Revisado";
  return "Completado";
}

function getCoachIntakeStatusClass(intake?: IntakeQuestionnaire) {
  if (!intake?.required) return "border-line bg-panel/50 text-ink/55";
  if (intake.completed !== true) return "border-amber-200 bg-amber-50 text-amber-800";
  if (intake.needsCoachReview) return "border-blue-200 bg-blue-50 text-blue-800";
  if (intake.lastReviewedAt) return "border-moss/30 bg-mint text-moss";
  return "border-line bg-panel/60 text-ink/70";
}

function compactIntakeValue(value?: string | null) {
  return value && value.trim() ? value.trim() : "";
}

function addIntakeItem(items: Array<[string, string]>, label: string, value?: string | null) {
  const cleanValue = compactIntakeValue(value);
  if (cleanValue) items.push([label, cleanValue]);
}

function getCoachIntakeReview(client: CoachClient) {
  const answers = mergeIntakeAnswers(client.intakeQuestionnaire?.answers);
  const contextItems: Array<[string, string]> = [];
  const logisticsItems: Array<[string, string]> = [];
  const healthItems: Array<[string, string]> = [];
  const preferenceItems: Array<[string, string]> = [];
  const impactItems: string[] = [];

  addIntakeItem(contextItems, "Deporte / modalidad", answers.currentSportDetails || client.modality || client.sport);
  addIntakeItem(contextItems, "Objetivo principal", answers.mainGoal || client.planning.primaryGoal);
  addIntakeItem(contextItems, "Objetivo a 3 meses", answers.threeMonthGoal);
  addIntakeItem(contextItems, "Próxima competición / test", answers.targetDateOrEvent || client.planning.eventName || client.nextEvent);
  addIntakeItem(contextItems, "Experiencia previa", answers.previousTraining || (answers.strengthTrainingExperience ? intakeStrengthExperienceLabels[answers.strengthTrainingExperience] : ""));

  addIntakeItem(logisticsItems, "Disponibilidad semanal", answers.availableDaysPerWeek ? `${answers.availableDaysPerWeek} días/semana` : "");
  addIntakeItem(logisticsItems, "Tiempo por sesión", answers.sessionDuration ? intakeSessionDurationLabels[answers.sessionDuration] : "");
  addIntakeItem(logisticsItems, "Lugar de entrenamiento", answers.trainingLocation ? intakeTrainingLocationLabels[answers.trainingLocation] : "");
  addIntakeItem(logisticsItems, "Material disponible", answers.availableEquipment || client.availableEquipment);

  if (answers.diagnosedCondition === "yes") addIntakeItem(healthItems, "Condición declarada", answers.diagnosedConditionDetails || intakeYesNoLabels.yes);
  if (answers.currentMedication === "yes") addIntakeItem(healthItems, "Medicación actual", answers.currentMedicationDetails || intakeYesNoLabels.yes);
  if (answers.recentInjuryOrSurgery === "yes") addIntakeItem(healthItems, "Lesión / operación reciente", answers.recentInjuryOrSurgeryDetails || intakeYesNoLabels.yes);
  if (answers.currentPain === "yes") addIntakeItem(healthItems, "Molestia actual", answers.currentPainDetails || intakeYesNoLabels.yes);
  if (answers.medicalExerciseRestriction === "yes" || answers.medicalExerciseRestriction === "not_sure") {
    addIntakeItem(
      healthItems,
      "Restricción para ejercicio",
      `${intakeRestrictionLabels[answers.medicalExerciseRestriction]}${answers.medicalExerciseRestrictionDetails ? ` · ${answers.medicalExerciseRestrictionDetails}` : ""}`
    );
  }
  const exerciseSymptoms = (answers.exerciseSymptoms ?? []).filter((item) => item !== "Ninguno");
  addIntakeItem(healthItems, "Síntomas durante ejercicio", exerciseSymptoms.join(", "));
  addIntakeItem(healthItems, "Limitaciones relevantes", client.injuries);

  addIntakeItem(preferenceItems, "Recuperación / sueño", answers.sleepHours ? intakeSleepLabels[answers.sleepHours] : "");
  addIntakeItem(preferenceItems, "Estrés", answers.stressLevel ? intakeStressLabels[answers.stressLevel] : "");
  addIntakeItem(preferenceItems, "Hábitos de recuperación", (answers.recoveryHabits ?? []).join(", "));
  addIntakeItem(preferenceItems, "Objetivos secundarios", (answers.secondaryGoals ?? []).join(", "));
  addIntakeItem(preferenceItems, "Otros datos relevantes", answers.otherRelevantInfo);

  if (answers.availableDaysPerWeek && Number(answers.availableDaysPerWeek) <= 2) impactItems.push("Disponibilidad limitada");
  if (answers.sessionDuration === "<30") impactItems.push("Sesiones cortas");
  if (answers.trainingLocation === "home" || answers.availableEquipment) impactItems.push("Revisar material disponible");
  if (healthItems.length > 0) impactItems.push("Revisar limitaciones antes de planificar");
  if (answers.mainGoal || client.planning.primaryGoal) impactItems.push("Objetivo principal como referencia de programación");
  if (answers.targetDateOrEvent || client.planning.eventName || client.nextEvent) impactItems.push("Próxima competición/test como hito");
  if (answers.sleepHours === "<7" || answers.stressLevel === "high") impactItems.push("Recuperación declarada limitada");

  return {
    blocks: [
      { items: contextItems, title: "Contexto deportivo" },
      { items: logisticsItems, title: "Disponibilidad y logística" },
      { items: healthItems, title: "Salud / limitaciones" },
      { items: preferenceItems, title: "Preferencias y observaciones" }
    ],
    fullRows: [
      ["Nombre completo", getIntakeAnswerLabel(answers.fullName)],
      ["Edad", getIntakeAnswerLabel(answers.age)],
      ["Género", getIntakeAnswerLabel(answers.gender)],
      ["Teléfono", getIntakeAnswerLabel(answers.phone)],
      ["Contacto de emergencia", getIntakeAnswerLabel(answers.emergencyContact)],
      ["Sueño", answers.sleepHours ? intakeSleepLabels[answers.sleepHours] : "Sin especificar"],
      ["Estrés", answers.stressLevel ? intakeStressLabels[answers.stressLevel] : "Sin especificar"],
      ["Actividad física actual", getIntakeAnswerLabel(answers.currentSportPractice)],
      ["Detalle deporte / actividad", getIntakeAnswerLabel(answers.currentSportDetails)],
      ["Objetivo principal", getIntakeAnswerLabel(answers.mainGoal)],
      ["Objetivo a 3 meses", getIntakeAnswerLabel(answers.threeMonthGoal)],
      ["Fecha / evento objetivo", getIntakeAnswerLabel(answers.targetDateOrEvent)],
      ["Días disponibles", getIntakeAnswerLabel(answers.availableDaysPerWeek ? `${answers.availableDaysPerWeek} días/semana` : "")],
      ["Tiempo por sesión", answers.sessionDuration ? intakeSessionDurationLabels[answers.sessionDuration] : "Sin especificar"],
      ["Lugar de entrenamiento", answers.trainingLocation ? intakeTrainingLocationLabels[answers.trainingLocation] : "Sin especificar"],
      ["Material disponible", getIntakeAnswerLabel(answers.availableEquipment)],
      ["Experiencia de fuerza", answers.strengthTrainingExperience ? intakeStrengthExperienceLabels[answers.strengthTrainingExperience] : "Sin especificar"],
      ["Entrenamiento previo", getIntakeAnswerLabel(answers.previousTraining)],
      ["Condición diagnosticada", answers.diagnosedCondition ? intakeYesNoLabels[answers.diagnosedCondition] : "Sin especificar"],
      ["Detalle condición", getIntakeAnswerLabel(answers.diagnosedConditionDetails)],
      ["Medicación actual", answers.currentMedication ? intakeYesNoLabels[answers.currentMedication] : "Sin especificar"],
      ["Detalle medicación", getIntakeAnswerLabel(answers.currentMedicationDetails)],
      ["Lesión / operación reciente", answers.recentInjuryOrSurgery ? intakeYesNoLabels[answers.recentInjuryOrSurgery] : "Sin especificar"],
      ["Detalle lesión / operación", getIntakeAnswerLabel(answers.recentInjuryOrSurgeryDetails)],
      ["Molestia actual", answers.currentPain ? intakeYesNoLabels[answers.currentPain] : "Sin especificar"],
      ["Detalle molestia", getIntakeAnswerLabel(answers.currentPainDetails)],
      ["Síntomas durante ejercicio", (answers.exerciseSymptoms ?? []).join(", ") || "Sin especificar"],
      ["Restricción para ejercicio", answers.medicalExerciseRestriction ? intakeRestrictionLabels[answers.medicalExerciseRestriction] : "Sin especificar"],
      ["Detalle restricción", getIntakeAnswerLabel(answers.medicalExerciseRestrictionDetails)],
      ["Apoyo profesional", (answers.currentProfessionalSupport ?? []).join(", ") || "Sin especificar"],
      ["Hábitos de recuperación", (answers.recoveryHabits ?? []).join(", ") || "Sin especificar"],
      ["Objetivos secundarios", (answers.secondaryGoals ?? []).join(", ") || "Sin especificar"],
      ["Ocupación", getIntakeAnswerLabel(answers.occupation)],
      ["Otra información relevante", getIntakeAnswerLabel(answers.otherRelevantInfo)]
    ],
    impactItems: Array.from(new Set(impactItems)).slice(0, 6)
  };
}

// Retained for client-context surfaces even though the session wizard no longer renders that summary.
// eslint-disable-next-line @typescript-eslint/no-unused-vars
function OnboardingSummaryCard({ client, compact = false, title = "Ficha inicial" }: { client: CoachClient; compact?: boolean; title?: string }) {
  const summary = getOnboardingSummary(client);
  const completion = getOnboardingCompletion(client);
  const items = [
    ["Deporte principal", summary.primarySport],
    ["Objetivo principal", summary.mainGoal],
    ["Disponibilidad", summary.availability],
    ["Próxima competición/test", summary.nextEvent],
    ["Limitaciones relevantes", summary.limitations],
    ["Material disponible", summary.equipment]
  ].filter(([, value]) => value);

  return (
    <section className={`rounded-md border border-line bg-panel/35 ${compact ? "p-3" : "p-4"}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-semibold text-ink">{title}</h3>
          <p className="mt-1 text-sm text-ink/55">
            {completion.isComplete ? "Contexto inicial disponible para planificar." : "Ficha inicial pendiente de completar."}
          </p>
        </div>
        <span className={`w-fit rounded-md border px-2 py-1 text-xs font-semibold ${completion.isComplete ? "border-moss/30 bg-mint text-moss" : "border-line bg-white text-ink/55"}`}>
          {completion.label}
        </span>
      </div>
      {items.length > 0 ? (
        <div className={`mt-3 grid gap-2 ${compact ? "sm:grid-cols-2 xl:grid-cols-3" : "sm:grid-cols-2 xl:grid-cols-3"}`}>
          {items.map(([label, value]) => (
            <div className="rounded-md border border-line bg-white px-3 py-2" key={label}>
              <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
              <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
            </div>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-md border border-dashed border-line bg-white p-3 text-sm font-semibold text-ink/50">
          Ficha inicial pendiente de completar.
        </p>
      )}
      {!compact ? (
        <p className="mt-3 text-xs font-medium text-ink/45">
          Registra solo información necesaria para la planificación. Los datos se guardan localmente en este navegador.
        </p>
      ) : null}
    </section>
  );
}

function getSharedMenstrualContext(client?: CoachClient | null) {
  const tracking = client?.menstrualTracking;
  if (!client || client.sex !== "female" || !tracking?.enabled) return null;

  if (tracking.shareWithCoach !== true) {
    return {
      isShared: false,
      text: "Seguimiento del ciclo activado por la deportista, no compartido con entrenador."
    };
  }

  const phase = estimateMenstrualPhase({
    averageBleedingDays: tracking.averageBleedingDays,
    averageCycleLength: tracking.averageCycleLength,
    date: getRelativeDateKey(0),
    lastPeriodStartDate: tracking.lastPeriodStartDate
  });
  const latestEntry = getLatestMenstrualEntry(tracking.entries);
  const symptoms = getMenstrualSymptomSummary(latestEntry).slice(0, 4);
  const symptomText = symptoms.length > 0
    ? symptoms.map((symptom) => `${symptom.label.toLowerCase()} ${symptom.level === 1 ? "leve" : symptom.level === 2 ? "moderado" : "alto"}`).join(", ")
    : "Sin síntomas recientes registrados";
  const guidance = getCycleTrainingContext(latestEntry);

  return {
    guidance,
    isShared: true,
    latestEntry,
    phase,
    symptomText,
    tracking
  };
}

function MenstrualCoachContextCard({ client, compact = false }: { client?: CoachClient | null; compact?: boolean }) {
  const context = getSharedMenstrualContext(client);
  if (!context) return null;

  if (!context.isShared) {
    return (
      <section className={`rounded-md border border-line bg-panel/35 ${compact ? "p-3" : "p-4"}`}>
        <h3 className="font-semibold text-ink">Contexto ciclo menstrual</h3>
        <p className="mt-2 text-sm text-ink/60">{context.text}</p>
      </section>
    );
  }

  if (!context.phase) return null;

  return (
    <section className={`rounded-md border border-line border-l-4 border-l-violet bg-panel/35 ${compact ? "p-3" : "p-4"}`}>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h3 className="font-semibold text-ink">Contexto ciclo menstrual</h3>
          <p className="mt-1 text-sm text-ink/65">
            Fase estimada: {context.phase.label}
            {context.phase.cycleDay ? ` · día ${context.phase.cycleDay} del ciclo` : ""}
          </p>
        </div>
        <span className="w-fit rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/55">
          {context.phase.confidence === "estimated" ? "Estimación orientativa" : "Sin estimación"}
        </span>
      </div>
      <p className="mt-3 text-sm text-ink/65">Síntomas recientes: {context.symptomText}.</p>
      {context.latestEntry?.notes ? (
        <p className="mt-2 rounded-md border border-line bg-white px-3 py-2 text-sm text-ink/65">
          Nota deportista: “{context.latestEntry.notes}”
        </p>
      ) : null}
      <p className="mt-3 text-xs font-medium text-ink/50">
        {context.guidance} Usar como contexto. Individualiza según síntomas, recuperación y respuesta de la deportista.
      </p>
      {context.tracking?.cycleRegularity === "irregular" ? (
        <p className="mt-2 text-xs font-medium text-ink/45">Ciclo marcado como irregular: la fase puede ser menos precisa.</p>
      ) : null}
    </section>
  );
}

function isDemoClient(client: Pick<CoachClient, "id"> & { isDemo?: boolean }) {
  return client.id === "demo-client" || client.id.startsWith("demo-") || client.isDemo === true;
}

function getRelativeDateKey(daysOffset: number) {
  const date = new Date();
  date.setHours(12, 0, 0, 0);
  date.setDate(date.getDate() + daysOffset);
  return date.toISOString().slice(0, 10);
}

function getDemoReviewedAt(dayOffset: number) {
  return getRelativeDateKey(Math.min(dayOffset + 1, 0));
}

type ClientAccessStatus = "active" | "expiringSoon" | "expired" | "none";

function parseAccessDate(dateKey?: string | null) {
  if (!dateKey) return null;
  const [year, month, day] = dateKey.split("-").map(Number);
  if (!year || !month || !day) return null;
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getTodayDateOnly() {
  const today = new Date();
  return new Date(today.getFullYear(), today.getMonth(), today.getDate());
}

function formatAccessDate(dateKey?: string | null) {
  const date = parseAccessDate(dateKey);
  if (!date) return "";
  return `${String(date.getDate()).padStart(2, "0")}-${String(date.getMonth() + 1).padStart(2, "0")}-${date.getFullYear()}`;
}

function getClientAccessInfo(client?: Pick<CoachClient, "accessEndDate"> | null): {
  badgeClass: string;
  label: string;
  status: ClientAccessStatus;
  text: string;
} {
  const endDate = parseAccessDate(client?.accessEndDate);
  if (!endDate) {
    return {
      badgeClass: "border-line bg-panel/60 text-ink/60",
      label: "Sin fecha de acceso",
      status: "none",
      text: "Sin fecha de acceso"
    };
  }

  const today = getTodayDateOnly();
  const daysRemaining = Math.ceil((endDate.getTime() - today.getTime()) / 86400000);
  const formattedDate = formatAccessDate(client?.accessEndDate);

  if (daysRemaining < 0) {
    return {
      badgeClass: "border-red-200 bg-red-50 text-red-700",
      label: "Acceso finalizado",
      status: "expired",
      text: `Acceso finalizado desde ${formattedDate}`
    };
  }

  if (daysRemaining <= 7) {
    return {
      badgeClass: "border-amber-200 bg-amber-50 text-amber-700",
      label: "Caduca pronto",
      status: "expiringSoon",
      text: `Caduca pronto: ${formattedDate}`
    };
  }

  return {
    badgeClass: "border-emerald-200 bg-emerald-50 text-emerald-700",
    label: "Acceso activo",
    status: "active",
    text: `Acceso activo hasta ${formattedDate}`
  };
}

function getAccessProgress(startDateKey?: string | null, endDateKey?: string | null) {
  const startDate = parseAccessDate(startDateKey);
  const endDate = parseAccessDate(endDateKey);
  if (!startDate || !endDate || endDate <= startDate) return null;

  const today = getTodayDateOnly();
  const totalDays = endDate.getTime() - startDate.getTime();
  const elapsedDays = today.getTime() - startDate.getTime();
  return Math.min(100, Math.max(0, Math.round((elapsedDays / totalDays) * 100)));
}

function getDemoExercise(name: string) {
  return exerciseLibrary.find((exercise) => exercise.name.toLowerCase() === name.toLowerCase());
}

function createDemoPlannedExercise({
  block,
  equipment,
  load,
  name,
  observation,
  percent1RM,
  reps,
  rest = "90 s",
  rir,
  rpe,
  sets,
  variantName,
  velocity
}: {
  block: StrengthSessionBlock;
  equipment?: string;
  load?: number;
  name: string;
  observation?: string;
  percent1RM?: number;
  reps: number;
  rest?: string;
  rir?: number;
  rpe?: number;
  sets: number;
  variantName?: string;
  velocity?: string;
}): ConnectedSessionExercise {
  const exercise = getDemoExercise(name);
  const intensityMethod: StrengthIntensityMethod | undefined = velocity
    ? "velocity"
    : rpe
      ? "rpe"
      : percent1RM
        ? "percent_1rm"
        : rir
          ? "rir"
          : undefined;

  return {
    block,
    exerciseId: exercise?.id ?? null,
    exerciseName: exercise?.name ?? name,
    id: `demo-exercise-${name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-${block}`,
    intensityMethod,
    observation,
    percent1RM,
    plannedLoad: load ?? "",
    plannedReps: reps,
    plannedRest: rest,
    plannedRir: rir,
    plannedRpe: rpe,
    plannedSets: sets,
    selectedEquipment: equipment,
    selectedVariantName: variantName,
    section: block,
    targetVelocity: velocity ?? null
  };
}

function createDemoPerformedExercise(exercise: ConnectedSessionExercise, rpe = 7, loadOffset = 0): ConnectedSessionExercise {
  const sets = Number(exercise.plannedSets ?? 1);
  const reps = Number(exercise.plannedReps ?? 1);
  const load = Number(exercise.plannedLoad ?? 0) + loadOffset;

  return {
    ...exercise,
    athleteNotes: rpe >= 8 ? "Algo mas duro de lo previsto, tecnica estable." : "Buenas sensaciones.",
    exerciseRpe: rpe,
    load,
    reps: reps * sets,
    rir: exercise.plannedRir ?? 2,
    setDetails: Array.from({ length: sets }, (_, index) => ({
      reps: Math.max(reps - (index === sets - 1 && rpe >= 8 ? 1 : 0), 1),
      setNumber: index + 1
    })),
    sets
  };
}

function getDemoWeekDayOffset(dayIndex: number) {
  const today = new Date();
  today.setHours(12, 0, 0, 0);

  const monday = new Date(today);
  const currentDayIndex = (today.getDay() + 6) % 7;
  monday.setDate(today.getDate() - currentDayIndex);

  const targetDate = new Date(monday);
  targetDate.setDate(monday.getDate() + dayIndex);

  return Math.round((targetDate.getTime() - today.getTime()) / 86400000);
}
function createDemoSession({
  athleteQuickFeedback,
  athleteQuickFeedbackNote,
  dayOffset,
  discomfort,
  duration,
  exercises,
  finalRpe,
  id,
  reviewStatus = "reviewed",
  summary,
  type,
  wellness,
  weekLabel = "Semana demo"
}: {
  athleteQuickFeedback?: "up" | "down";
  athleteQuickFeedbackNote?: string;
  dayOffset: number;
  discomfort?: SessionDiscomfort;
  duration: number;
  exercises: ConnectedSessionExercise[];
  finalRpe: number;
  id: string;
  reviewStatus?: "pending" | "reviewed";
  summary: string;
  type: string;
  wellness: ClientWellness;
  weekLabel?: string;
}): ClientSessionRecord {
  const date = getRelativeDateKey(dayOffset);

  return {
    actualDurationMinutes: duration,
    athleteQuickFeedback,
    athleteQuickFeedbackNote,
    block: "Demo rendimiento mixto",
    completed: true,
    date,
    discomfort,
    finalNotes: "Sesión demo para probar historial, carga y revisión.",
    finalRpe,
    id,
    isDemo: true,
    performedExercises: exercises.map((exercise, index) => createDemoPerformedExercise(exercise, finalRpe, index === 1 ? -2 : 0)),
    plannedExercises: exercises,
    reviewedAt: reviewStatus === "reviewed" ? getDemoReviewedAt(dayOffset) : undefined,
    reviewNotes: reviewStatus === "reviewed" ? "Buen trabajo. Mantener progresion y vigilar sensaciones locales." : "",
    reviewStatus,
    sessionNumber: 1,
    sRPE: duration * finalRpe,
    status: "Completada",
    summary,
    type,
    weekLabel,
    wellness
  };
}

function createDemoCardioSession({
  athleteQuickFeedback,
  athleteQuickFeedbackNote,
  dayOffset,
  id,
  interval = false,
  weekLabel = "Semana demo"
}: {
  athleteQuickFeedback?: "up" | "down";
  athleteQuickFeedbackNote?: string;
  dayOffset: number;
  id: string;
  interval?: boolean;
  weekLabel?: string;
}): ClientSessionRecord {
  const duration = interval ? 38 : 45;
  const finalRpe = interval ? 8 : 5;
  const date = getRelativeDateKey(dayOffset);
  const resistanceMethodId = interval ? "IEM" : "CE";
  const targetResistanceZoneId = interval ? "R3" : "R1";

  return {
    actualDurationMinutes: duration,
    athleteQuickFeedback,
    athleteQuickFeedbackNote,
    block: "Demo resistencia",
    cardioPlan: {
      sport: "run",
      targetDurationMinutes: duration,
      targetRpeMax: interval ? 8 : 6,
      targetRpeMin: interval ? 7 : 4,
      targetZone: interval ? "z4" : "z2"
    },
    cardioResult: {
      distanceMeters: interval ? 7200 : 7800,
      durationMinutes: duration,
      intensityCompleted: interval ? "R3 controlado en bloques principales" : "R1 estable",
      intervalsCompleted: interval ? "5 x 3 min" : "Continuo 45 min",
      notes: interval ? "Bloques exigentes con buena tolerancia." : "Rodaje comodo para acumular base aerobica.",
      perceivedRpe: finalRpe,
      recoveryCompleted: interval ? "2 min suaves entre repeticiones" : "Sin pausas",
      source: "manual",
      timeInZones: interval
        ? { z1: 300, z2: 600, z3: 480, z4: 780, z5: 120 }
        : { z1: 420, z2: 1980, z3: 300 }
    },
    completed: true,
    date,
    finalNotes: interval ? "Intervalos exigentes, recuperacion completa." : "Rodaje comodo y estable.",
    finalRpe,
    id,
    isDemo: true,
    performedExercises: [],
    plannedExercises: [],
    resistanceMethodId,
    resistanceSport: "running",
    reviewedAt: interval ? undefined : getDemoReviewedAt(dayOffset),
    reviewNotes: interval ? "" : "Ritmo estable y esfuerzo bien controlado.",
    reviewStatus: interval ? "pending" : "reviewed",
    sessionNumber: interval ? 2 : 1,
    sRPE: duration * finalRpe,
    status: "Completada",
    summary: interval ? "Intervalos controlados Z4" : "Cardio Z2 continuo",
    targetResistanceZoneId,
    type: "Cardio",
    weekLabel,
    wellness: interval
      ? { fatigue: 4, motivation: 4, sleep: 3, soreness: 3, stress: 3 }
      : { fatigue: 2, motivation: 4, sleep: 4, soreness: 2, stress: 2 }
  };
}

function createDemoCyclingResistanceSession({
  athleteQuickFeedback,
  athleteQuickFeedbackNote,
  dayOffset,
  id,
  weekLabel = "Semana demo"
}: {
  athleteQuickFeedback?: "up" | "down";
  athleteQuickFeedbackNote?: string;
  dayOffset: number;
  id: string;
  weekLabel?: string;
}): ClientSessionRecord {
  const duration = 32;
  const finalRpe = 6;

  return {
    actualDurationMinutes: duration,
    athleteQuickFeedback,
    athleteQuickFeedbackNote,
    block: "Demo resistencia",
    cardioPlan: {
      sport: "ride",
      targetDurationMinutes: duration,
      targetRpeMax: 7,
      targetRpeMin: 5,
      targetZone: "z3"
    },
    cardioResult: {
      distanceMeters: 18500,
      durationMinutes: duration,
      intensityCompleted: "R2 sostenido",
      intervalsCompleted: "2 x 12 min",
      notes: "Trabajo sostenido en bicicleta para probar zona R2.",
      perceivedRpe: finalRpe,
      recoveryCompleted: "4 min suaves",
      source: "manual",
      timeInZones: { z1: 240, z2: 420, z3: 1020, z4: 240 }
    },
    completed: true,
    date: getRelativeDateKey(dayOffset),
    finalNotes: "Sesión demo de ciclismo con zona objetivo.",
    finalRpe,
    id,
    isDemo: true,
    performedExercises: [],
    plannedExercises: [],
    resistanceMethodId: "CV1",
    resistanceSport: "cycling",
    reviewedAt: getDemoReviewedAt(dayOffset),
    reviewNotes: "Buena continuidad en los bloques sostenidos.",
    reviewStatus: "reviewed",
    sessionNumber: 3,
    sRPE: duration * finalRpe,
    status: "Completada",
    summary: "Ciclismo R2 sostenido",
    targetResistanceZoneId: "R2",
    type: "Cardio",
    weekLabel,
    wellness: { fatigue: 3, motivation: 4, sleep: 4, soreness: 2, stress: 2 }
  };
}

function buildDemoClient(): CoachClient {
  const lowerExercises = [
    createDemoPlannedExercise({ block: "activation", name: "World greatest stretch", reps: 6, rpe: 5, sets: 2 }),
    createDemoPlannedExercise({ block: "activation", name: "Pogo jump bilateral", reps: 8, rpe: 6, sets: 3 }),
    createDemoPlannedExercise({ block: "main", name: "Goblet squat", reps: 8, rpe: 7, sets: 4, load: 32 }),
    createDemoPlannedExercise({ block: "main", name: "Romanian deadlift", reps: 8, rir: 2, sets: 4, load: 82.5 }),
    createDemoPlannedExercise({ block: "main", name: "Bulgarian split squat", reps: 10, rir: 3, sets: 3, load: 24 }),
    createDemoPlannedExercise({
      block: "main",
      equipment: "Barra",
      name: "Hip thrust",
      reps: 8,
      rir: 2,
      sets: 4,
      load: 90,
      variantName: "Hip thrust unilateral"
    }),
    createDemoPlannedExercise({ block: "auxiliary", name: "Leg extension", reps: 14, sets: 4, velocity: "0.25" })
  ];
  const upperExercises = [
    createDemoPlannedExercise({ block: "main", name: "Bench press", reps: 6, rpe: 7, sets: 4, load: 72.5 }),
    createDemoPlannedExercise({ block: "main", name: "Pull-up / Chin-up", reps: 6, rir: 2, sets: 4 }),
    createDemoPlannedExercise({ block: "auxiliary", name: "Seated cable row", reps: 10, rpe: 7, sets: 3, load: 55 }),
    createDemoPlannedExercise({ block: "auxiliary", name: "Face pull", reps: 14, rpe: 6, sets: 3, load: 18 }),
    createDemoPlannedExercise({ block: "auxiliary", name: "Lateral raise", reps: 12, rpe: 7, sets: 3, load: 8 })
  ];
  const powerExercises = [
    createDemoPlannedExercise({ block: "activation", name: "Pogo jump bilateral", reps: 8, rpe: 6, sets: 3 }),
    createDemoPlannedExercise({ block: "main", name: "Drop jump", reps: 4, rpe: 7, sets: 4 }),
    createDemoPlannedExercise({ block: "auxiliary", name: "Medicine ball chest pass", reps: 6, rpe: 6, sets: 3 })
  ];
  const currentWeekPlyometricExercises = [
    createDemoPlannedExercise({ block: "activation", name: "Pogo jump bilateral", reps: 10, rpe: 6, sets: 3 }),
    createDemoPlannedExercise({ block: "main", name: "Drop jump", reps: 5, rpe: 7, sets: 4 })
  ];
  const currentWeekLowerStrengthExercises = lowerExercises.filter((exercise) =>
    !exercise.exerciseId || getExerciseById(exercise.exerciseId)?.exerciseType !== "plyometric"
  );
  const coreExercises = [
    createDemoPlannedExercise({ block: "main", name: "Pallof press", reps: 10, rpe: 7, sets: 3, load: 16 }),
    createDemoPlannedExercise({ block: "main", name: "Dead bug", reps: 8, rpe: 6, sets: 3 }),
    createDemoPlannedExercise({ block: "auxiliary", name: "Plank", reps: 3, rpe: 7, sets: 3 })
  ];
  const currentDayIndex = (new Date().getDay() + 6) % 7;
  const currentWeekStrengthOffset = -Math.min(2, currentDayIndex);
  const currentWeekCardioOffset = -Math.min(1, currentDayIndex);
  const futureDemoSessions: ClientSessionRecord[] = currentDayIndex < 6
    ? [{
        block: "Demo semana actual",
        completed: false,
        date: getRelativeDateKey(getDemoWeekDayOffset(Math.min(6, currentDayIndex + 2))),
        id: "demo-session-current-future-cardio",
        isDemo: true,
        performedExercises: [],
        plannedExercises: [],
        resistanceSport: "running",
        sessionNumber: 4,
        status: "Planificada",
        summary: "Rodaje suave planificado para cerrar la semana",
        targetResistanceZoneId: "R1",
        targetRpe: 5,
        type: "Cardio",
        weekLabel: "Semana actual"
      }]
    : [];
  const sessionRecords: ClientSessionRecord[] = [
    {
      block: "Demo semana actual",
      completed: false,
      date: getRelativeDateKey(0),
      id: "demo-session-current-today-planned",
      isDemo: true,
      performedExercises: [],
      plannedExercises: currentWeekLowerStrengthExercises,
      sessionNumber: 3,
      status: "Planificada",
      summary: "Fuerza de tren inferior con técnica controlada",
      targetRpe: 7,
      type: "Fuerza",
      weekLabel: "Semana actual"
    },
    createDemoSession({
      athleteQuickFeedback: "up",
      athleteQuickFeedbackNote: "Buenas sensaciones y ritmo estable.",
      dayOffset: currentWeekStrengthOffset,
      duration: 60,
      exercises: [...currentWeekPlyometricExercises, ...upperExercises],
      finalRpe: 8,
      id: "demo-session-current-strength",
      summary: "Fuerza de tren superior con ejecución estable",
      type: "Fuerza",
      wellness: { fatigue: 2, motivation: 5, sleep: 4, soreness: 2, stress: 2 },
      weekLabel: "Semana actual"
    }),
    createDemoCardioSession({
      athleteQuickFeedback: "up",
      athleteQuickFeedbackNote: "Ritmo cómodo y respiración controlada.",
      dayOffset: currentWeekCardioOffset,
      id: "demo-session-current-cardio-z2",
      weekLabel: "Semana actual"
    }),
    ...futureDemoSessions,
    createDemoSession({
      athleteQuickFeedback: "up",
      athleteQuickFeedbackNote: "Buenas sensaciones y control del esfuerzo.",
      dayOffset: getDemoWeekDayOffset(-5),
      duration: 68,
      exercises: [...currentWeekPlyometricExercises, ...currentWeekLowerStrengthExercises],
      finalRpe: 8,
      id: "demo-session-week-minus-1-lower",
      summary: "Fuerza de tren inferior con control de RIR",
      type: "Fuerza",
      wellness: { fatigue: 3, motivation: 4, sleep: 4, soreness: 3, stress: 2 },
      weekLabel: "Semana anterior"
    }),
    createDemoCardioSession({
      dayOffset: -10,
      id: "demo-session-week-minus-1-cardio-intervals",
      interval: true,
      weekLabel: "Semana anterior"
    }),
    createDemoSession({
      athleteQuickFeedback: "down",
      athleteQuickFeedbackNote: "Algo más cansado de lo habitual, sin necesidad de cambios durante la sesión.",
      dayOffset: -12,
      discomfort: {
        bodyArea: "Tobillo derecho",
        exerciseName: "Pogo jump bilateral",
        hasDiscomfort: true,
        intensity: 3,
        notes: "Molestia leve al final del bloque, sin cambios durante la sesión.",
        phase: "Final de la serie"
      },
      duration: 50,
      exercises: powerExercises,
      finalRpe: 7,
      id: "demo-session-week-minus-1-power",
      reviewStatus: "pending",
      summary: "Potencia y pliometría con volumen moderado",
      type: "Fuerza",
      wellness: { fatigue: 4, motivation: 3, sleep: 3, soreness: 3, stress: 3 },
      weekLabel: "Semana anterior"
    }),
    createDemoSession({
      athleteQuickFeedback: "up",
      athleteQuickFeedbackNote: "Técnica sólida en las series principales.",
      dayOffset: -15,
      discomfort: {
        bodyArea: "Rodilla izquierda",
        exerciseName: "Goblet squat",
        hasDiscomfort: true,
        intensity: 2,
        notes: "Molestia leve en las últimas repeticiones.",
        phase: "Final de la serie"
      },
      duration: 66,
      exercises: lowerExercises,
      finalRpe: 7,
      id: "demo-session-week-minus-2-lower",
      summary: "Fuerza de tren inferior y control unilateral",
      type: "Fuerza",
      wellness: { fatigue: 3, motivation: 4, sleep: 4, soreness: 3, stress: 2 },
      weekLabel: "Hace dos semanas"
    }),
    createDemoCyclingResistanceSession({
      athleteQuickFeedback: "up",
      athleteQuickFeedbackNote: "Cadencia estable durante los dos bloques.",
      dayOffset: -17,
      id: "demo-session-week-minus-2-cycling-r2",
      weekLabel: "Hace dos semanas"
    }),
    createDemoSession({
      dayOffset: -19,
      duration: 58,
      exercises: upperExercises,
      finalRpe: 6,
      id: "demo-session-week-minus-2-upper",
      summary: "Fuerza de tren superior técnica",
      type: "Fuerza",
      wellness: { fatigue: 2, motivation: 4, sleep: 4, soreness: 2, stress: 2 },
      weekLabel: "Hace dos semanas"
    }),
    createDemoSession({
      athleteQuickFeedback: "up",
      athleteQuickFeedbackNote: "Sesión dinámica y buena coordinación.",
      dayOffset: -22,
      duration: 52,
      exercises: powerExercises,
      finalRpe: 6,
      id: "demo-session-week-minus-3-power",
      summary: "Potencia y coordinación",
      type: "Fuerza",
      wellness: { fatigue: 2, motivation: 5, sleep: 5, soreness: 2, stress: 1 },
      weekLabel: "Hace tres semanas"
    }),
    createDemoCardioSession({
      dayOffset: -24,
      id: "demo-session-week-minus-3-cardio-z2",
      weekLabel: "Hace tres semanas"
    }),
    createDemoSession({
      dayOffset: -26,
      duration: 42,
      exercises: coreExercises,
      finalRpe: 6,
      id: "demo-session-week-minus-3-core",
      summary: "Core y accesorios para control postural",
      type: "Fuerza",
      wellness: { fatigue: 3, motivation: 4, sleep: 3, soreness: 2, stress: 2 },
      weekLabel: "Hace tres semanas"
    })
  ];

  return {
    accessEndDate: getRelativeDateKey(30),
    accessStartDate: getRelativeDateKey(-45),
    activeBlocks: ["Demo acumulacion", "Demo fuerza + resistencia"],
    age: 34,
    assessments: [
      { action: "Ver historial", date: getRelativeDateKey(-28), id: "demo-assessment-strength-1", isDemo: true, name: "3RM sentadilla", result: "105 kg", type: "Fuerza" },
      { action: "Ver historial", date: getRelativeDateKey(-21), id: "demo-assessment-jump-1", isDemo: true, name: "CMJ", result: "38 cm", type: "Salto" },
      { action: "Ver historial", date: getRelativeDateKey(-18), id: "demo-assessment-cardio-1", isDemo: true, name: "Test 6 min", result: "1420 m", type: "Resistencia" },
      { action: "Ver historial", date: getRelativeDateKey(-12), id: "demo-assessment-body-1", isDemo: true, name: "Peso corporal", result: "76.4 kg", type: "Antropometría" }
    ],
    availability: "4 días / semana",
    availableEquipment: "Barra, mancuernas, polea, cajón, balón medicinal",
    chronicLoad: 1780,
    coachNotes: "Cliente demo para probar dashboard, calendario, historial, fatiga y wellness.",
    dailyLoads: [476, 225, 420, 312, 304, 560, 600],
    goalType: "Rendimiento",
    history: "Perfil ficticio para pruebas visuales. No contiene datos personales reales.",
    hooper: { fatigue: 3, mood: 2, sleep: 2, soreness: 3, stress: 2 },
    id: "demo-client",
    injuries: "Molestias leves registradas de prueba, sin diagnósticos.",
    isDemo: true,
    lastActivity: "Core y accesorios - esta semana",
    level: "Intermedio",
    loadMetric: "ACWR demo 1.08 - monotonia demo 1.3",
    metrics: ["Carga interna demo 2180 UA", "Hooper demo 12/25", "Fatiga muscular visible"],
    modality: "Fuerza + resistencia",
    name: "Cliente Demo",
    nextEvent: `Control demo - ${getRelativeDateKey(14)}`,
    planning: {
      blocks: [
        {
          durationWeeks: 4,
          id: "demo-planning-block-1",
          mainMetrics: ["Carga interna", "Esfuerzo global", "series efectivas"],
          name: "Demo acumulacion",
          notes: "Bloque ficticio para probar planificacion visual.",
          primaryObjective: "Construir tolerancia a fuerza y cardio",
          secondaryObjective: "Mantener movilidad y potencia",
          weeklyDistribution: "Ondulante"
        }
      ],
      currentBlock: "Demo acumulacion",
      currentWeek: "Semana 4 de 4",
      distribution: "Ondulante",
      eventDate: getRelativeDateKey(14),
      eventName: "Control demo",
      eventNotes: "Evento ficticio para probar proximos eventos.",
      method: "blocks",
      nextSessions: ["Fuerza tren inferior", "Cardio Z2", "Potencia / pliometria"],
      primaryGoal: "rendimiento mixto",
      secondaryGoal: "control de carga y wellness"
    },
    readiness: 86,
    recentSessions: ["Hip thrust 4x8 RIR 2", "Cardio Z2 45 min", "Bench press 4x6 RPE 7"],
    sessionRecords,
    sport: "Fuerza + resistencia",
    status: "Demo activo"
  } as CoachClient;
}

function getMonotonyStatus(value: number) {
  return getMetricStatus(value, monotonyRanges);
}

function getAcwrStatus(value: number) {
  return getMetricStatus(value, acwrRanges);
}

function getStrainStatus(value: number) {
  return getMetricStatus(value, strainRanges);
}

function getHooperStatus(value: number) {
  if (value >= 12) return "Alto";
  if (value >= 9) return "Vigilar";
  return "Controlado";
}

function getLoadTrend(currentLoad: number, chronicLoad: number) {
  const difference = currentLoad - chronicLoad;
  const sign = difference >= 0 ? "+" : "";
  return `${sign}${difference.toFixed(0)} UA vs referencia`;
}

function getClientLoadData(client: CoachClient) {
  const completedLoadRecords = client.sessionRecords.flatMap((session) => {
    const duration = Number(session.actualDurationMinutes ?? session.duration);
    const rpe = Number(session.finalRpe ?? session.rpe);
    return duration > 0 && rpe > 0 ? [{ ...session, duration, rpe }] : [];
  });
  const weeklyLoad = calculateWeeklyLoad(completedLoadRecords);
  const monotony = calculateMonotony(client.dailyLoads);
  const strain = calculateStrain(weeklyLoad, monotony);
  const acwr = calculateACWR(weeklyLoad, client.chronicLoad);
  const hooper = calculateHooperIndex(client.hooper);

  return {
    acwr,
    acwrStatus: getAcwrStatus(acwr),
    hooper,
    hooperStatus: getHooperStatus(hooper),
    monotony,
    monotonyStatus: getMonotonyStatus(monotony),
    strain,
    strainStatus: getStrainStatus(strain),
    weeklyLoad,
    weeklyTrend: getLoadTrend(weeklyLoad, client.chronicLoad)
  };
}

function clientStatusClass(status: string) {
  switch (status) {
    case "Alto":
    case "Riesgo":
      return "border-red-200 bg-red-50 text-red-800";
    case "Vigilar":
      return "border-amber-200 bg-amber-50 text-amber-800";
    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
}

function ClientQuickNav({
  activeSheet,
  client,
  onOpenClientSheet,
  onOpenDashboard,
  onOpenDetails,
  trainerClientPanel
}: {
  activeSheet: SheetId;
  client: CoachClient;
  onOpenClientSheet: (clientId: string, sheet: SheetId, assessmentGroupKeys?: string[]) => void;
  onOpenDashboard: (clientId: string) => void;
  onOpenDetails: (clientId: string) => void;
  trainerClientPanel: TrainerClientPanel;
}) {
  const links = [
    {
      active: (activeSheet === "clients" || activeSheet === "management") && trainerClientPanel === "dashboard",
      label: "Resumen",
      onClick: () => onOpenDashboard(client.id)
    },
    {
      active: (activeSheet === "clients" || activeSheet === "management") && trainerClientPanel === "details",
      label: "Información",
      onClick: () => onOpenDetails(client.id)
    },
    {
      active: activeSheet === "planning",
      label: "Planificación",
      onClick: () => onOpenClientSheet(client.id, "planning")
    },
    {
      active: activeSheet === "training",
      label: "Sesiones",
      onClick: () => onOpenClientSheet(client.id, "training")
    },
    {
      active: activeSheet === "assessments",
      label: "Valoraciones",
      onClick: () => onOpenClientSheet(client.id, "assessments")
    },
    {
      active: activeSheet === "clientProgress",
      label: "Progreso",
      onClick: () => onOpenClientSheet(client.id, "clientProgress")
    },
    {
      active: activeSheet === "clientWellness",
      label: "Bienestar",
      onClick: () => onOpenClientSheet(client.id, "clientWellness")
    }
  ];

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {links.map((link) => (
        <button
          className={`rounded-md px-2.5 py-1.5 text-xs font-semibold transition ${
            link.active
              ? "bg-ink text-white"
              : "border border-line bg-white text-ink/70 hover:bg-panel"
          }`}
          key={link.label}
          onClick={link.onClick}
          type="button"
        >
          {link.label}
        </button>
      ))}
    </div>
  );
}

function ActiveClientBar({
  activeSheet,
  client,
  onBack,
  onOpenClientSheet,
  onOpenDashboard,
  onOpenDetails,
  trainerClientPanel
}: {
  activeSheet: SheetId;
  client: CoachClient;
  onBack: () => void;
  onOpenClientSheet: (clientId: string, sheet: SheetId, assessmentGroupKeys?: string[]) => void;
  onOpenDashboard: (clientId: string) => void;
  onOpenDetails: (clientId: string) => void;
  trainerClientPanel: TrainerClientPanel;
}) {
  return (
    <section className="mt-4 flex flex-col gap-3 rounded-md border border-line bg-white px-4 py-3 shadow-soft lg:flex-row lg:items-center lg:justify-between">
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm font-semibold text-ink">{client.name}</span>
        <span className="rounded-md bg-emerald-100 px-2 py-1 text-xs font-semibold text-emerald-700">
          Activo
        </span>
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <button className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-moss transition hover:bg-panel" onClick={onBack} type="button">
          ← Volver a Gestión
        </button>
        <ClientQuickNav
          activeSheet={activeSheet}
          client={client}
          onOpenClientSheet={onOpenClientSheet}
          onOpenDashboard={onOpenDashboard}
          onOpenDetails={onOpenDetails}
          trainerClientPanel={trainerClientPanel}
        />
      </div>
    </section>
  );
}

function SelectClientFirst({ onGoClients }: { onGoClients: () => void }) {
  return (
    <section className="mt-6 rounded-md border border-line bg-white p-6 text-center shadow-soft">
      <h2 className="text-lg font-semibold text-ink">Selecciona primero un cliente desde Gestión / Clientes.</h2>
      <p className="mx-auto mt-2 max-w-xl text-sm text-ink/55">
        Las páginas del entrenador se filtran por deportista para que calendario, sesiones, planificación, mensajes y tests pertenezcan al cliente activo.
      </p>
      <button className="mt-5 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={onGoClients} type="button">
        Ir a Gestión
      </button>
    </section>
  );
}

function AthleteAccessEndedNotice({
  client,
  onShowHistory,
  onShowPlanning
}: {
  client: CoachClient | null;
  onShowHistory: () => void;
  onShowPlanning: () => void;
}) {
  return (
    <section className="mt-6 rounded-md border border-line border-l-4 border-l-coral bg-white p-5 shadow-soft">
      <p className="text-xs font-semibold uppercase text-coral">Acceso finalizado</p>
      <h2 className="mt-2 text-xl font-semibold text-ink">Tu acceso activo ha finalizado</h2>
      <p className="mt-2 max-w-2xl text-sm text-ink/65">
        Puedes seguir entrando a la app, pero no tienes una planificación activa. Contacta con tu entrenador para revisar tu acceso.
      </p>
      {client ? (
        <p className="mt-3 text-sm font-semibold text-ink/55">{getClientAccessInfo(client).text}</p>
      ) : null}
      <div className="mt-5 flex flex-wrap gap-2">
        <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={onShowHistory} type="button">
          Ver historial
        </button>
        <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70" onClick={onShowPlanning} type="button">
          Ver planificación
        </button>
      </div>
    </section>
  );
}

function CoachManagementView({
  activeSection,
  client,
  clients,
  onBack,
  onLoadDemoData,
  onOpenClientSheet,
  onOpenDashboard,
  onOpenDetails,
  onOpenTrainingSession,
  onRemoveDemoData,
  onSectionChange,
  panel,
  setClients
}: {
  activeSection: ManagementSection;
  client: CoachClient | null;
  clients: CoachClient[];
  onBack: () => void;
  onLoadDemoData: () => void;
  onOpenClientSheet: (clientId: string, sheet: SheetId, assessmentGroupKeys?: string[]) => void;
  onOpenDashboard: (clientId: string) => void;
  onOpenDetails: (clientId: string) => void;
  onOpenTrainingSession: (clientId: string, target?: TargetTrainingSession) => void;
  onRemoveDemoData: () => void;
  onSectionChange: (section: ManagementSection) => void;
  panel: TrainerClientPanel;
  setClients: React.Dispatch<React.SetStateAction<CoachClient[]>>;
}) {
  const tabs: Array<{ id: ManagementSection; label: string }> = [
    { id: "clients", label: "Clientes" },
    { id: "metrics", label: "Métricas" },
    { id: "access", label: "Accesos" }
  ];

  return (
    <div className="mt-5 space-y-4">
      {panel === "list" ? (
        <section className="coach-surface rounded-md p-4">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-moss">Gestión</p>
              <h2 className="mt-1 text-xl font-semibold text-ink">Centro de gestión de clientes</h2>
              <p className="mt-1 text-sm text-ink/55">
                Gestiona deportistas, estado de acceso, cuestionarios, seguimiento y datos principales.
              </p>
            </div>
            <div className="flex w-fit rounded-md border border-line bg-panel/35 p-1">
              {tabs.map((tab) => (
                <button
                  className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                    activeSection === tab.id ? "bg-ink text-white" : "text-ink/65 hover:bg-white"
                  }`}
                  key={tab.id}
                  onClick={() => onSectionChange(tab.id)}
                  type="button"
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {activeSection === "metrics" && panel === "list" ? (
        <CoachAnalyticsView clients={clients} />
      ) : activeSection === "access" && panel === "list" ? (
        <CoachAccessManagementView clients={clients} />
      ) : (
        <CoachClientsView
          client={client}
          clients={clients}
          onBack={onBack}
          onLoadDemoData={onLoadDemoData}
          onOpenClientSheet={onOpenClientSheet}
          onOpenDashboard={onOpenDashboard}
          onOpenDetails={onOpenDetails}
          onOpenTrainingSession={onOpenTrainingSession}
          onRemoveDemoData={onRemoveDemoData}
          panel={panel}
          setClients={setClients}
        />
      )}
    </div>
  );
}

function CoachAccessManagementView({ clients }: { clients: CoachClient[] }) {
  const sortedClients = [...clients].sort((left, right) => {
    const leftDate = left.accessEndDate ? new Date(left.accessEndDate).getTime() : Number.POSITIVE_INFINITY;
    const rightDate = right.accessEndDate ? new Date(right.accessEndDate).getTime() : Number.POSITIVE_INFINITY;
    return leftDate - rightDate;
  });
  const relevantClients = sortedClients.filter((client) => {
    const accessInfo = getClientAccessInfo(client);
    return ["expiringSoon", "expired", "none"].includes(accessInfo.status);
  });

  return (
    <section className="coach-surface rounded-md p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Accesos</h2>
          <p className="mt-1 text-sm text-ink/55">Seguimiento simple de accesos activos, próximos a finalizar o sin fecha registrada.</p>
        </div>
        <span className="w-fit rounded-md border border-line bg-panel/60 px-3 py-1 text-xs font-semibold text-ink/60">
          {relevantClients.length} a revisar
        </span>
      </div>

      {relevantClients.length > 0 ? (
        <div className="mt-5 grid gap-3">
          {relevantClients.map((client) => {
            const accessInfo = getClientAccessInfo(client);

            return (
              <article className="rounded-md border border-line bg-panel/35 p-4" key={client.id}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="font-semibold text-ink">{client.name}</h3>
                    <p className="mt-1 text-sm text-ink/55">{client.modality || client.sport || "Sin modalidad"}</p>
                  </div>
                  <span className={`w-fit rounded-md border px-2.5 py-1 text-xs font-semibold ${accessInfo.badgeClass}`}>
                    {accessInfo.label}
                  </span>
                </div>
                <p className="mt-3 text-sm font-semibold text-ink/65">{accessInfo.text}</p>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="mt-5 rounded-md border border-dashed border-line bg-panel/35 p-5 text-sm font-semibold text-ink/55">
          Sin accesos próximos a finalizar, expirados o sin fecha registrada.
        </p>
      )}
    </section>
  );
}

function CoachClientsView({
  client,
  clients,
  onBack,
  onLoadDemoData,
  onOpenClientSheet,
  onOpenDashboard,
  onOpenDetails,
  onOpenTrainingSession,
  onRemoveDemoData,
  panel,
  setClients
}: {
  client: CoachClient | null;
  clients: CoachClient[];
  onBack: () => void;
  onLoadDemoData: () => void;
  onOpenClientSheet: (clientId: string, sheet: SheetId, assessmentGroupKeys?: string[]) => void;
  onOpenDashboard: (clientId: string) => void;
  onOpenDetails: (clientId: string) => void;
  onOpenTrainingSession: (clientId: string, target?: TargetTrainingSession) => void;
  onRemoveDemoData: () => void;
  panel: TrainerClientPanel;
  setClients: React.Dispatch<React.SetStateAction<CoachClient[]>>;
}) {
  const CLIENTS_PER_PAGE = 15;
  const [showNewClientForm, setShowNewClientForm] = useState(false);
  const [newClientStep, setNewClientStep] = useState(1);
  const [showSearch, setShowSearch] = useState(false);
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [goalFilter, setGoalFilter] = useState<"all" | "Salud" | "Rendimiento">("all");
  const [clientPage, setClientPage] = useState(1);
  const [newClientDraft, setNewClientDraft] = useState({
    age: 30,
    availability: "",
    availableEquipment: "",
    eventDate: "",
    eventName: "",
    eventNotes: "",
    goalType: "Rendimiento" as CoachClient["goalType"],
    injuries: "",
    initialNotes: "",
    modality: "General",
    name: "",
    objective: "",
    planningBlocks: [] as EditablePlanningBlock[],
    planningMethod: "" as PlanningMethod
  });
  const filteredClients = clients.filter((listedClient) => {
    const matchesGoal = goalFilter === "all" || listedClient.goalType === goalFilter;
    const query = searchTerm.trim().toLowerCase();
    const matchesSearch =
      query.length === 0 ||
      [listedClient.name, listedClient.modality, listedClient.status, listedClient.nextEvent]
        .join(" ")
        .toLowerCase()
        .includes(query);
    return matchesGoal && matchesSearch;
  });
  const reviewReferenceDate = new Date();
  reviewReferenceDate.setHours(0, 0, 0, 0);
  const reviewedClients = [...filteredClients]
    .sort((left, right) => left.name.localeCompare(right.name, "es", { sensitivity: "base" }))
    .map((listedClient) => {
      const nextSession = (listedClient.sessionRecords ?? [])
        .map((session) => {
          const rawDate = session.date?.trim();
          const date = rawDate
            ? new Date(/^\d{4}-\d{2}-\d{2}$/.test(rawDate) ? `${rawDate}T00:00:00` : rawDate)
            : null;
          return { date: date && !Number.isNaN(date.getTime()) ? date : null, session };
        })
        .filter((entry) =>
          entry.date &&
          entry.date >= reviewReferenceDate &&
          !hasRealSessionData(entry.session as ReviewSessionRecord)
        )
        .sort((left, right) => (left.date?.getTime() ?? 0) - (right.date?.getTime() ?? 0))[0]?.session ?? null;
      const review = getWeeklyCoachReview({
        nextSession: nextSession as WeeklyReviewSession | null,
        referenceDate: reviewReferenceDate,
        sessions: (listedClient.sessionRecords ?? []) as WeeklyReviewSession[]
      });

      return { listedClient, review };
    });
  const clientPageCount = Math.max(1, Math.ceil(reviewedClients.length / CLIENTS_PER_PAGE));
  const visibleClientPage = Math.min(clientPage, clientPageCount);
  const paginatedClients = reviewedClients.slice(
    (visibleClientPage - 1) * CLIENTS_PER_PAGE,
    visibleClientPage * CLIENTS_PER_PAGE
  );
  const clientPageItems: Array<number | "ellipsis-start" | "ellipsis-end"> = clientPageCount <= 7
    ? Array.from({ length: clientPageCount }, (_, index) => index + 1)
    : [
        1,
        ...(visibleClientPage > 3 ? ["ellipsis-start" as const] : []),
        ...Array.from(
          { length: Math.min(clientPageCount - 2, 3) },
          (_, index) => Math.max(2, Math.min(visibleClientPage - 1, clientPageCount - 3)) + index
        ),
        ...(visibleClientPage < clientPageCount - 2 ? ["ellipsis-end" as const] : []),
        clientPageCount
      ];

  useEffect(() => {
    if (clientPage > clientPageCount) setClientPage(clientPageCount);
  }, [clientPage, clientPageCount]);

  function resetNewClientDraft() {
    setNewClientDraft({
      age: 30,
      availability: "",
      availableEquipment: "",
      eventDate: "",
      eventName: "",
      eventNotes: "",
      goalType: "Rendimiento",
      injuries: "",
      initialNotes: "",
      modality: "General",
      name: "",
      objective: "",
      planningBlocks: [],
      planningMethod: ""
    });
    setNewClientStep(1);
  }

  function addClientMesocycle() {
    const nextIndex = newClientDraft.planningBlocks.length + 1;
    setNewClientDraft((draft) => ({
      ...draft,
      planningBlocks: [
        ...draft.planningBlocks,
        {
          durationWeeks: 4,
          id: `new-client-mesocycle-${Date.now()}`,
          mainMetrics: [],
          name: `Mesociclo ${nextIndex}`,
          notes: "",
          primaryObjective: draft.objective,
          secondaryObjective: "",
          weeklyDistribution: "Lineal"
        }
      ]
    }));
  }

  function updateClientMesocycle(blockId: string, updates: Partial<EditablePlanningBlock>) {
    setNewClientDraft((draft) => ({
      ...draft,
      planningBlocks: draft.planningBlocks.map((block) => block.id === blockId ? { ...block, ...updates } : block)
    }));
  }

  function deleteClientMesocycle(blockId: string) {
    setNewClientDraft((draft) => ({
      ...draft,
      planningBlocks: draft.planningBlocks.filter((block) => block.id !== blockId)
    }));
  }

  function buildClientId(name: string) {
    const baseId = name
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || `cliente-${Date.now()}`;
    if (!clients.some((listedClient) => listedClient.id === baseId)) return baseId;
    return `${baseId}-${Date.now()}`;
  }

  function addClient() {
    const name = newClientDraft.name.trim();
    if (!name) return;

    const id = buildClientId(name);
    const firstBlock = newClientDraft.planningBlocks[0] ?? null;
    const planningBlocks = newClientDraft.planningBlocks.map((block) => ({
      ...block,
      mainMetrics: [...block.mainMetrics]
    }));
    const nextEvent = newClientDraft.eventName.trim()
      ? `${newClientDraft.eventName.trim()}${newClientDraft.eventDate ? ` - ${newClientDraft.eventDate}` : ""}`
      : "Sin evento definido";
    const initialOnboarding: ClientOnboarding = {
      completed: false,
      equipmentAccess: {
        availableEquipment: splitOnboardingList(newClientDraft.availableEquipment),
        equipmentNotes: newClientDraft.availableEquipment.trim()
      },
      goals: {
        mainGoal: newClientDraft.objective.trim(),
        notes: newClientDraft.eventNotes.trim(),
        priority: newClientDraft.goalType === "Rendimiento" ? "performance" : "health",
        targetDate: newClientDraft.eventDate
      },
      limitations: {
        injuries: newClientDraft.injuries.trim()
      },
      sportProfile: {
        nextCompetitionDate: newClientDraft.eventDate,
        nextCompetitionName: newClientDraft.eventName.trim(),
        primarySport: newClientDraft.modality,
        sportCategory: "other"
      },
      trainingAvailability: {
        scheduleNotes: newClientDraft.availability.trim()
      }
    };

    const createdClient: CoachClient = {
      activeBlocks: planningBlocks.length > 0 ? planningBlocks.map((block) => block.name) : ["Sin asignar"],
      age: newClientDraft.age,
      assessments: [],
      availability: newClientDraft.availability.trim() || "Pendiente",
      availableEquipment: newClientDraft.availableEquipment.trim() || "Pendiente",
      business: {
        joinedAt: new Date().toISOString().slice(0, 10),
        status: "active",
        statusChangedAt: new Date().toISOString().slice(0, 10)
      },
      chronicLoad: 0,
      coachNotes: newClientDraft.initialNotes.trim() || "Nuevo cliente pendiente de completar ficha inicial.",
      dailyLoads: [0, 0, 0, 0, 0, 0, 0],
      goalType: newClientDraft.goalType,
      history: "Pendiente de completar.",
      hooper: { sleep: 0, fatigue: 0, stress: 0, soreness: 0, mood: 0 },
      id,
      intakeQuestionnaire: buildInitialIntakeQuestionnaire(),
      injuries: newClientDraft.injuries.trim() || "Pendiente de completar.",
      lastActivity: "Sin sesiones registradas",
      level: "Pendiente",
      loadMetric: "Sin datos de carga",
      metrics: ["Sin métricas registradas"],
      modality: newClientDraft.modality,
      name,
      nextEvent,
      onboarding: initialOnboarding,
      planning: {
        blocks: planningBlocks,
        currentBlock: firstBlock?.name || "Sin asignar",
        currentWeek: "Pendiente",
        distribution: firstBlock?.weeklyDistribution || "Pendiente",
        eventDate: newClientDraft.eventDate,
        eventName: newClientDraft.eventName,
        eventNotes: newClientDraft.eventNotes,
        method: newClientDraft.planningMethod,
        nextSessions: [],
        primaryGoal: firstBlock?.primaryObjective || newClientDraft.objective || "Pendiente",
        secondaryGoal: firstBlock?.secondaryObjective || "Pendiente"
      },
      readiness: 0,
      recentSessions: [],
      sessionRecords: [],
      sport: newClientDraft.modality,
      status: "Ficha pendiente"
    };

    setClients((currentClients) => [createdClient, ...currentClients]);
    resetNewClientDraft();
    setShowNewClientForm(false);
  }

  if (panel === "dashboard") {
    if (!client) return <SelectClientFirst onGoClients={onBack} />;

    return (
      <ClientDashboardView
        client={client}
        onBack={onBack}
        onDeleteDecision={(decisionId) =>
          setClients((currentClients) =>
            currentClients.map((listedClient) => listedClient.id === client.id
              ? { ...listedClient, decisionLog: (listedClient.decisionLog ?? []).filter((entry) => entry.id !== decisionId) }
              : listedClient
            )
          )
        }
        onOpenClientSheet={onOpenClientSheet}
        onOpenDetails={() => onOpenDetails(client.id)}
        onOpenTrainingSession={onOpenTrainingSession}
        onSaveDecision={(entry) =>
          setClients((currentClients) =>
            currentClients.map((listedClient) => listedClient.id === client.id
              ? { ...listedClient, decisionLog: [entry, ...(listedClient.decisionLog ?? [])] }
              : listedClient
            )
          )
        }
      />
    );
  }

  if (panel === "details") {
    if (!client) return <SelectClientFirst onGoClients={onBack} />;

    return (
      <ClientDetailsView
        client={client}
        onBack={onBack}
        onUpdateClient={(updatedClient) =>
          setClients((currentClients) =>
            currentClients.map((listedClient) =>
              listedClient.id === updatedClient.id ? updatedClient : listedClient
            )
          )
        }
      />
    );
  }

  return (
    <>
      {showNewClientForm ? (
        <section className="coach-surface mt-4 rounded-md p-4">
          <div className="rounded-md border border-line bg-panel/45 p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h3 className="font-semibold text-ink">Nuevo cliente</h3>
                <p className="mt-1 text-sm text-ink/55">Paso {newClientStep} de 4</p>
              </div>
              <div className="flex gap-2">
                {[1, 2, 3, 4].map((step) => (
                  <button
                    className={`size-8 rounded-md text-sm font-semibold ${
                      newClientStep === step ? "bg-ink text-white" : "border border-line bg-white text-ink/60"
                    }`}
                    key={step}
                    onClick={() => setNewClientStep(step)}
                    type="button"
                  >
                    {step}
                  </button>
                ))}
              </div>
            </div>

            {newClientStep === 1 && (
              <div className="mt-4 grid gap-3 md:grid-cols-4">
                <label className="space-y-2 text-sm font-medium text-ink/75 md:col-span-2">
                  Nombre
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, name: event.target.value }))}
                    placeholder="Nombre completo"
                    value={newClientDraft.name}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Edad
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    min={1}
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, age: Number(event.target.value) }))}
                    type="number"
                    value={newClientDraft.age}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Contexto
                  <select
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, goalType: event.target.value as CoachClient["goalType"] }))}
                    value={newClientDraft.goalType}
                  >
                    <option>Rendimiento</option>
                    <option>Salud</option>
                  </select>
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75 md:col-span-2">
                  Disciplina / deporte
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, modality: event.target.value }))}
                    placeholder="Ej. Running, fuerza, salud..."
                    value={newClientDraft.modality}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75 md:col-span-2">
                  Disponibilidad semanal
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, availability: event.target.value }))}
                    placeholder="Ej: 3 días/semana, 60 min por sesión"
                    value={newClientDraft.availability}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75 md:col-span-2">
                  Material disponible
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, availableEquipment: event.target.value }))}
                    placeholder="Ej: gimnasio completo, mancuernas, barra, poleas"
                    value={newClientDraft.availableEquipment}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75 md:col-span-2">
                  Lesiones o limitaciones
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, injuries: event.target.value }))}
                    placeholder="Ej. tendinopatía, dolor lumbar, sin limitaciones..."
                    value={newClientDraft.injuries}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75 md:col-span-4">
                  Notas iniciales
                  <textarea
                    className="min-h-20 w-full rounded-md border border-line bg-white px-3 py-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, initialNotes: event.target.value }))}
                    placeholder="Notas del entrenador"
                    value={newClientDraft.initialNotes}
                  />
                </label>
              </div>
            )}

            {newClientStep === 2 && (
              <div className="mt-4 grid gap-3 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Objetivo principal
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, objective: event.target.value }))}
                    placeholder="Ej. fuerza máxima, salud metabólica, 10K..."
                    value={newClientDraft.objective}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Próxima competición / test / pico de forma
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, eventName: event.target.value }))}
                    placeholder="Ej. Test fuerza máxima"
                    value={newClientDraft.eventName}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Fecha objetivo
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, eventDate: event.target.value }))}
                    type="date"
                    value={newClientDraft.eventDate}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Notas del objetivo
                  <input
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, eventNotes: event.target.value }))}
                    placeholder="Prioridades, restricciones, fecha flexible..."
                    value={newClientDraft.eventNotes}
                  />
                </label>
              </div>
            )}

            {newClientStep === 3 && (
              <div className="mt-4 grid gap-4">
                <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Modelo de periodización
                  <select
                    className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setNewClientDraft((draft) => ({ ...draft, planningMethod: event.target.value as PlanningMethod }))}
                    value={newClientDraft.planningMethod}
                  >
                    <option value="">Sin seleccionar</option>
                    <option value="linear">Lineal</option>
                    <option value="undulating">Ondulante</option>
                    <option value="block">Bloques</option>
                    <option value="flexible">Flexible</option>
                  </select>
                </label>
                <div className="space-y-2 text-sm font-medium text-ink/75">
                  Número de mesociclos
                  <div className="flex h-11 items-center rounded-md border border-line bg-white px-3 text-lg font-semibold text-ink">
                    {newClientDraft.planningBlocks.length}
                  </div>
                </div>
                </div>

                <button
                  className="inline-flex h-10 w-fit items-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-white"
                  onClick={addClientMesocycle}
                  type="button"
                >
                  <Plus size={16} />
                  Añadir mesociclo
                </button>

                {newClientDraft.planningBlocks.length === 0 ? (
                  <div className="rounded-md bg-white px-3 py-3 text-sm text-ink/60">
                    Puedes crear el cliente sin mesociclos y completar la planificación después.
                  </div>
                ) : (
                  <div className="grid gap-3">
                    {newClientDraft.planningBlocks.map((block, index) => (
                      <section className="rounded-md border border-line bg-white p-4" key={block.id}>
                        <div className="mb-3 flex items-center justify-between gap-3">
                          <h4 className="font-semibold text-ink">Mesociclo {index + 1}</h4>
                          <button
                            aria-label="Eliminar mesociclo"
                            className="rounded-md border border-red-200 bg-red-50 p-2 text-red-700"
                            onClick={() => deleteClientMesocycle(block.id)}
                            type="button"
                          >
                            <Trash2 size={16} />
                          </button>
                        </div>
                        <div className="grid gap-3 md:grid-cols-2">
                          <label className="space-y-2 text-sm font-medium text-ink/75">
                            Nombre
                            <input
                              className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                              onChange={(event) => updateClientMesocycle(block.id, { name: event.target.value })}
                              value={block.name}
                            />
                          </label>
                          <label className="space-y-2 text-sm font-medium text-ink/75">
                            Duración
                            <input
                              className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                              min={1}
                              onChange={(event) => updateClientMesocycle(block.id, { durationWeeks: Number(event.target.value) })}
                              type="number"
                              value={block.durationWeeks}
                            />
                          </label>
                          <label className="space-y-2 text-sm font-medium text-ink/75">
                            Objetivo principal
                            <input
                              className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                              onChange={(event) => updateClientMesocycle(block.id, { primaryObjective: event.target.value })}
                              value={block.primaryObjective}
                            />
                          </label>
                          <label className="space-y-2 text-sm font-medium text-ink/75">
                            Objetivo secundario
                            <input
                              className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                              onChange={(event) => updateClientMesocycle(block.id, { secondaryObjective: event.target.value })}
                              value={block.secondaryObjective}
                            />
                          </label>
                          <label className="space-y-2 text-sm font-medium text-ink/75">
                            Distribución semanal
                            <select
                              className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                              onChange={(event) => updateClientMesocycle(block.id, { weeklyDistribution: event.target.value as WeeklyDistribution })}
                              value={block.weeklyDistribution}
                            >
                              {planningConfig.weeklyDistributionOptions.map((distribution) => (
                                <option key={distribution}>{distribution}</option>
                              ))}
                            </select>
                          </label>
                          <label className="space-y-2 text-sm font-medium text-ink/75">
                            Notas
                            <textarea
                              className="min-h-10 w-full rounded-md border border-line bg-panel/35 px-3 py-2 text-ink outline-none focus:border-moss"
                              onChange={(event) => updateClientMesocycle(block.id, { notes: event.target.value })}
                              placeholder="Notas del mesociclo"
                              value={block.notes}
                            />
                          </label>
                        </div>
                      </section>
                    ))}
                  </div>
                )}
              </div>
            )}

            {newClientStep === 4 && (
              <div className="mt-4 grid gap-3 lg:grid-cols-3">
                <div className="rounded-md border border-line bg-white p-4 shadow-soft">
                  <h4 className="font-semibold text-ink">Datos del cliente</h4>
                  <div className="mt-3 grid gap-2 text-sm text-ink/65">
                    <p><span className="font-semibold text-ink">Nombre:</span> {newClientDraft.name || "Sin nombre"}</p>
                    <p><span className="font-semibold text-ink">Edad:</span> {newClientDraft.age} años</p>
                    <p><span className="font-semibold text-ink">Disciplina:</span> {newClientDraft.modality}</p>
                    <p><span className="font-semibold text-ink">Contexto:</span> {newClientDraft.goalType}</p>
                    <p><span className="font-semibold text-ink">Disponibilidad:</span> {newClientDraft.availability || "Pendiente"}</p>
                    <p><span className="font-semibold text-ink">Material:</span> {newClientDraft.availableEquipment || "Pendiente"}</p>
                  </div>
                </div>
                <div className="rounded-md border border-line bg-white p-4 shadow-soft">
                  <h4 className="font-semibold text-ink">Objetivo</h4>
                  <div className="mt-3 grid gap-2 text-sm text-ink/65">
                    <p><span className="font-semibold text-ink">Objetivo principal:</span> {newClientDraft.objective || "Sin definir"}</p>
                    <p><span className="font-semibold text-ink">Evento:</span> {newClientDraft.eventName || "Sin evento definido"}</p>
                    <p><span className="font-semibold text-ink">Fecha:</span> {newClientDraft.eventDate || "Sin fecha"}</p>
                    {newClientDraft.eventNotes ? (
                      <p><span className="font-semibold text-ink">Notas:</span> {newClientDraft.eventNotes}</p>
                    ) : null}
                  </div>
                </div>
                <div className="rounded-md border border-line bg-white p-4 shadow-soft">
                  <h4 className="font-semibold text-ink">Planificación inicial</h4>
                  <div className="mt-3 grid gap-2 text-sm text-ink/65">
                    <p><span className="font-semibold text-ink">Modelo:</span> {newClientDraft.planningMethod ? getPlanningMethodLabel(newClientDraft.planningMethod) : "Sin modelo"}</p>
                    <p><span className="font-semibold text-ink">Mesociclos:</span> {newClientDraft.planningBlocks.length}</p>
                    <p><span className="font-semibold text-ink">Bloque inicial:</span> {newClientDraft.planningBlocks[0]?.name ?? "Sin asignar"}</p>
                    {newClientDraft.planningBlocks.length > 0 ? (
                      <div className="mt-1 grid gap-1">
                        {newClientDraft.planningBlocks.map((block, index) => (
                          <p className="rounded-md bg-panel/45 px-2 py-1" key={block.id}>
                            Mesociclo {index + 1} · {block.durationWeeks} semanas
                          </p>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </div>
              </div>
            )}

            <div className="mt-5 flex flex-wrap justify-between gap-2">
              <button
                className="h-10 rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink/70"
                onClick={() => {
                  resetNewClientDraft();
                  setShowNewClientForm(false);
                }}
                type="button"
              >
                Cancelar
              </button>
              <div className="flex gap-2">
                <button
                  className="h-10 rounded-md border border-line bg-white px-4 text-sm font-semibold text-ink/70 disabled:opacity-40"
                  disabled={newClientStep === 1}
                  onClick={() => setNewClientStep((step) => Math.max(1, step - 1))}
                  type="button"
                >
                  Anterior
                </button>
                {newClientStep < 4 ? (
                  <button
                    className="h-10 rounded-md bg-ink px-4 text-sm font-semibold text-white"
                    onClick={() => setNewClientStep((step) => Math.min(4, step + 1))}
                    type="button"
                  >
                    Siguiente
                  </button>
                ) : (
                  <button
                    className="h-10 rounded-md bg-ink px-4 text-sm font-semibold text-white disabled:opacity-40"
                    disabled={!newClientDraft.name.trim()}
                    onClick={addClient}
                    type="button"
                  >
                    Crear cliente
                  </button>
                )}
              </div>
            </div>
          </div>
        </section>
      ) : null}

      <section className="coach-subtle-card mt-4 rounded-md px-4 py-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-sm font-semibold text-ink">Datos demo</h2>
            <p className="mt-1 text-xs font-medium text-ink/50">
              Carga o elimina solo el Cliente Demo para probar graficos sin tocar clientes reales.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="h-9 rounded-md bg-ink px-3 text-xs font-semibold text-white"
              onClick={onLoadDemoData}
              type="button"
            >
              Cargar datos demo
            </button>
            <button
              className="h-9 rounded-md border border-line bg-white px-3 text-xs font-semibold text-ink/70"
              onClick={onRemoveDemoData}
              type="button"
            >
              Eliminar datos demo
            </button>
          </div>
        </div>
      </section>

      <section className="coach-surface mt-4 rounded-md p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Clientes registrados</h2>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md bg-gradient-to-br from-steel to-moss px-3 text-sm font-semibold text-white transition hover:opacity-95"
              onClick={() => setShowNewClientForm((current) => !current)}
              type="button"
            >
              <Plus size={18} />
              Añadir cliente
            </button>
            <button
              aria-label="Buscar cliente"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink/70"
              onClick={() => setShowSearch((current) => !current)}
              title="Buscar cliente"
              type="button"
            >
              <Search size={18} />
              Buscar
            </button>
            <button
              aria-label="Filtros"
              className="inline-flex h-10 items-center justify-center gap-2 rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink/70"
              onClick={() => setShowFilters((current) => !current)}
              title="Filtros"
              type="button"
            >
              <Settings2 size={18} />
              Filtrar
            </button>
          </div>
        </div>

        {(showSearch || showFilters) && (
          <div className="mt-4 grid gap-3 md:grid-cols-[1fr_auto] md:items-end">
            {showSearch && (
              <label className="space-y-2 text-sm font-medium text-ink/75">
                Buscar por nombre, deporte, estado o evento
                <input
                  className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                  onChange={(event) => {
                    setSearchTerm(event.target.value);
                    setClientPage(1);
                  }}
                  placeholder="Ej. Lucia, running, carga alta..."
                  value={searchTerm}
                />
              </label>
            )}
            {showFilters && (
              <div className="flex flex-wrap gap-2">
                {[
                  { label: "Todos", value: "all" },
                  { label: "Salud", value: "Salud" },
                  { label: "Rendimiento", value: "Rendimiento" }
                ].map((filter) => (
                  <button
                    className={`h-11 rounded-md px-4 text-sm font-semibold ${
                      goalFilter === filter.value
                        ? "bg-ink text-white"
                        : "border border-line bg-white text-ink/70"
                    }`}
                    key={filter.value}
                    onClick={() => {
                      setGoalFilter(filter.value as typeof goalFilter);
                      setClientPage(1);
                    }}
                    type="button"
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {clientPageCount > 1 ? (
          <div className="mt-4 flex flex-wrap items-center justify-end gap-1.5" aria-label="Paginación de clientes">
            {clientPageItems.map((pageItem) => pageItem === "ellipsis-start" || pageItem === "ellipsis-end" ? (
              <span className="px-1 text-sm text-ink/45" key={pageItem} aria-hidden="true">…</span>
            ) : (
              <button
                aria-current={pageItem === visibleClientPage ? "page" : undefined}
                aria-label={`Página ${pageItem}`}
                className={`inline-flex size-9 items-center justify-center rounded-md border text-sm font-semibold transition ${
                  pageItem === visibleClientPage
                    ? "border-ink bg-ink text-white"
                    : "border-line bg-white text-ink/70 hover:border-moss/50 hover:text-ink"
                }`}
                key={pageItem}
                onClick={() => setClientPage(pageItem)}
                type="button"
              >
                {pageItem}
              </button>
            ))}
          </div>
        ) : null}

        <div className="mt-4 space-y-2">
          {paginatedClients.map(({ listedClient, review }) => {
            const onboardingCompletion = getOnboardingCompletion(listedClient);
            const reviewStyle = getWeeklyReviewStyle(review.level);
            const accessInfo = getClientAccessInfo(listedClient);
            const accessHasEnded = accessInfo.status === "expired";

            return (
              <article
                className="coach-subtle-card rounded-md px-3 py-2.5 transition hover:border-moss/40 sm:px-4"
                key={listedClient.id}
              >
                <div className="flex min-w-0 flex-col gap-2.5 lg:flex-row lg:flex-wrap lg:items-center lg:justify-between lg:gap-4">
                  <div className="min-w-0 flex-1 lg:basis-48">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <h3 className="min-w-0 break-words text-sm font-semibold text-ink sm:text-base">{listedClient.name}</h3>
                      <span className={`inline-flex shrink-0 items-center gap-1.5 rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        accessHasEnded
                          ? "border border-red-200 bg-red-50 text-red-700"
                          : reviewStyle.badgeClassName
                      }`}>
                        <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${accessHasEnded ? "bg-red-500" : reviewStyle.dotClassName}`} />
                        {accessHasEnded ? accessInfo.label : review.label}
                      </span>
                    </div>
                    {!accessHasEnded && review.primaryReason?.label ? (
                      <p className="mt-1 truncate text-xs text-ink/60" title={review.primaryReason.label}>{review.primaryReason.label}</p>
                    ) : null}
                  </div>
                  <div className="flex min-w-0 flex-wrap items-center gap-1.5 lg:justify-end">
                  <button
                    className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white"
                    onClick={() => onOpenDashboard(listedClient.id)}
                    type="button"
                  >
                    Abrir seguimiento
                  </button>
                  <button
                    aria-label={`Información de ${listedClient.name}`}
                    className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/70"
                    onClick={() => onOpenDetails(listedClient.id)}
                    title={`Información de ${listedClient.name}`}
                    type="button"
                  >
                    Información
                  </button>
                  <button
                    className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/70"
                    onClick={() => onOpenClientSheet(listedClient.id, "assessments")}
                    type="button"
                  >
                    Valoraciones
                  </button>
                  <button
                    className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/70"
                    onClick={() => onOpenClientSheet(listedClient.id, "planning")}
                    type="button"
                  >
                    Planificación
                  </button>
                  <button
                    className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-ink/70"
                    onClick={() => onOpenClientSheet(listedClient.id, "training")}
                    type="button"
                  >
                    Sesiones
                  </button>
                  {!onboardingCompletion.isComplete ? (
                    <button
                      className="rounded-md border border-moss/30 bg-mint px-2.5 py-1.5 text-xs font-semibold text-moss"
                      onClick={() => onOpenDetails(listedClient.id)}
                      type="button"
                    >
                      Completar ficha
                    </button>
                  ) : null}
                  </div>
                </div>
              </article>
            );
          })}
          {filteredClients.length === 0 && (
            <div className="rounded-md border border-line bg-panel/35 p-5 text-center text-sm text-ink/55">
              No hay clientes que coincidan con la busqueda o el filtro.
            </div>
          )}
        </div>
      </section>

    </>
  );
}

function ClientInfoCard({ className = "", label, value }: { className?: string; label: string; value: string }) {
  return (
    <article className={`coach-metric-card min-w-0 rounded-md px-3.5 py-3 ${className}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">{label}</p>
      <p className="mt-1 break-words text-sm font-semibold text-ink">{value}</p>
    </article>
  );
}

function CoachInfoModal({
  children,
  onClose,
  title
}: {
  children: ReactNode;
  onClose: () => void;
  title: string;
}) {
  return (
    <div className="assessment-modal-overlay" onClick={onClose} role="presentation">
      <section
        aria-label={title}
        aria-modal="true"
        className="assessment-modal-panel max-w-5xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="assessment-modal-header sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4">
          <h3 className="text-xl font-semibold text-ink">{title}</h3>
          <button
            aria-label="Cerrar"
            className="grid size-9 place-items-center rounded-md border border-line bg-panel text-ink/70 transition hover:bg-mint"
            onClick={onClose}
            type="button"
          >
            <X size={16} />
          </button>
        </header>
        <div className="assessment-modal-body grid gap-4 px-5 py-5">
          {children}
        </div>
      </section>
    </div>
  );
}

function MetricPill({ label, status, value }: { label: string; status: string; value: string }) {
  return (
    <article className={`rounded-md border p-3 ${clientStatusClass(status)}`}>
      <p className="text-xs font-semibold opacity-75">{label}</p>
      <p className="mt-1 text-lg font-semibold">{value}</p>
      <p className="mt-1 text-xs font-semibold">{status}</p>
    </article>
  );
}

function ClientDetailsView({
  client,
  onBack,
  onUpdateClient
}: {
  client: CoachClient;
  onBack: () => void;
  onUpdateClient: (updatedClient: CoachClient) => void;
}) {
  const createDetailsDraft = (sourceClient: CoachClient) => ({
    age: String(sourceClient.age ?? ""),
    availableEquipment: sourceClient.availableEquipment ?? "",
    availability: sourceClient.availability ?? "",
    baselineBodyComposition: sourceClient.onboarding?.baselineTests?.bodyComposition ?? "",
    baselineEnduranceTests: sourceClient.onboarding?.baselineTests?.enduranceTests ?? "",
    baselineMobilityTests: sourceClient.onboarding?.baselineTests?.mobilityTests ?? "",
    baselineOtherTests: sourceClient.onboarding?.baselineTests?.otherTests ?? "",
    baselineStrengthTests: sourceClient.onboarding?.baselineTests?.strengthTests ?? "",
    coachNotes: sourceClient.coachNotes ?? "",
    communicationNotes: sourceClient.onboarding?.communication?.notes ?? "",
    competitiveLevel: sourceClient.onboarding?.sportProfile?.competitiveLevel ?? "",
    completed: sourceClient.onboarding?.completed ?? false,
    contraindications: sourceClient.onboarding?.limitations?.contraindications ?? "",
    equipmentList: joinOnboardingList(sourceClient.onboarding?.equipmentAccess?.availableEquipment),
    equipmentNotes: sourceClient.onboarding?.equipmentAccess?.equipmentNotes ?? "",
    eventDate: sourceClient.planning.eventDate ?? "",
    eventName: sourceClient.planning.eventName ?? "",
    eventNotes: sourceClient.planning.eventNotes ?? "",
    feedbackFrequency: sourceClient.onboarding?.communication?.feedbackFrequency ?? "",
    goalType: sourceClient.goalType,
    gymAccess: sourceClient.onboarding?.equipmentAccess?.gymAccess ?? false,
    homeTraining: sourceClient.onboarding?.equipmentAccess?.homeTraining ?? false,
    injuries: sourceClient.injuries ?? "",
    mainGoal: sourceClient.onboarding?.goals?.mainGoal ?? sourceClient.planning.primaryGoal ?? "",
    medicalNotes: sourceClient.onboarding?.limitations?.medicalNotes ?? "",
    modality: sourceClient.modality ?? sourceClient.sport ?? "",
    movementLimitations: sourceClient.onboarding?.limitations?.movementLimitations ?? "",
    name: sourceClient.name ?? "",
    nextCompetitionDate: sourceClient.onboarding?.sportProfile?.nextCompetitionDate ?? sourceClient.planning.eventDate ?? "",
    nextCompetitionName: sourceClient.onboarding?.sportProfile?.nextCompetitionName ?? sourceClient.planning.eventName ?? "",
    onboardingInjuries: sourceClient.onboarding?.limitations?.injuries ?? sourceClient.injuries ?? "",
    painAreas: joinOnboardingList(sourceClient.onboarding?.limitations?.painAreas),
    preferredContact: sourceClient.onboarding?.communication?.preferredContact ?? "",
    preferredTrainingDays: joinOnboardingList(sourceClient.onboarding?.trainingAvailability?.preferredTrainingDays),
    primaryGoal: sourceClient.planning.primaryGoal ?? "",
    priority: sourceClient.onboarding?.goals?.priority ?? "",
    scheduleNotes: sourceClient.onboarding?.trainingAvailability?.scheduleNotes ?? "",
    secondaryGoal: sourceClient.onboarding?.goals?.secondaryGoal ?? sourceClient.planning.secondaryGoal ?? "",
    secondarySports: joinOnboardingList(sourceClient.onboarding?.sportProfile?.secondarySports),
    sessionDurationMinutes: sourceClient.onboarding?.trainingAvailability?.sessionDurationMinutes ? String(sourceClient.onboarding.trainingAvailability.sessionDurationMinutes) : "",
    sex: sourceClient.sex ?? "prefer_not_to_say",
    sportCategory: sourceClient.onboarding?.sportProfile?.sportCategory ?? "",
    targetDate: sourceClient.onboarding?.goals?.targetDate ?? sourceClient.planning.eventDate ?? "",
    trainingDaysPerWeek: sourceClient.onboarding?.trainingAvailability?.daysPerWeek ? String(sourceClient.onboarding.trainingAvailability.daysPerWeek) : "",
    status: sourceClient.status ?? ""
  });
  const [isEditing, setIsEditing] = useState(false);
  const [activeInfoPanel, setActiveInfoPanel] = useState<"anamnesis" | "details" | "intake" | "notes" | null>(null);
  const [draft, setDraft] = useState(() => createDetailsDraft(client));
  const [accessDraft, setAccessDraft] = useState({
    accessEndDate: client.accessEndDate ?? "",
    accessStartDate: client.accessStartDate ?? ""
  });
  const [performanceTestDraft, setPerformanceTestDraft] = useState({
    category: "strength" as PerformanceTestCategory,
    customTestName: "",
    date: new Date().toISOString().slice(0, 10),
    notes: "",
    suggestedTestName: performanceTestSuggestions.strength[0] ?? "",
    unit: "",
    value: ""
  });
  const [privateNoteDraft, setPrivateNoteDraft] = useState<{
    category: CoachPrivateNoteCategory;
    text: string;
    title: string;
  }>({
    category: "training",
    text: "",
    title: ""
  });
  const [editingPrivateNoteId, setEditingPrivateNoteId] = useState<string | null>(null);
  const [businessDraft, setBusinessDraft] = useState({
    acquisitionSource: getClientAcquisitionSource(client),
    acquisitionSourceDetail: client.business?.acquisitionSourceDetail ?? "",
    exitReason: client.business?.exitReason ?? "",
    joinedAt: getClientJoinedAt(client),
    status: getClientBusinessStatus(client),
    statusChangedAt: client.business?.statusChangedAt ?? ""
  });

  useEffect(() => {
    setDraft(createDetailsDraft(client));
    setAccessDraft({
      accessEndDate: client.accessEndDate ?? "",
      accessStartDate: client.accessStartDate ?? ""
    });
    setBusinessDraft({
      acquisitionSource: getClientAcquisitionSource(client),
      acquisitionSourceDetail: client.business?.acquisitionSourceDetail ?? "",
      exitReason: client.business?.exitReason ?? "",
      joinedAt: getClientJoinedAt(client),
      status: getClientBusinessStatus(client),
      statusChangedAt: client.business?.statusChangedAt ?? ""
    });
    setPerformanceTestDraft({
      category: "strength",
      customTestName: "",
      date: new Date().toISOString().slice(0, 10),
      notes: "",
      suggestedTestName: performanceTestSuggestions.strength[0] ?? "",
      unit: "",
      value: ""
    });
    setPrivateNoteDraft({
      category: "training",
      text: "",
      title: ""
    });
    setEditingPrivateNoteId(null);
    setIsEditing(false);
    setActiveInfoPanel(null);
  }, [client]);

  const displayValue = (value?: number | string | null) => {
    if (value === undefined || value === null || String(value).trim() === "") return "Sin especificar";
    return String(value);
  };

  const updateDraft = (field: keyof typeof draft, value: string) => {
    setDraft((currentDraft) => ({ ...currentDraft, [field]: value }));
  };
  const updatePerformanceTestDraft = (field: keyof typeof performanceTestDraft, value: string) => {
    setPerformanceTestDraft((currentDraft) => {
      if (field === "category") {
        const category = value as PerformanceTestCategory;
        return {
          ...currentDraft,
          category,
          customTestName: "",
          suggestedTestName: performanceTestSuggestions[category][0] ?? ""
        };
      }

      return { ...currentDraft, [field]: value };
    });
  };

  const handleAddPerformanceTest = () => {
    const testName = performanceTestDraft.customTestName.trim() || performanceTestDraft.suggestedTestName.trim();
    const value = performanceTestDraft.value.trim();
    if (!testName || !value) return;

    const entry: PerformanceTestEntry = {
      category: performanceTestDraft.category,
      date: performanceTestDraft.date || new Date().toISOString().slice(0, 10),
      id: `performance-test-${Date.now()}`,
      notes: performanceTestDraft.notes.trim() || undefined,
      testName,
      unit: performanceTestDraft.unit.trim() || undefined,
      value
    };

    onUpdateClient({
      ...client,
      performanceTests: {
        entries: [entry, ...(client.performanceTests?.entries ?? [])]
      }
    });
    setPerformanceTestDraft((currentDraft) => ({
      ...currentDraft,
      customTestName: "",
      date: new Date().toISOString().slice(0, 10),
      notes: "",
      unit: "",
      value: ""
    }));
  };

  const handleDeletePerformanceTest = (entryId: string) => {
    onUpdateClient({
      ...client,
      performanceTests: {
        entries: (client.performanceTests?.entries ?? []).filter((entry) => entry.id !== entryId)
      }
    });
  };

  const sortedPrivateNotes = [...(client.coachPrivateNotes ?? [])].sort((left, right) => {
    if (Boolean(left.pinned) !== Boolean(right.pinned)) return left.pinned ? -1 : 1;
    return new Date(right.updatedAt ?? right.createdAt).getTime() - new Date(left.updatedAt ?? left.createdAt).getTime();
  });

  const resetPrivateNoteDraft = () => {
    setPrivateNoteDraft({ category: "training", text: "", title: "" });
    setEditingPrivateNoteId(null);
  };

  const handleSavePrivateNote = () => {
    const text = privateNoteDraft.text.trim();
    if (!text) return;

    const now = new Date().toISOString();
    const currentNotes = client.coachPrivateNotes ?? [];
    const nextNotes = editingPrivateNoteId
      ? currentNotes.map((note) =>
          note.id === editingPrivateNoteId
            ? {
                ...note,
                category: privateNoteDraft.category,
                text,
                title: privateNoteDraft.title.trim() || undefined,
                updatedAt: now
              }
            : note
        )
      : [
          {
            category: privateNoteDraft.category,
            createdAt: now,
            id: `coach-private-note-${Date.now()}`,
            text,
            title: privateNoteDraft.title.trim() || undefined
          },
          ...currentNotes
        ];

    onUpdateClient({
      ...client,
      coachPrivateNotes: nextNotes
    });
    resetPrivateNoteDraft();
  };

  const handleEditPrivateNote = (note: CoachPrivateNote) => {
    setEditingPrivateNoteId(note.id);
    setPrivateNoteDraft({
      category: note.category ?? "other",
      text: note.text,
      title: note.title ?? ""
    });
  };

  const handleDeletePrivateNote = (noteId: string) => {
    if (typeof window !== "undefined" && !window.confirm("¿Eliminar esta nota interna?")) return;
    onUpdateClient({
      ...client,
      coachPrivateNotes: (client.coachPrivateNotes ?? []).filter((note) => note.id !== noteId)
    });
    if (editingPrivateNoteId === noteId) resetPrivateNoteDraft();
  };

  const handleTogglePrivateNotePin = (noteId: string) => {
    onUpdateClient({
      ...client,
      coachPrivateNotes: (client.coachPrivateNotes ?? []).map((note) =>
        note.id === noteId
          ? {
              ...note,
              pinned: !note.pinned,
              updatedAt: new Date().toISOString()
            }
          : note
      )
    });
  };

  const handleCancel = () => {
    setDraft(createDetailsDraft(client));
    setBusinessDraft({
      acquisitionSource: getClientAcquisitionSource(client),
      acquisitionSourceDetail: client.business?.acquisitionSourceDetail ?? "",
      exitReason: client.business?.exitReason ?? "",
      joinedAt: getClientJoinedAt(client),
      status: getClientBusinessStatus(client),
      statusChangedAt: client.business?.statusChangedAt ?? ""
    });
    setIsEditing(false);
  };

  const handleSave = () => {
    const parsedAge = Number(draft.age);
    const parsedDaysPerWeek = Number(draft.trainingDaysPerWeek);
    const parsedSessionDuration = Number(draft.sessionDurationMinutes);
    const cleanEventName = draft.eventName.trim();
    const cleanEventDate = draft.eventDate.trim();
    const onboarding: ClientOnboarding = {
      baselineTests: {
        bodyComposition: draft.baselineBodyComposition.trim(),
        enduranceTests: draft.baselineEnduranceTests.trim(),
        mobilityTests: draft.baselineMobilityTests.trim(),
        otherTests: draft.baselineOtherTests.trim(),
        strengthTests: draft.baselineStrengthTests.trim()
      },
      communication: {
        feedbackFrequency: draft.feedbackFrequency as NonNullable<ClientOnboarding["communication"]>["feedbackFrequency"],
        notes: draft.communicationNotes.trim(),
        preferredContact: draft.preferredContact as NonNullable<ClientOnboarding["communication"]>["preferredContact"]
      },
      completed: draft.completed,
      completedAt: draft.completed ? (client.onboarding?.completedAt ?? new Date().toISOString()) : undefined,
      equipmentAccess: {
        availableEquipment: splitOnboardingList(draft.equipmentList),
        equipmentNotes: draft.equipmentNotes.trim(),
        gymAccess: draft.gymAccess,
        homeTraining: draft.homeTraining
      },
      goals: {
        mainGoal: draft.mainGoal.trim(),
        notes: draft.eventNotes.trim(),
        priority: draft.priority as NonNullable<ClientOnboarding["goals"]>["priority"],
        secondaryGoal: draft.secondaryGoal.trim(),
        targetDate: draft.targetDate
      },
      limitations: {
        contraindications: draft.contraindications.trim(),
        injuries: draft.onboardingInjuries.trim(),
        medicalNotes: draft.medicalNotes.trim(),
        movementLimitations: draft.movementLimitations.trim(),
        painAreas: splitOnboardingList(draft.painAreas)
      },
      sportProfile: {
        competitiveLevel: draft.competitiveLevel as NonNullable<ClientOnboarding["sportProfile"]>["competitiveLevel"],
        nextCompetitionDate: draft.nextCompetitionDate,
        nextCompetitionName: draft.nextCompetitionName.trim(),
        primarySport: draft.modality.trim(),
        secondarySports: splitOnboardingList(draft.secondarySports),
        sportCategory: draft.sportCategory as NonNullable<ClientOnboarding["sportProfile"]>["sportCategory"]
      },
      trainingAvailability: {
        daysPerWeek: Number.isFinite(parsedDaysPerWeek) && parsedDaysPerWeek > 0 ? parsedDaysPerWeek : undefined,
        preferredTrainingDays: splitOnboardingList(draft.preferredTrainingDays),
        scheduleNotes: draft.scheduleNotes.trim(),
        sessionDurationMinutes: Number.isFinite(parsedSessionDuration) && parsedSessionDuration > 0 ? parsedSessionDuration : undefined
      }
    };
    const nextEvent = cleanEventName
      ? `${cleanEventName}${cleanEventDate ? ` - ${cleanEventDate}` : ""}`
      : client.nextEvent;

    onUpdateClient({
      ...client,
      age: Number.isFinite(parsedAge) && parsedAge > 0 ? parsedAge : client.age,
      availability: draft.availability.trim() || "Sin especificar",
      availableEquipment: draft.availableEquipment.trim() || "Sin especificar",
      business: {
        ...client.business,
        acquisitionSource: businessDraft.acquisitionSource as ClientAcquisitionSource,
        acquisitionSourceDetail: businessDraft.acquisitionSourceDetail.trim() || undefined,
        exitReason: businessDraft.exitReason.trim() || undefined,
        joinedAt: businessDraft.joinedAt || undefined,
        status: businessDraft.status as ClientBusinessStatus,
        statusChangedAt: businessDraft.statusChangedAt || undefined
      },
      coachNotes: draft.coachNotes.trim() || "Sin especificar",
      goalType: draft.goalType as CoachClient["goalType"],
      injuries: draft.injuries.trim() || "Sin especificar",
      modality: draft.modality.trim() || "Sin especificar",
      name: draft.name.trim() || client.name,
      nextEvent,
      onboarding,
      planning: {
        ...client.planning,
        eventDate: cleanEventDate,
        eventName: cleanEventName,
        eventNotes: draft.eventNotes.trim(),
        primaryGoal: draft.primaryGoal.trim() || draft.mainGoal.trim() || "Sin especificar",
        secondaryGoal: draft.secondaryGoal.trim() || client.planning.secondaryGoal
      },
      sex: draft.sex as ClientSex,
      sport: draft.modality.trim() || client.sport,
      status: draft.status.trim() || "Sin especificar"
    });
    setIsEditing(false);
  };
  const handleSaveAccess = () => {
    onUpdateClient({
      ...client,
      accessEndDate: accessDraft.accessEndDate || undefined,
      accessStartDate: accessDraft.accessStartDate || undefined
    });
  };
  const handleClearAccess = () => {
    setAccessDraft({ accessEndDate: "", accessStartDate: "" });
    onUpdateClient({
      ...client,
      accessEndDate: undefined,
      accessStartDate: undefined
    });
  };
  const accessInfo = getClientAccessInfo(client);
  const accessProgress = getAccessProgress(client.accessStartDate, client.accessEndDate);
  const performanceTestEntries = getSortedPerformanceTests(client);
  const coachIntakeStatus = getCoachIntakeStatusLabel(client.intakeQuestionnaire);
  const intakeReview = getCoachIntakeReview(client);
  const onboardingCompletion = getOnboardingCompletion(client);
  const healthReviewBlock = intakeReview.blocks.find((block) => block.title === "Salud / limitaciones");
  const anamnesisCandidates: Array<[string, string]> = [
    ...(healthReviewBlock?.items ?? []).map(([label, value]): [string, string] => [label, value]),
    ["Contraindicaciones comunicadas", client.onboarding?.limitations?.contraindications ?? ""],
    ["Lesiones previas", client.onboarding?.limitations?.injuries ?? ""],
    ["Notas médicas comunicadas", client.onboarding?.limitations?.medicalNotes ?? ""],
    ["Limitaciones de movimiento", client.onboarding?.limitations?.movementLimitations ?? ""],
    ["Zonas con molestias", (client.onboarding?.limitations?.painAreas ?? []).join(", ")]
  ];
  const anamnesisItems = anamnesisCandidates.filter(([, value], index, entries) => {
    const normalized = value.trim().toLowerCase();
    if (!normalized || [
      "ninguna",
      "ninguno",
      "no",
      "pendiente de completar.",
      "sin datos",
      "sin especificar",
      "sin registrar"
    ].includes(normalized)) return false;
    return entries.findIndex(([label, listedValue]) => label === entries[index][0] && listedValue === value) === index;
  });
  const anamnesisStatus = anamnesisItems.length > 0
    ? "Revisar"
    : client.intakeQuestionnaire?.completed || client.onboarding?.completed
      ? "Sin antecedentes relevantes"
      : "Pendiente";
  const latestPrivateNote = sortedPrivateNotes[0];

  const updateIntakeQuestionnaire = (intakeQuestionnaire: IntakeQuestionnaire) => {
    onUpdateClient({
      ...client,
      intakeQuestionnaire
    });
  };

  const handleMarkIntakeReviewed = () => {
    if (!client.intakeQuestionnaire) return;
    updateIntakeQuestionnaire({
      ...client.intakeQuestionnaire,
      lastReviewedAt: new Date().toISOString(),
      needsCoachReview: false
    });
  };

  const handleMarkIntakePending = () => {
    const currentIntake = client.intakeQuestionnaire ?? buildInitialIntakeQuestionnaire();
    updateIntakeQuestionnaire({
      ...currentIntake,
      completed: false,
      needsCoachReview: true,
      required: true,
      updatedAt: new Date().toISOString()
    });
  };

  const handleMarkIntakeCompleted = () => {
    const now = new Date().toISOString();
    const currentIntake = client.intakeQuestionnaire ?? buildInitialIntakeQuestionnaire();
    updateIntakeQuestionnaire({
      ...currentIntake,
      completed: true,
      completedAt: currentIntake.completedAt ?? now,
      lastReviewedAt: now,
      needsCoachReview: false,
      required: true,
      updatedAt: currentIntake.updatedAt ?? now
    });
  };

  const detailSections = [
    {
      fields: [
        ["Nombre", displayValue(client.name)],
        ["Edad", `${displayValue(client.age)} años`],
        ["Disciplina / deporte", displayValue(client.modality || client.sport)],
        ["Sexo", getClientSexLabel(client.sex)],
        ["Contexto", displayValue(client.goalType)],
        ["Estado", displayValue(client.status)]
      ],
      title: "Datos básicos"
    },
    {
      fields: [
        ["Fecha de alta", formatAccessDate(getClientJoinedAt(client)) || "Sin especificar"],
        ["Estado del cliente", businessStatusLabels[getClientBusinessStatus(client)]],
        ["Fecha de cambio de estado", formatAccessDate(client.business?.statusChangedAt) || "Sin especificar"],
        ["Motivo de baja / pausa", displayValue(client.business?.exitReason)],
        ["Cómo conoció mis servicios", acquisitionSourceLabels[getClientAcquisitionSource(client)]],
        ["Detalle del origen", displayValue(client.business?.acquisitionSourceDetail)]
      ],
      title: "Datos de gestión"
    },
    {
      fields: [
        ["Objetivo principal", displayValue(client.planning.primaryGoal)],
        ["Evento / test / competición", displayValue(client.planning.eventName || client.nextEvent)],
        ["Fecha objetivo", displayValue(client.planning.eventDate)],
        ["Notas del objetivo", displayValue(client.planning.eventNotes)]
      ],
      title: "Objetivo y calendario"
    },
    {
      fields: [["Disponibilidad semanal", displayValue(client.availability)]],
      title: "Disponibilidad"
    },
    {
      fields: [["Material disponible", displayValue(client.availableEquipment)]],
      title: "Material disponible"
    },
    {
      fields: [
        ["Lesiones o limitaciones", displayValue(client.injuries)],
        ["Observaciones relevantes", displayValue(client.history)]
      ],
      title: "Salud / lesiones / limitaciones"
    },
    {
      fields: [["Notas generales", displayValue(client.coachNotes)]],
      title: "Notas del entrenador"
    }
  ];
  const intervalsConnection = client.cardioConnections?.find((connection) => connection.provider === "intervals");

  return (
    <section className="coach-surface mt-4 rounded-md p-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <button className="mb-3 text-sm font-semibold text-moss" onClick={onBack} type="button">
            ← Volver a Gestión
          </button>
          <h2 className="text-xl font-semibold text-ink">Información del cliente</h2>
          <p className="mt-1 text-sm text-ink/60">{client.name} · Acceso y documentación relevante</p>
        </div>
        {isEditing ? (
          <div className="flex flex-wrap gap-2">
            <button className="rounded-md border border-line px-4 py-2 text-sm font-semibold text-ink/70" onClick={handleCancel} type="button">
              Cancelar
            </button>
            <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={handleSave} type="button">
              Guardar cambios
            </button>
          </div>
        ) : null}
      </div>

      <section className="mt-5 rounded-md border border-line bg-panel/35 p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Acceso</h3>
            <p className="mt-1 text-sm font-semibold text-ink/65">{accessInfo.text}</p>
          </div>
          <span className={`w-fit rounded-md border px-2.5 py-1 text-xs font-semibold ${accessInfo.badgeClass}`}>
            {accessInfo.label}
          </span>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          <label className="text-sm font-semibold text-ink/70">
            Fecha de inicio del acceso
            <input
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => setAccessDraft((currentDraft) => ({ ...currentDraft, accessStartDate: event.target.value }))}
              type="date"
              value={accessDraft.accessStartDate}
            />
          </label>
          <label className="text-sm font-semibold text-ink/70">
            Acceso activo hasta
            <input
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => setAccessDraft((currentDraft) => ({ ...currentDraft, accessEndDate: event.target.value }))}
              type="date"
              value={accessDraft.accessEndDate}
            />
          </label>
        </div>
        {accessProgress !== null ? (
          <div className="mt-4">
            <div className="h-2 overflow-hidden rounded-full bg-panel">
              <div className="h-full rounded-full bg-moss" style={{ width: `${accessProgress}%` }} />
            </div>
            <p className="mt-2 text-xs font-medium text-ink/50">{accessProgress}% del periodo registrado.</p>
          </div>
        ) : null}
        <div className="mt-4 flex flex-wrap gap-2">
          <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={handleSaveAccess} type="button">
            Guardar
          </button>
          <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70" onClick={handleClearAccess} type="button">
            Quitar fecha
          </button>
        </div>
      </section>

      {!isEditing ? (
        <section className="mt-5">
          <div>
            <h3 className="font-semibold text-ink">Información del cliente</h3>
            <p className="mt-1 text-sm text-ink/55">Accede al detalle solo cuando necesites consultarlo o actualizarlo.</p>
          </div>
          <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
            {[
              {
                action: "Abrir",
                detail: onboardingCompletion.isComplete ? "Contexto inicial disponible." : "Pendiente de completar.",
                panel: "details" as const,
                status: onboardingCompletion.isComplete ? "Completa" : "Pendiente",
                title: "Ficha inicial"
              },
              {
                action: "Ver respuestas",
                detail: client.intakeQuestionnaire?.updatedAt ? `Actualizado ${formatDisplayDate(client.intakeQuestionnaire.updatedAt)}` : "Sin respuestas registradas.",
                panel: "intake" as const,
                status: coachIntakeStatus,
                title: "Cuestionario de ingreso"
              },
              {
                action: "Abrir",
                detail: latestPrivateNote ? `Última nota: ${formatDisplayDate(latestPrivateNote.updatedAt ?? latestPrivateNote.createdAt)}` : "Sin notas internas.",
                panel: "notes" as const,
                status: sortedPrivateNotes.length === 0 ? "Sin notas" : `${sortedPrivateNotes.length} ${sortedPrivateNotes.length === 1 ? "nota" : "notas"}`,
                title: "Notas internas"
              },
              {
                action: "Abrir",
                detail: anamnesisItems.length > 0 ? "Información comunicada que conviene consultar." : "Sin información relevante registrada.",
                panel: "anamnesis" as const,
                status: anamnesisStatus,
                title: "Anamnesis"
              }
            ].map((item) => {
              const statusClass = item.status === "Completa" || item.status === "Completo" || item.status === "Sin antecedentes relevantes"
                ? "border-moss/30 bg-mint text-moss"
                : item.status === "Revisar" || item.status === "Pendiente" || item.status === "Sin revisar"
                  ? "border-clay/35 bg-clay/10 text-clay"
                  : "border-line bg-panel/60 text-ink/55";
              return (
                <article className="coach-surface flex min-h-40 flex-col rounded-md p-4" key={item.title}>
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <h4 className="font-semibold text-ink">{item.title}</h4>
                    <span className={`rounded-md border px-2 py-1 text-[11px] font-semibold ${statusClass}`}>{item.status}</span>
                  </div>
                  <p className="mt-3 line-clamp-2 text-sm leading-relaxed text-ink/55">{item.detail}</p>
                  <button className="mt-auto pt-4 text-left text-xs font-semibold text-moss" onClick={() => setActiveInfoPanel(item.panel)} type="button">
                    {item.action} →
                  </button>
                </article>
              );
            })}
          </div>
        </section>
      ) : null}

      {!isEditing ? (
        <section className="hidden">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-semibold text-ink">Cuestionario de ingreso</h3>
              <p className="mt-1 text-sm text-ink/55">
                Resumen práctico de las respuestas del deportista para revisar antes de planificar.
              </p>
            </div>
            <span className={`w-fit rounded-md border px-2.5 py-1 text-xs font-semibold ${getCoachIntakeStatusClass(client.intakeQuestionnaire)}`}>
              {coachIntakeStatus}
            </span>
          </div>

          <div className="mt-4 grid gap-3 md:grid-cols-3">
            <ClientInfoCard label="Última actualización" value={client.intakeQuestionnaire?.updatedAt ? formatDisplayDateTime(client.intakeQuestionnaire.updatedAt) : "Sin actualizar"} />
            <ClientInfoCard label="Última revisión" value={client.intakeQuestionnaire?.lastReviewedAt ? formatDisplayDateTime(client.intakeQuestionnaire.lastReviewedAt) : "Sin revisar"} />
            <ClientInfoCard label="Estado" value={coachIntakeStatus} />
          </div>

          {client.intakeQuestionnaire?.completed ? (
            <div className="mt-4 grid gap-3 lg:grid-cols-2">
              {intakeReview.blocks.map((block) => (
                <article className="rounded-md border border-line bg-white p-3" key={block.title}>
                  <h4 className="text-sm font-semibold text-ink">{block.title}</h4>
                  {block.items.length > 0 ? (
                    <div className="mt-3 grid gap-2">
                      {block.items.map(([label, value]) => (
                        <div className="rounded-md border border-line bg-panel/40 px-3 py-2" key={label}>
                          <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
                          <p className="mt-1 text-sm font-semibold text-ink/75">{value}</p>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-3 rounded-md border border-dashed border-line bg-panel/35 px-3 py-3 text-sm font-semibold text-ink/50">
                      Sin registrar.
                    </p>
                  )}
                </article>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-line bg-white p-3 text-sm font-semibold text-ink/60">
              El deportista todavía no ha completado el cuestionario de ingreso.
            </p>
          )}

          <article className="mt-4 rounded-md border border-line bg-white p-3">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h4 className="text-sm font-semibold text-ink">Impacto en planificación</h4>
                <p className="mt-1 text-xs font-medium text-ink/50">Recordatorios orientativos para revisar antes de programar.</p>
              </div>
              <span className="w-fit rounded-md border border-line bg-panel/60 px-2.5 py-1 text-xs font-semibold text-ink/60">
                Revisar antes de planificar
              </span>
            </div>
            {intakeReview.impactItems.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {intakeReview.impactItems.map((item) => (
                  <span className="rounded-md border border-line bg-panel/60 px-2.5 py-1 text-xs font-semibold text-ink/65" key={item}>
                    {item}
                  </span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm font-semibold text-ink/50">Sin condicionantes declarados en el cuestionario.</p>
            )}
          </article>

          <div className="mt-4 flex flex-wrap gap-2">
            <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={() => setActiveInfoPanel("intake")} type="button">
              Ver cuestionario completo
            </button>
            {client.intakeQuestionnaire?.completed ? (
              <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70" onClick={handleMarkIntakeReviewed} type="button">
                Marcar como revisado
              </button>
            ) : (
              <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70" onClick={handleMarkIntakeCompleted} type="button">
                Marcar como completado
              </button>
            )}
            <button className="rounded-md border border-line bg-panel px-4 py-2 text-sm font-semibold text-ink/70" onClick={handleMarkIntakePending} type="button">
              Marcar como pendiente
            </button>
          </div>
        </section>
      ) : null}

      {!isEditing ? (
        <section className="hidden">
          <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <h3 className="font-semibold text-ink">Acciones secundarias</h3>
              <p className="mt-1 text-sm text-ink/55">
                Los detalles largos quedan bajo demanda para mantener esta ficha corta.
              </p>
            </div>
            <div className="flex flex-wrap gap-2 lg:justify-end">
              <button className="rounded-md border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink/70 transition hover:bg-mint" onClick={() => setActiveInfoPanel("details")} type="button">
                Ver ficha completa
              </button>
              <button className="rounded-md border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink/70 transition hover:bg-mint" onClick={() => setActiveInfoPanel("intake")} type="button">
                Ver cuestionario completo
              </button>
              <button className="rounded-md border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink/70 transition hover:bg-mint" onClick={() => setActiveInfoPanel("notes")} type="button">
                Notas internas ({sortedPrivateNotes.length})
              </button>
            </div>
          </div>
        </section>
      ) : null}

      <section className="hidden">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Notas internas</h3>
            <p className="mt-1 text-sm text-ink/55">Solo visibles para el entrenador.</p>
          </div>
          <span className="w-fit rounded-md border border-line bg-panel/50 px-2 py-1 text-xs font-semibold text-ink/50">
            Nota privada. No visible para el deportista.
          </span>
        </div>

        <div className="coach-subtle-card mt-4 rounded-md px-4 py-3">
          <div className="grid gap-3 lg:grid-cols-[0.9fr_0.7fr]">
            <label className="text-sm font-semibold text-ink/70">
              Título
              <input
                className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                onChange={(event) => setPrivateNoteDraft((currentDraft) => ({ ...currentDraft, title: event.target.value }))}
                placeholder="Opcional"
                value={privateNoteDraft.title}
              />
            </label>
            <label className="text-sm font-semibold text-ink/70">
              Categoría
              <select
                className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                onChange={(event) => setPrivateNoteDraft((currentDraft) => ({ ...currentDraft, category: event.target.value as CoachPrivateNoteCategory }))}
                value={privateNoteDraft.category}
              >
                {coachPrivateNoteCategoryOptions.map((option) => (
                  <option key={option.value} value={option.value}>{option.label}</option>
                ))}
              </select>
            </label>
            <label className="text-sm font-semibold text-ink/70 lg:col-span-2">
              Nota
              <textarea
                className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                onChange={(event) => setPrivateNoteDraft((currentDraft) => ({ ...currentDraft, text: event.target.value }))}
                placeholder="Recordatorio, decisión pendiente, punto técnico o idea para la próxima sesión."
                value={privateNoteDraft.text}
              />
            </label>
          </div>
          <div className="mt-3 flex flex-wrap gap-2">
            <button
              className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
              disabled={!privateNoteDraft.text.trim()}
              onClick={handleSavePrivateNote}
              type="button"
            >
              {editingPrivateNoteId ? "Guardar nota" : "Añadir nota"}
            </button>
            {editingPrivateNoteId ? (
              <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70" onClick={resetPrivateNoteDraft} type="button">
                Cancelar edición
              </button>
            ) : null}
          </div>
        </div>

        {sortedPrivateNotes.length > 0 ? (
          <div className="mt-4 grid gap-3">
            {sortedPrivateNotes.map((note) => (
              <article className={`rounded-md border border-line bg-panel/35 p-4 ${note.pinned ? "border-l-4 border-l-moss" : ""}`} key={note.id}>
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <div className="flex flex-wrap gap-2">
                      <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/60">
                        {coachPrivateNoteCategoryLabels[note.category ?? "other"]}
                      </span>
                      {note.pinned ? (
                        <span className="rounded-md border border-moss/30 bg-mint px-2 py-1 text-xs font-semibold text-moss">
                          Fijada
                        </span>
                      ) : null}
                    </div>
                    {note.title ? <h4 className="mt-3 font-semibold text-ink">{note.title}</h4> : null}
                    <p className="mt-2 whitespace-pre-wrap text-sm text-ink/70">{note.text}</p>
                    <p className="mt-2 text-xs font-medium text-ink/45">
                      {note.updatedAt ? `Actualizada ${formatDisplayDate(note.updatedAt)}` : `Creada ${formatDisplayDate(note.createdAt)}`}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2 sm:justify-end">
                    <button
                      className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink/70"
                      onClick={() => handleTogglePrivateNotePin(note.id)}
                      type="button"
                    >
                      {note.pinned ? "Desfijar" : "Fijar"}
                    </button>
                    <button
                      className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink/70"
                      onClick={() => handleEditPrivateNote(note)}
                      type="button"
                    >
                      Editar
                    </button>
                    <button
                      className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                      onClick={() => handleDeletePrivateNote(note.id)}
                      type="button"
                    >
                      Eliminar
                    </button>
                  </div>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 px-4 py-4 text-sm font-semibold text-ink/50">
            Aún no hay notas internas para este cliente.
          </p>
        )}
      </section>

      <section className="hidden">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Tests y valores de referencia</h3>
            <p className="mt-1 text-sm text-ink/55">Guarda referencias iniciales por deporte o contexto sin calcular zonas ni cargas automáticamente.</p>
          </div>
          <span className="w-fit rounded-md border border-line bg-panel/50 px-2 py-1 text-xs font-semibold text-ink/50">
            {performanceTestEntries.length} registros
          </span>
        </div>
        <p className="mt-3 rounded-md border border-line bg-panel/35 p-3 text-xs font-semibold text-ink/55">
          Registra solo datos necesarios para la planificación. Algunos valores pueden ser sensibles.
        </p>

        <div className="mt-4 grid gap-3 lg:grid-cols-[0.8fr_1fr_0.8fr_0.7fr]">
          <label className="text-sm font-semibold text-ink/70">
            Categoría
            <select
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("category", event.target.value)}
              value={performanceTestDraft.category}
            >
              {performanceTestCategoryOrder.map((category) => (
                <option key={category} value={category}>{performanceTestCategoryLabels[category]}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-ink/70">
            Test sugerido
            <select
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("suggestedTestName", event.target.value)}
              value={performanceTestDraft.suggestedTestName}
            >
              {performanceTestSuggestions[performanceTestDraft.category].map((testName) => (
                <option key={testName} value={testName}>{testName}</option>
              ))}
            </select>
          </label>
          <label className="text-sm font-semibold text-ink/70">
            Fecha
            <input
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("date", event.target.value)}
              type="date"
              value={performanceTestDraft.date}
            />
          </label>
          <label className="text-sm font-semibold text-ink/70">
            Unidad
            <input
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("unit", event.target.value)}
              placeholder="kg, W, cm..."
              value={performanceTestDraft.unit}
            />
          </label>
          <label className="text-sm font-semibold text-ink/70 lg:col-span-2">
            Test personalizado
            <input
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("customTestName", event.target.value)}
              placeholder="Opcional: sobrescribe el test sugerido"
              value={performanceTestDraft.customTestName}
            />
          </label>
          <label className="text-sm font-semibold text-ink/70">
            Valor
            <input
              className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("value", event.target.value)}
              placeholder="120 kg, 4:20 min/km..."
              value={performanceTestDraft.value}
            />
          </label>
          <button
            className="mt-6 h-10 rounded-md bg-ink px-3 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
            disabled={!(performanceTestDraft.customTestName.trim() || performanceTestDraft.suggestedTestName.trim()) || !performanceTestDraft.value.trim()}
            onClick={handleAddPerformanceTest}
            type="button"
          >
            Guardar test
          </button>
          <label className="text-sm font-semibold text-ink/70 lg:col-span-4">
            Notas
            <textarea
              className="mt-1 min-h-16 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
              onChange={(event) => updatePerformanceTestDraft("notes", event.target.value)}
              placeholder="Contexto del test, protocolo, material o condiciones."
              value={performanceTestDraft.notes}
            />
          </label>
        </div>

        {performanceTestEntries.length > 0 ? (
          <div className="mt-4 grid gap-2">
            {performanceTestEntries.map((entry) => (
              <article className="rounded-md border border-line bg-panel/35 p-3" key={entry.id}>
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="text-sm font-semibold text-ink">{entry.testName}</p>
                    <p className="mt-1 text-sm text-moss">{formatPerformanceTestValue(entry)}</p>
                    <p className="mt-1 text-xs font-medium text-ink/45">
                      {formatDisplayDate(entry.date)} · {performanceTestCategoryLabels[entry.category]}
                    </p>
                    {entry.notes ? <p className="mt-2 text-sm text-ink/60">{entry.notes}</p> : null}
                  </div>
                  <button
                    className="w-fit rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                    onClick={() => handleDeletePerformanceTest(entry.id)}
                    type="button"
                  >
                    Eliminar
                  </button>
                </div>
              </article>
            ))}
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 px-4 py-4 text-sm font-semibold text-ink/50">
            Añadir test de referencia.
          </p>
        )}
      </section>

      {isEditing ? (
        <div className="mt-5 grid gap-4 xl:grid-cols-2">
          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Datos básicos</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70">
                Nombre
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("name", event.target.value)} value={draft.name} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Edad
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" min={0} onChange={(event) => updateDraft("age", event.target.value)} type="number" value={draft.age} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Disciplina / deporte
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("modality", event.target.value)} value={draft.modality} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Contexto
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("goalType", event.target.value)} value={draft.goalType}>
                  <option>Rendimiento</option>
                  <option>Salud</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Sexo
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("sex", event.target.value)} value={draft.sex}>
                  <option value="female">Mujer</option>
                  <option value="male">Hombre</option>
                  <option value="other">Otro</option>
                  <option value="prefer_not_to_say">Prefiero no decirlo</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Estado
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("status", event.target.value)} value={draft.status} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Datos de gestión</h3>
            <p className="mt-1 text-sm text-ink/55">Información interna para analítica de clientes. No afecta a sesiones, acceso activo ni datos deportivos.</p>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70">
                Fecha de alta
                <input
                  className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                  onChange={(event) => setBusinessDraft((currentDraft) => ({ ...currentDraft, joinedAt: event.target.value }))}
                  type="date"
                  value={businessDraft.joinedAt}
                />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Estado del cliente
                <select
                  className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                  onChange={(event) => setBusinessDraft((currentDraft) => ({ ...currentDraft, status: event.target.value as ClientBusinessStatus }))}
                  value={businessDraft.status}
                >
                  <option value="active">Activo</option>
                  <option value="paused">Pausado</option>
                  <option value="inactive">Baja</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Fecha de cambio de estado
                <input
                  className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                  onChange={(event) => setBusinessDraft((currentDraft) => ({ ...currentDraft, statusChangedAt: event.target.value }))}
                  type="date"
                  value={businessDraft.statusChangedAt}
                />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Cómo conoció mis servicios
                <select
                  className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                  onChange={(event) => setBusinessDraft((currentDraft) => ({ ...currentDraft, acquisitionSource: event.target.value as ClientAcquisitionSource }))}
                  value={businessDraft.acquisitionSource}
                >
                  {acquisitionSourceOptions.map((option) => (
                    <option key={option.value || "empty"} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Motivo de baja / pausa
                <input
                  className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                  onChange={(event) => setBusinessDraft((currentDraft) => ({ ...currentDraft, exitReason: event.target.value }))}
                  placeholder="Opcional"
                  value={businessDraft.exitReason}
                />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Detalle del origen
                <textarea
                  className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink"
                  onChange={(event) => setBusinessDraft((currentDraft) => ({ ...currentDraft, acquisitionSourceDetail: event.target.value }))}
                  placeholder="Ej. referido por otro cliente, campaña concreta, evento..."
                  value={businessDraft.acquisitionSourceDetail}
                />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="font-semibold text-ink">Ficha inicial</h3>
                <p className="mt-1 text-sm text-ink/55">Completa solo lo necesario para planificar mejor.</p>
              </div>
              <label className="flex w-fit items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70">
                <input
                  checked={draft.completed}
                  onChange={(event) => setDraft((currentDraft) => ({ ...currentDraft, completed: event.target.checked }))}
                  type="checkbox"
                />
                Marcar completa
              </label>
            </div>
            <p className="mt-3 rounded-md border border-line bg-white p-3 text-xs font-semibold text-ink/55">
              Registra solo información necesaria para la planificación. Los datos se guardan localmente en este navegador.
            </p>
            {draft.sex === "female" ? (
              <p className="mt-2 rounded-md border border-line bg-white p-3 text-xs font-semibold text-ink/55">
                El seguimiento del ciclo menstrual se activa desde la cuenta deportista y es opcional.
              </p>
            ) : null}
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Deporte y contexto</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70">
                Deporte principal
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("modality", event.target.value)} value={draft.modality} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Categoría deportiva
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("sportCategory", event.target.value)} value={draft.sportCategory}>
                  <option value="">Sin especificar</option>
                  <option value="strength">Fuerza</option>
                  <option value="endurance">Resistencia</option>
                  <option value="mixed">Mixto</option>
                  <option value="team">Equipo</option>
                  <option value="combat">Combate</option>
                  <option value="other">Otro</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Nivel competitivo
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("competitiveLevel", event.target.value)} value={draft.competitiveLevel}>
                  <option value="">Sin especificar</option>
                  <option value="beginner">Principiante</option>
                  <option value="intermediate">Intermedio</option>
                  <option value="advanced">Avanzado</option>
                  <option value="competitive">Competitivo</option>
                  <option value="elite">Élite</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Deportes secundarios
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("secondarySports", event.target.value)} placeholder="Separados por coma" value={draft.secondarySports} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Próxima competición / test
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("nextCompetitionName", event.target.value)} value={draft.nextCompetitionName} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Fecha
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("nextCompetitionDate", event.target.value)} type="date" value={draft.nextCompetitionDate} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Disponibilidad semanal</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70">
                Días por semana
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" inputMode="numeric" onChange={(event) => updateDraft("trainingDaysPerWeek", event.target.value)} type="text" value={draft.trainingDaysPerWeek} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Duración por sesión
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" inputMode="numeric" onChange={(event) => updateDraft("sessionDurationMinutes", event.target.value)} placeholder="Minutos" type="text" value={draft.sessionDurationMinutes} />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Días preferidos
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("preferredTrainingDays", event.target.value)} placeholder="Ej. lunes, miércoles, viernes" value={draft.preferredTrainingDays} />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Notas de horario
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("scheduleNotes", event.target.value)} value={draft.scheduleNotes} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Objetivos</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Objetivo principal
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("mainGoal", event.target.value)} value={draft.mainGoal} />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Objetivo secundario
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("secondaryGoal", event.target.value)} value={draft.secondaryGoal} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Prioridad
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("priority", event.target.value)} value={draft.priority}>
                  <option value="">Sin especificar</option>
                  <option value="performance">Rendimiento</option>
                  <option value="health">Salud</option>
                  <option value="body_composition">Composición corporal</option>
                  <option value="return_to_play">Return to play</option>
                  <option value="general_fitness">Fitness general</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Fecha objetivo
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("targetDate", event.target.value)} type="date" value={draft.targetDate} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Lesiones / limitaciones</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Lesiones o antecedentes relevantes
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("onboardingInjuries", event.target.value)} value={draft.onboardingInjuries} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Zonas de dolor
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("painAreas", event.target.value)} placeholder="Separadas por coma" value={draft.painAreas} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Limitaciones de movimiento
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("movementLimitations", event.target.value)} value={draft.movementLimitations} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Notas médicas
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("medicalNotes", event.target.value)} value={draft.medicalNotes} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Contraindicaciones
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("contraindications", event.target.value)} value={draft.contraindications} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Material disponible</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="flex items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70">
                <input checked={draft.gymAccess} onChange={(event) => setDraft((currentDraft) => ({ ...currentDraft, gymAccess: event.target.checked }))} type="checkbox" />
                Acceso a gimnasio
              </label>
              <label className="flex items-center gap-2 rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70">
                <input checked={draft.homeTraining} onChange={(event) => setDraft((currentDraft) => ({ ...currentDraft, homeTraining: event.target.checked }))} type="checkbox" />
                Entrenamiento en casa
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Material disponible
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("equipmentList", event.target.value)} placeholder="Separado por coma" value={draft.equipmentList} />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Notas de material
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("equipmentNotes", event.target.value)} value={draft.equipmentNotes} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Tests iniciales</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70">
                Fuerza
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("baselineStrengthTests", event.target.value)} value={draft.baselineStrengthTests} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Resistencia
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("baselineEnduranceTests", event.target.value)} value={draft.baselineEnduranceTests} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Movilidad
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("baselineMobilityTests", event.target.value)} value={draft.baselineMobilityTests} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Composición corporal
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("baselineBodyComposition", event.target.value)} value={draft.baselineBodyComposition} />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Otros tests
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("baselineOtherTests", event.target.value)} value={draft.baselineOtherTests} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Comunicación</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70">
                Contacto preferido
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("preferredContact", event.target.value)} value={draft.preferredContact}>
                  <option value="">Sin especificar</option>
                  <option value="app">App</option>
                  <option value="whatsapp">WhatsApp</option>
                  <option value="email">Email</option>
                  <option value="in_person">Presencial</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Frecuencia de feedback
                <select className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("feedbackFrequency", event.target.value)} value={draft.feedbackFrequency}>
                  <option value="">Sin especificar</option>
                  <option value="daily">Diario</option>
                  <option value="weekly">Semanal</option>
                  <option value="after_session">Después de sesión</option>
                  <option value="only_when_needed">Solo cuando haga falta</option>
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Notas de comunicación
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("communicationNotes", event.target.value)} value={draft.communicationNotes} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Objetivo y calendario</h3>
            <div className="mt-4 grid gap-3 md:grid-cols-2">
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Objetivo principal
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("primaryGoal", event.target.value)} value={draft.primaryGoal} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Evento / test / competición
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("eventName", event.target.value)} value={draft.eventName} />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Fecha objetivo
                <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("eventDate", event.target.value)} type="date" value={draft.eventDate} />
              </label>
              <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                Notas del objetivo
                <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("eventNotes", event.target.value)} value={draft.eventNotes} />
              </label>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Disponibilidad</h3>
            <label className="mt-4 block text-sm font-semibold text-ink/70">
              Disponibilidad semanal
              <input className="mt-1 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("availability", event.target.value)} value={draft.availability} />
            </label>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Material disponible</h3>
            <label className="mt-4 block text-sm font-semibold text-ink/70">
              Material disponible
              <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("availableEquipment", event.target.value)} value={draft.availableEquipment} />
            </label>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Salud / lesiones / limitaciones</h3>
            <label className="mt-4 block text-sm font-semibold text-ink/70">
              Lesiones o limitaciones
              <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("injuries", event.target.value)} value={draft.injuries} />
            </label>
          </section>

          <section className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Notas del entrenador</h3>
            <label className="mt-4 block text-sm font-semibold text-ink/70">
              Notas generales
              <textarea className="mt-1 min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => updateDraft("coachNotes", event.target.value)} value={draft.coachNotes} />
            </label>
          </section>
        </div>
      ) : (
        <div className="hidden">
          {detailSections.map((section) => (
            <article className="rounded-md border border-line bg-panel/35 p-4" key={section.title}>
              <h3 className="font-semibold text-ink">{section.title}</h3>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {section.fields.map(([label, value]) => (
                  <div className="rounded-md border border-line bg-white px-3 py-3" key={label}>
                    <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
                  </div>
                ))}
              </div>
            </article>
          ))}
          <MenstrualCoachContextCard client={client} />
          <article className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Conexiones</h3>
            <div className="mt-4 rounded-md border border-line bg-white p-4">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                <div>
                  <p className="font-semibold text-ink">Intervals.icu</p>
                  <p className="mt-1 text-sm text-ink/55">
                    La app solo guardará un resumen de la actividad, no archivos completos, rutas ni datos segundo a segundo.
                  </p>
                </div>
                <span className="w-fit rounded-md bg-panel/70 px-3 py-1 text-xs font-semibold text-ink/65">
                  {getCardioConnectionLabel(intervalsConnection?.status)}
                </span>
              </div>
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-md border border-line bg-panel/35 px-3 py-3">
                  <p className="text-xs font-semibold uppercase text-ink/45">Estado</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{getCardioConnectionLabel(intervalsConnection?.status)}</p>
                </div>
                <div className="rounded-md border border-line bg-panel/35 px-3 py-3">
                  <p className="text-xs font-semibold uppercase text-ink/45">Última sincronización</p>
                  <p className="mt-1 text-sm font-semibold text-ink">{formatCardioSyncDate(intervalsConnection?.lastSyncAt)}</p>
                </div>
              </div>
              <p className="mt-3 text-xs font-medium text-ink/45">
                La integración real debe hacerse desde backend/API route/Supabase Edge Function.
              </p>
            </div>
          </article>
        </div>
      )}

      {activeInfoPanel === "details" ? (
        <CoachInfoModal onClose={() => setActiveInfoPanel(null)} title="Ficha completa">
          <div className="flex justify-end">
            <button
              className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white"
              onClick={() => {
                setActiveInfoPanel(null);
                setIsEditing(true);
              }}
              type="button"
            >
              Editar ficha
            </button>
          </div>
          <div className="grid gap-4 xl:grid-cols-2">
            {detailSections.map((section) => (
              <article className="rounded-md border border-line bg-panel/35 p-4" key={section.title}>
                <h3 className="font-semibold text-ink">{section.title}</h3>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {section.fields.map(([label, value]) => (
                    <div className="rounded-md border border-line bg-panel/50 px-3 py-3" key={label}>
                      <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
                      <p className="mt-1 text-sm font-semibold text-ink">{value}</p>
                    </div>
                  ))}
                </div>
              </article>
            ))}
            <MenstrualCoachContextCard client={client} />
            <article className="rounded-md border border-line bg-panel/35 p-4">
              <h3 className="font-semibold text-ink">Conexiones</h3>
              <div className="mt-4 rounded-md border border-line bg-panel/50 p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <p className="font-semibold text-ink">Intervals.icu</p>
                    <p className="mt-1 text-sm text-ink/55">
                      La app solo guardará un resumen de la actividad, no archivos completos, rutas ni datos segundo a segundo.
                    </p>
                  </div>
                  <span className="w-fit rounded-md bg-panel/70 px-3 py-1 text-xs font-semibold text-ink/65">
                    {getCardioConnectionLabel(intervalsConnection?.status)}
                  </span>
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  <ClientInfoCard label="Estado" value={getCardioConnectionLabel(intervalsConnection?.status)} />
                  <ClientInfoCard label="Última sincronización" value={formatCardioSyncDate(intervalsConnection?.lastSyncAt)} />
                </div>
              </div>
            </article>
          </div>
        </CoachInfoModal>
      ) : null}

      {activeInfoPanel === "intake" ? (
        <CoachInfoModal onClose={() => setActiveInfoPanel(null)} title="Cuestionario de ingreso">
          <div className="grid gap-3 md:grid-cols-4">
            <ClientInfoCard label="Estado" value={coachIntakeStatus} />
            <ClientInfoCard label="Completado" value={client.intakeQuestionnaire?.completedAt ? formatDisplayDateTime(client.intakeQuestionnaire.completedAt) : "Sin completar"} />
            <ClientInfoCard label="Última actualización" value={client.intakeQuestionnaire?.updatedAt ? formatDisplayDateTime(client.intakeQuestionnaire.updatedAt) : "Sin actualizar"} />
            <ClientInfoCard label="Última revisión" value={client.intakeQuestionnaire?.lastReviewedAt ? formatDisplayDateTime(client.intakeQuestionnaire.lastReviewedAt) : "Sin revisar"} />
          </div>
          {client.intakeQuestionnaire?.completed ? (
            <div className="grid gap-3 md:grid-cols-2">
              {intakeReview.fullRows.map(([label, value]) => (
                <article className="rounded-md border border-line bg-panel/35 p-3" key={label}>
                  <p className="text-xs font-semibold uppercase text-ink/45">{label}</p>
                  <p className="mt-1 text-sm font-semibold text-ink/75">{value}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-line bg-panel/35 p-3 text-sm font-semibold text-ink/60">
              El deportista todavía no ha completado el cuestionario de ingreso.
            </p>
          )}
          <article className="rounded-md border border-line bg-panel/35 p-4">
            <h3 className="font-semibold text-ink">Impacto en planificación</h3>
            <p className="mt-1 text-xs font-medium text-ink/50">Recordatorios existentes para revisar antes de programar.</p>
            {intakeReview.impactItems.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {intakeReview.impactItems.map((item) => (
                  <span className="rounded-md border border-line bg-panel/60 px-2.5 py-1 text-xs font-semibold text-ink/65" key={item}>{item}</span>
                ))}
              </div>
            ) : (
              <p className="mt-3 text-sm font-semibold text-ink/50">Sin condicionantes declarados en el cuestionario.</p>
            )}
          </article>
          <div className="flex flex-wrap gap-2">
            {client.intakeQuestionnaire?.completed ? (
              <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={handleMarkIntakeReviewed} type="button">
                Marcar como revisado
              </button>
            ) : (
              <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={handleMarkIntakeCompleted} type="button">
                Marcar como completado
              </button>
            )}
            <button className="rounded-md border border-line bg-panel px-4 py-2 text-sm font-semibold text-ink/70" onClick={handleMarkIntakePending} type="button">
              Marcar como pendiente
            </button>
          </div>
        </CoachInfoModal>
      ) : null}

      {activeInfoPanel === "anamnesis" ? (
        <CoachInfoModal onClose={() => setActiveInfoPanel(null)} title="Anamnesis">
          <div className="flex flex-wrap items-start justify-between gap-3 rounded-md border border-line bg-panel/35 p-4">
            <div>
              <p className="font-semibold text-ink">Antecedentes comunicados</p>
              <p className="mt-1 text-sm text-ink/55">Información declarada por el cliente o registrada por el entrenador. Sin interpretación clínica.</p>
            </div>
            <span className={`rounded-md border px-2.5 py-1 text-xs font-semibold ${anamnesisItems.length > 0 ? "border-clay/35 bg-clay/10 text-clay" : "border-moss/30 bg-mint text-moss"}`}>
              {anamnesisStatus}
            </span>
          </div>
          {anamnesisItems.length > 0 ? (
            <div className="grid gap-3 sm:grid-cols-2">
              {anamnesisItems.map(([label, value], index) => (
                <article className="rounded-md border border-line bg-panel/35 p-3" key={`${label}-${index}`}>
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">{label}</p>
                  <p className="mt-1 whitespace-pre-wrap text-sm font-semibold text-ink/75">{value}</p>
                </article>
              ))}
            </div>
          ) : (
            <p className="text-sm font-semibold text-ink/50">Sin antecedentes relevantes registrados.</p>
          )}
        </CoachInfoModal>
      ) : null}

      {activeInfoPanel === "notes" ? (
        <CoachInfoModal onClose={() => setActiveInfoPanel(null)} title="Notas internas">
          <p className="rounded-md border border-line bg-panel/35 p-3 text-xs font-semibold text-ink/55">
            Nota privada. Solo visible para el entrenador.
          </p>
          <div className="coach-subtle-card rounded-md px-4 py-3">
            <div className="grid gap-3 lg:grid-cols-[0.9fr_0.7fr]">
              <label className="text-sm font-semibold text-ink/70">
                Título
                <input
                  className="mt-1 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink"
                  onChange={(event) => setPrivateNoteDraft((currentDraft) => ({ ...currentDraft, title: event.target.value }))}
                  placeholder="Opcional"
                  value={privateNoteDraft.title}
                />
              </label>
              <label className="text-sm font-semibold text-ink/70">
                Categoría
                <select
                  className="mt-1 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink"
                  onChange={(event) => setPrivateNoteDraft((currentDraft) => ({ ...currentDraft, category: event.target.value as CoachPrivateNoteCategory }))}
                  value={privateNoteDraft.category}
                >
                  {coachPrivateNoteCategoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
              </label>
              <label className="text-sm font-semibold text-ink/70 lg:col-span-2">
                Nota
                <textarea
                  className="mt-1 min-h-20 w-full rounded-md border border-line bg-panel px-3 py-2 text-sm text-ink"
                  onChange={(event) => setPrivateNoteDraft((currentDraft) => ({ ...currentDraft, text: event.target.value }))}
                  placeholder="Recordatorio, decisión pendiente, punto técnico o idea para la próxima sesión."
                  value={privateNoteDraft.text}
                />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45" disabled={!privateNoteDraft.text.trim()} onClick={handleSavePrivateNote} type="button">
                {editingPrivateNoteId ? "Guardar nota" : "Añadir nota"}
              </button>
              {editingPrivateNoteId ? (
                <button className="rounded-md border border-line bg-panel px-4 py-2 text-sm font-semibold text-ink/70" onClick={resetPrivateNoteDraft} type="button">
                  Cancelar edición
                </button>
              ) : null}
            </div>
          </div>
          {sortedPrivateNotes.length > 0 ? (
            <div className="grid gap-3">
              {sortedPrivateNotes.map((note) => (
                <article className={`rounded-md border border-line bg-panel/35 p-4 ${note.pinned ? "border-l-4 border-l-moss" : ""}`} key={note.id}>
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <div className="flex flex-wrap gap-2">
                        <span className="rounded-md border border-line bg-panel px-2 py-1 text-xs font-semibold text-ink/60">
                          {coachPrivateNoteCategoryLabels[note.category ?? "other"]}
                        </span>
                        {note.pinned ? (
                          <span className="rounded-md border border-moss/30 bg-mint px-2 py-1 text-xs font-semibold text-moss">Fijada</span>
                        ) : null}
                      </div>
                      {note.title ? <h4 className="mt-3 font-semibold text-ink">{note.title}</h4> : null}
                      <p className="mt-2 whitespace-pre-wrap text-sm text-ink/70">{note.text}</p>
                      <p className="mt-2 text-xs font-medium text-ink/45">
                        {note.updatedAt ? `Actualizada ${formatDisplayDate(note.updatedAt)}` : `Creada ${formatDisplayDate(note.createdAt)}`}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2 sm:justify-end">
                      <button className="rounded-md border border-line bg-panel px-3 py-1.5 text-xs font-semibold text-ink/70" onClick={() => handleTogglePrivateNotePin(note.id)} type="button">
                        {note.pinned ? "Desfijar" : "Fijar"}
                      </button>
                      <button className="rounded-md border border-line bg-panel px-3 py-1.5 text-xs font-semibold text-ink/70" onClick={() => handleEditPrivateNote(note)} type="button">
                        Editar
                      </button>
                      <button className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700" onClick={() => handleDeletePrivateNote(note.id)} type="button">
                        Eliminar
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          ) : (
            <p className="rounded-md border border-dashed border-line bg-panel/35 px-4 py-4 text-sm font-semibold text-ink/50">
              Aún no hay notas internas para este cliente.
            </p>
          )}
        </CoachInfoModal>
      ) : null}
    </section>
  );
}

type TechniqueVideoHistoryItem = {
  exerciseId?: string | null;
  exerciseIndex: number;
  exerciseName: string;
  exercisePattern?: string | null;
  finalRpe?: number | string | null;
  id: string;
  review: TechniqueReview;
  sessionDate: string;
  sessionId?: string;
  sessionIndex: number;
  sessionType?: string | null;
  srpe?: number | string | null;
  techniqueVideoNote?: string | null;
  techniqueVideoUrl: string;
  techniqueVideoView?: TechniqueVideoView | null;
};

function getTechniqueVideoHistoryItems(client?: CoachClient | null): TechniqueVideoHistoryItem[] {
  const items: TechniqueVideoHistoryItem[] = [];

  (client?.sessionRecords ?? []).forEach((session, sessionIndex) => {
    (session.performedExercises ?? []).forEach((exercise, exerciseIndex) => {
        const techniqueVideoUrl = `${exercise.techniqueVideoUrl ?? ""}`.trim();
        if (!techniqueVideoUrl) return;
        const exerciseName =
          exercise.exerciseName ||
          (exercise as ConnectedSessionExercise & { name?: string | null }).name ||
          getExerciseById(exercise.exerciseId || "")?.name ||
          "Ejercicio sin especificar";
        const exercisePattern = getExerciseById(exercise.exerciseId || "")?.pattern ?? null;
        const legacySessionSrpe = (session as ClientSessionRecord & { srpe?: number | string | null }).srpe;

        items.push({
          exerciseId: exercise.exerciseId,
          exerciseIndex,
          exerciseName,
          exercisePattern,
          finalRpe: session.finalRpe,
          id: `${session.id ?? session.date}-${sessionIndex}-${exercise.id ?? exerciseIndex}`,
          review: exercise.techniqueReview ?? { compensationTags: [], markedAsReference: false, status: "not_reviewed" },
          sessionDate: session.date,
          sessionId: session.id,
          sessionIndex,
          sessionType: session.type,
          srpe: session.sRPE ?? legacySessionSrpe,
          techniqueVideoNote: exercise.techniqueVideoNote,
          techniqueVideoUrl,
          techniqueVideoView: exercise.techniqueVideoView
        });
      });
  });

  return items.sort((a, b) => (parseAccessDate(b.sessionDate)?.getTime() ?? 0) - (parseAccessDate(a.sessionDate)?.getTime() ?? 0));
}

function getTechniqueVideoStatusLabel(status?: TechniqueReviewStatus) {
  return techniqueReviewStatusLabels[status ?? "not_reviewed"];
}

function ClientProgressView({
  client,
  onOpenAssessments,
  onOpenTraining,
  onOpenWellness
}: {
  client?: CoachClient | null;
  onOpenAssessments: (clientId: string, assessmentGroupKeys?: string[]) => void;
  onOpenTraining: (clientId: string) => void;
  onOpenWellness: (clientId: string) => void;
}) {
  const assessments = client?.assessments ?? [];
  const assessmentGroups = buildAssessmentGroups(assessments as AssessmentEntry[]);
  const favoriteTests = client?.assessmentPreferences?.favoriteTests ?? [];
  const reassessmentDates = client?.assessmentPreferences?.reassessmentDates ?? {};
  const reassessmentEndDates = client?.assessmentPreferences?.reassessmentEndDates ?? {};
  const favoriteAssessmentGroups = assessmentGroups.filter((group) => favoriteTests.includes(group.key));
  const recentAssessmentGroups = [...favoriteAssessmentGroups, ...assessmentGroups.filter((group) => !favoriteTests.includes(group.key))]
    .filter((group, index, list) => list.findIndex((item) => item.key === group.key) === index)
    .sort((left, right) => getAssessmentDateValue(right.entries[right.entries.length - 1]?.date) - getAssessmentDateValue(left.entries[left.entries.length - 1]?.date));
  const recentChanges = recentAssessmentGroups.slice(0, 6);
  const sessionRecords = client?.sessionRecords ?? [];
  const recentSessions = [...sessionRecords].sort((left, right) => (getReviewSessionDate(right.date)?.getTime() ?? 0) - (getReviewSessionDate(left.date)?.getTime() ?? 0));
  const completedSessions = sessionRecords.filter((session) => session.completed || session.status === "Completada");
  const pendingReviewSessions = sessionRecords.filter((session) => session.completed && session.reviewStatus !== "reviewed");
  const plannedSessions = sessionRecords.length;
  const adherence = plannedSessions > 0 ? Math.round((completedSessions.length / plannedSessions) * 100) : null;
  const latestCompletedSession = recentSessions.find((session) => session.completed || session.status === "Completada");
  const nextPlannedSession = recentSessions
    .filter((session) => !session.completed && session.date && (getReviewSessionDate(session.date)?.getTime() ?? 0) >= getTodayDateOnly().getTime())
    .sort((left, right) => (getReviewSessionDate(left.date)?.getTime() ?? 0) - (getReviewSessionDate(right.date)?.getTime() ?? 0))[0];
  const techniqueVideos = getTechniqueVideoHistoryItems(client);
  const pendingTechniqueVideos = techniqueVideos.filter((video) => (video.review.status ?? "not_reviewed") === "not_reviewed");
  const relevantTechniqueVideos = techniqueVideos.filter((video) => video.review.status === "moderate_compensation" || video.review.status === "high_compensation" || video.review.globalScore === "high_priority");
  const referenceTechniqueVideos = techniqueVideos.filter((video) => video.review.markedAsReference);
  const wellnessRecords = recentSessions.filter((session) => session.wellness);
  const latestWellness = wellnessRecords[0]?.wellness;
  const positiveWellnessValue = (wellness: ClientWellness | undefined, key: "calm" | "energy" | "motivation" | "recovery" | "sleep") => {
    if (!wellness) return 0;
    if (key === "energy") return wellness.energy ?? Math.max(1, 6 - wellness.fatigue);
    if (key === "recovery") return wellness.recovery ?? Math.max(1, 6 - wellness.soreness);
    if (key === "calm") return wellness.calm ?? Math.max(1, 6 - wellness.stress);
    return wellness[key] ?? 0;
  };
  const readinessValues = latestWellness
    ? [
        positiveWellnessValue(latestWellness, "sleep"),
        positiveWellnessValue(latestWellness, "energy"),
        positiveWellnessValue(latestWellness, "recovery"),
        positiveWellnessValue(latestWellness, "calm"),
        positiveWellnessValue(latestWellness, "motivation")
      ].filter((value) => value > 0)
    : [];
  const latestReadiness = readinessValues.length > 0
    ? readinessValues.reduce((total, value) => total + value, 0) / readinessValues.length
    : 0;
  const discomfortSessions = recentSessions.filter((session) => session.discomfort?.hasDiscomfort || session.discomfort?.notes).slice(0, 3);
  const negativeFeedbackSessions = recentSessions.filter((session) => session.athleteQuickFeedback === "down").slice(0, 2);
  const dueReassessments = favoriteAssessmentGroups
    .map((group) => ({
      group,
      state: getAssessmentReassessmentState(reassessmentDates[group.key], reassessmentEndDates[group.key]),
      targetDate: reassessmentDates[group.key]
    }))
    .filter((item) => item.state.label === "Fuera de plazo" || item.state.label === "En periodo" || item.state.label === "Reevaluar pronto");
  const warningSignals = [
    ...discomfortSessions.map((session) => ({
      action: "Ir a Sesiones",
      date: session.date,
      onClick: () => client && onOpenTraining(client.id),
      text: session.discomfort?.notes || session.discomfort?.bodyArea || "Molestia registrada por el deportista.",
      type: "Molestias"
    })),
    ...negativeFeedbackSessions.map((session) => ({
      action: "Ir a Sesiones",
      date: session.date,
      onClick: () => client && onOpenTraining(client.id),
      text: session.athleteQuickFeedbackNote || "Feedback negativo tras la sesión.",
      type: "Feedback"
    })),
    ...(latestReadiness > 0 && latestReadiness < 3 ? [{
      action: "Ir a Bienestar",
      date: wellnessRecords[0]?.date,
      onClick: () => client && onOpenWellness(client.id),
      text: `Readiness reciente ${latestReadiness.toFixed(1)}/5.`,
      type: "Wellness"
    }] : []),
    ...dueReassessments.map((item) => ({
      action: "Ir a Valoraciones",
      date: item.targetDate,
      onClick: () => client && onOpenAssessments(client.id, [item.group.key]),
      text: `${item.group.name}: ${item.state.label.toLowerCase()}.`,
      type: "Reevaluación"
    })),
    ...pendingReviewSessions.slice(0, 2).map((session) => ({
      action: "Ir a Sesiones",
      date: session.date,
      onClick: () => client && onOpenTraining(client.id),
      text: session.summary || "Sesión completada pendiente de revisar.",
      type: "Revisión"
    }))
  ].slice(0, 6);
  const warningSignalCategoryByType: Record<string, string> = {
    Feedback: "Feedback",
    Molestias: "Molestias",
    Reevaluación: "Revisiones",
    Revisión: "Revisiones",
    Wellness: "Otras señales"
  };
  const warningSignalCategoryOrder = ["Molestias", "Feedback", "Revisiones", "Técnica", "Adherencia / sesiones", "Carga", "Otras señales"];
  const groupedWarningSignals = warningSignalCategoryOrder
    .map((category) => ({
      category,
      signals: warningSignals.filter((signal) => (warningSignalCategoryByType[signal.type] ?? "Otras señales") === category)
    }))
    .filter((group) => group.signals.length > 0);
  const strengthFavoriteCount = favoriteAssessmentGroups.filter((group) => group.category === "Fuerza" || group.category === "Salto").length;
  const enduranceFavoriteCount = favoriteAssessmentGroups.filter((group) => group.category === "Resistencia").length;
  const progressStatusCards = [
    {
      label: "Estado general",
      status: warningSignals.length > 0 ? "A vigilar" : completedSessions.length > 0 || favoriteAssessmentGroups.length > 0 ? "Estable" : "Sin datos suficientes",
      text: warningSignals.length > 0 ? `${warningSignals.length} señales recientes` : completedSessions.length > 0 ? "Sin señales prioritarias" : "Añade sesiones o valoraciones"
    },
    {
      label: "Fuerza",
      status: strengthFavoriteCount > 0 ? "En seguimiento" : "Sin datos suficientes",
      text: strengthFavoriteCount > 0 ? `${strengthFavoriteCount} principales` : "Marca tests principales"
    },
    {
      label: "Resistencia",
      status: enduranceFavoriteCount > 0 ? "En seguimiento" : "Sin datos suficientes",
      text: enduranceFavoriteCount > 0 ? `${enduranceFavoriteCount} principales` : "Sin referencia principal"
    },
    {
      label: "Técnica",
      status: pendingTechniqueVideos.length > 0 ? "Pendiente de revisar" : relevantTechniqueVideos.length > 0 ? "A vigilar" : techniqueVideos.length > 0 ? "Revisado" : "Sin datos suficientes",
      text: pendingTechniqueVideos.length > 0 ? `${pendingTechniqueVideos.length} vídeos pendientes` : techniqueVideos.length > 0 ? `${techniqueVideos.length} vídeos` : "Sin vídeos recientes"
    },
    {
      label: "Adherencia",
      status: adherence === null ? "Sin datos suficientes" : adherence >= 80 ? "Estable" : "A vigilar",
      text: adherence === null ? "Sin sesiones suficientes" : `${adherence}% de sesiones completadas`
    }
  ];

  if (!client) return <SelectClientFirst onGoClients={() => undefined} />;

  const renderAssessmentSummaryCard = (group: AssessmentGroup) => {
    const latestEntry = group.entries[group.entries.length - 1];
    const previousEntry = group.entries[group.entries.length - 2] ?? null;
    const numericEntries = group.entries.filter((entry) => entry.parsedValue !== null);
    const bestEntry = group.direction !== "neutral" && numericEntries.length > 0
      ? numericEntries.reduce((best, entry) => {
          if (group.direction === "lower_is_better") return (entry.parsedValue ?? Infinity) < (best.parsedValue ?? Infinity) ? entry : best;
          return (entry.parsedValue ?? -Infinity) > (best.parsedValue ?? -Infinity) ? entry : best;
        }, numericEntries[0])
      : null;
    const reassessmentDate = reassessmentDates[group.key];
    const reassessmentEndDate = reassessmentEndDates[group.key];
    const reassessmentState = getAssessmentReassessmentState(reassessmentDate, reassessmentEndDate);
    const changeLabel = getAssessmentChangeLabel(previousEntry?.parsedValue ?? null, latestEntry.parsedValue, group.unit);

    return (
      <article className="coach-subtle-card rounded-md p-3" key={group.key}>
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase text-moss">{group.category}</p>
            <h4 className="mt-1 font-semibold text-ink">{group.name}</h4>
          </div>
          <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/55">
            {getAssessmentStatusLabel(group)}
          </span>
        </div>
        <div className="mt-3 grid gap-2 text-sm text-ink/65 sm:grid-cols-2">
          <p>Último: <span className="font-semibold text-ink">{latestEntry.result}</span></p>
          <p>Mejor: <span className="font-semibold text-ink">{bestEntry?.result ?? "—"}</span></p>
          <p>Cambio: <span className="font-semibold text-ink">{changeLabel}</span></p>
          <p>Fecha: <span className="font-semibold text-ink">{formatDisplayDate(latestEntry.date)}</span></p>
        </div>
        {reassessmentDate ? (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-ink/50">Próxima reevaluación: {formatAssessmentReassessmentPeriod(reassessmentDate, reassessmentEndDate, formatDisplayDate)}</span>
            {reassessmentState.label ? <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${reassessmentState.tone}`}>{reassessmentState.label}</span> : null}
          </div>
        ) : null}
      </article>
    );
  };

  return (
    <div className="mt-6 grid gap-5">
      <section className="coach-surface rounded-md p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Progreso - {client.name}</h2>
            <p className="mt-1 text-sm text-ink/55">Resumen visual de evolución, adherencia y señales relevantes del deportista.</p>
          </div>
          <button
            className="h-10 rounded-md border border-line bg-panel px-3 text-sm font-semibold text-ink/70 transition hover:bg-white"
            onClick={() => onOpenAssessments(client.id)}
            type="button"
          >
            Ir a Valoraciones
          </button>
        </div>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-5">
        {progressStatusCards.map((card) => (
          <article className="coach-metric-card rounded-md p-4" key={card.label}>
            <p className="text-xs font-semibold uppercase text-ink/45">{card.label}</p>
            <h3 className="mt-2 text-lg font-semibold text-ink">{card.status}</h3>
            <p className="mt-1 text-sm text-ink/55">{card.text}</p>
          </article>
        ))}
      </section>

      <section className="grid gap-5 xl:grid-cols-[1.1fr_0.9fr]">
        <div className="coach-surface rounded-md p-4">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h3 className="font-semibold text-ink">Cambios recientes</h3>
              <p className="mt-1 text-sm text-ink/55">Últimos cambios relevantes sin duplicar el detalle de Valoraciones.</p>
            </div>
            <button className="w-fit rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink/70" onClick={() => onOpenAssessments(client.id)} type="button">
              Ver evolución completa
            </button>
          </div>
          {recentChanges.length > 0 ? (
            <div className="mt-4 grid gap-2">
              {recentChanges.map((group) => {
                const latestEntry = group.entries[group.entries.length - 1];
                const previousEntry = group.entries[group.entries.length - 2] ?? null;
                return (
                  <article className="coach-subtle-card rounded-md p-3" key={group.key}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-ink">{group.name}</p>
                        <p className="mt-1 text-xs font-medium text-ink/45">{group.category} · {formatDisplayDate(latestEntry.date)}</p>
                      </div>
                      <span className="w-fit rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/60">
                        {getAssessmentStatusLabel(group)}
                      </span>
                    </div>
                    <p className="mt-2 text-sm text-ink/65">
                      Último: <span className="font-semibold text-ink">{latestEntry.result}</span>
                      {previousEntry ? <> · Cambio: <span className="font-semibold text-ink">{getAssessmentChangeLabel(previousEntry.parsedValue, latestEntry.parsedValue, group.unit)}</span></> : <> · Seguimiento inicial</>}
                    </p>
                  </article>
                );
              })}
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm font-semibold text-ink/50">
              Sin cambios recientes suficientes. Registra o marca valoraciones principales para ver evolución aquí.
            </p>
          )}
        </div>

        <div className="coach-surface rounded-md p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-ink">Valoraciones principales</h3>
              <p className="mt-1 text-sm text-ink/55">Solo tests marcados como principales en Valoraciones.</p>
            </div>
            <button className="rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink/70" onClick={() => onOpenAssessments(client.id)} type="button">
              Ir a Valoraciones
            </button>
          </div>
          {favoriteAssessmentGroups.length > 0 ? (
            <div className="mt-4 grid gap-3">
              {favoriteAssessmentGroups.slice(0, 4).map(renderAssessmentSummaryCard)}
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm font-semibold text-ink/50">
              Marca valoraciones principales para verlas aquí.
            </p>
          )}
        </div>
      </section>

      <section className="grid items-start gap-5 xl:grid-cols-2">
        <article className="coach-surface rounded-md p-4">
          <h3 className="font-semibold text-ink">Técnica</h3>
          <p className="mt-1 text-sm text-ink/55">Resumen de vídeos y revisiones técnicas recientes.</p>
          <div className="mt-4 grid gap-2 text-sm">
            <p className="flex justify-between gap-3 rounded-md border border-line bg-panel/35 px-3 py-2">
              <span className="text-ink/55">Vídeos enviados</span>
              <span className="font-semibold text-ink">{techniqueVideos.length}</span>
            </p>
            <p className="flex justify-between gap-3 rounded-md border border-line bg-panel/35 px-3 py-2">
              <span className="text-ink/55">Pendientes de revisar</span>
              <span className="font-semibold text-ink">{pendingTechniqueVideos.length}</span>
            </p>
            <p className="flex justify-between gap-3 rounded-md border border-line bg-panel/35 px-3 py-2">
              <span className="text-ink/55">Referencias técnicas</span>
              <span className="font-semibold text-ink">{referenceTechniqueVideos.length}</span>
            </p>
          </div>
          {relevantTechniqueVideos.length > 0 ? (
            <div className="mt-3 grid gap-2">
              {relevantTechniqueVideos.slice(0, 3).map((video) => (
                <p className="rounded-md border border-line bg-panel/35 px-3 py-2 text-sm text-ink/65" key={video.id}>
                  <span className="font-semibold text-ink">{video.exerciseName}</span> · {getTechniqueVideoStatusLabel(video.review.status)}
                </p>
              ))}
            </div>
          ) : (
            <p className="mt-3 rounded-md border border-dashed border-line bg-panel/35 p-3 text-sm font-semibold text-ink/50">
              {techniqueVideos.length > 0 ? "Sin vídeos pendientes prioritarios." : "Sin vídeos técnicos recientes."}
            </p>
          )}
        </article>

        <article className="coach-surface rounded-md p-4">
          <h3 className="font-semibold text-ink">Adherencia y sesiones</h3>
          <p className="mt-1 text-sm text-ink/55">Lectura simple de sesiones registradas.</p>
          <div className="mt-4 grid gap-2 text-sm">
            <p className="flex justify-between gap-3 rounded-md border border-line bg-panel/35 px-3 py-2">
              <span className="text-ink/55">Completadas</span>
              <span className="font-semibold text-ink">{completedSessions.length}/{plannedSessions}</span>
            </p>
            <p className="flex justify-between gap-3 rounded-md border border-line bg-panel/35 px-3 py-2">
              <span className="text-ink/55">Adherencia</span>
              <span className="font-semibold text-ink">{adherence !== null ? `${adherence}%` : "Sin datos"}</span>
            </p>
            <p className="flex justify-between gap-3 rounded-md border border-line bg-panel/35 px-3 py-2">
              <span className="text-ink/55">Pendientes de revisar</span>
              <span className="font-semibold text-ink">{pendingReviewSessions.length}</span>
            </p>
          </div>
          <div className="mt-3 grid gap-2 text-sm text-ink/65">
            <p>Última sesión: <span className="font-semibold text-ink">{latestCompletedSession ? formatDisplayDate(latestCompletedSession.date) : "Sin sesiones completadas"}</span></p>
            <p>Próxima sesión: <span className="font-semibold text-ink">{nextPlannedSession ? formatDisplayDate(nextPlannedSession.date) : "Sin sesión planificada"}</span></p>
          </div>
          <button className="mt-4 rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink/70" onClick={() => onOpenTraining(client.id)} type="button">
            Ir a Sesiones
          </button>
        </article>

        <article className="coach-surface rounded-md p-4 xl:col-span-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-ink">Señales a vigilar</h3>
              <p className="mt-1 text-sm text-ink/55">Lectura orientativa agrupada por tipo de seguimiento.</p>
            </div>
            {warningSignals.length > 0 ? (
              <span className="rounded-md border border-line bg-panel/60 px-2.5 py-1 text-xs font-semibold text-ink/55">
                {warningSignals.length} {warningSignals.length === 1 ? "señal" : "señales"}
              </span>
            ) : null}
          </div>
          {warningSignals.length > 0 ? (
            <div className="mt-4 grid items-start gap-3 md:grid-cols-2 xl:grid-cols-3">
              {groupedWarningSignals.map((group) => (
                <section className="min-w-0 rounded-md border border-line bg-panel/25 p-3" key={group.category}>
                  <div className="flex items-center justify-between gap-3">
                    <h4 className="text-sm font-semibold text-ink">{group.category}</h4>
                    <span className="rounded-md border border-line bg-white px-2 py-0.5 text-xs font-semibold text-ink/50">{group.signals.length}</span>
                  </div>
                  <div className="mt-2 grid gap-2">
                    {group.signals.map((signal, index) => (
                      <div className="rounded-md border border-line bg-white p-2.5" key={`${signal.type}-${signal.date}-${index}`}>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="text-xs font-semibold text-ink/55">{signal.type}</span>
                          <span className="text-xs font-semibold text-ink/40">{formatDisplayDate(signal.date)}</span>
                        </div>
                        <p className="mt-1 line-clamp-2 text-sm leading-relaxed text-ink/65" title={signal.text}>{signal.text}</p>
                        <button className="mt-1.5 text-xs font-semibold text-moss" onClick={signal.onClick} type="button">
                          {signal.action}
                        </button>
                      </div>
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm font-semibold text-ink/50">
              Sin señales relevantes con los datos actuales.
            </p>
          )}
        </article>
      </section>
    </div>
  );
}
function ClientWellnessView({
  client,
  onOpenTrainingSession,
  onUpdateClient
}: {
  client?: CoachClient | null;
  onOpenTrainingSession: (clientId: string, target?: TargetTrainingSession) => void;
  onUpdateClient: (client: CoachClient) => void;
}) {
  const [wellnessRange, setWellnessRange] = useState<7 | 14 | 28>(7);
  const [wellnessMetric, setWellnessMetric] = useState<"calm" | "energy" | "readiness" | "recovery" | "sleep">("readiness");
  const [showAllWellnessNotes, setShowAllWellnessNotes] = useState(false);
  const records = client?.sessionRecords ?? [];
  const wellnessRecords = records
    .filter((session) => session.wellness)
    .sort((a, b) => (getReviewSessionDate(b.date)?.getTime() ?? 0) - (getReviewSessionDate(a.date)?.getTime() ?? 0));
  const latestWellness = wellnessRecords[0]?.wellness;
  const discomfortRecords = records
    .filter((session) => session.discomfort?.hasDiscomfort || session.discomfort?.notes)
    .sort((left, right) => {
      const reviewOrder = Number(Boolean(left.discomfort?.reviewedAt)) - Number(Boolean(right.discomfort?.reviewedAt));
      if (reviewOrder !== 0) return reviewOrder;
      return (getReviewSessionDate(right.date)?.getTime() ?? 0) - (getReviewSessionDate(left.date)?.getTime() ?? 0);
    });
  const positiveWellnessValue = (wellness: ClientWellness | undefined, key: "calm" | "energy" | "motivation" | "recovery" | "sleep") => {
    if (!wellness) return 0;
    if (key === "energy") return wellness.energy ?? Math.max(1, 6 - wellness.fatigue);
    if (key === "recovery") return wellness.recovery ?? Math.max(1, 6 - wellness.soreness);
    if (key === "calm") return wellness.calm ?? Math.max(1, 6 - wellness.stress);
    return wellness[key] ?? 0;
  };
  const readinessScore = (wellness: ClientWellness | undefined) => {
    if (!wellness) return 0;
    const values = [
      positiveWellnessValue(wellness, "sleep"),
      positiveWellnessValue(wellness, "energy"),
      positiveWellnessValue(wellness, "recovery"),
      positiveWellnessValue(wellness, "calm"),
      positiveWellnessValue(wellness, "motivation")
    ].filter((value) => value > 0);
    if (values.length === 0) return 0;
    return values.reduce((total, value) => total + value, 0) / values.length;
  };
  const latestWellnessDate = getReviewSessionDate(wellnessRecords[0]?.date);
  const wellnessWindowStart = latestWellnessDate ? new Date(latestWellnessDate) : null;
  wellnessWindowStart?.setDate(wellnessWindowStart.getDate() - wellnessRange + 1);
  const visibleWellnessRecords = wellnessRecords
    .filter((session) => {
      const date = getReviewSessionDate(session.date);
      return date && wellnessWindowStart && latestWellnessDate
        ? date >= wellnessWindowStart && date <= latestWellnessDate
        : false;
    })
    .reverse();
  const latestReadiness = readinessScore(latestWellness);
  const wellnessMetricOptions: Array<{ label: string; value: typeof wellnessMetric }> = [
    { label: "Readiness", value: "readiness" },
    { label: "Sueño", value: "sleep" },
    { label: "Energía", value: "energy" },
    { label: "Recuperación", value: "recovery" },
    { label: "Calma", value: "calm" }
  ];
  const getWellnessMetricScore = (wellness: ClientWellness | undefined) => {
    if (wellnessMetric === "readiness") return readinessScore(wellness);
    return positiveWellnessValue(wellness, wellnessMetric);
  };
  const chartRecords = visibleWellnessRecords
    .map((session) => ({ date: session.date, score: getWellnessMetricScore(session.wellness) }))
    .filter((point) => point.score > 0);
  const wellnessChartPoints = chartRecords.map((point, index) => ({
    ...point,
    x: chartRecords.length <= 1 ? 52 : 10 + (index / (chartRecords.length - 1)) * 86,
    y: 88 - ((Math.max(1, Math.min(5, point.score)) - 1) / 4) * 78
  }));
  const wellnessCurvePath = wellnessChartPoints.reduce((path, point, index) => {
    if (index === 0) return `M ${point.x} ${point.y}`;
    const previousPoint = wellnessChartPoints[index - 1];
    const middleX = (previousPoint.x + point.x) / 2;
    return `${path} C ${middleX} ${previousPoint.y}, ${middleX} ${point.y}, ${point.x} ${point.y}`;
  }, "");
  const latestDiscomfort = discomfortRecords[0]?.discomfort;
  const wellnessSummary = [
    { label: "Readiness", value: latestReadiness > 0 ? `${latestReadiness.toFixed(1).replace(".", ",")}/5` : "—" },
    { label: "Sueño", value: positiveWellnessValue(latestWellness, "sleep") > 0 ? `${positiveWellnessValue(latestWellness, "sleep")}/5` : "—" },
    { label: "Energía", value: positiveWellnessValue(latestWellness, "energy") > 0 ? `${positiveWellnessValue(latestWellness, "energy")}/5` : "—" },
    { label: "Recuperación", value: positiveWellnessValue(latestWellness, "recovery") > 0 ? `${positiveWellnessValue(latestWellness, "recovery")}/5` : "—" },
    {
      label: "Molestias",
      value: latestDiscomfort
        ? `${latestDiscomfort.bodyArea || "Zona sin especificar"}${hasDisplayValue(latestDiscomfort.intensity) ? ` · ${latestDiscomfort.intensity}/10` : ""}`
        : "Sin molestias"
    }
  ];
  const todaySummary = [
    { label: "Sueño", value: positiveWellnessValue(latestWellness, "sleep") },
    { label: "Energía", value: positiveWellnessValue(latestWellness, "energy") },
    { label: "Recuperación", value: positiveWellnessValue(latestWellness, "recovery") },
    { label: "Calma", value: positiveWellnessValue(latestWellness, "calm") }
  ];

  function markDiscomfortReviewed(session: ClientSessionRecord) {
    if (!client || session.discomfort?.reviewedAt) return;
    const recordIndex = records.indexOf(session);
    if (recordIndex < 0) return;

    onUpdateClient({
      ...client,
      sessionRecords: records.map((record, index) => index === recordIndex
        ? {
            ...record,
            discomfort: record.discomfort
              ? { ...record.discomfort, reviewedAt: new Date().toISOString() }
              : record.discomfort
          }
        : record)
    });
  }

  function openDiscomfortSession(session: ClientSessionRecord) {
    if (!client || !session.id) return;
    onOpenTrainingSession(client.id, { clientId: client.id, sessionDate: session.date, sessionId: session.id });
  }

  function renderWellnessNote(session: ClientSessionRecord, compact = false) {
    const reviewed = Boolean(session.discomfort?.reviewedAt);
    return (
      <article
        className={`rounded-md border p-3 transition ${reviewed ? "border-line bg-panel/25 opacity-70" : "border-clay/35 bg-clay/5"}`}
        key={session.id ?? `${session.date}-${session.summary}`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className={`size-1.5 rounded-full ${reviewed ? "bg-steel" : "bg-clay"}`} />
            <span className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Molestia</span>
          </div>
          <span className="text-xs font-semibold text-ink/45">{formatDisplayDate(session.date)}</span>
        </div>
        <p className="mt-2 text-sm font-semibold text-ink/75">
          {session.discomfort?.bodyArea || "Zona sin especificar"}
          {hasDisplayValue(session.discomfort?.intensity) ? ` · ${session.discomfort?.intensity}/10` : ""}
        </p>
        {session.discomfort?.notes ? (
          <p className={`mt-1 text-xs leading-relaxed text-ink/55 ${compact ? "line-clamp-1" : ""}`}>{session.discomfort.notes}</p>
        ) : null}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          {session.id ? (
            <button
              className="rounded-md border border-line bg-panel px-2.5 py-1.5 text-xs font-semibold text-ink/65 transition hover:bg-mint"
              onClick={() => openDiscomfortSession(session)}
              type="button"
            >
              Ver sesión
            </button>
          ) : null}
          {reviewed ? (
            <span className="text-xs font-semibold text-ink/45">✓ Revisada</span>
          ) : (
            <button
              aria-label="Marcar molestia como revisada"
              className="rounded-md border border-moss/30 bg-mint px-2.5 py-1.5 text-xs font-semibold text-moss transition hover:border-moss/50"
              onClick={() => markDiscomfortReviewed(session)}
              title="Marcar como revisada"
              type="button"
            >
              ✓ Marcar como revisada
            </button>
          )}
        </div>
      </article>
    );
  }

  if (!client) return <SelectClientFirst onGoClients={() => undefined} />;

  return (
    <div className="mt-6 grid gap-5">
      <section className="coach-surface min-w-0 rounded-md p-4 sm:p-5">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink/45">Bienestar</p>
            <h2 className="mt-1 text-lg font-semibold text-ink">Último registro</h2>
          </div>
          <p className="text-xs font-semibold text-ink/45">{wellnessRecords[0]?.date ? formatDisplayDate(wellnessRecords[0].date) : "Sin fecha"}</p>
        </div>
        <div className="mt-4 grid min-w-0 grid-cols-2 gap-x-4 gap-y-3 border-y border-line py-3 sm:grid-cols-3 lg:grid-cols-5">
          {wellnessSummary.map((item) => (
            <div className="min-w-0" key={item.label}>
              <p className="text-[11px] font-semibold uppercase tracking-[0.1em] text-ink/45">{item.label}</p>
              <p className="mt-1 break-words text-base font-semibold leading-tight text-ink">{item.value}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="coach-surface min-w-0 rounded-md p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Bienestar</h3>
            <p className="mt-1 text-sm text-ink/55">Evolución diaria · escala 1–5.</p>
          </div>
          <div className="flex w-fit rounded-md border border-line bg-panel/35 p-1">
              {[7, 14, 28].map((range) => (
                <button
                  className={`rounded px-3 py-1 text-xs font-semibold transition ${wellnessRange === range ? "bg-ink text-white" : "text-ink/60 hover:bg-white"}`}
                  key={range}
                  onClick={() => setWellnessRange(range as 7 | 14 | 28)}
                  type="button"
                >
                  {range}d
                </button>
              ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          {wellnessMetricOptions.map((option) => (
            <button
              className={`rounded-md border px-3 py-1.5 text-xs font-semibold transition ${wellnessMetric === option.value ? "border-moss bg-mint text-moss" : "border-line bg-panel/45 text-ink/60 hover:bg-panel"}`}
              key={option.value}
              onClick={() => setWellnessMetric(option.value)}
              type="button"
            >
              {option.label}
            </button>
          ))}
        </div>

        {wellnessChartPoints.length > 0 ? (
          <div className="mt-5 grid min-w-0 gap-4">
            <div className="min-w-0 overflow-hidden rounded-md border border-line bg-panel/35 p-3 sm:p-4">
              <svg aria-label={`Evolución temporal de ${wellnessMetricOptions.find((option) => option.value === wellnessMetric)?.label ?? "bienestar"}, escala de 1 a 5`} className="h-64 w-full overflow-visible sm:h-72" preserveAspectRatio="none" viewBox="0 0 100 100">
                {[5, 4, 3, 2, 1].map((value) => {
                  const y = 88 - ((value - 1) / 4) * 78;
                  return (
                    <g key={value}>
                      <line className="stroke-line" strokeWidth="0.4" x1="9" x2="98" y1={y} y2={y} />
                      <text className="fill-ink/50 text-[4px] font-semibold" textAnchor="end" x="6.5" y={y + 1.4}>{value}</text>
                    </g>
                  );
                })}
                {wellnessChartPoints.length > 1 ? (
                  <path className="stroke-moss" d={wellnessCurvePath} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" vectorEffect="non-scaling-stroke" />
                ) : null}
                {wellnessChartPoints.map((point, index) => (
                  <g key={`${point.date}-${index}`}>
                    <circle className="fill-panel stroke-moss" cx={point.x} cy={point.y} r="2" strokeWidth="1.5" vectorEffect="non-scaling-stroke">
                      <title>{`${wellnessMetricOptions.find((option) => option.value === wellnessMetric)?.label ?? "Bienestar"} · ${formatDisplayDate(point.date)} · ${point.score.toFixed(1)}/5`}</title>
                    </circle>
                  </g>
                ))}
              </svg>
              <div className="mt-2 flex min-w-0 justify-between gap-2 text-[10px] font-semibold text-ink/45">
                {wellnessChartPoints.map((point, index) => (
                  <span className="min-w-0 truncate" key={`${point.date}-${index}`}>{formatDisplayDate(point.date)}</span>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm font-semibold text-ink/50">Sin datos de esta métrica en el periodo seleccionado.</p>
        )}
      </section>

      <section className="coach-surface min-w-0 rounded-md p-4">
        <div className="flex flex-wrap items-end justify-between gap-2">
          <h3 className="font-semibold text-ink">Resumen del último registro</h3>
          <span className="text-xs font-semibold text-ink/45">{wellnessRecords[0]?.date ? formatDisplayDate(wellnessRecords[0].date) : "Sin fecha"}</span>
        </div>
        <div className="mt-3 grid grid-cols-2 gap-x-5 gap-y-2 sm:grid-cols-4">
          {todaySummary.map((item) => (
            <div className="flex min-w-0 items-center justify-between gap-2 border-b border-line/70 py-2 sm:border-b-0" key={item.label}>
              <span className="text-sm font-medium text-ink/60">{item.label}</span>
              <span className="shrink-0 text-sm font-semibold text-ink">{item.value > 0 ? `${item.value}/5` : "—"}</span>
            </div>
          ))}
        </div>
      </section>

      <section className="coach-surface min-w-0 rounded-md p-4 sm:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h2 className="text-lg font-semibold text-ink">Molestias recientes</h2>
            <p className="mt-1 text-sm text-ink/55">Pendientes primero; las revisadas se mantienen al final.</p>
          </div>
          <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/50">{discomfortRecords.length}</span>
        </div>
        {discomfortRecords.length > 0 ? (
          <div className="mt-4 grid gap-2 md:grid-cols-2">
            {discomfortRecords.slice(0, 4).map((session) => renderWellnessNote(session, true))}
            {discomfortRecords.length > 4 ? (
              <button className="w-fit text-xs font-semibold text-moss md:col-span-2" onClick={() => setShowAllWellnessNotes(true)} type="button">
                Ver todas ({discomfortRecords.length})
              </button>
            ) : null}
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-3 text-sm font-semibold text-ink/45">Sin molestias recientes.</p>
        )}
      </section>

      <MenstrualCoachContextCard client={client} />

      {showAllWellnessNotes ? (
        <div className="assessment-modal-overlay" onClick={() => setShowAllWellnessNotes(false)} role="presentation">
          <section
            aria-label="Todas las notas y molestias recientes"
            aria-modal="true"
            className="assessment-modal-panel max-h-[88vh] max-w-3xl overflow-y-auto"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <header className="assessment-modal-header sticky top-0 z-10 flex items-start justify-between gap-4 px-5 py-4">
              <div>
                <h3 className="text-lg font-semibold text-ink">Notas y molestias</h3>
                <p className="mt-1 text-sm text-ink/55">Pendientes de revisar primero; las revisadas permanecen disponibles.</p>
              </div>
              <button
                aria-label="Cerrar notas y molestias"
                className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-panel text-ink/70 transition hover:bg-mint"
                onClick={() => setShowAllWellnessNotes(false)}
                type="button"
              >
                <X size={16} />
              </button>
            </header>
            <div className="assessment-modal-body grid gap-3 px-5 py-5">
              {discomfortRecords.map((session) => renderWellnessNote(session))}
            </div>
          </section>
        </div>
      ) : null}

    </div>
  );
}

function DecisionDashboardView() {
  const primaryMetrics = decisionDashboard.metrics.filter((metric) =>
    ["Carga interna semanal", "Hooper", "ACWR EWMA", "Mapa de fatiga"].includes(metric.label)
  );

  return (
    <div className="mt-6 grid gap-6">
      <section className="rounded-md border border-line bg-white/90 p-5 text-ink shadow-soft">
        <div className="flex flex-col gap-4 xl:flex-row xl:items-center xl:justify-between">
          <div>
            <p className="text-sm uppercase tracking-wide text-moss">
              {decisionDashboard.athlete} - {decisionDashboard.week}
            </p>
            <h2 className="mt-2 text-2xl font-semibold">Dashboard</h2>
          </div>
          <div className={`rounded-md border px-4 py-3 ${decisionToneClass(decisionDashboard.recommendationTone)}`}>
            <p className="text-sm font-semibold">Recomendacion</p>
            <p className="mt-1 text-lg font-semibold">{decisionDashboard.recommendation}</p>
          </div>
        </div>

        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {primaryMetrics.map((metric) => (
            <article className={`rounded-md border p-4 ${decisionToneClass(metric.status)}`} key={metric.label}>
              <p className="text-sm font-semibold">{metric.label}</p>
              <p className="mt-2 text-2xl font-semibold">{metric.value}</p>
              <span className="mt-3 inline-flex rounded-md bg-white/70 px-2 py-1 text-xs font-semibold">
                {metric.status}
              </span>
            </article>
          ))}
        </div>
      </section>

      <section className="coach-surface rounded-md p-4">
        <h2 className="text-lg font-semibold text-ink">Acciones sugeridas</h2>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {decisionDashboard.actions.map((action) => (
            <p className="rounded-md bg-panel/60 px-3 py-3 text-sm font-medium text-ink/75" key={action}>
              {action}
            </p>
          ))}
        </div>
      </section>
    </div>
  );
}

function getClientTrainingSessionInputs(
  client?: CoachClient | null,
  sessions: ClientSessionRecord[] = client?.sessionRecords ?? []
): TrainingSessionInput[] {
  return sessions
    .filter((session) =>
      (session.plannedExercises?.length ?? 0) > 0 ||
      (session.performedExercises?.length ?? 0) > 0
    )
    .map((session) => ({
      completed: Boolean(session.completed || session.status === "Completada"),
      performedExercises: session.performedExercises,
      plannedExercises: session.plannedExercises
    }));
}

function WeeklyLoadView({ client }: { client?: CoachClient | null }) {
  const loadData = client ? getClientLoadData(client) : null;
  const weeklyReferenceDate = new Date();
  const previousWeekReferenceDate = new Date(weeklyReferenceDate);
  previousWeekReferenceDate.setDate(previousWeekReferenceDate.getDate() - 7);
  const weeklySessionRecords = filterSessionsInWeek(client?.sessionRecords ?? [], weeklyReferenceDate);
  const previousWeeklySessionRecords = filterSessionsInWeek(client?.sessionRecords ?? [], previousWeekReferenceDate);
  const weeklyTrainingSessions = getClientTrainingSessionInputs(client, weeklySessionRecords);
  const plyometricVolume = calculateWeeklyPlyometricVolume(weeklySessionRecords, exerciseLibrary);
  const previousPlyometricVolume = calculateWeeklyPlyometricVolume(previousWeeklySessionRecords, exerciseLibrary);
  const plyometricTrend = calculatePlyometricWeeklyTrend(plyometricVolume, previousPlyometricVolume);
  const totalPlyometricTrendLabel = formatPlyometricTrend(plyometricTrend.total);
  const zone3PlyometricTrendLabel = formatPlyometricTrend(plyometricTrend.zone3);
  const previewSession = weeklyTrainingSessions[0] ?? null;
  const sessionExternalLoad = previewSession ? calculateSessionExternalLoad(previewSession, exerciseLibrary) : 0;
  const sessionExternalLoadByPattern = previewSession ? calculateExternalLoadByPattern(previewSession, exerciseLibrary) : {};
  const sessionMuscleSets = previewSession ? calculateSessionMuscleSets(previewSession, exerciseLibrary) : {};
  const weeklyExternalLoad = calculateWeeklyExternalLoad(weeklyTrainingSessions, exerciseLibrary);
  const weeklyExternalLoadByPattern = calculateWeeklyExternalLoadByPattern(weeklyTrainingSessions, exerciseLibrary);
  const weeklyMuscleSets = calculateWeeklyMuscleSets(weeklyTrainingSessions, exerciseLibrary);
  const maxPatternLoad = Math.max(1, ...Object.values(weeklyExternalLoadByPattern));
  const muscleSetEntries = Object.entries(weeklyMuscleSets).sort(([, a], [, b]) => b - a).slice(0, 8);
  const weeklySessionCount = weeklyTrainingSessions.length;
  const hasWeeklyTrainingData = weeklySessionCount > 0;

  return (
    <section className="coach-surface mt-4 rounded-md p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Carga semanal</h2>
        </div>
        <span className="rounded-md bg-mint px-3 py-1 text-xs font-medium text-moss">
          Últimas 6 semanas
        </span>
      </div>

      {client && loadData ? (
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          <MetricPill label="Carga interna semanal" status={loadData.acwrStatus} value={`${loadData.weeklyLoad.toFixed(0)} UA`} />
          <MetricPill label="Monotonia" status={loadData.monotonyStatus} value={loadData.monotony.toFixed(2)} />
          <MetricPill label="Strain" status={loadData.strainStatus} value={loadData.strain.toFixed(0)} />
          <MetricPill label="ACWR" status={loadData.acwrStatus} value={loadData.acwr.toFixed(2)} />
        </div>
      ) : null}

      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <MetricPill
          label="Carga externa semanal"
          status="kg"
          value={hasWeeklyTrainingData ? `${Math.round(weeklyExternalLoad).toLocaleString("es-ES")} kg` : "Sin datos"}
        />
        <MetricPill
          label="Carga externa sesión"
          status="prevision"
          value={previewSession ? `${Math.round(sessionExternalLoad).toLocaleString("es-ES")} kg` : "Sin datos"}
        />
        <MetricPill
          label="Sesiones incluidas"
          status="semana"
          value={`${weeklySessionCount}`}
        />
      </div>

      <div className="mt-6 grid gap-4 xl:grid-cols-[1.1fr_0.9fr_0.9fr]">
        <section className="rounded-md border border-line bg-panel/35 p-4">
          <div className="flex items-center justify-between gap-3">
            <h3 className="font-semibold text-ink">Carga externa semanal por patron</h3>
            <span className="rounded-md bg-white px-3 py-1 text-sm font-semibold text-ink">
              {Math.round(weeklyExternalLoad).toLocaleString("es-ES")} kg
            </span>
          </div>
          <div className="mt-4 grid gap-3">
            {Object.entries(weeklyExternalLoadByPattern).length > 0 ? (
              Object.entries(weeklyExternalLoadByPattern).map(([pattern, load]) => (
                <div className="grid gap-2" key={pattern}>
                  <div className="flex items-center justify-between gap-3 text-sm">
                    <span className="font-semibold text-ink">{pattern}</span>
                    <span className="text-ink/65">
                      {Math.round(load).toLocaleString("es-ES")} kg
                    </span>
                  </div>
                  <div className="h-2 overflow-hidden rounded-full bg-white">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-moss to-steel"
                      style={{ width: `${(load / maxPatternLoad) * 100}%` }}
                    />
                  </div>
                </div>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-line bg-white/60 p-4 text-sm font-semibold text-ink/50">
                Sin sesiones registradas para calcular carga externa.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-md border border-line bg-panel/35 p-4">
          <h3 className="font-semibold text-ink">Series efectivas semanales por musculo</h3>
          <div className="mt-4 grid gap-2">
            {muscleSetEntries.length > 0 ? (
              muscleSetEntries.map(([muscle, score]) => (
                <div className="flex items-center justify-between rounded-md bg-white px-3 py-2 text-sm" key={muscle}>
                  <span className="font-medium text-ink/70">{formatFatigueKey(muscle)}</span>
                  <span className="font-semibold text-ink">{score.toFixed(1)}</span>
                </div>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-line bg-white/60 p-4 text-sm font-semibold text-ink/50">
                Sin sesiones registradas para calcular series efectivas.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-md border border-line bg-panel/35 p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h3 className="font-semibold text-ink">Pliometría semanal</h3>
              <p className="mt-1 text-xs font-medium text-ink/45">Contactos de tren inferior</p>
            </div>
            <span className="rounded-md border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ink/55">
              Plan / Real
            </span>
          </div>

          {plyometricVolume.plannedSessionCount === 0 && !plyometricVolume.hasActualData ? (
            <p className="mt-4 rounded-md border border-dashed border-line bg-white/60 p-4 text-sm font-semibold text-ink/50">
              Sin contactos planificados esta semana.
            </p>
          ) : (
            <div className="mt-4 grid gap-3">
              <div className="grid grid-cols-2 gap-2">
                <div className="rounded-md bg-white px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Plan</p>
                  <p className="mt-1 text-xl font-semibold text-ink">{plyometricVolume.plannedContacts}</p>
                  <p className="text-xs text-ink/45">contactos</p>
                </div>
                <div className="rounded-md bg-white px-3 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Real</p>
                  <p className="mt-1 text-xl font-semibold text-ink">
                    {plyometricVolume.hasActualData ? plyometricVolume.actualContacts : "—"}
                  </p>
                  <p className="text-xs text-ink/45">contactos</p>
                  {totalPlyometricTrendLabel ? (
                    <p className="mt-1 text-[11px] font-semibold text-ink/55">
                      {totalPlyometricTrendLabel} vs semana anterior
                    </p>
                  ) : null}
                </div>
              </div>

              {plyometricVolume.plannedIncomplete || plyometricVolume.actualIncomplete ? (
                <p className="rounded-md bg-white/70 px-3 py-2 text-xs font-medium text-ink/55">
                  {plyometricVolume.plannedIncomplete && plyometricVolume.actualIncomplete
                    ? "Plan y realizado con datos incompletos."
                    : plyometricVolume.plannedIncomplete
                      ? "Plan con datos incompletos."
                      : "Realizado con datos incompletos."}
                </p>
              ) : null}

              <div className="grid gap-2">
                {[
                  ["Zona 1", plyometricVolume.plannedByDemand.zone1, plyometricVolume.actualByDemand.zone1],
                  ["Zona 2", plyometricVolume.plannedByDemand.zone2, plyometricVolume.actualByDemand.zone2],
                  ["Zona 3", plyometricVolume.plannedByDemand.zone3, plyometricVolume.actualByDemand.zone3],
                  ...(plyometricVolume.plannedByDemand.unclassified + plyometricVolume.actualByDemand.unclassified > 0
                    ? [["Sin clasificar", plyometricVolume.plannedByDemand.unclassified, plyometricVolume.actualByDemand.unclassified] as [string, number, number]]
                    : [])
                ].map(([label, planned, actual]) => (
                  <div className="flex items-center justify-between gap-3 rounded-md bg-white px-3 py-2 text-sm" key={label}>
                    <span className="font-medium text-ink/65">{label}</span>
                    <div className="text-right">
                      <p className="font-semibold text-ink">
                        {planned} / {plyometricVolume.hasActualData ? actual : "—"}
                      </p>
                      {label === "Zona 3" && zone3PlyometricTrendLabel ? (
                        <p className="text-[11px] font-semibold text-ink/45">
                          {zone3PlyometricTrendLabel} vs anterior
                        </p>
                      ) : null}
                    </div>
                  </div>
                ))}
              </div>

              <div className="border-t border-line pt-3 text-xs text-ink/55">
                <p className="font-semibold text-ink/70">
                  {plyometricVolume.plannedSessionCount} plan · {plyometricVolume.actualSessionCount} realizadas
                </p>
                {plyometricVolume.actualContactsPerSession !== null ? (
                  <p className="mt-1">{plyometricVolume.actualContactsPerSession.toFixed(1)} contactos/sesión realizada</p>
                ) : null}
              </div>

              {plyometricTrend.notices.length > 0 ? (
                <div className="grid gap-2">
                  {plyometricTrend.notices.map((notice) => (
                    <div className="rounded-md border border-clay/20 bg-clay/10 px-3 py-2" key={notice.id}>
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-clay">Atención</p>
                      <p className="mt-1 text-xs font-medium leading-5 text-ink/70">{notice.message}</p>
                    </div>
                  ))}
                </div>
              ) : plyometricTrend.total.status === "no_reference" && plyometricVolume.hasActualData ? (
                <p className="text-xs font-medium text-ink/45">Sin referencia de la semana anterior.</p>
              ) : null}
            </div>
          )}
        </section>
      </div>

      <div className="mt-4 grid gap-4 xl:grid-cols-2">
        <section className="rounded-md border border-line bg-white p-4">
          <h3 className="font-semibold text-ink">Carga externa de la sesión por patron</h3>
          <div className="mt-3 grid gap-2">
            {Object.entries(sessionExternalLoadByPattern).length > 0 ? (
              Object.entries(sessionExternalLoadByPattern).map(([pattern, load]) => (
                <p className="flex justify-between rounded-md bg-panel/45 px-3 py-2 text-sm" key={pattern}>
                  <span className="text-ink/70">{pattern}</span>
                  <span className="font-semibold text-ink">{Math.round(load).toLocaleString("es-ES")} kg</span>
                </p>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-line bg-panel/45 p-4 text-sm font-semibold text-ink/50">
                Sin datos de ejercicios para esta sesión.
              </p>
            )}
          </div>
        </section>

        <section className="rounded-md border border-line bg-white p-4">
          <h3 className="font-semibold text-ink">Series efectivas de la sesión</h3>
          <div className="mt-3 grid gap-2">
            {Object.entries(sessionMuscleSets).length > 0 ? (
              Object.entries(sessionMuscleSets).map(([muscle, sets]) => (
                <p className="flex justify-between gap-3 rounded-md bg-panel/45 px-3 py-2 text-sm" key={muscle}>
                  <span className="text-ink/70">{formatFatigueKey(muscle)}</span>
                  <span className="font-semibold text-ink">{sets.toFixed(1)}</span>
                </p>
              ))
            ) : (
              <p className="rounded-md border border-dashed border-line bg-panel/45 p-4 text-sm font-semibold text-ink/50">
                Sin datos de ejercicios para esta sesión.
              </p>
            )}
          </div>
        </section>
      </div>
    </section>
  );
}

type PlanningEventType = "Competicion" | "Test" | "Pico de forma" | "Control / seguimiento" | "Otro" | "Sin evento definido";
type PlanningPrescriptionRole = "principal" | "secondary" | "accessory";
type PlanningPrescriptionDefault = {
  effortScale?: PlanningEffortScale;
  repsMax: string;
  repsMin: string;
  rpeMax?: string;
  rpeMin?: string;
  restMaxSeconds: string;
  restMinSeconds: string;
  rirMax: string;
  rirMin: string;
  seriesReferenceMax?: string;
  seriesReferenceMin?: string;
  sets: string;
};
type PlanningWeeklyTemplateDay = {
  dayIndex: number;
  id?: string;
  emphasis?: string;
  guidance?: string;
  notes: string;
  sessionGoal?: string;
  sessionGoalId?: PlanningSessionGoalId;
  sessionGoalOther?: string;
  sessionName: string;
  sessionType: string;
  sessionTypeId?: PlanningSessionTypeId;
  sessionTypeOther?: string;
};
type PlanningExerciseSlot = {
  dayIndex: number;
  exerciseByBlock: Record<string, string | null>;
  id: string;
  order: number;
  role: PlanningPrescriptionRole;
};

type EditablePlanningBlock = {
  durationWeeks: number;
  phaseId?: PlanningPhaseId;
  phaseOther?: string;
  id: string;
  mainMetrics: string[];
  name: string;
  notes: string;
  primaryObjective: string;
  primaryGoalId?: PlanningGoalId;
  primaryGoalOther?: string;
  secondaryObjective: string;
  secondaryGoalIds?: PlanningGoalId[];
  secondaryGoalOther?: string;
  progressionStrategyIds?: PlanningProgressionId[];
  weeklyDistribution: WeeklyDistribution;
  prescriptionDefaults?: Partial<Record<PlanningPrescriptionRole, PlanningPrescriptionDefault>>;
  weeklyTemplate?: PlanningWeeklyTemplateDay[];
};
type PlanningRoadmapBlock = EditablePlanningBlock & { endWeek: number; startWeek: number };
type PlanningGuideDay = PlanningWeeklyTemplateDay & { id: string };

function createPlanningLocalId() {
  return crypto.randomUUID?.() ?? crypto.getRandomValues(new Uint32Array(4)).join("-");
}

const planningEventTypes: PlanningEventType[] = [
  "Competicion",
  "Test",
  "Pico de forma",
  "Control / seguimiento",
  "Otro",
  "Sin evento definido"
];

const planningWeeklyDistributionOptions = [
  "Lineal",
  "Ondulante",
  "Concentrada",
  "Alterna",
  "Técnica / baja carga",
  "Personalizada"
];

const planningPrescriptionRoles: Array<{ id: PlanningPrescriptionRole; label: string }> = [
  { id: "principal", label: "Principal" },
  { id: "secondary", label: "Auxiliar" },
  { id: "accessory", label: "Accesorio" }
];

function createEmptyPrescriptionDefault(): PlanningPrescriptionDefault {
  return {
    effortScale: "rir",
    repsMax: "",
    repsMin: "",
    restMaxSeconds: "",
    restMinSeconds: "",
    rirMax: "",
    rirMin: "",
    sets: ""
  };
}

function getBlockPrescriptionDefault(block: EditablePlanningBlock | undefined, role: PlanningPrescriptionRole) {
  return block?.prescriptionDefaults?.[role] ?? createEmptyPrescriptionDefault();
}

function getPrescriptionRange(minimum: string, maximum: string) {
  if (minimum && maximum && minimum !== maximum) return `${minimum}-${maximum}`;
  return minimum || maximum;
}

function getPrescriptionDefaultSummary(defaults: PlanningPrescriptionDefault) {
  const sets = defaults.sets || getPrescriptionRange(defaults.seriesReferenceMin ?? "", defaults.seriesReferenceMax ?? "");
  const reps = getPrescriptionRange(defaults.repsMin, defaults.repsMax);
  const volume = sets && reps ? `${sets} × ${reps}` : sets ? `${sets} series` : reps ? `${reps} reps` : "";
  const effortScale = defaults.effortScale ?? "rir";
  const effort = effortScale === "rpe"
    ? getPrescriptionRange(defaults.rpeMin ?? "", defaults.rpeMax ?? "")
    : getPrescriptionRange(defaults.rirMin, defaults.rirMax);
  const rest = getPrescriptionRange(defaults.restMinSeconds, defaults.restMaxSeconds);
  return [volume, effort ? `${effortScale.toUpperCase()} ${effort}` : "", rest ? `${rest} s` : ""].filter(Boolean).join(" · ") || "Sin definir";
}

function hasPrescriptionValues(defaults?: PlanningPrescriptionDefault) {
  return Boolean(defaults && [
    defaults.sets, defaults.seriesReferenceMin, defaults.seriesReferenceMax, defaults.repsMin, defaults.repsMax,
    defaults.rirMin, defaults.rirMax, defaults.rpeMin, defaults.rpeMax, defaults.restMinSeconds, defaults.restMaxSeconds
  ].some(Boolean));
}

function getPrescriptionFromPreset(role: PlanningPrescriptionRole, preset: PlanningPrescriptionPreset): PlanningPrescriptionDefault {
  const values = preset.roles[role];
  return {
    ...createEmptyPrescriptionDefault(),
    effortScale: values.effortScale ?? "rir",
    repsMin: values.repsMin,
    repsMax: values.repsMax,
    restMinSeconds: values.restMinSeconds,
    restMaxSeconds: values.restMaxSeconds,
    rirMin: values.effortScale === "rir" ? values.effortMin ?? "" : "",
    rirMax: values.effortScale === "rir" ? values.effortMax ?? "" : "",
    rpeMin: values.effortScale === "rpe" ? values.effortMin ?? "" : "",
    rpeMax: values.effortScale === "rpe" ? values.effortMax ?? "" : "",
    seriesReferenceMin: values.seriesReferenceMin,
    seriesReferenceMax: values.seriesReferenceMax
  };
}

function getBlockPhaseLabel(block: EditablePlanningBlock) {
  if (block.phaseId === "other") return block.phaseOther?.trim() || "Otro";
  return getPlanningPhase(block.phaseId)?.label ?? "Sin fase";
}

function getBlockPrimaryGoalId(block: EditablePlanningBlock) {
  return block.primaryGoalId ?? getPlanningGoal(block.primaryObjective)?.id;
}

function getBlockPrimaryGoalLabel(block: EditablePlanningBlock) {
  const goalId = getBlockPrimaryGoalId(block);
  if (goalId === "other") return block.primaryGoalOther?.trim() || block.primaryObjective || "Otro";
  return getPlanningGoal(goalId)?.label ?? (block.primaryObjective || "Sin definir");
}

function getBlockSecondaryGoalIds(block: EditablePlanningBlock) {
  if (block.secondaryGoalIds) return block.secondaryGoalIds;
  const legacyGoal = getPlanningGoal(block.secondaryObjective)?.id;
  return legacyGoal ? [legacyGoal] : [];
}

function getBlockSecondaryGoalLabels(block: EditablePlanningBlock) {
  const goalIds = getBlockSecondaryGoalIds(block);
  if (goalIds.length === 0) return block.secondaryObjective ? [block.secondaryObjective] : [];
  return goalIds.map((goalId) => goalId === "other"
    ? block.secondaryGoalOther?.trim() || "Otro"
    : getPlanningGoal(goalId)?.label ?? goalId);
}

function getPlanningDaySessionTypeId(day?: PlanningWeeklyTemplateDay) {
  return day?.sessionTypeId ?? getPlanningSessionType(day?.sessionType)?.id;
}

function getPlanningDaySessionTypeLabel(day?: PlanningWeeklyTemplateDay) {
  const typeId = getPlanningDaySessionTypeId(day);
  if (typeId === "other") return day?.sessionTypeOther?.trim() || day?.sessionType || "Otro";
  return getPlanningSessionType(typeId)?.label || day?.sessionType || "Sin tipo";
}

function getPlanningDaySessionGoalLabel(day?: PlanningWeeklyTemplateDay, block?: EditablePlanningBlock) {
  return day ? getSessionGoalChoice(day, block)?.label ?? "Sin objetivo" : "Sin objetivo";
}

function createPlanningBlockDraft(index: number): EditablePlanningBlock {
  return {
    durationWeeks: 4,
    id: "",
    mainMetrics: [],
    name: `Mesociclo ${index + 1}`,
    notes: "",
    primaryObjective: "",
    secondaryObjective: "",
    weeklyDistribution: "Lineal",
    weeklyTemplate: []
  };
}

function parsePlanningDate(value: string) {
  if (!value) return null;
  const date = new Date(`${value}T00:00:00`);
  return Number.isNaN(date.getTime()) ? null : date;
}

function getPlanningBlockStatus(block: PlanningRoadmapBlock, currentBlock?: string | null) {
  if (currentBlock && block.name === currentBlock) return "En curso";
  if (currentBlock) return "Próximo";
  return block.startWeek === 1 ? "En curso" : "Próximo";
}

function getPlanningBlockStatusClass(status: string) {
  switch (status) {
    case "En curso":
      return "border-moss/25 bg-mint text-moss";
    case "Finalizado":
      return "border-line bg-panel text-ink/55";
    case "Próximo":
    default:
      return "border-steel/25 bg-sky text-steel";
  }
}

function getPlanningBlockSessions(client: CoachClient, block: PlanningRoadmapBlock) {
  const normalizedBlockName = block.name.trim().toLowerCase();
  return (client.sessionRecords ?? []).filter((session) => {
    if (session.planningOrigin) return session.planningOrigin.blockId === block.id;
    const blockValue = `${session.block ?? ""}`.trim().toLowerCase();
    return blockValue && blockValue === normalizedBlockName;
  });
}

function getPlanningBlockProgress(client: CoachClient, block: PlanningRoadmapBlock) {
  const blockSessions = getPlanningBlockSessions(client, block);
  const completedSessions = blockSessions.filter((session) => getPlanningOccurrenceStatus(session) === "Realizada").length;

  return {
    completedSessions,
    completionPct: blockSessions.length > 0 ? (completedSessions / blockSessions.length) * 100 : 0,
    totalSessions: blockSessions.length
  };
}

type PlanningSessionKind = "strength" | "resistance" | "concurrent" | "activeRecovery" | "test" | "other";

type PlanningCalendarSession = {
  date: Date;
  session: ReviewSessionRecord;
  sessionIndex: number;
};

type PlanningCalendarWeek = {
  endDate: Date;
  sessions: PlanningCalendarSession[];
  startDate: Date;
  weekNumber: number;
  counts: Record<PlanningSessionKind, number>;
  total: number;
  trainingSessions: PlanningCalendarSession[];
};

function getPlanningDateKey(date: Date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}

function addPlanningDays(date: Date, days: number) {
  const nextDate = new Date(date);
  nextDate.setDate(date.getDate() + days);
  return nextDate;
}

function getPlanningWeekStart(date: Date) {
  const weekStart = new Date(date);
  const day = (weekStart.getDay() + 6) % 7;
  weekStart.setDate(weekStart.getDate() - day);
  weekStart.setHours(0, 0, 0, 0);
  return weekStart;
}

function parsePlanningSessionDate(value?: string | null) {
  if (!value) return null;
  const isoMatch = value.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const parsed = new Date(`${isoMatch[1]}-${isoMatch[2]}-${isoMatch[3]}T00:00:00`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }
  const slashMatch = value.trim().match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})/);
  if (!slashMatch) return null;
  const parsed = new Date(Number(slashMatch[3]), Number(slashMatch[2]) - 1, Number(slashMatch[1]));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function getPlanningWeekIndex(date: Date, firstWeekStart: Date) {
  return getPlanningWeekOffset(getPlanningDateKey(date), getPlanningDateKey(firstWeekStart)) ?? 0;
}

function getPlanningSessionKind(session: ReviewSessionRecord): PlanningSessionKind {
  const label = `${session.type ?? ""} ${session.summary ?? ""}`.toLowerCase();
  if (label.includes("test")) return "test";
  if (label.includes("concurrent") || label.includes("mixt")) return "concurrent";
  if (label.includes("descanso") || label.includes("recovery") || label.includes("recuperaci")) return "activeRecovery";
  if (label.includes("resistencia") || label.includes("cardio") || label.includes("z2") || label.includes("series")) return "resistance";
  if (label.includes("fuerza") || label.includes("strength")) return "strength";
  return "other";
}

function getPlanningSessionKindLabel(kind: PlanningSessionKind) {
  const labels: Record<PlanningSessionKind, string> = {
    activeRecovery: "Descanso activo",
    concurrent: "Concurrente",
    other: "Otro",
    resistance: "Resistencia",
    strength: "Fuerza",
    test: "Test"
  };
  return labels[kind];
}

function getPlanningSessionKindClass(kind: PlanningSessionKind) {
  const classes: Record<PlanningSessionKind, string> = {
    activeRecovery: "border-moss/25 bg-mint text-moss",
    concurrent: "border-clay/25 bg-wheat text-clay",
    other: "border-line bg-panel text-ink/60",
    resistance: "border-steel/25 bg-sky text-steel",
    strength: "border-indigo-300/50 bg-indigo-100 text-indigo-800",
    test: "border-violet/40 bg-violet/20 text-ink"
  };
  return classes[kind];
}

function getPlanningSessionMetricLabel(session: ReviewSessionRecord) {
  const duration = session.cardioPlan?.targetDurationMinutes ?? session.actualDurationMinutes ?? session.duration;
  if (hasDisplayValue(duration)) return `${duration} min`;
  if (hasDisplayValue(session.targetRpe)) return `RPE ${session.targetRpe}`;
  if (hasDisplayValue(session.finalRpe ?? session.rpe)) return `RPE ${session.finalRpe ?? session.rpe}`;
  return "";
}

function PlanningView({
  client,
  assessmentToday,
  scheduledAssessmentFocus,
  onDeleteSession,
  onDuplicateSession,
  onOpenAssessments,
  onOpenTrainingDraft,
  onUpdateClient
}: {
  client?: CoachClient | null;
  assessmentToday: string;
  scheduledAssessmentFocus?: string;
  onDeleteSession?: (clientId: string, sessionIndex: number) => { ok: boolean; message: string };
  onDuplicateSession?: (clientId: string, sessionIndex: number, newDate: string, newTime?: string) => void;
  onOpenAssessments?: (clientId: string) => void;
  onOpenTrainingDraft?: (target: TargetTrainingSession) => void;
  onUpdateClient: (updatedClient: CoachClient) => void;
}) {
  const [planningEventType, setPlanningEventType] = useState<PlanningEventType>(
    client?.planning.eventDate || client?.planning.eventName ? "Competicion" : "Sin evento definido"
  );
  const [planningPeakDate, setPlanningPeakDate] = useState(client?.planning.eventDate ?? "");
  const [planningEventName, setPlanningEventName] = useState(client?.planning.eventName ?? "");
  const [planningMethod, setPlanningMethod] = useState<PlanningMethod>(client?.planning.method || "blocks");
  const [planningBlocks, setPlanningBlocks] = useState<EditablePlanningBlock[]>(client?.planning.blocks ?? []);
  const [scheduledAssessmentDraft, setScheduledAssessmentDraft] = useState<ScheduledAssessment[]>(client?.planning.scheduledAssessments ?? []);
  const completedScheduledAssessmentIds = client ? getCompletedScheduledAssessmentIds(client) : new Set<string>();
  const [newPlanningBlock, setNewPlanningBlock] = useState<EditablePlanningBlock>(() => createPlanningBlockDraft(client?.planning.blocks?.length ?? 0));
  const [selectedPlanningBlockId, setSelectedPlanningBlockId] = useState<string | null>(null);
  const [showPlanningGlobalReview, setShowPlanningGlobalReview] = useState(false);
  const [planningActionMessage, setPlanningActionMessage] = useState("");
  const [showAdvancedPlanning, setShowAdvancedPlanning] = useState(false);
  const [planningWizardStep, setPlanningWizardStep] = useState(0);
  const [planningPlanName, setPlanningPlanName] = useState(client?.planning.planName ?? "");
  const [planningStartDate, setPlanningStartDate] = useState(client?.planning.startDate ?? "");
  const [planningPrimaryObjective, setPlanningPrimaryObjective] = useState(client?.planning.primaryObjective ?? "");
  const [planningSecondaryObjective, setPlanningSecondaryObjective] = useState(client?.planning.secondaryObjective ?? "");
  const [planningWeeklyFrequency, setPlanningWeeklyFrequency] = useState(client?.planning.weeklyFrequency ?? 3);
  const [pendingPlanningDurationChange, setPendingPlanningDurationChange] = useState<{
    blockId: string;
    direction: -1 | 1;
  } | null>(null);
  const [copiedPlanningWeek, setCopiedPlanningWeek] = useState<{
    sessions: Array<{ dayOffset: number; sessionIndex: number; time?: string | null }>;
    sourceWeekNumber: number;
  } | null>(null);
  const totalWeeks = planningBlocks.reduce((total, block) => total + block.durationWeeks, 0);
  const roadmapBlocks = buildPlanningRoadmap(planningBlocks);
  const currentPlanningBlockId = client?.planning.blocks?.find((block) => block.name === client.planning.currentBlock)?.id;
  const currentRoadmapBlockIndex = roadmapBlocks.findIndex((block) => block.id === currentPlanningBlockId || block.name === client?.planning.currentBlock);
  const selectedPlanningBlock =
    selectedPlanningBlockId ? roadmapBlocks.find((block) => block.id === selectedPlanningBlockId) ?? null : null;
  const datedPlanningSessions = (client?.sessionRecords ?? [])
    .map((session, sessionIndex) => ({
      date: parsePlanningSessionDate(session.date),
      session: session as ReviewSessionRecord,
      sessionIndex
    }))
    .filter((item): item is { date: Date; session: ReviewSessionRecord; sessionIndex: number } => Boolean(item.date));
  const explicitPlanningStart = parsePlanningDate(planningStartDate);
  const firstSessionWeekStart = getPlanningWeekStart(explicitPlanningStart ?? (
    datedPlanningSessions.length > 0
      ? new Date(Math.min(...datedPlanningSessions.map((item) => item.date.getTime())))
      : new Date()
  ));
  const latestSessionWeekIndex = datedPlanningSessions.reduce(
    (latest, item) => Math.max(latest, getPlanningWeekIndex(item.date, firstSessionWeekStart)),
    0
  );
  const basePlanningWeekCount = Math.max(totalWeeks, datedPlanningSessions.length > 0 ? latestSessionWeekIndex + 1 : 4);
  const visualPlanningWeekCount = basePlanningWeekCount;
  const planningWeekRows = Array.from({ length: visualPlanningWeekCount }, (_, weekIndex) => {
    const startDate = addPlanningDays(firstSessionWeekStart, weekIndex * 7);
    const sessions = datedPlanningSessions.filter((item) => getPlanningWeekIndex(item.date, firstSessionWeekStart) === weekIndex);
    return { endDate: addPlanningDays(startDate, 6), sessions, startDate, weekNumber: weekIndex + 1 };
  });
  const trainingPlanningKinds: PlanningSessionKind[] = ["strength", "resistance", "concurrent", "activeRecovery"];
  const currentPlanningWeekNumber =
    planningWeekRows.find((week) => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      return today >= week.startDate && today <= week.endDate;
    })?.weekNumber ?? null;
  const planningDistribution = planningWeekRows.map((week) => {
    const trainingSessions = week.sessions.filter((item) => trainingPlanningKinds.includes(getPlanningSessionKind(item.session)));
    const counts = trainingSessions.reduce<Record<PlanningSessionKind, number>>((current, item) => {
      const kind = getPlanningSessionKind(item.session);
      return { ...current, [kind]: current[kind] + 1 };
    }, { activeRecovery: 0, concurrent: 0, other: 0, resistance: 0, strength: 0, test: 0 });

    return { ...week, counts, total: trainingSessions.length, trainingSessions };
  });
  const maxWeeklySessions = Math.max(1, ...planningDistribution.map((week) => week.total));
  const hasPlanningDistributionData = planningDistribution.some((week) => week.total > 0);
  const planningAssessmentGroups = buildAssessmentGroups((client?.assessments ?? []) as AssessmentEntry[]);
  const planningFavoriteGroups = planningAssessmentGroups.filter((group) => client?.assessmentPreferences?.favoriteTests?.includes(group.key));
  const planningReassessmentDates = client?.assessmentPreferences?.reassessmentDates ?? {};
  const planningReassessmentEndDates = client?.assessmentPreferences?.reassessmentEndDates ?? {};
  const planningReferenceCount =
    planningFavoriteGroups.length +
    Object.keys(planningReassessmentDates).length +
    (planningEventName || client?.nextEvent || planningPeakDate ? 1 : 0);

  useEffect(() => {
    setPlanningBlocks(client?.planning.blocks ?? []);
    setScheduledAssessmentDraft(client?.planning.scheduledAssessments ?? []);
    setPlanningEventName(client?.planning.eventName ?? "");
    setPlanningPeakDate(client?.planning.eventDate ?? "");
    setPlanningEventType(client?.planning.eventDate || client?.planning.eventName ? "Competicion" : "Sin evento definido");
    setPlanningMethod(client?.planning.method || "blocks");
    setPlanningPlanName(client?.planning.planName ?? "");
    setPlanningStartDate(client?.planning.startDate ?? "");
    setPlanningPrimaryObjective(client?.planning.primaryObjective ?? "");
    setPlanningSecondaryObjective(client?.planning.secondaryObjective ?? "");
    setPlanningWeeklyFrequency(client?.planning.weeklyFrequency ?? 3);
    setPlanningWizardStep(0);
    setNewPlanningBlock(createPlanningBlockDraft(client?.planning.blocks?.length ?? 0));
    setSelectedPlanningBlockId(null);
    setShowPlanningGlobalReview(false);
    setPlanningActionMessage("");
    setShowAdvancedPlanning(false);
    setPendingPlanningDurationChange(null);
    setCopiedPlanningWeek(null);
  }, [client?.id, client?.planning.blocks, client?.planning.scheduledAssessments, client?.planning.eventDate, client?.planning.eventName, client?.planning.method, client?.planning.planName, client?.planning.primaryObjective, client?.planning.secondaryObjective, client?.planning.startDate, client?.planning.weeklyFrequency]);

  useEffect(() => {
    if (!scheduledAssessmentFocus) return;
    setPlanningWizardStep(1);
    setShowAdvancedPlanning(true);
  }, [client?.id, scheduledAssessmentFocus]);

  function openPlanningWizard() {
    setPlanningWizardStep(0);
    setShowAdvancedPlanning(true);
  }

  function updatePlanningBlockDraft(blockId: string, updates: Partial<EditablePlanningBlock>) {
    setPlanningBlocks((blocks) => blocks.map((block) => block.id === blockId ? { ...block, ...updates } : block));
  }

  function updateBlockWeeklySession(blockId: string, sessionId: string, updates: Partial<PlanningWeeklyTemplateDay>) {
    setPlanningBlocks((blocks) => blocks.map((block) => block.id === blockId ? {
      ...block,
      weeklyTemplate: updateWeeklyGuideSession(block.weeklyTemplate, sessionId, updates)
    } : block));
  }

  function addBlockWeeklySession(blockId: string, dayIndex: number) {
    const id = createPlanningLocalId();
    setPlanningBlocks((blocks) => blocks.map((block) => block.id === blockId ? {
      ...block,
      weeklyTemplate: [
        ...getWeeklyGuideRows(block.weeklyTemplate),
        { id, dayIndex, sessionName: "", sessionType: "", notes: "" }
      ]
    } : block));
  }

  function removeBlockWeeklySession(blockId: string, sessionId: string) {
    setPlanningBlocks((blocks) => blocks.map((block) => block.id === blockId ? {
      ...block,
      weeklyTemplate: getWeeklyGuideRows(block.weeklyTemplate).filter((day) => day.id !== sessionId)
    } : block));
  }

  function copyBlockWeek(sourceIndex: number, targetIndex: number) {
    const source = planningBlocks[sourceIndex];
    const target = planningBlocks[targetIndex];
    if (!source || !target) return;
    const targetDays = getWeeklyGuideRows(target.weeklyTemplate);
    const sourceDays = getWeeklyGuideRows(source.weeklyTemplate);
    const copiedDays = planningWeekdayLabels.flatMap((_, dayIndex) => {
      const currentDays = targetDays.filter((day) => day.dayIndex === dayIndex);
      return sourceDays.filter((day) => day.dayIndex === dayIndex).map((day, ordinal) => ({
        ...day,
        id: currentDays[ordinal]?.id ?? createPlanningLocalId()
      }));
    });
    updatePlanningBlockDraft(target.id, { weeklyTemplate: copiedDays });
  }

  function savePlanningWizard() {
    if (!client) return;
    if (planningBlocks.length === 0 || planningBlocks.some((block) => !getDefinedBlockGoal(block)) ||
        scheduledAssessmentDraft.some((assessment) => !isScheduledAssessmentDate(assessment.date))) {
      setPlanningWizardStep(1);
      return;
    }
    if (planningBlocks.some((block) =>
      getWeeklyGuideRows(block.weeklyTemplate).some((day) => getMissingSessionFields(day, block).length > 0)
    )) {
      setPlanningWizardStep(2);
      return;
    }

    const blocks = planningBlocks.map((block) => {
      if (!block.weeklyTemplate) return block;
      return {
        ...block,
        weeklyTemplate: block.weeklyTemplate.map((day) => {
          const goal = getSessionGoalChoice(day, block);
          return goal?.inherited ? { ...day, sessionGoal: goal.label, sessionGoalId: goal.id } : day;
        })
      };
    });
    const scheduledAssessments = saveScheduledAssessmentDraft(scheduledAssessmentDraft, new Set(blocks.map(({ id }) => id)));
    const retainedIds = new Set(scheduledAssessments.map(({ id }) => id));
    const deletedIds = new Set((client.planning.scheduledAssessments ?? []).map(({ id }) => id).filter((id) => !retainedIds.has(id)));
    onUpdateClient({
      ...client,
      ...(deletedIds.size ? {
        assessments: removeDeletedScheduledAssessmentLinks(client.assessments, deletedIds),
        ankleAssessments: client.ankleAssessments && removeDeletedScheduledAssessmentLinks(client.ankleAssessments, deletedIds),
        kneeAssessments: client.kneeAssessments && removeDeletedScheduledAssessmentLinks(client.kneeAssessments, deletedIds),
        hipAssessments: client.hipAssessments && removeDeletedScheduledAssessmentLinks(client.hipAssessments, deletedIds),
        lumbarAssessments: client.lumbarAssessments && removeDeletedScheduledAssessmentLinks(client.lumbarAssessments, deletedIds),
        shoulderAssessments: client.shoulderAssessments && removeDeletedScheduledAssessmentLinks(client.shoulderAssessments, deletedIds)
      } : {}),
      ...preparePlanningGuideSave({
        ...client.planning,
        scheduledAssessments,
        eventDate: planningPeakDate,
        eventName: planningEventName,
        method: planningMethod,
        planName: planningPlanName.trim(),
        primaryObjective: planningPrimaryObjective.trim(),
        secondaryObjective: planningSecondaryObjective.trim(),
        startDate: planningStartDate,
        weeklyFrequency: planningWeeklyFrequency
      }, blocks, client.sessionRecords)
    });
    setPlanningActionMessage("Planificación guardada.");
    setShowAdvancedPlanning(false);
  }

  function addMesocycle() {
    const nextBlock = { ...newPlanningBlock, id: `mesocycle-${Date.now()}` };
    setPlanningBlocks((blocks) => [...blocks, nextBlock]);
    setNewPlanningBlock(createPlanningBlockDraft(planningBlocks.length + 1));
    setPlanningActionMessage(`${nextBlock.name} creado. Puedes abrir su detalle para editarlo o añadir sesiones.`);
  }

  function updateBlock(blockId: string, updates: Partial<EditablePlanningBlock>) {
    const nextBlocks = planningBlocks.map((block) => block.id === blockId ? { ...block, ...updates } : block);
    setPlanningBlocks(nextBlocks);
    if (!showAdvancedPlanning && client) {
      onUpdateClient({
        ...client,
        planning: { ...client.planning, blocks: nextBlocks },
        sessionRecords: preserveLegacyPlanningOrigins(client.sessionRecords, client.planning.blocks ?? [], nextBlocks)
      });
    }
  }

  function applyPlanningBlockDuration(blockId: string, direction: -1 | 1) {
    const block = roadmapBlocks.find((roadmapBlock) => roadmapBlock.id === blockId);
    if (!block) return;

    updateBlock(blockId, { durationWeeks: block.durationWeeks + direction });
    setPlanningActionMessage(direction === 1 ? "Semana añadida al mesociclo." : "Semana quitada del mesociclo.");
  }

  function changePlanningBlockDuration(blockId: string, direction: -1 | 1) {
    const blockIndex = roadmapBlocks.findIndex((roadmapBlock) => roadmapBlock.id === blockId);
    const block = roadmapBlocks[blockIndex];
    if (!block) return;

    if (direction === -1) {
      if (block.durationWeeks <= 1) return;
      const lastWeek = planningDistribution.find((week) => week.weekNumber === block.endWeek);
      const linkedSessionInLastWeek = client?.sessionRecords.some(({ planningOrigin }) =>
        planningOrigin?.blockId === block.id && (
          planningOrigin.weekInBlock === undefined
            ? planningOrigin.weekNumber === block.endWeek
            : planningOrigin.weekInBlock === block.durationWeeks
        )
      );
      if ((lastWeek?.sessions.length ?? 0) > 0 || linkedSessionInLastWeek) {
        setPlanningActionMessage("No puedes quitar esta semana porque contiene sesiones.");
        return;
      }
    }

    const laterBlocks = roadmapBlocks.slice(blockIndex + 1);
    const hasAffectedLaterSessions = laterBlocks.some((laterBlock) =>
      planningDistribution.some(
        (week) => week.weekNumber >= laterBlock.startWeek && week.weekNumber <= laterBlock.endWeek && week.sessions.length > 0
      )
    );

    if (hasAffectedLaterSessions) {
      setPendingPlanningDurationChange({ blockId, direction });
      return;
    }

    applyPlanningBlockDuration(blockId, direction);
  }

  function confirmPlanningDurationChange() {
    if (!pendingPlanningDurationChange) return;
    applyPlanningBlockDuration(pendingPlanningDurationChange.blockId, pendingPlanningDurationChange.direction);
    setPendingPlanningDurationChange(null);
  }

  function openPlanningSessionDraft(date: Date, weekNumber: number) {
    if (!client || !onOpenTrainingDraft) return;
    onOpenTrainingDraft({
      clientId: client.id,
      choosePlanningGuide: true,
      draftPlanningWeek: weekNumber,
      sessionDate: getPlanningDateKey(date)
    });
  }

  function copyPlanningWeek(week: typeof planningDistribution[number]) {
    const sessions = week.trainingSessions.map((item) => ({
      dayOffset: Math.round((item.date.getTime() - week.startDate.getTime()) / 86400000),
      sessionIndex: item.sessionIndex,
      time: item.session.time
    }));
    if (sessions.length === 0) {
      setPlanningActionMessage("Esta semana no tiene sesiones de entrenamiento para copiar.");
      return;
    }
    setCopiedPlanningWeek({ sessions, sourceWeekNumber: week.weekNumber });
    setPlanningActionMessage(`Semana ${week.weekNumber} preparada para duplicar como microciclo tipo.`);
  }

  function pastePlanningWeek(week: typeof planningDistribution[number]) {
    if (!copiedPlanningWeek || !client || !onDuplicateSession) return;
    if (week.trainingSessions.length > 0) {
      const shouldContinue = window.confirm("Esta semana ya tiene sesiones. ¿Quieres añadir las sesiones copiadas sin borrar las existentes?");
      if (!shouldContinue) return;
    }
    copiedPlanningWeek.sessions.forEach((item) => {
      const targetDate = addPlanningDays(week.startDate, item.dayOffset);
      onDuplicateSession(client.id, item.sessionIndex, getPlanningDateKey(targetDate), item.time ?? undefined);
    });
    setPlanningActionMessage(`Semana ${copiedPlanningWeek.sourceWeekNumber} duplicada en semana ${week.weekNumber}.`);
  }

  function duplicatePlanningSession(sessionIndex: number, date: Date, time?: string | null) {
    if (!client || !onDuplicateSession) return;
    if (!window.confirm("¿Duplicar esta sesión planificada?")) return;
    onDuplicateSession(client.id, sessionIndex, getPlanningDateKey(date), time ?? undefined);
    setPlanningActionMessage("Sesión duplicada en la misma fecha.");
  }

  function deletePlanningSession(sessionIndex: number, session: ReviewSessionRecord) {
    if (!client || !onDeleteSession) return;
    if (hasCalendarSessionRegisteredData(session)) {
      setPlanningActionMessage("No se puede eliminar una sesión con datos registrados.");
      return;
    }
    if (!window.confirm("¿Eliminar esta sesión planificada?")) return;
    const result = onDeleteSession(client.id, sessionIndex);
    setPlanningActionMessage(result.message);
  }

  function openPlanningGuideDraft(block: PlanningRoadmapBlock, weekNumber: number, day?: PlanningGuideDay) {
    if (!client || !onOpenTrainingDraft) return;
    const origin = day ? createPlanningOrigin(block, weekNumber, day) : undefined;
    onOpenTrainingDraft({
      clientId: client.id,
      draftPlanningOrigin: origin,
      draftPlanningWeek: weekNumber,
      draftSessionSummary: origin?.guide?.sessionName,
      draftSessionType: day ? getCoachDraftSessionType(day.sessionType, day.sessionTypeId) : undefined,
      sessionDate: getPlanningGuideDate(planningStartDate, weekNumber, day?.dayIndex ?? 0) ||
        (weekNumber === 1 ? planningStartDate : undefined)
    });
  }

  function openCreatedPlanningSession(session: ClientSessionRecord) {
    if (!client || !onOpenTrainingDraft) return;
    onOpenTrainingDraft({
      clientId: client.id,
      sessionDate: session.date,
      sessionId: session.id,
      sessionIndex: client.sessionRecords.indexOf(session),
      viewSessionOnly: !session.id || getPlanningOccurrenceStatus(session) === "Realizada"
    });
  }

  if (!client) {
    return (
      <section className="coach-surface mt-4 rounded-md p-4">
        <p className="text-sm font-semibold text-ink">
          Selecciona primero un cliente desde Clientes para ver su planificación.
        </p>
      </section>
    );
  }

  return (
    <div className="mt-6 grid grid-cols-1 gap-6">
      <section className="coach-surface rounded-md px-4 py-3 sm:px-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-moss">Plan actual · {client.name}</p>
            <h2 className="mt-1 text-base font-semibold text-ink">{getPlanningMethodLabel(planningMethod)} · {planningBlocks.length} {planningBlocks.length === 1 ? "mesociclo" : "mesociclos"} · {totalWeeks} {totalWeeks === 1 ? "semana" : "semanas"}</h2>
            <p className="mt-1 text-sm text-ink/60">Actual: {roadmapBlocks[currentRoadmapBlockIndex]?.name || client.planning.currentBlock || "Sin bloque asignado"} · {client.planning.currentWeek?.replace(/\s+de\s+\d+$/i, "") || "Semana sin asignar"}</p>
          </div>
          <p className="text-xs font-medium text-ink/50">{planningEventName || client.nextEvent || "Sin evento objetivo"}</p>
        </div>
      </section>

      <details className="coach-surface rounded-md p-4">
        <summary className="cursor-pointer text-sm font-semibold text-ink">Referencias de planificación · {planningReferenceCount} disponibles</summary>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Referencias de planificación</h3>
            <p className="mt-1 text-sm text-ink/55">Evento objetivo y valoraciones principales del cliente.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            <span className="w-fit rounded-md border border-line bg-panel/60 px-3 py-1 text-xs font-semibold text-ink/60">
              {planningReferenceCount} referencias
            </span>
            {onOpenAssessments ? (
              <button
                className="rounded-md border border-line bg-panel px-3 py-1 text-xs font-semibold text-ink/70 transition hover:bg-mint"
                onClick={() => onOpenAssessments(client.id)}
                type="button"
              >
                Ir a Valoraciones
              </button>
            ) : null}
          </div>
        </div>
        {(planningEventName || client.nextEvent || planningPeakDate) ? (
          <article className="highlight-summary-card mt-3 flex flex-col gap-2 rounded-md px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase text-blue-300">Evento objetivo</p>
              <h4 className="mt-0.5 truncate font-semibold text-white">{planningEventName || client.nextEvent || "Evento sin nombre"}</h4>
            </div>
            {planningPeakDate ? (
              <p className="w-fit shrink-0 rounded-md border border-white/15 bg-white/[0.08] px-2.5 py-1.5 text-xs font-semibold text-white/70">Fecha objetivo · {formatDisplayDate(planningPeakDate)}</p>
            ) : null}
          </article>
        ) : null}
        {planningFavoriteGroups.length > 0 ? (
          <div className="mt-3 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
            {planningFavoriteGroups.map((group) => {
              const latestEntry = group.entries[group.entries.length - 1];
              const numericEntries = group.entries.filter((entry) => entry.parsedValue !== null);
              const bestEntry = group.direction !== "neutral" && numericEntries.length > 0
                ? numericEntries.reduce((best, entry) => {
                    if (group.direction === "lower_is_better") return (entry.parsedValue ?? Infinity) < (best.parsedValue ?? Infinity) ? entry : best;
                    return (entry.parsedValue ?? -Infinity) > (best.parsedValue ?? -Infinity) ? entry : best;
                  }, numericEntries[0])
                : null;
              const reassessmentDate = planningReassessmentDates[group.key];
              const reassessmentEndDate = planningReassessmentEndDates[group.key];
              const reassessmentState = getAssessmentReassessmentState(reassessmentDate, reassessmentEndDate);

              return (
                <article className="rounded-md border border-line bg-panel/35 px-3 py-2.5" key={group.key}>
                  <div className="flex min-w-0 items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold uppercase text-moss">{group.category}</p>
                      <h4 className="mt-0.5 truncate text-sm font-semibold text-ink">{group.name}</h4>
                    </div>
                    {reassessmentState.label ? <span className={`shrink-0 rounded-md border px-2 py-1 text-[11px] font-semibold ${reassessmentState.tone}`}>{reassessmentState.label}</span> : null}
                  </div>
                  <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/60">
                    <p>Último: <span className="font-semibold text-ink">{latestEntry.result}</span></p>
                    <p>Mejor: <span className="font-semibold text-ink">{bestEntry?.result ?? "—"}</span></p>
                    {reassessmentDate ? <p className="text-ink/50">Reevaluación: {formatAssessmentReassessmentPeriod(reassessmentDate, reassessmentEndDate, formatDisplayDate)}</p> : null}
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-3 rounded-md border border-dashed border-line bg-panel/35 px-3 py-2.5 text-sm font-semibold text-ink/55">
            Sin valoraciones principales. Añade una para usarla como referencia.
          </p>
        )}
      </details>

      <section className="coach-surface rounded-md p-5">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="text-lg font-semibold text-ink">Timeline de mesociclos</h3>
            <p className="mt-1 text-sm text-ink/55">Del primer bloque al siguiente. Selecciona uno para consultar semanas, sesiones y edición.</p>
          </div>
          <div className="flex flex-wrap gap-2">
            {planningBlocks.length > 0 ? (
              <button className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70 transition hover:border-moss" onClick={() => setShowPlanningGlobalReview(true)} type="button">
                Revisión global
              </button>
            ) : null}
            <button
              className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white transition hover:opacity-90"
              onClick={openPlanningWizard}
              type="button"
            >
              {planningBlocks.length > 0 ? "Configurar plan" : "Crear planificación"}
            </button>
          </div>
        </div>
        {planningBlocks.length === 0 ? (
          <div className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm text-ink/60">
            <p>Aún no hay mesociclos en esta planificación.</p>
            <button className="mt-2 text-sm font-semibold text-moss hover:underline" onClick={openPlanningWizard} type="button">Crear planificación</button>
          </div>
        ) : (
          <ol className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            {roadmapBlocks.map((block, index) => {
              const isCurrent = index === currentRoadmapBlockIndex;
              const periodLabel = currentRoadmapBlockIndex < 0 ? "Planificado" : isCurrent ? "Actual" : index < currentRoadmapBlockIndex ? "Anterior" : "Posterior";

              return (
                <li className="relative min-w-0 border-l-2 border-line pl-4 xl:border-l-0 xl:border-t-2 xl:pl-0 xl:pt-4" key={block.id}>
                  <span aria-hidden="true" className={`absolute -left-[5px] top-4 size-2 rounded-full xl:-top-[5px] xl:left-4 ${isCurrent ? "bg-moss" : "bg-steel/45"}`} />
                  <button
                    className={`flex h-full w-full min-w-0 flex-col rounded-md border p-4 text-left transition hover:border-moss hover:shadow-soft focus-visible:outline focus-visible:outline-2 focus-visible:outline-moss ${isCurrent ? "border-moss/45 bg-mint/25 shadow-soft" : "border-line bg-panel/35"}`}
                    onClick={() => setSelectedPlanningBlockId(block.id)}
                    type="button"
                  >
                    <div className="flex w-full min-w-0 items-start justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wide text-ink/50">{index + 1} · {periodLabel}</p>
                      {isCurrent ? <span className="rounded-md border border-moss/25 bg-mint px-2 py-0.5 text-[11px] font-semibold text-moss">Actual</span> : null}
                    </div>
                    <h4 className="mt-3 break-words text-base font-semibold text-ink">{block.name}</h4>
                    <p className="mt-2 text-sm font-medium text-ink/65">Semanas {block.startWeek}–{block.endWeek} · {block.durationWeeks} {block.durationWeeks === 1 ? "semana" : "semanas"}</p>
                    <p className="mt-3 text-xs text-ink/50">Objetivo principal</p>
                    <p className="mt-1 break-words text-sm font-semibold text-ink/75">{block.primaryObjective || "Sin definir"}</p>
                    <span className="mt-auto pt-4 text-xs font-semibold text-moss">Ver detalle</span>
                  </button>
                </li>
              );
            })}
          </ol>
        )}
        <p className="mt-4 text-xs text-ink/50">El calendario semanal y las sesiones se consultan dentro del detalle de cada mesociclo.</p>
      </section>

      <section className="hidden">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Distribución semanal</h3>
            <p className="mt-1 text-sm text-ink/55">Sesiones existentes agrupadas por semana y tipo. No usa cargas ni datos inventados.</p>
          </div>
          <div className="flex flex-wrap gap-2 text-xs font-semibold">
            {(["strength", "resistance", "concurrent", "activeRecovery", "test"] as PlanningSessionKind[]).map((kind) => (
              <span className={`rounded-md border px-2 py-1 ${getPlanningSessionKindClass(kind)}`} key={kind}>
                {getPlanningSessionKindLabel(kind)}
              </span>
            ))}
          </div>
        </div>
        {hasPlanningDistributionData ? (
          <div className="mt-5 grid gap-3">
            {planningDistribution.map((week) => (
              <div className="grid gap-3 rounded-md border border-line bg-panel/35 p-3 md:grid-cols-[92px_1fr]" key={`chart-${week.weekNumber}`}>
                <div>
                  <p className="text-sm font-semibold text-ink">Semana {week.weekNumber}</p>
                  <p className="mt-1 text-xs text-ink/45">{week.total} sesiones</p>
                </div>
                <div className="flex min-h-8 overflow-hidden rounded-md bg-white">
                  {(["strength", "resistance", "concurrent", "activeRecovery", "test", "other"] as PlanningSessionKind[])
                    .filter((kind) => week.counts[kind] > 0)
                    .map((kind) => (
                      <div
                        className={`flex items-center justify-center border-r border-white/70 px-2 text-[11px] font-semibold last:border-r-0 ${getPlanningSessionKindClass(kind)}`}
                        key={kind}
                        style={{ width: `${Math.max(12, (week.counts[kind] / maxWeeklySessions) * 100)}%` }}
                        title={`${getPlanningSessionKindLabel(kind)}: ${week.counts[kind]}`}
                      >
                        {getPlanningSessionKindLabel(kind)} {week.counts[kind]}
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="mt-5 rounded-md border border-dashed border-line bg-panel/35 p-5 text-sm font-semibold text-ink/55">
            Añade sesiones a la planificación para ver la distribución semanal.
          </div>
        )}
      </section>

      {selectedPlanningBlock ? (
        <PlanningBlockDetail
          block={selectedPlanningBlock}
          client={client}
          copiedPlanningWeek={Boolean(copiedPlanningWeek)}
          currentPlanningWeekNumber={currentPlanningWeekNumber}
          isCurrentBlock={selectedPlanningBlock.id === roadmapBlocks[currentRoadmapBlockIndex]?.id}
          onAddSession={openPlanningSessionDraft}
          onBack={() => setSelectedPlanningBlockId(null)}
          onCopyWeek={copyPlanningWeek}
          onDeleteSession={deletePlanningSession}
          onEditObjectives={() => {
            setSelectedPlanningBlockId(null);
            setPlanningWizardStep(1);
            setShowAdvancedPlanning(true);
          }}
          onDuplicateSession={duplicatePlanningSession}
          onPasteWeek={pastePlanningWeek}
          onChangeDuration={changePlanningBlockDuration}
          onCreateSession={openPlanningGuideDraft}
          onOpenCreatedSession={openCreatedPlanningSession}
          onUpdateBlock={updateBlock}
          planningActionMessage={planningActionMessage}
          planningDistribution={planningDistribution}
        />
      ) : null}

      {showAdvancedPlanning ? (
        <PlanningWizard
          assessmentToday={assessmentToday}
          scheduledAssessments={scheduledAssessmentDraft}
          setScheduledAssessments={setScheduledAssessmentDraft}
          completedScheduledAssessmentIds={completedScheduledAssessmentIds}
          scheduledAssessmentFocus={scheduledAssessmentFocus}
          blocks={roadmapBlocks}
          currentWeek={currentPlanningWeekNumber}
          sessions={client.sessionRecords ?? []}
          clientName={client.name}
          eventName={planningEventName}
          eventType={planningEventType}
          newBlock={newPlanningBlock}
          onAddBlock={addMesocycle}
          onChangeBlockDuration={changePlanningBlockDuration}
          onClose={() => setShowAdvancedPlanning(false)}
          onCopyBlockWeek={copyBlockWeek}
          onFinish={savePlanningWizard}
          onSetEventName={setPlanningEventName}
          onSetEventType={setPlanningEventType}
          onSetMethod={setPlanningMethod}
          onSetNewBlock={setNewPlanningBlock}
          onSetPeakDate={setPlanningPeakDate}
          onSetPlanName={setPlanningPlanName}
          onSetPrimaryObjective={setPlanningPrimaryObjective}
          onSetSecondaryObjective={setPlanningSecondaryObjective}
          onSetStartDate={setPlanningStartDate}
          onSetStep={setPlanningWizardStep}
          onSetWeeklyFrequency={setPlanningWeeklyFrequency}
          onUpdateBlock={updatePlanningBlockDraft}
          onAddWeeklySession={addBlockWeeklySession}
          onRemoveWeeklySession={removeBlockWeeklySession}
          onUpdateWeeklySession={updateBlockWeeklySession}
          peakDate={planningPeakDate}
          planName={planningPlanName}
          planningMethod={planningMethod}
          primaryObjective={planningPrimaryObjective}
          secondaryObjective={planningSecondaryObjective}
          startDate={planningStartDate}
          step={planningWizardStep}
          weeklyFrequency={planningWeeklyFrequency}
        />
      ) : null}

      {showPlanningGlobalReview ? (
        <PlanningGlobalReview
          blocks={roadmapBlocks}
          currentWeek={currentPlanningWeekNumber}
          sessions={client.sessionRecords ?? []}
          exerciseSlots={client.planning.exerciseSlots ?? []}
          onClose={() => setShowPlanningGlobalReview(false)}
          planName={planningPlanName}
          weeklyFrequency={planningWeeklyFrequency}
        />
      ) : null}

      {pendingPlanningDurationChange ? (
        <div className="assessment-modal-overlay" onClick={() => setPendingPlanningDurationChange(null)} role="presentation">
          <section
            aria-labelledby="planning-duration-warning-title"
            aria-modal="true"
            className="assessment-modal-panel !w-[calc(100%-2rem)] !max-w-lg"
            onClick={(event) => event.stopPropagation()}
            role="dialog"
          >
            <header className="assessment-modal-header px-4 py-4 sm:px-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-clay">Cambio de estructura</p>
              <h2 className="mt-1 text-lg font-semibold text-ink" id="planning-duration-warning-title">Revisar rangos posteriores</h2>
            </header>
            <div className="assessment-modal-body px-4 py-4 sm:px-5">
              <p className="text-sm leading-6 text-ink/70">
                Este cambio modificará el rango de los mesociclos posteriores.
              </p>
              <p className="mt-3 text-sm leading-6 text-ink/70">
                Las sesiones ya planificadas mantendrán sus fechas actuales y no se recolocarán automáticamente. Al cambiar los rangos, alguna sesión puede quedar fuera del mesociclo al que estaba asociada.
              </p>
              <p className="mt-3 rounded-md border border-line bg-panel/45 px-3 py-2 text-xs font-medium text-ink/55">
                No se moverá, modificará ni eliminará ninguna sesión.
              </p>
              <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                <button
                  className="rounded-md border border-line bg-panel px-4 py-2.5 text-sm font-semibold text-ink/70 transition hover:bg-mint"
                  onClick={() => setPendingPlanningDurationChange(null)}
                  type="button"
                >
                  Cancelar
                </button>
                <button
                  className="rounded-md bg-ink px-4 py-2.5 text-sm font-semibold text-white transition hover:opacity-90"
                  onClick={confirmPlanningDurationChange}
                  type="button"
                >
                  Mantener fechas y continuar
                </button>
              </div>
            </div>
          </section>
        </div>
      ) : null}
    </div>
  );
}

function PlanningBlockTaxonomyFields({
  block,
  onUpdate
}: {
  block: EditablePlanningBlock;
  onUpdate: (updates: Partial<EditablePlanningBlock>) => void;
}) {
  const phaseId = block.phaseId ?? getPlanningPhase(block.name)?.id ?? "";
  const primaryGoalId = getBlockPrimaryGoalId(block) ?? "";
  const secondaryGoalIds = getBlockSecondaryGoalIds(block).slice(0, 2);
  const hasLegacyPrimary = Boolean(block.primaryObjective && !getPlanningGoal(block.primaryObjective) && !block.primaryGoalId);
  const hasLegacySecondary = Boolean(block.secondaryObjective && !getPlanningGoal(block.secondaryObjective) && !block.secondaryGoalIds);
  const updateSecondaryGoals = (nextIds: PlanningGoalId[]) => {
    const uniqueIds = nextIds.filter((goalId, index) => goalId && nextIds.indexOf(goalId) === index && goalId !== primaryGoalId).slice(0, 2);
    const labels = uniqueIds.map((goalId) => goalId === "other"
      ? block.secondaryGoalOther?.trim() || "Otro"
      : getPlanningGoal(goalId)?.label ?? goalId);
    onUpdate({ secondaryGoalIds: uniqueIds, secondaryObjective: labels.join(" · ") });
  };

  return (
    <>
      <label className="space-y-1 text-xs font-semibold text-ink/60">
        Fase
        <select className="h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink" onChange={(event) => onUpdate({ phaseId: event.target.value as PlanningPhaseId || undefined, phaseOther: event.target.value === "other" ? block.phaseOther : undefined })} value={phaseId}>
          <option value="">Sin fase</option>
          {planningPhaseOptions.map((phase) => <option key={phase.id} value={phase.id}>{phase.label}</option>)}
        </select>
      </label>
      {phaseId === "other" ? <label className="space-y-1 text-xs font-semibold text-ink/60">Otra fase<input className="h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink" maxLength={80} onChange={(event) => onUpdate({ phaseOther: event.target.value })} value={block.phaseOther ?? ""} /></label> : null}
      {phaseId ? <p className="text-xs leading-relaxed text-ink/45 sm:col-span-2">{getPlanningPhase(phaseId)?.description}</p> : null}
      <label className="space-y-1 text-xs font-semibold text-ink/60">
        Objetivo principal (obligatorio)
        <select aria-invalid={!getDefinedBlockGoal(block)} required className="h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink" onChange={(event) => {
          const nextId = event.target.value as PlanningGoalId;
          if (!nextId || event.target.value === "__legacy__") return;
          const nextSecondaryIds = secondaryGoalIds.filter((goalId) => goalId !== nextId);
          onUpdate({
            primaryGoalId: nextId,
            primaryGoalOther: nextId === "other" ? block.primaryGoalOther : undefined,
            primaryObjective: nextId === "other" ? block.primaryGoalOther?.trim() || "Otro" : getPlanningGoal(nextId)?.label ?? "",
            ...(hasLegacySecondary ? {} : {
              secondaryGoalIds: nextSecondaryIds,
              secondaryObjective: nextSecondaryIds.map((goalId) => goalId === "other"
                ? block.secondaryGoalOther?.trim() || "Otro"
                : getPlanningGoal(goalId)?.label ?? goalId).join(" · ")
            })
          });
        }} value={hasLegacyPrimary ? "__legacy__" : primaryGoalId}>
          <option value="">Selecciona un objetivo</option>
          {hasLegacyPrimary ? <option value="__legacy__">Actual: {block.primaryObjective}</option> : null}
          {planningGoalGroups.map((group) => <optgroup key={group.id} label={group.label}>{group.options.map((goal) => <option key={goal.id} value={goal.id}>{goal.label}</option>)}</optgroup>)}
        </select>
      </label>
      {primaryGoalId === "other" ? <label className="space-y-1 text-xs font-semibold text-ink/60">Otro objetivo principal<input className="h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink" maxLength={100} onChange={(event) => onUpdate({ primaryGoalOther: event.target.value, primaryObjective: event.target.value })} value={block.primaryGoalOther ?? ""} /></label> : null}
      {[0, 1].map((secondaryIndex) => {
        const selectedId = secondaryGoalIds[secondaryIndex] ?? "";
        return <label className="space-y-1 text-xs font-semibold text-ink/60" key={secondaryIndex}>Secundario {secondaryIndex + 1}<select className="h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink" onChange={(event) => { if (event.target.value === "__legacy__") return; const nextIds = [...secondaryGoalIds]; if (event.target.value) nextIds[secondaryIndex] = event.target.value as PlanningGoalId; else nextIds.splice(secondaryIndex, 1); updateSecondaryGoals(nextIds); }} value={secondaryIndex === 0 && hasLegacySecondary ? "__legacy__" : selectedId}><option value="">Sin objetivo</option>{secondaryIndex === 0 && hasLegacySecondary ? <option value="__legacy__">Actual: {block.secondaryObjective}</option> : null}{planningGoalGroups.map((group) => <optgroup key={group.id} label={group.label}>{group.options.map((goal) => <option disabled={goal.id === primaryGoalId || secondaryGoalIds.some((selected, index) => index !== secondaryIndex && selected === goal.id)} key={goal.id} value={goal.id}>{goal.label}</option>)}</optgroup>)}</select></label>;
      })}
      {secondaryGoalIds.includes("other") ? <label className="space-y-1 text-xs font-semibold text-ink/60 sm:col-span-2">Otro objetivo secundario<input className="h-10 w-full rounded-md border border-line bg-white px-2 text-sm text-ink" maxLength={100} onChange={(event) => onUpdate({ secondaryGoalOther: event.target.value, secondaryObjective: getBlockSecondaryGoalLabels({ ...block, secondaryGoalOther: event.target.value }).join(" · ") })} value={block.secondaryGoalOther ?? ""} /></label> : null}
    </>
  );
}

function PlanningSessionTaxonomyFields({
  day, block, onUpdate
}: {
  day: PlanningWeeklyTemplateDay;
  block: EditablePlanningBlock;
  onUpdate: (updates: Partial<PlanningWeeklyTemplateDay>) => void;
}) {
  const typeId = getSessionTypeId(day);
  const goal = getSessionGoalChoice(day, block);
  const customGoal = day.sessionGoalId === "other" || goal?.id === "other";
  const typeOptions = typeId ? planningSessionGoalsByType[typeId] : [];
  const legacyType = !typeId && Boolean(day.sessionType?.trim());
  const legacyGoal = Boolean(goal && !goal.id);

  return (
    <div className="mt-1 grid gap-1">
      <label className="text-xs font-semibold text-ink/70">
        Tipo de entrenamiento
        <select
          className="mt-0.5 h-8 w-full rounded border border-line bg-panel/30 px-2 text-xs text-ink"
          required
          value={typeId ?? (legacyType ? "__legacy__" : "")}
          onChange={(event) => {
            const nextType = getPlanningSessionType(event.target.value);
            if (!nextType) return;
            const compatibleGoal = nextType.id !== typeId && goal?.id
              ? getPlanningSessionGoal(nextType.id, goal.id)
              : undefined;
            onUpdate({
              sessionType: nextType.id === "other" ? "" : nextType.label,
              sessionTypeId: nextType.id,
              sessionTypeOther: undefined,
              sessionGoal: compatibleGoal && !goal?.inherited ? day.sessionGoal : undefined,
              sessionGoalId: compatibleGoal && !goal?.inherited ? compatibleGoal.id : undefined,
              sessionGoalOther: compatibleGoal?.id === "other" ? day.sessionGoalOther : undefined
            });
          }}
        >
          <option value="" disabled>Selecciona un tipo</option>
          {legacyType ? <option value="__legacy__">{day.sessionType}</option> : null}
          {planningSessionTypeOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
        </select>
      </label>
      {typeId === "other" ? <input aria-label="Otro tipo de sesión" className="h-9 w-full rounded border border-line bg-panel/30 px-2 text-xs text-ink" maxLength={80} onChange={(event) => onUpdate({ sessionType: event.target.value, sessionTypeOther: event.target.value })} placeholder="Describe el tipo" required value={day.sessionTypeOther ?? day.sessionType} /> : null}
      <label className="text-xs font-semibold text-ink/70">
        Objetivo principal
        <select
          className="mt-0.5 h-8 w-full rounded border border-line bg-panel/30 px-2 text-xs text-ink"
          disabled={!typeId && !legacyGoal}
          required
          value={customGoal ? "other" : goal?.id ?? (legacyGoal ? "__legacy__" : "")}
          onChange={(event) => {
            const nextGoal = event.target.value === "other"
              ? { id: "other" as const, label: "Otro" }
              : getPlanningSessionGoal(typeId, event.target.value);
            if (!nextGoal) return;
            onUpdate({
              sessionGoal: nextGoal.id === "other" ? "" : nextGoal.label,
              sessionGoalId: nextGoal.id,
              sessionGoalOther: undefined
            });
          }}
        >
          <option disabled value="">Selecciona un objetivo</option>
          {legacyGoal ? <option value="__legacy__">{goal?.label}</option> : null}
          {typeOptions.map((option) => <option key={option.id} value={option.id}>{option.label}</option>)}
          {typeId && !typeOptions.some((option) => option.id === "other") ? <option value="other">Otro objetivo</option> : null}
        </select>
      </label>
      {goal?.inherited ? <p className="text-xs text-ink/55">Heredado del mesociclo</p> : null}
      {customGoal ? <input aria-label="Otro objetivo de sesión" className="h-9 w-full rounded border border-line bg-panel/30 px-2 text-xs text-ink" maxLength={100} onChange={(event) => onUpdate({ sessionGoal: event.target.value, sessionGoalOther: event.target.value })} placeholder="Describe el objetivo" required value={day.sessionGoalOther ?? goal?.label ?? ""} /> : null}
    </div>
  );
}

function PlanningWizard({
  assessmentToday,
  scheduledAssessments,
  setScheduledAssessments,
  completedScheduledAssessmentIds,
  scheduledAssessmentFocus,
  blocks,
  currentWeek,
  sessions,
  clientName,
  eventName,
  eventType,
  newBlock,
  onAddBlock,
  onChangeBlockDuration,
  onClose,
  onCopyBlockWeek,
  onFinish,
  onSetEventName,
  onSetEventType,
  onSetMethod,
  onSetNewBlock,
  onSetPeakDate,
  onSetPlanName,
  onSetPrimaryObjective,
  onSetSecondaryObjective,
  onSetStartDate,
  onSetStep,
  onSetWeeklyFrequency,
  onUpdateBlock,
  onAddWeeklySession,
  onRemoveWeeklySession,
  onUpdateWeeklySession,
  peakDate,
  planName,
  planningMethod,
  primaryObjective,
  secondaryObjective,
  startDate,
  step,
  weeklyFrequency
}: {
  assessmentToday: string;
  scheduledAssessments: ScheduledAssessment[];
  setScheduledAssessments: Dispatch<SetStateAction<ScheduledAssessment[]>>;
  completedScheduledAssessmentIds: ReadonlySet<string>;
  scheduledAssessmentFocus?: string;
  blocks: PlanningRoadmapBlock[];
  currentWeek: number | null;
  sessions: readonly ClientSessionRecord[];
  clientName: string;
  eventName: string;
  eventType: PlanningEventType;
  newBlock: EditablePlanningBlock;
  onAddBlock: () => void;
  onChangeBlockDuration: (blockId: string, direction: -1 | 1) => void;
  onClose: () => void;
  onCopyBlockWeek: (sourceIndex: number, targetIndex: number) => void;
  onFinish: () => void;
  onSetEventName: (value: string) => void;
  onSetEventType: (value: PlanningEventType) => void;
  onSetMethod: (value: PlanningMethod) => void;
  onSetNewBlock: Dispatch<SetStateAction<EditablePlanningBlock>>;
  onSetPeakDate: (value: string) => void;
  onSetPlanName: (value: string) => void;
  onSetPrimaryObjective: (value: string) => void;
  onSetSecondaryObjective: (value: string) => void;
  onSetStartDate: (value: string) => void;
  onSetStep: (value: number) => void;
  onSetWeeklyFrequency: (value: number) => void;
  onUpdateBlock: (blockId: string, updates: Partial<EditablePlanningBlock>) => void;
  onAddWeeklySession: (blockId: string, dayIndex: number) => void;
  onRemoveWeeklySession: (blockId: string, sessionId: string) => void;
  onUpdateWeeklySession: (blockId: string, sessionId: string, updates: Partial<PlanningWeeklyTemplateDay>) => void;
  peakDate: string;
  planName: string;
  planningMethod: PlanningMethod;
  primaryObjective: string;
  secondaryObjective: string;
  startDate: string;
  step: number;
  weeklyFrequency: number;
}) {
  const totalWeeks = blocks.reduce((total, block) => total + block.durationWeeks, 0);
  const [selectedDays, setSelectedDays] = useState<Record<string, number>>({});
  const incompleteBlocks = blocks.filter((block) => !getDefinedBlockGoal(block));
  const incompleteSessions = blocks.reduce((count, block) => count + getWeeklyGuideRows(block.weeklyTemplate)
    .filter((day) => getMissingSessionFields(day, block).length > 0).length, 0);
  const blockStepValid = blocks.length > 0 && incompleteBlocks.length === 0;
  const scheduledDatesValid = scheduledAssessments.every((item) => isScheduledAssessmentDate(item.date));
  const canContinue = step === 1 ? blockStepValid && scheduledDatesValid : step === 2 ? incompleteSessions === 0 : true;

  return (
    <div className="assessment-modal-overlay" onClick={onClose} role="presentation">
      <section aria-labelledby="planning-wizard-title" aria-modal="true" className="assessment-modal-panel !max-h-[92vh] !w-full !max-w-6xl" onClick={(event) => event.stopPropagation()} role="dialog">
        <header className="assessment-modal-header px-4 py-4 sm:px-6">
          <div className="flex items-start justify-between gap-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">Paso {step + 1} de {planningWizardSteps.length} · {clientName}</p>
              <h2 className="mt-1 text-xl font-semibold text-ink" id="planning-wizard-title">Construir planificación</h2>
            </div>
            <button aria-label="Cerrar asistente" className="grid size-9 place-items-center rounded-md border border-line bg-panel text-ink/65" onClick={onClose} type="button"><X size={16} /></button>
          </div>
          <ol className="mt-4 grid grid-cols-4 gap-1" aria-label="Progreso de configuración">
            {planningWizardSteps.map((label, index) => (
              <li className={`min-w-0 rounded-md border px-2 py-2 text-center text-[10px] font-semibold sm:text-xs ${index === step ? "border-moss bg-mint text-moss" : index < step ? "border-steel/25 bg-sky text-steel" : "border-line bg-panel/40 text-ink/40"}`} key={label}>
                <span aria-current={index === step ? "step" : undefined}>{label}</span>
              </li>
            ))}
          </ol>
        </header>

        <div className="assessment-modal-body px-4 py-5 sm:px-6">
          {step === 0 ? (
            <div className="grid gap-5">
              <div><h3 className="text-xl font-semibold text-ink">¿Qué quieres construir?</h3><p className="mt-1 text-sm text-ink/55">Define el contexto fundamental. RAC no elegirá el modelo por ti.</p></div>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className="text-sm font-semibold text-ink/65">Nombre del plan<input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-ink" onChange={(event) => onSetPlanName(event.target.value)} placeholder="Ej. Preparación temporada" value={planName} /></label>
                <label className="text-sm font-semibold text-ink/65">Fecha de inicio<input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-ink" onChange={(event) => onSetStartDate(event.target.value)} type="date" value={startDate} /></label>
                <label className="text-sm font-semibold text-ink/65">Objetivo principal<input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-ink" onChange={(event) => onSetPrimaryObjective(event.target.value)} value={primaryObjective} /></label>
                <label className="text-sm font-semibold text-ink/65">Objetivo secundario<input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-ink" onChange={(event) => onSetSecondaryObjective(event.target.value)} value={secondaryObjective} /></label>
                <label className="text-sm font-semibold text-ink/65">Frecuencia semanal<input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-ink" min="1" onChange={(event) => onSetWeeklyFrequency(Math.max(1, Number(event.target.value) || 1))} type="number" value={weeklyFrequency} /></label>
              </div>
              <div>
                <p className="text-sm font-semibold text-ink">Modelo de periodización</p>
                <div className="mt-2 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                  {planningConfig.methodOptions.filter((option) => option.value).map((option) => (
                    <button className={`rounded-md border p-3 text-left ${planningMethod === option.value ? "border-moss bg-mint/45" : "border-line bg-panel/30"}`} key={option.value} onClick={() => onSetMethod(option.value as PlanningMethod)} type="button">
                      <span className="block font-semibold text-ink">{option.label}</span>
                      <span className="mt-2 block font-mono text-sm tracking-widest text-steel">{option.value === "linear" ? "▂▄▆█" : option.value === "undulating" ? "▂▇▃▆▂▇" : option.value === "blocks" ? "██ ▓▓ ▒▒" : "▂▄▃▆▄▇"}</span>
                      <span className="mt-2 block text-xs leading-relaxed text-ink/50">{getPlanningMethodDescription(option.value as PlanningMethod)}</span>
                    </button>
                  ))}
                </div>
              </div>
              <details className="rounded-md border border-line bg-panel/25 p-3">
                <summary className="cursor-pointer text-sm font-semibold text-ink">Evento objetivo opcional</summary>
                <div className="mt-3 grid gap-3 sm:grid-cols-3">
                  <select className="h-10 rounded-md border border-line bg-white px-3 text-sm text-ink" onChange={(event) => onSetEventType(event.target.value as PlanningEventType)} value={eventType}>{planningEventTypes.map((type) => <option key={type}>{type}</option>)}</select>
                  <input className="h-10 rounded-md border border-line bg-white px-3 text-sm text-ink" onChange={(event) => onSetEventName(event.target.value)} placeholder="Nombre del evento" value={eventName} />
                  <input className="h-10 rounded-md border border-line bg-white px-3 text-sm text-ink" onChange={(event) => onSetPeakDate(event.target.value)} type="date" value={peakDate} />
                </div>
              </details>
            </div>
          ) : null}

          {step === 1 ? (
            <div className="grid gap-4">
              <div className="flex flex-wrap items-end justify-between gap-3"><div><h3 className="text-xl font-semibold text-ink">¿Cómo se divide el plan?</h3><p className="mt-1 text-sm text-ink/55">{totalWeeks} semanas · {blocks.length} mesociclos</p></div></div>
              <div className="grid gap-3 md:grid-cols-2">
                {blocks.map((block, index) => (
                  <article className="rounded-md border border-line bg-panel/30 p-3" key={block.id}>
                    <div className="flex items-center justify-between gap-2"><p className="text-xs font-semibold uppercase text-moss">Mesociclo {index + 1}</p><span className="text-xs font-semibold text-ink/45">Semanas {block.startWeek}-{block.endWeek}</span></div>
                    <label className="mt-2 block space-y-1 text-xs font-semibold text-ink/60">Nombre<input className="h-10 w-full rounded-md border border-line bg-white px-3 font-semibold text-ink" onChange={(event) => onUpdateBlock(block.id, { name: event.target.value })} value={block.name} /></label>
                    <div className="mt-2 grid gap-2 sm:grid-cols-2"><PlanningBlockTaxonomyFields block={block} onUpdate={(updates) => onUpdateBlock(block.id, updates)} /></div>
                    <div className="mt-2">
                      <PlanningProgressionFields goal={getBlockPrimaryGoalId(block)} ids={block.progressionStrategyIds}
                        onChange={(progressionStrategyIds) => onUpdateBlock(block.id, { progressionStrategyIds })} />
                    </div>
                    <details className="mt-2 rounded-md border border-line bg-white/60 px-3 py-2"><summary className="cursor-pointer text-xs font-semibold text-ink/55">Notas opcionales</summary><textarea className="mt-2 min-h-16 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink" onChange={(event) => onUpdateBlock(block.id, { notes: event.target.value })} value={block.notes} /></details>
                    <div className="mt-3 flex items-center justify-between gap-2"><span className="text-sm font-semibold text-ink">{block.durationWeeks} semanas</span><div className="flex gap-2"><button className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold disabled:opacity-40" disabled={block.durationWeeks <= 1} onClick={() => onChangeBlockDuration(block.id, -1)} type="button">− Semana</button><button className="rounded-md border border-moss/25 bg-mint px-3 py-1.5 text-xs font-semibold text-moss" onClick={() => onChangeBlockDuration(block.id, 1)} type="button">+ Semana</button></div></div>
                  </article>
                ))}
              </div>
              <section className="rounded-md border border-dashed border-line p-3"><p className="text-sm font-semibold text-ink">Añadir mesociclo</p><div className="mt-2 grid gap-2 sm:grid-cols-[1fr_140px_auto]"><input className="h-10 rounded-md border border-line bg-white px-3 text-sm text-ink" onChange={(event) => onSetNewBlock((block) => ({ ...block, name: event.target.value }))} value={newBlock.name} /><select className="h-10 rounded-md border border-line bg-white px-2 text-sm text-ink" onChange={(event) => onSetNewBlock((block) => ({ ...block, durationWeeks: Number(event.target.value) }))} value={newBlock.durationWeeks}>{Array.from({ length: 12 }, (_, index) => index + 1).map((weeks) => <option key={weeks} value={weeks}>{weeks} sem.</option>)}</select><button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={onAddBlock} type="button">Añadir</button></div></section>
              <ScheduledAssessmentFields
                items={scheduledAssessments} setItems={setScheduledAssessments} blocks={blocks}
                completedIds={completedScheduledAssessmentIds} today={assessmentToday}
                createId={createPlanningLocalId} focusId={scheduledAssessmentFocus}
              />
            </div>
          ) : null}

          {step === 2 ? (
            <div className="grid gap-4">
              <div><h3 className="text-xl font-semibold text-ink">¿Cómo se organiza una semana tipo?</h3><p className="mt-1 text-sm text-ink/55">Los días vacíos son descanso. La frecuencia es una referencia y no bloquea decisiones.</p></div>
              {blocks.map((block, blockIndex) => {
                const weeklyRows = getWeeklyGuideRows(block.weeklyTemplate);
                const configuredCount = weeklyRows.length;
                const dayIndex = selectedDays[block.id] ?? 0;
                const days = getWeeklyGuideDays(weeklyRows);
                const day = days[dayIndex];
                const weekNumber = getPlanningDisplayWeek(block, currentWeek);
                const exceedsFrequency = configuredCount > weeklyFrequency;
                return <section className="rounded-md border border-line bg-panel/25 p-3" key={block.id}>
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div><h4 className="font-semibold text-ink">{block.name}</h4><p className="mt-1 text-xs text-ink/50">Frecuencia prevista: {weeklyFrequency} sesiones/semana</p><p className={`mt-0.5 text-xs font-semibold ${configuredCount === weeklyFrequency ? "text-moss" : exceedsFrequency ? "text-clay" : "text-steel"}`}>Configuradas: {configuredCount} de {weeklyFrequency}</p>{exceedsFrequency ? <p className="mt-1 text-xs text-clay">Has configurado {configuredCount} sesiones, pero la frecuencia prevista es {weeklyFrequency}.</p> : null}</div>
                    {blockIndex > 0 ? <button className="text-xs font-semibold text-moss" onClick={() => onCopyBlockWeek(blockIndex - 1, blockIndex)} type="button">Copiar semana anterior</button> : null}
                  </div>
                  <div className="mt-3 grid grid-cols-7 gap-1" role="group" aria-label={`Días de ${block.name}`}>
                    {days.map(({ label, initial, sessions }, index) => {
                      const count = sessions.length;
                      return (
                        <button aria-label={`${label}, ${count} ${count === 1 ? "sesión" : "sesiones"}`} aria-pressed={dayIndex === index}
                          className={`min-w-0 rounded-md border py-1 text-sm font-semibold ${dayIndex === index ? "border-moss bg-mint text-moss" : "border-line bg-white text-ink/70"}`}
                          key={label} onClick={() => setSelectedDays((current) => ({ ...current, [block.id]: index }))} type="button">
                          {initial}
                          <span aria-hidden="true" className={`mx-auto mt-0.5 block size-1 rounded-full ${count ? "bg-moss" : "bg-transparent"}`} />
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-2 flex items-center justify-between gap-2">
                    <h5 className="text-sm font-semibold text-ink">{day.label} <span className="text-xs font-medium text-ink/55">· Semana {weekNumber}</span></h5>
                    <button className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-steel" onClick={() => onAddWeeklySession(block.id, dayIndex)} type="button">Añadir sesión</button>
                  </div>
                  <div className="mt-2 grid min-w-0 items-start gap-3 xl:grid-cols-2">
                    {day.sessions.map((row, index) => (
                      <fieldset className="min-w-0 rounded-md border border-line p-3" key={row.id}>
                        <legend className="px-1 text-xs font-semibold text-ink/60">
                          <span className="mr-2">Sesión {index + 1}</span>
                          <PlanningSessionStatus session={findLinkedPlanningSession(sessions, createPlanningOrigin(block, weekNumber, row))} />
                        </legend>
                        <div className="grid min-w-0 gap-2 md:grid-cols-2">
                          <div className="min-w-0">
                            <label className="block text-xs font-semibold text-ink/70">
                              Nombre de sesión
                              <input aria-label={`${day.label}, sesión ${index + 1}, nombre`} className="mt-1 h-9 w-full rounded border border-line bg-panel/30 px-2 text-sm text-ink" onChange={(event) => onUpdateWeeklySession(block.id, row.id, { sessionName: event.target.value })} required value={row.sessionName} />
                            </label>
                            <PlanningSessionTaxonomyFields block={block} day={row} onUpdate={(updates) => onUpdateWeeklySession(block.id, row.id, updates)} />
                            {getMissingSessionFields(row, block).length > 0 ? <p className="mt-1 text-xs text-clay">Falta {getMissingSessionFields(row, block).join(", ")}.</p> : null}
                          </div>
                          <div className="flex min-w-0 flex-col gap-2">
                            <label className="block text-xs font-semibold text-ink/70">
                              Énfasis
                              <textarea rows={2} className="mt-1 block w-full rounded border border-line bg-panel/30 px-2 py-1 text-xs text-ink" onChange={(event) => onUpdateWeeklySession(block.id, row.id, { ...getWeeklyGuideText(row), emphasis: event.target.value, guidance: undefined })} value={getWeeklyGuideText(row).emphasis} />
                            </label>
                            <label className="block text-xs font-semibold text-ink/70">
                              Observaciones
                              <textarea rows={2} className="mt-1 block w-full rounded border border-line bg-panel/30 px-2 py-1 text-xs text-ink" onChange={(event) => onUpdateWeeklySession(block.id, row.id, { ...getWeeklyGuideText(row), notes: event.target.value, guidance: undefined })} value={getWeeklyGuideText(row).notes} />
                            </label>
                            <button className="self-end text-xs font-semibold text-ink/55 hover:text-clay" onClick={() => onRemoveWeeklySession(block.id, row.id)} type="button">Quitar sesión</button>
                          </div>
                        </div>
                      </fieldset>
                    ))}
                  </div>
                </section>;
              })}
            </div>
          ) : null}

          {step === 3 ? (
            <div className="grid gap-4">
              <h3 className="text-xl font-semibold text-ink">Revisa la planificación</h3>
              <section className="highlight-summary-card rounded-md p-4">
                <h4 className="text-lg font-semibold text-white">{planName || "Plan sin nombre"}</h4>
                <p className="mt-1 text-sm text-white/65">{getPlanningMethodLabel(planningMethod)} · {totalWeeks} semanas · {weeklyFrequency} sesiones/semana</p>
              </section>
              <div className="grid gap-3 md:grid-cols-2">
                {blocks.map((block) => (
                  <article className="min-w-0 rounded-md border border-line bg-panel/30 p-3" key={block.id}>
                    <h4 className="font-semibold text-ink">{block.name}</h4>
                    <p className="mt-1 text-xs text-steel">{block.durationWeeks} semanas · {getBlockPhaseLabel(block)}</p>
                    <p className="mt-1 text-sm text-ink/75">{getBlockPrimaryGoalLabel(block)}</p>
                    {getBlockSecondaryGoalLabels(block).length > 0 ? <p className="mt-1 text-xs text-ink/55">Secundarios · {getBlockSecondaryGoalLabels(block).join(" · ")}</p> : null}
                    <PlanningWeekSummary block={block} currentWeek={currentWeek} sessions={sessions} />
                  </article>
                ))}
              </div>
              <ScheduledAssessmentSummary items={scheduledAssessments} blocks={blocks} completedIds={completedScheduledAssessmentIds} today={assessmentToday} />
            </div>
          ) : null}
        </div>

        <footer className="assessment-modal-footer flex flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/65 disabled:opacity-40" disabled={step === 0} onClick={() => onSetStep(step - 1)} type="button">Atrás</button>
          {step === 1 && !blockStepValid ? <p className="flex-1 text-xs text-clay" role="status">{blocks.length === 0 ? "Añade un mesociclo." : "Define el objetivo principal de cada mesociclo."}</p> : null}
          {step === 1 && !scheduledDatesValid ? <p className="flex-1 text-xs text-clay" role="status">Indica la fecha de cada valoración programada.</p> : null}
          {step === 2 && incompleteSessions > 0 ? <p className="flex-1 text-xs text-clay" role="status">Completa nombre, tipo y objetivo en las sesiones marcadas.</p> : null}
          {step < planningWizardSteps.length - 1 ? (
            <button className="rounded-md bg-ink px-5 py-2 text-sm font-semibold text-white disabled:opacity-40" disabled={!canContinue} onClick={() => onSetStep(step + 1)} type="button">Continuar</button>
          ) : (
            <button className="rounded-md bg-ink px-5 py-2 text-sm font-semibold text-white disabled:opacity-40" disabled={!blockStepValid || !scheduledDatesValid || incompleteSessions > 0} onClick={onFinish} type="button">Guardar planificación</button>
          )}
        </footer>
      </section>
    </div>
  );
}

type PlanningExerciseChange = {
  currentExerciseId: string | null;
  previousExerciseId: string | null;
  slot: PlanningExerciseSlot;
  type: "added" | "changed" | "removed";
};

function getPlanningActiveDayIndexes(block: EditablePlanningBlock) {
  return new Set(getWeeklyGuideRows(block.weeklyTemplate).map((day) => day.dayIndex));
}

function getPlanningSets(value: string) {
  const normalized = value.trim();
  if (!/^\d+$/.test(normalized)) return null;
  const sets = Number(normalized);
  return sets > 0 ? sets : null;
}

function getPlanningSlotLabel(slot: PlanningExerciseSlot, slots: PlanningExerciseSlot[]) {
  const roleLabel = planningPrescriptionRoles.find((role) => role.id === slot.role)?.label ?? slot.role;
  const roleSlots = slots
    .filter((candidate) => candidate.dayIndex === slot.dayIndex && candidate.role === slot.role)
    .sort((first, second) => first.order - second.order);
  return `${planningWeekdayLabels[slot.dayIndex]} · ${roleLabel} ${roleSlots.findIndex((candidate) => candidate.id === slot.id) + 1}`;
}

function PlanningGlobalReview({
  blocks,
  currentWeek,
  sessions,
  exerciseSlots,
  onClose,
  planName,
  weeklyFrequency
}: {
  blocks: PlanningRoadmapBlock[];
  currentWeek: number | null;
  sessions: readonly ClientSessionRecord[];
  exerciseSlots: PlanningExerciseSlot[];
  onClose: () => void;
  planName: string;
  weeklyFrequency: number;
}) {
  const [selectedBlockId, setSelectedBlockId] = useState(blocks[0]?.id ?? "");
  const selectedBlockIndex = Math.max(0, blocks.findIndex((block) => block.id === selectedBlockId));
  const selectedBlock = blocks[selectedBlockIndex] ?? blocks[0];
  const totalWeeks = blocks.reduce((total, block) => total + block.durationWeeks, 0);
  const configuredSlots = exerciseSlots.filter((slot) => blocks.some((block) =>
    getPlanningActiveDayIndexes(block).has(slot.dayIndex) && Boolean(slot.exerciseByBlock[block.id])
  ));
  const goalOrientation = new Map<string, { primary: number; secondary: number }>();

  blocks.forEach((block) => {
    const primaryLabel = getBlockPrimaryGoalLabel(block);
    if (primaryLabel !== "Sin definir") {
      const current = goalOrientation.get(primaryLabel) ?? { primary: 0, secondary: 0 };
      goalOrientation.set(primaryLabel, { ...current, primary: current.primary + 1 });
    }
    getBlockSecondaryGoalLabels(block).forEach((label) => {
      const current = goalOrientation.get(label) ?? { primary: 0, secondary: 0 };
      goalOrientation.set(label, { ...current, secondary: current.secondary + 1 });
    });
  });

  const blockReviews = blocks.map((block, blockIndex) => {
    const activeDayIndexes = getPlanningActiveDayIndexes(block);
    const activeDays = getWeeklyGuideRows(block.weeklyTemplate);
    const blockSlots = exerciseSlots.filter((slot) => activeDayIndexes.has(slot.dayIndex) && Boolean(slot.exerciseByBlock[block.id]));
    const roleSeries = Object.fromEntries(planningPrescriptionRoles.map((role) => [role.id, 0])) as Record<PlanningPrescriptionRole, number>;
    const invalidSeriesSlots = blockSlots.filter((slot) => {
      const sets = getPlanningSets(getBlockPrescriptionDefault(block, slot.role).sets);
      if (sets === null) return true;
      roleSeries[slot.role] += sets;
      return false;
    });
    const weeklySeries = blockSlots.length > 0 && invalidSeriesSlots.length === 0
      ? Object.values(roleSeries).reduce((total, series) => total + series, 0)
      : null;
    let plyometricMinimum = 0;
    let plyometricMaximum = 0;
    let hasIncompletePlyometricExercise = false;
    blockSlots.forEach((slot) => {
      const exerciseId = slot.exerciseByBlock[block.id];
      const exercise = exerciseId ? getExerciseById(exerciseId) : null;
      if (exercise?.exerciseType !== "plyometric") return;
      const defaults = getBlockPrescriptionDefault(block, slot.role);
      const contacts = getPlannedRepetitionTotal({ plannedReps: getPrescriptionRange(defaults.repsMin, defaults.repsMax), plannedSets: defaults.sets, setMethod: "straight" });
      if (!contacts.complete || contacts.minimum === null || contacts.maximum === null) {
        hasIncompletePlyometricExercise = true;
        return;
      }
      plyometricMinimum += contacts.minimum;
      plyometricMaximum += contacts.maximum;
    });
    const plyometricContacts = hasIncompletePlyometricExercise
      ? null
      : { complete: true, maximum: plyometricMaximum, minimum: plyometricMinimum };
    const sessionTypes = activeDays.reduce<Map<string, number>>((counts, day) => {
      const label = getPlanningDaySessionTypeLabel(day);
      counts.set(label, (counts.get(label) ?? 0) + 1);
      return counts;
    }, new Map());
    const sessionGoals = activeDays.reduce<Map<string, number>>((counts, day) => {
      const label = getPlanningDaySessionGoalLabel(day, block);
      counts.set(label, (counts.get(label) ?? 0) + 1);
      return counts;
    }, new Map());
    const previousBlock = blockIndex > 0 ? blocks[blockIndex - 1] : null;
    const previousActiveDays = previousBlock ? getPlanningActiveDayIndexes(previousBlock) : new Set<number>();
    const changes: PlanningExerciseChange[] = [];
    let maintained = 0;

    if (previousBlock) {
      exerciseSlots.forEach((slot) => {
        const previousExerciseId = previousActiveDays.has(slot.dayIndex) ? slot.exerciseByBlock[previousBlock.id] ?? null : null;
        const currentExerciseId = activeDayIndexes.has(slot.dayIndex) ? slot.exerciseByBlock[block.id] ?? null : null;
        if (previousExerciseId && currentExerciseId && previousExerciseId === currentExerciseId) maintained += 1;
        else if (previousExerciseId && currentExerciseId) changes.push({ currentExerciseId, previousExerciseId, slot, type: "changed" });
        else if (currentExerciseId) changes.push({ currentExerciseId, previousExerciseId: null, slot, type: "added" });
        else if (previousExerciseId) changes.push({ currentExerciseId: null, previousExerciseId, slot, type: "removed" });
      });
    }

    return {
      activeDays,
      block,
      changes,
      invalidSeriesSlots,
      maintained,
      plyometricContacts,
      roleSeries,
      sessionGoals,
      sessionTypes,
      weeklySeries
    };
  });
  const selectedReview = blockReviews[selectedBlockIndex] ?? blockReviews[0];
  const maxWeeklySeries = Math.max(1, ...blockReviews.map((review) => review.weeklySeries ?? 0));

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const handleKeyDown = (event: KeyboardEvent) => { if (event.key === "Escape") onClose(); };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onClose]);

  if (!selectedBlock || !selectedReview) return null;

  return (
    <div className="assessment-modal-overlay" onClick={onClose} role="presentation">
      <section aria-labelledby="planning-global-review-title" aria-modal="true" className="assessment-modal-panel !max-h-[92vh] !w-full !max-w-7xl" onClick={(event) => event.stopPropagation()} role="dialog">
        <header className="assessment-modal-header flex items-start justify-between gap-4 px-4 py-4 sm:px-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-moss">Planificación</p>
            <h2 className="mt-1 text-xl font-semibold text-ink sm:text-2xl" id="planning-global-review-title">Revisión global</h2>
            <p className="mt-1 text-sm text-ink/55">Lectura descriptiva de la configuración planificada.</p>
          </div>
          <button aria-label="Cerrar revisión global" className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-panel text-lg font-semibold text-ink/70" onClick={onClose} type="button">×</button>
        </header>

        <div className="assessment-modal-body grid gap-5 px-4 py-4 sm:px-5 sm:py-5">
          <section className="highlight-summary-card rounded-md p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-blue-300">Plan</p>
            <h3 className="mt-1 text-lg font-semibold text-white">{planName || "Plan sin nombre"}</h3>
            <div className="mt-3 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4">
              <div><p className="text-white/55">Duración</p><p className="mt-0.5 font-semibold text-white">{totalWeeks} semanas</p></div>
              <div><p className="text-white/55">Mesociclos</p><p className="mt-0.5 font-semibold text-white">{blocks.length}</p></div>
              <div><p className="text-white/55">Sesiones tipo</p><p className="mt-0.5 font-semibold text-white">{weeklyFrequency > 0 ? `${weeklyFrequency} por semana` : "Sin configurar"}</p></div>
              <div><p className="text-white/55">Ejercicios configurados</p><p className="mt-0.5 font-semibold text-white">{configuredSlots.length} {configuredSlots.length === 1 ? "slot" : "slots"}</p></div>
            </div>
          </section>

          <section className="rounded-md border border-line bg-panel/30 p-4">
            <div className="flex items-center justify-between gap-3"><div><h3 className="font-semibold text-ink">Timeline resumido</h3><p className="mt-1 text-xs text-ink/50">Fase, objetivo principal y duración de cada mesociclo.</p></div></div>
            <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
              {blocks.map((block, index) => <button className={`min-w-[180px] flex-1 rounded-md border p-3 text-left transition ${selectedBlock.id === block.id ? "border-moss bg-mint/45" : "border-line bg-white"}`} key={block.id} onClick={() => setSelectedBlockId(block.id)} type="button"><p className="text-xs font-semibold text-moss">M{index + 1}</p><p className="mt-1 truncate text-sm font-semibold text-ink">{getBlockPhaseLabel(block)}</p><p className="mt-1 truncate text-xs text-ink/60">{getBlockPrimaryGoalLabel(block)}</p><p className="mt-2 text-xs font-semibold text-steel">{block.durationWeeks} {block.durationWeeks === 1 ? "semana" : "semanas"}</p></button>)}
            </div>
          </section>

          <div className="grid gap-4 lg:grid-cols-2">
            <section className="rounded-md border border-line bg-white p-4">
              <h3 className="font-semibold text-ink">Orientación del plan</h3>
              <p className="mt-1 text-xs text-ink/50">Presencia descriptiva de objetivos principales y secundarios.</p>
              {goalOrientation.size > 0 ? <div className="mt-3 grid gap-2">{[...goalOrientation.entries()].map(([label, counts]) => <div className="flex items-center justify-between gap-3 rounded-md bg-panel/45 px-3 py-2 text-sm" key={label}><span className="font-semibold text-ink">{label}</span><span className="text-right text-xs text-ink/55">{counts.primary > 0 ? `${counts.primary} ${counts.primary === 1 ? "principal" : "principales"}` : ""}{counts.primary > 0 && counts.secondary > 0 ? " · " : ""}{counts.secondary > 0 ? `${counts.secondary} ${counts.secondary === 1 ? "secundario" : "secundarios"}` : ""}</span></div>)}</div> : <p className="mt-3 text-sm text-ink/50">Sin objetivos configurados.</p>}
            </section>

            <section className="rounded-md border border-line bg-white p-4">
              <div><h3 className="font-semibold text-ink">Series planificadas / semana</h3><p className="mt-1 text-xs text-ink/50" title="Estimación estructural a partir de los ejercicios configurados y los defaults de prescripción del mesociclo.">Estimación estructural basada en slots configurados y prescripción por rol.</p></div>
              <div className="mt-4 grid gap-3">{blockReviews.map((review, index) => <div className="rounded-md border border-line bg-panel/20 p-2" key={review.block.id}><div className="grid grid-cols-[36px_1fr_auto] items-center gap-2"><span className="text-xs font-semibold text-moss">M{index + 1}</span><div className="h-2 overflow-hidden rounded-full bg-panel"><div className="h-full rounded-full bg-steel" style={{ width: review.weeklySeries === null ? "0%" : `${Math.max(5, (review.weeklySeries / maxWeeklySeries) * 100)}%` }} /></div><span className="min-w-24 text-right text-xs font-semibold text-ink/60">{review.weeklySeries === null ? "Datos insuficientes" : `${review.weeklySeries} series`}</span></div><div className="mt-1 flex items-center justify-between gap-3 pl-9 text-xs"><span className="text-ink/45">Contactos pliométricos</span><span className="font-semibold text-ink/60">{review.plyometricContacts === null ? "Datos insuficientes" : formatRepetitionTotal(review.plyometricContacts, "contactos")}</span></div></div>)}</div>
            </section>
          </div>

          <section className="rounded-md border border-line bg-panel/30 p-4">
            <h3 className="font-semibold text-ink">Tipos y objetivos de sesión</h3>
            <p className="mt-1 text-xs text-ink/50">Conteos de la semana tipo de cada mesociclo.</p>
            <div className="mt-3 grid gap-3 md:grid-cols-2 xl:grid-cols-4">{blockReviews.map((review, index) => <article className="rounded-md border border-line bg-white p-3" key={review.block.id}><p className="text-xs font-semibold text-moss">M{index + 1} · {review.activeDays.length} {review.activeDays.length === 1 ? "sesión" : "sesiones"}</p><div className="mt-2 grid gap-1">{review.sessionTypes.size > 0 ? [...review.sessionTypes.entries()].map(([label, count]) => <div className="flex justify-between gap-2 text-sm" key={label}><span className="text-ink/65">{label}</span><span className="font-semibold text-ink">{count}</span></div>) : <p className="text-sm text-ink/45">Sin configurar</p>}</div>{review.sessionGoals.size > 0 ? <details className="mt-3 border-t border-line pt-2"><summary className="cursor-pointer text-xs font-semibold text-steel">Objetivos de sesión</summary><div className="mt-2 grid gap-1">{[...review.sessionGoals.entries()].map(([label, count]) => <div className="flex justify-between gap-2 text-xs" key={label}><span className="text-ink/55">{label}</span><span className="font-semibold text-ink/70">{count}</span></div>)}</div></details> : null}</article>)}</div>
          </section>

          {blocks.some((block) => Object.values(block.prescriptionDefaults ?? {}).some(hasPrescriptionValues)) ? (
          <details className="rounded-md border border-line bg-white p-4">
            <summary className="cursor-pointer font-semibold text-ink">Prescripción histórica por rol</summary>
            <p className="mt-1 text-xs text-ink/50">Comparación de series, repeticiones, RIR y descanso configurados. No representa intensidad externa.</p>
            <div className="mt-3 overflow-x-auto rounded-md border border-line">
              <div style={{ minWidth: `${190 + blocks.length * 170}px` }}>
                <div className="grid bg-panel/60" style={{ gridTemplateColumns: `190px repeat(${blocks.length}, minmax(160px, 1fr))` }}><div className="p-3 text-xs font-semibold uppercase text-ink/45">Rol</div>{blocks.map((block, index) => <div className="border-l border-line p-3 text-xs font-semibold text-moss" key={block.id}>M{index + 1}</div>)}</div>
                {planningPrescriptionRoles.map((role) => <details className="border-t border-line" key={role.id} open={role.id === "principal"}><summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-ink">{role.label}</summary><div className="grid border-t border-line/70" style={{ gridTemplateColumns: `190px repeat(${blocks.length}, minmax(160px, 1fr))` }}><div className="p-3 text-xs text-ink/50">Series · Reps · RIR · Descanso</div>{blocks.map((block) => { const defaults = getBlockPrescriptionDefault(block, role.id); return <div className="border-l border-line p-3 text-xs font-semibold text-ink/65" key={block.id}>{getPrescriptionDefaultSummary(defaults)}</div>; })}</div></details>)}
              </div>
            </div>
          </details>
          ) : null}

          {exerciseSlots.length > 0 ? (
          <details className="rounded-md border border-line bg-panel/30 p-4">
            <summary className="cursor-pointer font-semibold text-ink">Continuidad histórica de ejercicios</summary>
            <p className="mt-1 text-xs text-ink/50">Comparación de los slots configurados respecto al mesociclo anterior.</p>
            <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">{blockReviews.map((review, index) => { const changed = review.changes.filter((change) => change.type === "changed").length; const added = review.changes.filter((change) => change.type === "added").length; const removed = review.changes.filter((change) => change.type === "removed").length; return <article className="rounded-md border border-line bg-white p-3" key={review.block.id}><p className="text-xs font-semibold text-moss">M{index + 1}</p>{index === 0 ? <p className="mt-2 text-sm text-ink/50">Bloque de referencia</p> : <><p className="mt-2 text-sm font-semibold text-ink">{review.changes.length} {review.changes.length === 1 ? "cambio" : "cambios"}</p><p className="mt-1 text-xs text-ink/50">{review.maintained} se mantienen · {changed} cambian · {added} aparecen · {removed} desaparecen</p>{review.changes.length > 0 ? <details className="mt-3"><summary className="cursor-pointer text-xs font-semibold text-steel">Ver cambios</summary><div className="mt-2 grid gap-2">{review.changes.map((change) => <div className="rounded bg-panel/55 p-2 text-xs" key={`${review.block.id}-${change.slot.id}`}><p className="font-semibold text-ink/60">{getPlanningSlotLabel(change.slot, exerciseSlots)}</p><p className="mt-1 text-ink/55">{change.previousExerciseId ? getExerciseById(change.previousExerciseId)?.name ?? change.previousExerciseId : "Sin ejercicio"} → {change.currentExerciseId ? getExerciseById(change.currentExerciseId)?.name ?? change.currentExerciseId : "Sin ejercicio"}</p></div>)}</div></details> : null}</>}</article>; })}</div>
          </details>
          ) : null}

          <section className="rounded-md border border-moss/25 bg-mint/25 p-4">
            <div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-semibold uppercase text-moss">M{selectedBlockIndex + 1} · {getBlockPhaseLabel(selectedBlock)}</p><h3 className="mt-1 text-lg font-semibold text-ink">{selectedBlock.name}</h3></div><span className="rounded-md border border-line bg-white px-2.5 py-1 text-xs font-semibold text-ink/55">{selectedBlock.durationWeeks} semanas</span></div>
            <div className="mt-4 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
              <div><p className="text-xs font-semibold text-ink/45">Objetivo principal</p><p className="mt-1 text-sm font-semibold text-ink">{getBlockPrimaryGoalLabel(selectedBlock)}</p>{getBlockSecondaryGoalLabels(selectedBlock).length > 0 ? <p className="mt-1 text-xs text-ink/55">Secundarios: {getBlockSecondaryGoalLabels(selectedBlock).join(" · ")}</p> : null}</div>
              <PlanningWeekSummary block={selectedBlock} currentWeek={currentWeek} sessions={sessions} />
              <div><p className="text-xs font-semibold text-ink/45">Series planificadas</p><p className="mt-1 text-sm font-semibold text-ink">{selectedReview.weeklySeries === null ? "Datos insuficientes" : `${selectedReview.weeklySeries} por semana`}</p></div>
              <div><p className="text-xs font-semibold text-ink/45">Contactos pliométricos</p><p className="mt-1 text-sm font-semibold text-ink">{selectedReview.plyometricContacts === null ? "Datos insuficientes" : formatRepetitionTotal(selectedReview.plyometricContacts, "contactos")}</p></div>
              <div><p className="text-xs font-semibold text-ink/45">Cambios de ejercicio</p><p className="mt-1 text-sm font-semibold text-ink">{selectedBlockIndex === 0 ? "Bloque de referencia" : `${selectedReview.changes.length} respecto a M${selectedBlockIndex}`}</p></div>
            </div>
          </section>
        </div>
      </section>
    </div>
  );
}

function createPlanningOrigin(block: PlanningRoadmapBlock, weekNumber: number, day: PlanningGuideDay): PlanningSessionOrigin {
  return {
    blockId: block.id,
    templateDayIndex: day.dayIndex,
    templateSessionId: day.id,
    weekNumber,
    weekInBlock: weekNumber - block.startWeek + 1,
    guide: {
      blockName: block.name,
      progressionStrategyIds: getPlanningProgressionIds(block.progressionStrategyIds),
      sessionName: day.sessionName.trim() || getPlanningDaySessionTypeLabel(day),
      sessionType: getPlanningDaySessionTypeLabel(day),
      sessionGoal: getPlanningDaySessionGoalLabel(day, block),
      sessionGoalId: getSessionGoalChoice(day, block)?.id,
      sessionTypeId: getSessionTypeId(day),
      emphasis: day.emphasis?.trim(),
      guidance: day.guidance,
      notes: day.notes.trim()
    }
  };
}

function PlanningGuideFields({ guide, progressionStrategyIds }: {
  guide?: Pick<PlanningSessionGuide, "sessionGoal" | "emphasis" | "guidance" | "notes">;
  progressionStrategyIds?: readonly PlanningProgressionId[];
}) {
  const { emphasis, notes } = getWeeklyGuideText(guide ?? {});
  return (
    <dl className="space-y-1 break-words text-xs text-ink/70">
      {guide ? <div><dt className="inline font-semibold">Objetivo </dt><dd className="inline">{guide.sessionGoal}</dd></div> : null}
      {progressionStrategyIds?.length ? (
        <div className="flex flex-wrap items-center gap-1.5">
          <dt className="font-semibold">Estrategia de progresión</dt>
          <dd><PlanningProgressionChips ids={progressionStrategyIds} /></dd>
        </div>
      ) : null}
      {emphasis ? <div><dt className="inline font-semibold">Énfasis </dt><dd className="inline whitespace-pre-line">{emphasis}</dd></div> : null}
      {notes ? <div><dt className="inline font-semibold">Observaciones </dt><dd className="inline whitespace-pre-line">{notes}</dd></div> : null}
    </dl>
  );
}

function PlanningSessionStatus({ session }: { session?: ClientSessionRecord }) {
  const status = getPlanningOccurrenceStatus(session);
  const Icon = status === "Realizada" ? CircleCheck : status === "Planificada" ? CalendarDays : Clock3;
  const tone = status === "Realizada" ? "text-moss" : status === "Planificada" ? "text-steel" : "text-ink/60";
  return (
    <span className={`inline-flex items-center gap-1 whitespace-nowrap align-middle text-xs font-semibold ${tone}`}>
      <Icon aria-hidden="true" size={13} />
      {status}
    </span>
  );
}

function PlanningWeekSummary({ block, currentWeek, sessions }: {
  block: PlanningRoadmapBlock;
  currentWeek: number | null;
  sessions: readonly ClientSessionRecord[];
}) {
  const days = getWeeklyGuideRows(block.weeklyTemplate);
  const weekNumber = getPlanningDisplayWeek(block, currentWeek);
  return (
    <details className="mt-3 rounded-md border border-line bg-white px-3 py-2">
      <summary className="cursor-pointer text-xs font-semibold text-ink">Semana tipo · Semana {weekNumber} · {days.length} {days.length === 1 ? "sesión" : "sesiones"}</summary>
      {days.length > 0 ? (
        <ul className="mt-2 divide-y divide-line">
          {days.map((day) => (
            <li className="grid gap-1 py-2 sm:grid-cols-[6rem_minmax(0,1fr)]" key={day.id}>
              <p className="text-xs font-semibold text-moss">{planningWeekdayLabels[day.dayIndex]}</p>
              <div className="min-w-0 break-words">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  <p className="text-xs font-semibold text-ink">{day.sessionName.trim() || getPlanningDaySessionTypeLabel(day)}</p>
                  <PlanningSessionStatus session={findLinkedPlanningSession(sessions, createPlanningOrigin(block, weekNumber, day))} />
                </div>
                {day.sessionName.trim() ? <p className="mb-1 text-xs text-ink/60">{getPlanningDaySessionTypeLabel(day)}</p> : null}
                <PlanningGuideFields guide={{ sessionGoal: getPlanningDaySessionGoalLabel(day, block), emphasis: day.emphasis, guidance: day.guidance, notes: day.notes }} />
              </div>
            </li>
          ))}
        </ul>
      ) : <p className="mt-2 text-xs text-ink/55">Sin sesiones previstas.</p>}
    </details>
  );
}

function PlanningGuideChoices({
  block, days, onChoose, onOpenSession, sessions, weekNumber
}: {
  block: PlanningRoadmapBlock;
  days: PlanningGuideDay[];
  onChoose: (day: PlanningGuideDay) => void;
  onOpenSession: (session: ClientSessionRecord) => void;
  sessions: ClientSessionRecord[];
  weekNumber: number;
}) {
  if (days.length === 0) return <p className="text-sm text-ink/55">No hay sesiones previstas en este mesociclo.</p>;

  return (
    <ul className="divide-y divide-line rounded-md border border-line bg-panel/25 px-3">
      {days.map((day) => {
        const origin = createPlanningOrigin(block, weekNumber, day);
        const linkedSession = findLinkedPlanningSession(sessions, origin);
        const name = day.sessionName.trim() || getPlanningDaySessionTypeLabel(day);
        return (
          <li className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between" key={day.id}>
            <div className="min-w-0 break-words">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                <span className="font-semibold text-moss">{planningWeekdayLabels[day.dayIndex]}</span>
                <PlanningSessionStatus session={linkedSession} />
                {linkedSession?.date ? <span className="text-ink/60">{formatDisplayDate(linkedSession.date)}</span> : null}
              </div>
              <p className="text-sm font-semibold text-ink">{name}</p>
              <p className="text-xs text-ink/65">{getPlanningDaySessionTypeLabel(day)} · {getPlanningDaySessionGoalLabel(day, block)}</p>
            </div>
            <button
              aria-label={`${linkedSession ? "Abrir" : "Usar guía de"} ${name}, ${planningWeekdayLabels[day.dayIndex]}`}
              className="self-start rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink sm:shrink-0"
              onClick={() => linkedSession ? onOpenSession(linkedSession) : onChoose(day)}
              type="button"
            >
              {linkedSession ? "Abrir sesión" : "Usar guía"}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function PlanningBlockDetail({
  block,
  client,
  copiedPlanningWeek,
  currentPlanningWeekNumber,
  isCurrentBlock,
  onAddSession,
  onBack,
  onCopyWeek,
  onCreateSession,
  onDeleteSession,
  onEditObjectives,
  onDuplicateSession,
  onOpenCreatedSession,
  onPasteWeek,
  onChangeDuration,
  onUpdateBlock,
  planningActionMessage,
  planningDistribution
}: {
  block: PlanningRoadmapBlock;
  client: CoachClient;
  copiedPlanningWeek: boolean;
  currentPlanningWeekNumber: number | null;
  isCurrentBlock: boolean;
  onAddSession: (date: Date, weekNumber: number) => void;
  onBack: () => void;
  onCopyWeek: (week: PlanningCalendarWeek) => void;
  onCreateSession: (block: PlanningRoadmapBlock, weekNumber: number, day?: PlanningGuideDay) => void;
  onDeleteSession: (sessionIndex: number, session: ReviewSessionRecord) => void;
  onEditObjectives: () => void;
  onDuplicateSession: (sessionIndex: number, date: Date, time?: string | null) => void;
  onOpenCreatedSession: (session: ClientSessionRecord) => void;
  onPasteWeek: (week: PlanningCalendarWeek) => void;
  onChangeDuration: (blockId: string, direction: -1 | 1) => void;
  onUpdateBlock: (blockId: string, updates: Partial<EditablePlanningBlock>) => void;
  planningActionMessage: string;
  planningDistribution: PlanningCalendarWeek[];
}) {
  const [creationWeekNumber, setCreationWeekNumber] = useState(block.startWeek);
  const status = isCurrentBlock ? "En curso" : getPlanningBlockStatus(block, client.planning.currentBlock);
  const progress = getPlanningBlockProgress(client, block);
  const blockWeeks = planningDistribution.filter(
    (week) => week.weekNumber >= block.startWeek && week.weekNumber <= block.endWeek
  );
  const templateDays = getWeeklyGuideRows(block.weeklyTemplate);

  useEffect(() => {
    setCreationWeekNumber(getPlanningDisplayWeek({ startWeek: block.startWeek, endWeek: block.endWeek }, currentPlanningWeekNumber));
  }, [block.id, block.startWeek, block.endWeek, currentPlanningWeekNumber]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onBack();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [onBack]);

  return (
    <div
      className="assessment-modal-overlay"
      onClick={onBack}
      role="presentation"
    >
      <section
        aria-labelledby="planning-block-detail-title"
        aria-modal="true"
        className="assessment-modal-panel !max-h-[90vh] !w-full !max-w-6xl"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
      >
        <header className="assessment-modal-header flex items-start justify-between gap-4 px-4 py-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase tracking-wide text-moss">Detalle del bloque</p>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <h2 className="min-w-0 truncate text-xl font-semibold text-ink sm:text-2xl" id="planning-block-detail-title">{block.name}</h2>
              <span className={`shrink-0 rounded-md border px-2.5 py-1 text-xs font-semibold ${getPlanningBlockStatusClass(status)}`}>
                {status}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-ink/55">
              {block.durationWeeks} semanas · Semana {block.startWeek}-{block.endWeek}
            </p>
          </div>
          <button
            aria-label="Cerrar detalle del bloque"
            className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-panel text-lg font-semibold text-ink/70 transition hover:bg-mint"
            onClick={onBack}
            type="button"
          >
            ×
          </button>
        </header>

        <div className="assessment-modal-body px-4 py-4 sm:px-5 sm:py-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-line bg-white p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Fase</p>
              <p className="mt-1 text-sm font-semibold text-ink">{getBlockPhaseLabel(block)}</p>
            </div>
            <div className="rounded-md border border-line bg-white p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Objetivo principal</p>
              <p className="mt-1 text-sm font-semibold text-ink">{getBlockPrimaryGoalLabel(block)}</p>
            </div>
            <div className="rounded-md border border-line bg-white p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Objetivos secundarios</p>
              <p className="mt-1 text-sm font-semibold text-ink">{getBlockSecondaryGoalLabels(block).join(" · ") || "Sin definir"}</p>
            </div>
            <div className="rounded-md border border-line bg-white p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Distribución semanal</p>
              <p className="mt-1 text-sm font-semibold text-ink">{block.weeklyDistribution || "Sin asignar"}</p>
            </div>
          </div>

          <div className="mt-3 rounded-md border border-line bg-white p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Progreso del bloque</p>
                <p className="mt-1 text-sm font-semibold text-ink">
                  {progress.totalSessions > 0 ? `${progress.completedSessions}/${progress.totalSessions} sesiones` : "Sin sesiones registradas"}
                </p>
              </div>
              <span className="rounded-md bg-panel px-2.5 py-1 text-sm font-semibold text-ink">{Math.round(progress.completionPct)}%</span>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-panel">
              <div className="h-full rounded-full bg-gradient-to-r from-moss to-steel" style={{ width: `${progress.completionPct}%` }} />
            </div>
          </div>

          {block.notes ? (
            <p className="mt-3 rounded-md border border-line bg-panel/45 px-3 py-2 text-sm text-ink/60">{block.notes}</p>
          ) : null}

          <details className="group mt-3 rounded-md border border-line bg-panel/35">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-3 py-3 text-sm font-semibold text-ink sm:px-4">
              Editar mesociclo
              <span className="text-ink/45 group-open:hidden">+</span>
              <span className="hidden text-ink/45 group-open:inline">−</span>
            </summary>
            <div className="grid gap-3 border-t border-line p-3 sm:grid-cols-2 sm:p-4">
              <label className="space-y-2 text-sm font-medium text-ink/75">
                Nombre
                <input
                  className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                  onChange={(event) => onUpdateBlock(block.id, { name: event.target.value })}
                  value={block.name}
                />
              </label>
              <label className="space-y-2 text-sm font-medium text-ink/75">
                Duración
                <span className="block rounded-md border border-line bg-white px-3 py-2.5 text-sm font-semibold text-ink">
                  {block.durationWeeks} {block.durationWeeks === 1 ? "semana" : "semanas"} · Semana {block.startWeek}-{block.endWeek}
                </span>
                <span className="flex flex-wrap gap-2">
                  <button
                    className="rounded-md border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink/70 transition hover:bg-mint disabled:cursor-not-allowed disabled:opacity-45"
                    disabled={block.durationWeeks <= 1}
                    onClick={() => onChangeDuration(block.id, -1)}
                    type="button"
                  >
                    − Semana
                  </button>
                  <button
                    className="rounded-md border border-moss/25 bg-mint px-3 py-2 text-xs font-semibold text-moss transition hover:bg-mint/70"
                    onClick={() => onChangeDuration(block.id, 1)}
                    type="button"
                  >
                    + Semana
                  </button>
                </span>
              </label>
              <label className="space-y-2 text-sm font-medium text-ink/75">
                Distribución semanal
                <select
                  className="h-11 w-full rounded-md border border-line bg-white px-3 text-ink outline-none focus:border-moss"
                  onChange={(event) => onUpdateBlock(block.id, { weeklyDistribution: event.target.value as WeeklyDistribution })}
                  value={block.weeklyDistribution}
                >
                  {planningWeeklyDistributionOptions.map((distribution) => <option key={distribution}>{distribution}</option>)}
                </select>
              </label>
              <div>
                <p className="text-xs font-semibold text-ink/55">Objetivo principal</p>
                <p className="text-sm text-ink">{getBlockPrimaryGoalLabel(block)}</p>
                <button className="mt-1 text-xs font-semibold text-moss underline" onClick={onEditObjectives} type="button">Editar objetivos y fase</button>
              </div>
              <div className="sm:col-span-2">
                <PlanningProgressionFields goal={getBlockPrimaryGoalId(block)} ids={block.progressionStrategyIds}
                  onChange={(progressionStrategyIds) => onUpdateBlock(block.id, { progressionStrategyIds })} />
              </div>
              <label className="space-y-2 text-sm font-medium text-ink/75 sm:col-span-2">
                Notas opcionales
                <textarea
                  className="min-h-20 w-full rounded-md border border-line bg-white px-3 py-2 text-ink outline-none focus:border-moss"
                  onChange={(event) => onUpdateBlock(block.id, { notes: event.target.value })}
                  value={block.notes}
                />
              </label>
            </div>
          </details>

          <section className="mt-4 rounded-md border border-line bg-white p-3 sm:p-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <h3 className="font-semibold text-ink">Semana tipo</h3>
              <label className="text-xs font-semibold text-ink/60">
                Semana
                <select
                  className="ml-2 h-9 rounded-md border border-line bg-panel/35 px-2 text-sm font-semibold text-ink"
                  onChange={(event) => setCreationWeekNumber(Number(event.target.value))}
                  value={creationWeekNumber}
                >
                  {Array.from({ length: block.durationWeeks }, (_, index) => block.startWeek + index).map((weekNumber) => (
                    <option key={weekNumber} value={weekNumber}>Semana {weekNumber}</option>
                  ))}
                </select>
              </label>
            </div>
            <div className="mt-3">
              <PlanningGuideChoices
                block={block}
                days={templateDays}
                onChoose={(day) => onCreateSession(block, creationWeekNumber, day)}
                onOpenSession={onOpenCreatedSession}
                sessions={client.sessionRecords}
                weekNumber={creationWeekNumber}
              />
              <button className="mt-3 rounded-md border border-line px-3 py-2 text-xs font-semibold text-ink" onClick={() => onCreateSession(block, creationWeekNumber)} type="button">Sesión libre</button>
            </div>
          </section>

      <div className="mt-4 rounded-md border border-line bg-white p-3 sm:p-4">
        <div>
          <div>
            <div className="flex items-center gap-2">
              <CalendarDays className="text-moss" size={18} />
              <h3 className="font-semibold text-ink">Calendario del bloque</h3>
            </div>
            <p className="mt-1 text-sm text-ink/55">Abre una sesión para consultar su resumen y acciones.</p>
          </div>
        </div>
        {planningActionMessage ? <p className="mt-3 text-sm font-semibold text-moss">{planningActionMessage}</p> : null}
        <div className="mt-4 overflow-x-auto pb-2">
          <div className="min-w-[780px] space-y-2">
            <div className="grid grid-cols-[82px_repeat(7,minmax(84px,1fr))] gap-2 text-[11px] font-semibold uppercase text-ink/45">
              <span>Semana</span>
              {planningWeekdayLabels.map((day) => <span key={day}>{day.slice(0, 3)}</span>)}
            </div>
            {blockWeeks.map((week) => {
              const isCurrentWeek = week.weekNumber === currentPlanningWeekNumber;

              return (
                <div className={`grid grid-cols-[82px_repeat(7,minmax(84px,1fr))] gap-2 rounded-md p-1 ${isCurrentWeek ? "border border-moss/30 bg-mint/15" : ""}`} key={week.weekNumber}>
                  <div className="rounded-md border border-line bg-panel/45 p-2">
                    <p className="text-xs font-semibold text-ink">Semana {week.weekNumber}</p>
                    {isCurrentWeek ? <span className="mt-1 inline-flex rounded border border-moss/25 bg-mint px-1.5 py-0.5 text-[9px] font-semibold text-moss">Actual</span> : null}
                    <div className="mt-2 grid gap-1">
                      <button className="rounded border border-line bg-panel px-1.5 py-1 text-[9px] font-semibold text-ink/65" onClick={() => onCopyWeek(week)} type="button">
                        Duplicar
                      </button>
                      {copiedPlanningWeek ? (
                        <button className="rounded border border-moss/25 bg-mint px-1.5 py-1 text-[9px] font-semibold text-moss" onClick={() => onPasteWeek(week)} type="button">
                          Pegar aquí
                        </button>
                      ) : null}
                    </div>
                  </div>
                  {planningWeekdayLabels.map((day, dayIndex) => {
                    const date = addPlanningDays(week.startDate, dayIndex);
                    const daySessions = week.trainingSessions.filter((item) => getPlanningDateKey(item.date) === getPlanningDateKey(date));

                    return (
                      <div className="min-h-20 rounded-md border border-line bg-panel/30 p-1.5" key={`${week.weekNumber}-${day}`}>
                        <div className="mb-1.5 flex items-center justify-between gap-1">
                          <span className="text-[10px] font-semibold text-ink/40">{date.getDate()}</span>
                          <button
                            className="grid size-5 place-items-center rounded border border-line bg-white text-xs font-semibold text-ink transition hover:bg-mint"
                            onClick={() => onAddSession(date, week.weekNumber)}
                            title="Añadir sesión"
                            type="button"
                          >
                            +
                          </button>
                        </div>
                        <div className="grid gap-1">
                          {daySessions.map(({ session, sessionIndex }) => {
                            const kind = getPlanningSessionKind(session);
                            const metricLabel = getPlanningSessionMetricLabel(session);
                            const locked = hasCalendarSessionRegisteredData(session);

                            return (
                              <details className={`rounded border ${getPlanningSessionKindClass(kind)}`} key={`${sessionIndex}-${session.summary}`}>
                                <summary className="cursor-pointer list-none px-1.5 py-1 text-[10px] font-semibold [&::-webkit-details-marker]:hidden">
                                  <span className="flex min-w-0 items-center gap-1">
                                    <span className="size-1.5 shrink-0 rounded-full bg-current opacity-60" />
                                    <span className="truncate">{getPlanningSessionKindLabel(kind)}</span>
                                  </span>
                                </summary>
                                <div className="border-t border-current/15 px-1.5 py-1.5 text-[9px]">
                                  <p className="line-clamp-2 opacity-80">{session.summary || "Sesión sin resumen"}</p>
                                  {metricLabel ? <p className="mt-1 font-semibold opacity-70">{metricLabel}</p> : null}
                                  <p className="mt-1 opacity-65">{getSessionStatus(session)}</p>
                                  <div className="mt-1.5 flex gap-1">
                                    <button className="rounded border border-white/50 bg-white/50 px-1 py-0.5 font-semibold" onClick={() => onDuplicateSession(sessionIndex, date, session.time)} type="button">
                                      Duplicar
                                    </button>
                                    <button
                                      className="rounded border border-white/50 bg-white/50 px-1 py-0.5 font-semibold disabled:cursor-not-allowed disabled:opacity-45"
                                      disabled={locked}
                                      onClick={() => onDeleteSession(sessionIndex, session)}
                                      title={locked ? "No se puede eliminar una sesión con datos registrados." : "Eliminar sesión"}
                                      type="button"
                                    >
                                      <Trash2 size={10} />
                                    </button>
                                  </div>
                                </div>
                              </details>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
      </div>
        </div>
      </section>
    </div>
  );
}

const exerciseVariantTypeLabels: Record<ExerciseVariantType, string> = {
  complex: "Complejo",
  direction: "Dirección",
  grip: "Agarre",
  material: "Material",
  progression: "Progresión",
  range: "Rango",
  reception: "Recepción",
  regression: "Regresión",
  stance: "Apoyo / posición",
  start_position: "Posición inicial",
  support: "Soporte",
  tempo: "Tempo"
};

const exerciseVariantDifficultyLabels: Record<ExerciseVariantDifficulty, string> = {
  advanced: "Avanzada",
  basic: "Base",
  intermediate: "Intermedia"
};

const exerciseVariantDifficultyOrder: Record<ExerciseVariantDifficulty, number> = {
  basic: 0,
  intermediate: 1,
  advanced: 2
};

function sortExerciseVariantsByDifficulty(variants: ExerciseVariant[]) {
  return variants
    .map((variant, editorialIndex) => ({ editorialIndex, variant }))
    .sort((a, b) =>
      (a.variant.difficulty ? exerciseVariantDifficultyOrder[a.variant.difficulty] : 3) -
        (b.variant.difficulty ? exerciseVariantDifficultyOrder[b.variant.difficulty] : 3) ||
      a.editorialIndex - b.editorialIndex
    )
    .map(({ variant }) => variant);
}

type ExerciseLibraryMode = "strength" | "resistance";
type GuidedLibraryMode = ExerciseLibraryMode | "advanced";

const exerciseTypeLabels: Record<ExerciseType, string> = {
  accessory: "Accesorio",
  conditioning: "Acondicionamiento",
  control: "Control",
  core: "Core",
  hypertrophy: "Hipertrofia",
  mobility: "Movilidad",
  plyometric: "Pliometría",
  power: "Potencia",
  strength: "Fuerza"
};

const strengthAdaptations = [
  "Fuerza máxima",
  "Hipertrofia funcional",
  "Potencia",
  "Fuerza excéntrica",
  "Work capacity",
  "Control técnico",
  "Structural balance",
  "Readaptación / baja carga"
];

const resistanceGuidedSports: Array<{ label: string; value: ResistanceSport }> = [
  { label: "General", value: "generic" },
  { label: "Running", value: "running" },
  { label: "Cycling", value: "cycling" },
  { label: "Swimming", value: "swimming" }
];

const resistanceAdaptations = [
  "Recuperación",
  "Base aeróbica",
  "Capacidad aeróbica",
  "Potencia aeróbica",
  "Umbral",
  "Capacidad anaeróbica",
  "Potencia anaeróbica",
  "Puesta a punto"
];

function getRelatedResistanceMethods(adaptation: string) {
  const normalizedAdaptation = adaptation.toLowerCase();

  return resistanceMethods.filter((method) => {
    const haystack = [
      method.family,
      method.group,
      method.subgroup,
      method.name,
      method.intensity,
      method.trainingEffects.join(" ")
    ].join(" ").toLowerCase();

    if (normalizedAdaptation.includes("recuperación")) return haystack.includes("recuper") || method.zones.includes("R0") || method.zones.includes("R1");
    if (normalizedAdaptation.includes("base")) return method.zones.includes("R1") || method.zones.includes("R1+");
    if (normalizedAdaptation.includes("capacidad aeróbica")) return method.zones.includes("R2") || haystack.includes("aeróbic");
    if (normalizedAdaptation.includes("potencia aeróbica")) return method.zones.includes("R3") || method.zones.includes("R3+");
    if (normalizedAdaptation.includes("umbral")) return haystack.includes("umbral") || method.zones.includes("R3");
    if (normalizedAdaptation.includes("capacidad anaeróbica")) return method.zones.includes("R4") || method.zones.includes("R5");
    if (normalizedAdaptation.includes("potencia anaeróbica")) return method.zones.includes("R5") || method.zones.includes("R6");
    if (normalizedAdaptation.includes("puesta")) return method.family === "Métodos puesta a punto";

    return false;
  });
}

function GuidedSelectionButton({
  active,
  children,
  description,
  onClick
}: {
  active: boolean;
  children: ReactNode;
  description?: string;
  onClick: () => void;
}) {
  return (
    <button
      className={`rounded-md border p-4 text-left transition ${
        active
          ? "border-moss bg-mint text-moss shadow-soft"
          : "border-line bg-white text-ink hover:border-moss/40 hover:bg-panel/45"
      }`}
      onClick={onClick}
      type="button"
    >
      <span className="text-sm font-semibold">{children}</span>
      {description ? <span className="mt-2 block text-sm leading-5 opacity-70">{description}</span> : null}
    </button>
  );
}

function LegacyExerciseProgressionsView({ client }: { client?: CoachClient | null }) {
  const [libraryMode, setLibraryMode] = useState<GuidedLibraryMode>("resistance");
  const [advancedLibrarySection, setAdvancedLibrarySection] = useState<ExerciseLibraryMode>("strength");
  const [advancedExerciseSearch, setAdvancedExerciseSearch] = useState("");
  const [advancedBodyRegionFilter, setAdvancedBodyRegionFilter] = useState<BodyRegion | "all">("all");
  const [advancedExerciseTypeFilter, setAdvancedExerciseTypeFilter] = useState<ExerciseType | "all">("all");
  const [advancedPatternFilter, setAdvancedPatternFilter] = useState<ExercisePattern | "all">("all");
  const [advancedEquipmentFilter, setAdvancedEquipmentFilter] = useState("all");
  const [selectedAdvancedExerciseId, setSelectedAdvancedExerciseId] = useState("");
  const [activeBodyRegion, setActiveBodyRegion] = useState<BodyRegion>("lower_body");
  const availablePatterns = getExercisePatternsByBodyRegion(activeBodyRegion);
  const [activePattern, setActivePattern] = useState<ExercisePattern>(availablePatterns[0]);
  const [selectedStrengthAdaptation, setSelectedStrengthAdaptation] = useState(strengthAdaptations[0]);
  const [selectedResistanceSport, setSelectedResistanceSport] = useState<ResistanceSport>("generic");
  const [selectedResistanceAdaptation, setSelectedResistanceAdaptation] = useState(resistanceAdaptations[0]);
  const patternExercises = getExercisesByPattern(activePattern);
  const familyGroups = getExerciseFamilyGroups(patternExercises);
  const [selectedFamilyKey, setSelectedFamilyKey] = useState("");
  const selectedFamilyGroup = familyGroups.find((group) => group.key === selectedFamilyKey) ?? familyGroups[0];
  const [selectedExerciseId, setSelectedExerciseId] = useState("");
  const selectedExercise =
    selectedFamilyGroup?.exercises.find((exercise) => exercise.id === selectedExerciseId) ??
    selectedFamilyGroup?.exercises[0];
  const selectedResistanceProfile = getSportZoneProfile(selectedResistanceSport);
  const relatedResistanceMethods = getRelatedResistanceMethods(selectedResistanceAdaptation);
  const libraryMaterials = useMemo(() => new Map(exerciseLibrary.map((exercise) => [
    exercise.id, getExerciseVariantOptions(exercise).compatibleMaterials
  ])), []);
  const advancedEquipmentOptions = useMemo(
    () => Array.from(new Set([...libraryMaterials.values()].flat())).sort((a, b) => a.localeCompare(b)),
    [libraryMaterials]
  );
  const advancedExerciseTypeOptions = useMemo(
    () => Array.from(new Set(exerciseLibrary.map((exercise) => exercise.exerciseType))).sort((a, b) => a.localeCompare(b)),
    []
  );
  const advancedStrengthExercises = useMemo(() => {
    const query = advancedExerciseSearch.trim().toLowerCase();

    return exerciseLibrary.filter((exercise) => {
      const materials = libraryMaterials.get(exercise.id) ?? [];
      const matchesSearch = !query || [
        exercise.name,
        exercise.pattern,
        exercise.block,
        exercise.technicalDescription,
        materials.join(" ")
      ].join(" ").toLowerCase().includes(query);
      const matchesBodyRegion = advancedBodyRegionFilter === "all" || exercise.bodyRegion === advancedBodyRegionFilter;
      const matchesExerciseType = advancedExerciseTypeFilter === "all" || exercise.exerciseType === advancedExerciseTypeFilter;
      const matchesPattern = advancedPatternFilter === "all" || exercise.pattern === advancedPatternFilter;
      const matchesEquipment = advancedEquipmentFilter === "all" || materials.includes(advancedEquipmentFilter);

      return matchesSearch && matchesBodyRegion && matchesExerciseType && matchesPattern && matchesEquipment;
    });
  }, [advancedBodyRegionFilter, advancedEquipmentFilter, advancedExerciseSearch, advancedExerciseTypeFilter, advancedPatternFilter, libraryMaterials]);
  const advancedPlyometricGroups = useMemo(() => {
    const groupDefinitions = [
      { key: "jump", label: "Saltos" },
      { key: "reactive", label: "Reactivos" },
      { key: "landing", label: "Aterrizajes" },
      { key: "other", label: "Otros pliométricos" }
    ] as const;

    return groupDefinitions.map((group) => ({
      ...group,
      exercises: advancedStrengthExercises.filter((exercise) => {
        const hasCompleteLowerBodyProfile = exercise.bodyRegion === "lower_body" &&
          exercise.plyometricType &&
          exercise.plyometricSupport &&
          exercise.plyometricDirection &&
          exercise.plyometricDemand;
        if (group.key === "other") return !hasCompleteLowerBodyProfile;
        return hasCompleteLowerBodyProfile && exercise.plyometricType === group.key;
      })
    })).filter((group) => group.exercises.length > 0);
  }, [advancedStrengthExercises]);
  const selectedAdvancedExercise =
    advancedStrengthExercises.find((exercise) => exercise.id === selectedAdvancedExerciseId) ??
    advancedStrengthExercises[0];

  const handleStrengthPatternChange = (pattern: ExercisePattern) => {
    setActivePattern(pattern);
    setActiveBodyRegion(patternBodyRegions[pattern]);
    setSelectedFamilyKey("");
    setSelectedExerciseId("");
  };

  const libraryModeCards = (
    <section className="coach-surface rounded-md p-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Biblioteca guiada</h2>
          <p className="mt-1 text-sm text-ink/55">Elige primero el tipo de trabajo y después afina por categoría y adaptación.</p>
        </div>
        {client ? <span className="rounded-md bg-mint px-3 py-1 text-xs font-semibold text-moss">{client.name}</span> : null}
      </div>
      <div className="mt-5 grid gap-3 md:grid-cols-3">
        <GuidedSelectionButton
          active={libraryMode === "strength"}
          description="Explora ejercicios según patrón de movimiento y adaptación buscada."
          onClick={() => setLibraryMode("strength")}
        >
          Fuerza
        </GuidedSelectionButton>
        <GuidedSelectionButton
          active={libraryMode === "resistance"}
          description="Explora métodos según deporte, zona y adaptación fisiológica."
          onClick={() => setLibraryMode("resistance")}
        >
          Resistencia
        </GuidedSelectionButton>
        <GuidedSelectionButton
          active={libraryMode === "advanced"}
          description="Mantiene los filtros y el catálogo detallado anterior."
          onClick={() => setLibraryMode("advanced")}
        >
          Búsqueda avanzada
        </GuidedSelectionButton>
      </div>
    </section>
  );

  if (libraryMode === "resistance") {
    return (
      <div className="mt-6 space-y-6">
        <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
          <section className="coach-surface rounded-md p-4">
            <p className="text-xs font-semibold uppercase text-moss">Biblioteca / Resistencia / {resistanceGuidedSports.find((sport) => sport.value === selectedResistanceSport)?.label} / {selectedResistanceAdaptation}</p>
            <h3 className="mt-2 text-lg font-semibold text-ink">Guía de métodos de resistencia</h3>
            <p className="mt-2 text-sm leading-6 text-ink/60">
              La relación con adaptaciones usa zonas, familia y efectos ya presentes en el documento fuente. No se añaden métodos ni zonas nuevas.
            </p>

            <div className="mt-5">
              <p className="text-sm font-semibold text-ink">Deporte</p>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {resistanceGuidedSports.map((sport) => (
                  <GuidedSelectionButton active={selectedResistanceSport === sport.value} key={sport.value} onClick={() => setSelectedResistanceSport(sport.value)}>
                    {sport.label}
                  </GuidedSelectionButton>
                ))}
              </div>
            </div>

            <div className="mt-5">
              <p className="text-sm font-semibold text-ink">Adaptación buscada</p>
              <div className="mt-3 grid gap-2">
                {resistanceAdaptations.map((adaptation) => (
                  <GuidedSelectionButton active={selectedResistanceAdaptation === adaptation} key={adaptation} onClick={() => setSelectedResistanceAdaptation(adaptation)}>
                    {adaptation}
                  </GuidedSelectionButton>
                ))}
              </div>
            </div>
          </section>

          <section className="coach-surface rounded-md p-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h3 className="text-lg font-semibold text-ink">Métodos relacionados</h3>
                <p className="mt-1 text-sm text-ink/55">{selectedResistanceProfile.name}</p>
              </div>
              <span className="w-fit rounded-md border border-line bg-panel/60 px-3 py-1 text-xs font-semibold text-ink/60">{relatedResistanceMethods.length} métodos</span>
            </div>

            <div className="coach-subtle-card mt-4 rounded-md px-4 py-3">
              <p className="text-xs font-semibold uppercase text-ink/45">Zonas disponibles</p>
              <div className="mt-3 flex flex-wrap gap-2">
                {selectedResistanceProfile.zones.map((zone) => (
                  <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/65" key={zone.id}>{zone.shortLabel}</span>
                ))}
              </div>
            </div>

            {relatedResistanceMethods.length > 0 ? (
              <div className="mt-4 grid gap-3">
                {relatedResistanceMethods.map((method) => (
                  <article className="rounded-md border border-line bg-panel/35 p-4" key={method.id}>
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-xs font-semibold uppercase text-moss">{method.method}</p>
                        <h4 className="mt-1 font-semibold text-ink">{method.name}</h4>
                        <p className="mt-1 text-sm text-ink/55">{[method.family, method.group, method.subgroup].filter(Boolean).join(" · ")}</p>
                      </div>
                      <span className={`w-fit rounded-md px-2 py-1 text-xs font-semibold ${method.status === "complete" ? "bg-mint text-moss" : "border border-line bg-white text-ink/55"}`}>
                        {method.status === "complete" ? "Completo" : "Pendiente"}
                      </span>
                    </div>
                    {method.intensity ? <p className="mt-3 whitespace-pre-line text-sm font-semibold text-ink/70">{method.intensity}</p> : null}
                    {method.sessionDuration ? <p className="mt-2 text-sm text-ink/55">Duración/formato: {method.sessionDuration}</p> : null}
                    {method.trainingEffects.length > 0 ? <p className="mt-2 text-sm text-ink/55">Efectos: {method.trainingEffects.slice(0, 2).join(" · ")}</p> : null}
                    {method.status === "pending" ? <p className="mt-2 rounded-md bg-white px-3 py-2 text-sm text-ink/55">Pendiente de completar en el documento base.</p> : null}
                  </article>
                ))}
              </div>
            ) : (
              <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-5 text-sm font-semibold text-ink/55">
                No hay métodos específicos asociados todavía a esta adaptación con los datos actuales.
              </p>
            )}
          </section>
        </div>
      </div>
    );
  }

  if (libraryMode === "advanced") {
    return (
      <div className="mt-6 space-y-6">
        {libraryModeCards}
        <section className="coach-surface rounded-md p-4">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase text-moss">Biblioteca / Búsqueda avanzada</p>
              <h3 className="mt-2 text-lg font-semibold text-ink">Encuentra ejercicios o métodos concretos</h3>
              <p className="mt-1 text-sm text-ink/55">Explorar guía la decisión por adaptación; búsqueda avanzada ayuda a localizar contenido específico.</p>
            </div>
            <div className="flex w-fit rounded-md border border-line bg-panel/35 p-1">
              {([
                ["strength", "Fuerza"],
                ["resistance", "Resistencia"]
              ] as const).map(([section, label]) => (
                <button
                  className={`rounded-md px-3 py-2 text-sm font-semibold transition ${
                    advancedLibrarySection === section ? "bg-ink text-white" : "text-ink/65 hover:bg-white"
                  }`}
                  key={section}
                  onClick={() => setAdvancedLibrarySection(section)}
                  type="button"
                >
                  {label}
                </button>
              ))}
            </div>
          </div>
        </section>

        {advancedLibrarySection === "resistance" ? (
          <div className="coach-surface rounded-md p-4">
            <ResistanceMethodsView libraryMode="resistance" setLibraryMode={(mode) => setLibraryMode(mode)} />
          </div>
        ) : (
          <div className="grid gap-6 xl:grid-cols-[0.9fr_1.1fr]">
            <section className="coach-surface rounded-md p-4">
              <h3 className="text-lg font-semibold text-ink">Búsqueda avanzada de fuerza</h3>
              <p className="mt-1 text-sm text-ink/55">Filtra la biblioteca de ejercicios usando solo los campos existentes.</p>

              <div className="mt-5 grid gap-4">
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Buscar
                  <input
                    className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setAdvancedExerciseSearch(event.target.value)}
                    placeholder="Nombre, patrón, bloque, material..."
                    type="search"
                    value={advancedExerciseSearch}
                  />
                </label>

                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="space-y-2 text-sm font-medium text-ink/75">
                    Región corporal
                    <select
                      className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                      onChange={(event) => setAdvancedBodyRegionFilter(event.target.value as BodyRegion | "all")}
                      value={advancedBodyRegionFilter}
                    >
                      <option value="all">Todas</option>
                      {bodyRegions.map((region) => (
                        <option key={region} value={region}>{bodyRegionLabels[region]}</option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-2 text-sm font-medium text-ink/75">
                    Tipo de ejercicio
                    <select
                      className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                      onChange={(event) => setAdvancedExerciseTypeFilter(event.target.value as ExerciseType | "all")}
                      value={advancedExerciseTypeFilter}
                    >
                      <option value="all">Todos</option>
                      {advancedExerciseTypeOptions.map((exerciseType) => (
                        <option key={exerciseType} value={exerciseType}>{exerciseTypeLabels[exerciseType]}</option>
                      ))}
                    </select>
                  </label>

                  <label className="space-y-2 text-sm font-medium text-ink/75">
                    Patrón
                    <select
                      className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                      onChange={(event) => setAdvancedPatternFilter(event.target.value as ExercisePattern | "all")}
                      value={advancedPatternFilter}
                    >
                      <option value="all">Todos</option>
                      {exercisePatterns.map((pattern) => (
                        <option key={pattern} value={pattern}>{pattern}</option>
                      ))}
                    </select>
                  </label>
                </div>

                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Material
                  <select
                    className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setAdvancedEquipmentFilter(event.target.value)}
                    value={advancedEquipmentFilter}
                  >
                    <option value="all">Todo el material</option>
                    {advancedEquipmentOptions.map((equipment) => (
                      <option key={equipment} value={equipment}>{equipment}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="mt-5 rounded-md border border-line bg-panel/35 p-4">
                <div className="flex items-center justify-between gap-3">
                  <p className="text-sm font-semibold text-ink">Ejercicios encontrados</p>
                  <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/55">{advancedStrengthExercises.length}</span>
                </div>
                {advancedStrengthExercises.length > 0 ? (
                  <div className="mt-3 grid max-h-[560px] gap-2 overflow-y-auto pr-1">
                    {advancedExerciseTypeFilter === "plyometric"
                      ? advancedPlyometricGroups.map((group) => (
                          <div className="grid gap-2" key={group.key}>
                            <div className="flex items-center justify-between gap-3 px-1 pt-2">
                              <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">{group.label}</p>
                              <span className="text-xs font-semibold text-ink/40">{group.exercises.length}</span>
                            </div>
                            {group.exercises.map((exercise) => {
                              const profileSummary = exercise.plyometricSupport && exercise.plyometricDirection && exercise.plyometricDemand
                                ? [
                                    plyometricSupportLabels[exercise.plyometricSupport],
                                    plyometricDirectionLabels[exercise.plyometricDirection],
                                    plyometricDemandLabels[exercise.plyometricDemand].split(" · ")[0]
                                  ].join(" · ")
                                : null;

                              return (
                                <button
                                  className={`rounded-md border p-3 text-left transition ${selectedAdvancedExercise?.id === exercise.id ? "border-moss bg-mint text-moss" : "border-line bg-white text-ink hover:border-moss/40"}`}
                                  key={exercise.id}
                                  onClick={() => setSelectedAdvancedExerciseId(exercise.id)}
                                  type="button"
                                >
                                  <span className="block text-sm font-semibold">{exercise.name}</span>
                                  {profileSummary ? (
                                    <span className="mt-1 block text-xs opacity-65">{profileSummary}</span>
                                  ) : (
                                    <span className="mt-1 block text-xs opacity-65">{bodyRegionLabels[exercise.bodyRegion]}</span>
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        ))
                      : advancedStrengthExercises.map((exercise) => (
                          <button
                            className={`rounded-md border p-3 text-left transition ${selectedAdvancedExercise?.id === exercise.id ? "border-moss bg-mint text-moss" : "border-line bg-white text-ink hover:border-moss/40"}`}
                            key={exercise.id}
                            onClick={() => setSelectedAdvancedExerciseId(exercise.id)}
                            type="button"
                          >
                            <span className="block text-sm font-semibold">{exercise.name}</span>
                            <span className="mt-1 block text-xs opacity-65">{exercise.pattern} · {exercise.block}</span>
                          </button>
                        ))}
                  </div>
                ) : (
                  <p className="mt-3 rounded-md border border-dashed border-line bg-white p-5 text-sm font-semibold text-ink/50">No hay ejercicios que coincidan con esos filtros.</p>
                )}
              </div>
            </section>

            <ExerciseDetailCard selectedExercise={selectedAdvancedExercise} />
          </div>
        )}
      </div>
    );
  }

  return (
    <div className="mt-6 space-y-6">
      {libraryModeCards}
      <div className="grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
        <section className="coach-surface rounded-md p-4">
          <p className="text-xs font-semibold uppercase text-moss">Biblioteca / Fuerza / {activePattern} / {selectedStrengthAdaptation}</p>
          <h3 className="mt-2 text-lg font-semibold text-ink">Guía de ejercicios de fuerza</h3>
          <p className="mt-2 text-sm leading-6 text-ink/60">
            La adaptación seleccionada orienta la búsqueda; la selección final depende de la prescripción de series, repeticiones, carga, tempo y descanso.
          </p>

          <div className="mt-5">
            <p className="text-sm font-semibold text-ink">Patrón de movimiento</p>
            <div className="mt-3 grid gap-2">
              {exercisePatterns.map((pattern) => (
                <GuidedSelectionButton active={activePattern === pattern} description={`${getExercisesByPattern(pattern).length} ejercicios disponibles`} key={pattern} onClick={() => handleStrengthPatternChange(pattern)}>
                  {pattern}
                </GuidedSelectionButton>
              ))}
            </div>
          </div>

          <div className="mt-5">
            <p className="text-sm font-semibold text-ink">Adaptación buscada</p>
            <div className="mt-3 grid gap-2 sm:grid-cols-2">
              {strengthAdaptations.map((adaptation) => (
                <GuidedSelectionButton active={selectedStrengthAdaptation === adaptation} key={adaptation} onClick={() => setSelectedStrengthAdaptation(adaptation)}>
                  {adaptation}
                </GuidedSelectionButton>
              ))}
            </div>
          </div>

          <div className="mt-5 rounded-md border border-line bg-panel/35 p-4">
            <p className="text-sm font-semibold text-ink">Ejercicios disponibles</p>
            <div className="mt-3 grid max-h-[520px] gap-2 overflow-y-auto pr-1">
              {patternExercises.map((exercise) => (
                <button
                  className={`rounded-md border p-3 text-left transition ${selectedExercise?.id === exercise.id ? "border-moss bg-mint text-moss" : "border-line bg-white text-ink hover:border-moss/40"}`}
                  key={exercise.id}
                  onClick={() => {
                    setSelectedFamilyKey(`${exercise.pattern}__${exercise.block}`);
                    setSelectedExerciseId(exercise.id);
                  }}
                  type="button"
                >
                  <span className="block text-sm font-semibold">{exercise.name}</span>
                  <span className="mt-1 block text-xs opacity-65">{exercise.block} · {bodyRegionLabels[exercise.bodyRegion]}</span>
                </button>
              ))}
            </div>
          </div>
        </section>

        <ExerciseDetailCard selectedExercise={selectedExercise} />
      </div>
    </div>
  );
}

function ExerciseProgressionsView({ client }: { client?: CoachClient | null }) {
  const [showResistanceMethods, setShowResistanceMethods] = useState(false);

  if (showResistanceMethods) {
    return (
      <div className="mt-6 space-y-4">
        <button
          className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70 hover:border-moss/40"
          onClick={() => setShowResistanceMethods(false)}
          type="button"
        >
          ← Volver a Biblioteca de ejercicios
        </button>
        <LegacyExerciseProgressionsView client={client} />
      </div>
    );
  }

  return (
    <ExerciseLibraryView
      clientName={client?.name}
      onOpenResistance={() => setShowResistanceMethods(true)}
      renderDetail={(exercise) => <ExerciseDetailCard selectedExercise={exercise} />}
    />
  );
}

function ExerciseDetailCard({ selectedExercise }: { selectedExercise?: ExerciseDefinition }) {
  const fatigueEntries = selectedExercise
    ? Object.entries(selectedExercise.fatigueMap).sort(([, a], [, b]) => b - a)
    : [];
  const olympicPrerequisites = selectedExercise && isOlympicExercise(selectedExercise)
    ? getOlympicPrerequisites(selectedExercise, exerciseLibrary)
    : [];
  const olympicNextSteps = selectedExercise && isOlympicExercise(selectedExercise)
    ? getOlympicNextSteps(selectedExercise, exerciseLibrary)
    : [];
  const variantOptions = selectedExercise ? getExerciseVariantOptions(selectedExercise) : null;
  const materialVariants = variantOptions?.materialVariants ?? [];
  const technicalVariants = sortExerciseVariantsByDifficulty(variantOptions?.displayTechnicalVariants ?? []);
  const specialConfigurations = sortExerciseVariantsByDifficulty(variantOptions?.specialConfigurations ?? []);
  const balanceOptions = selectedExercise?.balanceConfigurationOptions;

  return (
    <section className="coach-surface rounded-md p-4">
      {selectedExercise ? (
        <div>
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-ink">{selectedExercise.name}</h2>
              <p className="mt-1 text-sm text-ink/55">
                {bodyRegionLabels[selectedExercise.bodyRegion]} - {selectedExercise.pattern} - {selectedExercise.block} - #{selectedExercise.rank}
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedExercise.coreLimbMovement ? <span className="rounded-md border border-line bg-panel/50 px-3 py-1 text-xs font-semibold text-ink/65">Extremidades en movimiento</span> : null}
            </div>
          </div>

          <section className="mt-4 rounded-md border border-line bg-panel/20 p-3">
            <h3 className="text-sm font-semibold text-ink">Material disponible</h3>
            <div className="mt-2 flex flex-wrap gap-2">
              {(variantOptions?.compatibleMaterials ?? selectedExercise.equipment).map((material) => (
                <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/65" key={material}>{material}</span>
              ))}
            </div>
            {materialVariants.length ? (
              <details className="mt-3 border-t border-line pt-2">
                <summary className="cursor-pointer text-xs font-semibold text-ink/55">Indicaciones por material · {materialVariants.length}</summary>
                <div className="mt-2 grid gap-2">
                  {sortExerciseVariantsByDifficulty(materialVariants).map((variant) => <ExerciseVariantDetailRow key={variant.id} variant={variant} />)}
                </div>
              </details>
            ) : null}
          </section>

          <div className="mt-5 rounded-md bg-panel/45 p-4">
            <h3 className="text-sm font-semibold text-ink">Ejecución</h3>
            <p className="mt-3 text-sm leading-6 text-ink/70">
              <span className="font-semibold text-ink">Descripción técnica</span> · {selectedExercise.technicalDescription}
            </p>
            {selectedExercise.intentCue ? (
              <p className="mt-3 text-sm text-ink/70">
                <span className="font-semibold text-ink">Intención</span> · {selectedExercise.intentCue}
              </p>
            ) : null}
            <div className="mt-3">
              <p className="text-sm font-semibold text-ink">Errores a evitar</p>
              <ul className="mt-2 grid gap-1 text-sm leading-5 text-ink/70 sm:grid-cols-2">
                {selectedExercise.errorsToAvoid.map((error) => <li className="flex gap-2" key={error}><span aria-hidden="true" className="text-coral">•</span><span>{error}</span></li>)}
              </ul>
            </div>
          </div>

          {balanceOptions ? (
            <section className="mt-4 rounded-md border border-line p-3">
              <h3 className="text-sm font-semibold text-ink">Configuración de equilibrio</h3>
              <div className="mt-2 grid gap-2 text-xs text-ink/65 sm:grid-cols-2">
                {balanceOptions.positions?.length ? <p><span className="font-semibold text-ink">Posiciones:</span> {balanceOptions.positions.map((value) => balancePositionLabels[value]).join(" · ")}</p> : null}
                {balanceOptions.surfaces?.length ? <p><span className="font-semibold text-ink">Superficies:</span> {balanceOptions.surfaces.map((value) => balanceSurfaceLabels[value]).join(" · ")}</p> : null}
                {balanceOptions.directions?.length ? <p><span className="font-semibold text-ink">Direcciones:</span> {balanceOptions.directions.map((value) => balanceDirectionLabels[value]).join(" · ")}</p> : null}
                {balanceOptions.movementPatterns?.length ? <p><span className="font-semibold text-ink">Patrones:</span> {balanceOptions.movementPatterns.map((value) => balanceMovementPatternLabels[value]).join(" · ")}</p> : null}
                {balanceOptions.movementOptions?.length ? <p><span className="font-semibold text-ink">Opciones técnicas:</span> {balanceOptions.movementOptions.map((value) => balanceMovementOptionLabels[value]).join(" · ")}</p> : null}
                {balanceOptions.additionalTasks?.length ? <p><span className="font-semibold text-ink">Tareas:</span> {balanceOptions.additionalTasks.map((value) => balanceAdditionalTaskLabels[value]).join(" · ")}</p> : null}
              </div>
              <p className="mt-2 text-xs font-medium text-ink/50">Prescripción: {[balanceOptions.supportsDistance ? "distancia" : "", balanceOptions.supportsDuration ? "duración" : "", balanceOptions.supportsRepetitions ? "repeticiones" : ""].filter(Boolean).join(", ")}.</p>
              {balanceOptions.supervisionRequiredCombinations?.length ? <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-800">Las superficies inestables y las progresiones señaladas requieren supervisión directa y entorno de protección.</p> : null}
            </section>
          ) : null}

          <details className="mt-4 rounded-md border border-line p-4">
            <summary className="cursor-pointer text-sm font-semibold text-ink">Musculatura implicada</summary>
            {fatigueEntries.length > 0 ? (
              <div className="mt-3 grid gap-2">
                {fatigueEntries.map(([muscle, value]) => (
                  <div className="grid grid-cols-[130px_1fr_42px] items-center gap-3" key={muscle}>
                    <span className="text-sm font-medium text-ink/65">{formatFatigueKey(muscle)}</span>
                    <span className="h-2 overflow-hidden rounded-full bg-panel">
                      <span className="block h-full rounded-full bg-gradient-to-r from-moss to-steel" style={{ width: `${Math.round(value * 100)}%` }} />
                    </span>
                    <span className="text-right text-sm font-semibold text-ink">{value.toFixed(1)}</span>
                  </div>
                ))}
              </div>
            ) : <p className="mt-3 rounded-md bg-panel/45 px-3 py-3 text-sm text-ink/55">Pendiente de completar para este ejercicio.</p>}
          </details>

          {hasPlyometricProfile(selectedExercise) ? (
            <div className="mt-4 rounded-md border border-line p-4">
              <h3 className="text-sm font-semibold text-ink">Clasificación pliométrica</h3>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Tipo", selectedExercise.plyometricType ? plyometricTypeLabels[selectedExercise.plyometricType] : "Sin clasificar"],
                  ["Apoyo", selectedExercise.plyometricSupport ? plyometricSupportLabels[selectedExercise.plyometricSupport] : "Sin clasificar"],
                  ["Dirección", selectedExercise.plyometricDirection ? plyometricDirectionLabels[selectedExercise.plyometricDirection] : "Sin clasificar"],
                  ["Demanda", selectedExercise.plyometricDemand ? plyometricDemandLabels[selectedExercise.plyometricDemand] : "Sin clasificar"]
                ].map(([label, value]) => (
                  <div className="rounded-md bg-panel/45 px-3 py-2" key={label}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-ink/75">{value}</p>
                  </div>
                ))}
              </div>
            </div>
          ) : null}

          {isOlympicExercise(selectedExercise) ? (
            <div className="mt-4 rounded-md border border-line p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-moss">Progresión olímpica</p>
              <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
                {[
                  ["Familia", olympicFamilyLabels[selectedExercise.olympicFamily!]],
                  ["Etapa", olympicStageLabels[selectedExercise.olympicStage!]],
                  selectedExercise.olympicStartPosition ? ["Inicio", olympicStartPositionLabels[selectedExercise.olympicStartPosition]] : null,
                  ["Recepción", olympicCatchLabels[selectedExercise.olympicCatch!]]
                ].filter((entry): entry is string[] => Boolean(entry)).map(([label, value]) => (
                  <div className="rounded-md bg-panel/45 px-3 py-2" key={label}>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">{label}</p>
                    <p className="mt-1 text-sm font-semibold text-ink/75">{value}</p>
                  </div>
                ))}
              </div>
              <div className="mt-3 grid gap-3 sm:grid-cols-2">
                <div className="rounded-md bg-panel/30 p-3">
                  <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Prerrequisitos</p>
                  {olympicPrerequisites.length ? (
                    <div className="mt-2 flex flex-wrap gap-2">
                      {olympicPrerequisites.map((exercise) => <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/70" key={exercise.id}>{exercise.name}</span>)}
                    </div>
                  ) : <p className="mt-2 text-sm font-semibold text-moss">Punto de entrada</p>}
                </div>
                {olympicNextSteps.length ? (
                  <div className="rounded-md bg-panel/30 p-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Siguientes pasos</p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {olympicNextSteps.map((exercise) => <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/70" key={exercise.id}>{exercise.name}</span>)}
                    </div>
                  </div>
                ) : null}
              </div>
            </div>
          ) : null}

          {technicalVariants.length ? (
            <section className="mt-4 rounded-md border border-line p-3">
              <h3 className="text-sm font-semibold text-ink">Variantes técnicas · {technicalVariants.length}</h3>
              <div className="mt-2 grid gap-2">
                {technicalVariants.map((variant) => <ExerciseVariantDetailRow key={variant.id} variant={variant} />)}
              </div>
            </section>
          ) : null}

          {specialConfigurations.length ? (
            <details className="mt-4 rounded-md border border-line p-3">
              <summary className="cursor-pointer text-sm font-semibold text-ink">Configuraciones especiales · {specialConfigurations.length}</summary>
              <p className="mt-2 text-xs text-ink/50">Configuraciones conservadas sin interpretar sus materiales como alternativas.</p>
              <div className="mt-2 grid gap-2">
                {specialConfigurations.map((variant) => <ExerciseVariantDetailRow key={variant.id} variant={variant} />)}
              </div>
            </details>
          ) : null}
        </div>
      ) : (
        <div className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-6 text-center text-sm text-ink/50">Selecciona un ejercicio para ver su ficha.</div>
      )}
    </section>
  );
}

function ExerciseVariantDetailRow({ variant }: { variant: ExerciseVariant }) {
  return (
    <details className="rounded-md border border-line bg-panel/30 px-3 py-2">
      <summary className="cursor-pointer list-none">
        <span className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-sm font-semibold text-ink">{variant.name}</span>
          <span className="flex flex-wrap items-center justify-end gap-1.5">
            <span className="rounded-md border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-ink/60">{exerciseVariantTypeLabels[variant.type]}</span>
            {variant.difficulty ? <span className="rounded-md bg-mint px-2 py-0.5 text-[11px] font-semibold text-moss">{exerciseVariantDifficultyLabels[variant.difficulty]}</span> : null}
            {variant.equipment?.length ? <span className="rounded-md border border-line bg-white px-2 py-0.5 text-[11px] font-semibold text-ink/50">{variant.equipment.join(" / ")}</span> : null}
          </span>
        </span>
      </summary>
      {variant.description ? <p className="mt-2 text-sm leading-6 text-ink/70">{variant.description}</p> : null}
      {variant.coachingNotes ? <p className="mt-2 rounded-md bg-white px-3 py-2 text-sm text-ink/65">{variant.coachingNotes}</p> : null}
    </details>
  );
}
function formatFatigueKey(key: string) {
  const labels: Record<string, string> = {
    adductors: "Aductores",
    calves: "Gemelos",
    core: "Core",
    forearms: "Antebrazos",
    anteriorDelts: "Deltoides anterior",
    biceps: "Bíceps",
    chest: "Pectoral",
    glutes: "Glúteos",
    gluteMed: "Glúteo medio",
    hamstrings: "Isquios",
    hips: "Caderas",
    hipFlexors: "Flexores cadera",
    cervicalSpine: "Columna cervical",
    neckFlexors: "Flexores cervicales",
    ankles: "Tobillos",
    lats: "Dorsal",
    lateralDelts: "Deltoides lateral",
    lowerTraps: "Trapecio inferior",
    lumbarStabilizers: "Estabilizadores lumbares",
    midBack: "Espalda medía",
    obliques: "Oblicuos",
    quadriceps: "Cuádriceps",
    rectusAbdominis: "Recto abdominal",
    rearDelts: "Deltoides posterior",
    rotatorCuff: "Manguito rotador",
    serratusAnterior: "Serrato anterior",
    shoulders: "Hombros",
    soleus: "Sóleo",
    spinalErectors: "Erectores",
    thoracicSpine: "Columna torácica",
    tibialisAnterior: "Tibial anterior",
    traps: "Trapecio",
    triceps: "Tríceps",
    transverseAbdominis: "Transverso abdominal",
    upperTraps: "Trapecio superior",
    upperBack: "Upper back"
  };

  return labels[key] ?? key;
}

function getExerciseFamilyGroups(exercises: ExerciseDefinition[]) {
  const grouped = exercises.reduce<
    Record<string, { exercises: ExerciseDefinition[]; key: string; label: string }>
  >((acc, exercise) => {
    const key = `${exercise.pattern}__${exercise.block}`;
    acc[key] ??= {
      exercises: [],
      key,
      label: exercise.block
    };
    acc[key].exercises.push(exercise);
    return acc;
  }, {});

  return Object.values(grouped).map((group) => ({
    ...group,
    exercises: [...group.exercises].sort((a, b) => a.rank - b.rank)
  }));
}

function getRoutineExerciseAlternatives(pattern: string) {
  const mappedPatterns: Record<string, ExercisePattern[]> = {
    "Empuje tren inferior": ["Squat / Vertical Force", "Lunge / Unilateral Force"],
    "Empuje tren superior": ["Push / Upper Body Press"],
    "Traccion tren inferior": ["Hinge / Horizontal Force"],
    "Traccion tren superior": ["Pull / Upper Body Pull"]
  };
  const patterns = mappedPatterns[pattern] ?? [];
  const names = exerciseLibrary
    .filter((exercise) => patterns.includes(exercise.pattern))
    .map((exercise) => exercise.name);

  return names.length > 0 ? names : [];
}

type RoutineTemplate = {
  exercises: {
    exercise: string;
    pattern: string;
    reps: string;
    rest: string;
    rir: string;
    sets: string;
  }[];
  goal: "Salud" | "Hipertrofia" | "Rendimiento" | "Readaptacion";
  id: string;
  name: string;
  profile: "Persona mayor" | "Principiante" | "Intermedio" | "Avanzado";
  type: string;
};

const routineTemplates: RoutineTemplate[] = [
  {
    id: "older-upper-lower",
    name: "Persona mayor torso-pierna",
    goal: "Salud",
    profile: "Persona mayor",
    type: "Torso-pierna",
    exercises: [
      { exercise: "Sentadilla en silla sin apoyo", pattern: "Empuje tren inferior", sets: "2-3", reps: "8-10", rir: "3-4", rest: "90 s" },
      { exercise: "Puente de glúteo en suelo", pattern: "Traccion tren inferior", sets: "2-3", reps: "10-12", rir: "3", rest: "60 s" },
      { exercise: "Press pared", pattern: "Empuje tren superior", sets: "2-3", reps: "8-12", rir: "3-4", rest: "60 s" },
      { exercise: "Remo con banda elástica", pattern: "Traccion tren superior", sets: "2-3", reps: "10-12", rir: "3", rest: "60 s" }
    ]
  },
  {
    id: "older-strength-a",
    name: "Fuerza base persona mayor",
    goal: "Salud",
    profile: "Persona mayor",
    type: "Full body",
    exercises: [
      { exercise: "Sentadilla en silla con apoyo de maños", pattern: "Empuje tren inferior", sets: "2-3", reps: "8-10", rir: "3-4", rest: "90 s" },
      { exercise: "Remo con banda elástica", pattern: "Traccion tren superior", sets: "2-3", reps: "10-12", rir: "3", rest: "60 s" },
      { exercise: "Puente de glúteo en suelo", pattern: "Traccion tren inferior", sets: "2-3", reps: "10-12", rir: "3", rest: "60 s" },
      { exercise: "Press pared", pattern: "Empuje tren superior", sets: "2", reps: "8-12", rir: "3-4", rest: "60 s" }
    ]
  },
  {
    id: "health-upper-lower",
    name: "Salud torso-pierna",
    goal: "Salud",
    profile: "Principiante",
    type: "Torso-pierna",
    exercises: [
      { exercise: "Goblet squat", pattern: "Empuje tren inferior", sets: "3", reps: "8-12", rir: "2-3", rest: "90 s" },
      { exercise: "Peso muerto rumano con mancuernas", pattern: "Traccion tren inferior", sets: "3", reps: "8-10", rir: "2-3", rest: "90 s" },
      { exercise: "Press mancuernas en banco", pattern: "Empuje tren superior", sets: "3", reps: "8-12", rir: "2-3", rest: "90 s" },
      { exercise: "Lat pulldown", pattern: "Traccion tren superior", sets: "3", reps: "10-12", rir: "2-3", rest: "75 s" }
    ]
  },
  {
    id: "health-full-body",
    name: "Salud full body",
    goal: "Salud",
    profile: "Principiante",
    type: "Full body",
    exercises: [
      { exercise: "Goblet squat", pattern: "Empuje tren inferior", sets: "3", reps: "8-12", rir: "2-3", rest: "90 s" },
      { exercise: "Peso muerto rumano con mancuernas", pattern: "Traccion tren inferior", sets: "3", reps: "8-10", rir: "2-3", rest: "90 s" },
      { exercise: "Press mancuernas en banco", pattern: "Empuje tren superior", sets: "3", reps: "8-12", rir: "2-3", rest: "90 s" },
      { exercise: "Lat pulldown", pattern: "Traccion tren superior", sets: "3", reps: "10-12", rir: "2-3", rest: "75 s" }
    ]
  },
  {
    id: "hypertrophy-upper-lower",
    name: "Hipertrofia base",
    goal: "Hipertrofia",
    profile: "Intermedio",
    type: "Torso-pierna",
    exercises: [
      { exercise: "Back squat", pattern: "Empuje tren inferior", sets: "4", reps: "6-10", rir: "1-3", rest: "2 min" },
      { exercise: "Peso muerto rumano con barra", pattern: "Traccion tren inferior", sets: "3-4", reps: "8-10", rir: "1-3", rest: "2 min" },
      { exercise: "Press banca", pattern: "Empuje tren superior", sets: "4", reps: "6-10", rir: "1-3", rest: "2 min" },
      { exercise: "Remo con barra", pattern: "Traccion tren superior", sets: "4", reps: "8-12", rir: "1-3", rest: "90 s" }
    ]
  },
  {
    id: "performance-power",
    name: "Fuerza-potencia",
    goal: "Rendimiento",
    profile: "Avanzado",
    type: "Potencia",
    exercises: [
      { exercise: "Jump squat con carga ligera", pattern: "Empuje tren inferior", sets: "4", reps: "3-5", rir: "3", rest: "2-3 min" },
      { exercise: "Peso muerto trap bar desde suelo", pattern: "Traccion tren inferior", sets: "4", reps: "3-5", rir: "2", rest: "2-3 min" },
      { exercise: "Push press", pattern: "Empuje tren superior", sets: "4", reps: "3-5", rir: "2-3", rest: "2 min" },
      { exercise: "Dominada", pattern: "Traccion tren superior", sets: "4", reps: "4-6", rir: "2", rest: "2 min" }
    ]
  }
];

const routineGoals = ["Salud", "Hipertrofia", "Rendimiento", "Readaptacion"] as const;
const routineProfiles = ["Persona mayor", "Principiante", "Intermedio", "Avanzado"] as const;

function recommendTrainingDistribution(availability: TrainingAvailability) {
  const { consecutiveDays, daysPerWeek } = availability;

  if (daysPerWeek === 1) {
    return {
      name: "Full body",
      reason: "Con un solo día semanal conviene tocar los patrones principales en una sesión.",
      templateType: "Full body"
    };
  }

  if (daysPerWeek === 2 && consecutiveDays) {
    return {
      name: "Torso-pierna",
      reason: "Si los dos días son seguidos, separar tren inferior y superior reduce solapamiento de fatiga.",
      templateType: "Torso-pierna"
    };
  }

  if (daysPerWeek === 2) {
    return {
      name: "Full body A/B",
      reason: "Con dos días alternos puede repetirse full body variando enfasis e intensidad.",
      templateType: "Full body"
    };
  }

  if (daysPerWeek === 3) {
    return {
      name: consecutiveDays ? "Empuje-traccion-pierna" : "Full body ondulante",
      reason: consecutiveDays
        ? "Tres días seguidos encajan mejor separando patrones para controlar fatiga local."
        : "Tres días alternos permiten repetir patrones con cambios de carga.",
      templateType: consecutiveDays ? "Empuje-traccion-pierna" : "Full body"
    };
  }

  return {
    name: "Torso-pierna / enfasis por patrones",
    reason: "Con más frecuencia semanal se puede distribuir por patrones y controlar mejor volumen por grupo muscular.",
    templateType: "Torso-pierna"
  };
}

function RoutinesView({ clients, trainingAvailability }: { clients: CoachClient[]; trainingAvailability: TrainingAvailability }) {
  const [selectedGoal, setSelectedGoal] = useState<RoutineTemplate["goal"]>("Salud");
  const [selectedProfile, setSelectedProfile] = useState<RoutineTemplate["profile"]>("Persona mayor");
  const recommendedDistribution = recommendTrainingDistribution(trainingAvailability);
  const profileGoalTemplates = routineTemplates.filter(
    (template) => template.goal === selectedGoal && template.profile === selectedProfile
  );
  const distributionTemplates = profileGoalTemplates.filter(
    (template) => template.type === recommendedDistribution.templateType
  );
  const availableTemplates = distributionTemplates.length > 0
    ? distributionTemplates
    : profileGoalTemplates.length > 0
      ? profileGoalTemplates
    : routineTemplates.filter((template) => template.goal === selectedGoal);
  const [selectedTemplateId, setSelectedTemplateId] = useState(routineTemplates[0].id);
  const selectedTemplate =
    availableTemplates.find((template) => template.id === selectedTemplateId) ??
    availableTemplates[0] ??
    routineTemplates[0];
  const [routineExercises, setRoutineExercises] = useState(selectedTemplate.exercises);

  useEffect(() => {
    setSelectedTemplateId(selectedTemplate.id);
    setRoutineExercises(selectedTemplate.exercises);
  }, [
    selectedGoal,
    selectedProfile,
    selectedTemplate,
    trainingAvailability.consecutiveDays,
    trainingAvailability.daysPerWeek
  ]);

  function applyTemplate(template: RoutineTemplate) {
    setSelectedTemplateId(template.id);
    setRoutineExercises(template.exercises);
  }

  function updateRoutineExercise(index: number, exercise: string) {
    setRoutineExercises((current) =>
      current.map((item, itemIndex) => itemIndex === index ? { ...item, exercise } : item)
    );
  }

  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-[0.8fr_1.2fr]">
      <section className="coach-surface rounded-md p-4">
        <h2 className="text-lg font-semibold text-ink">Biblioteca de plantillas</h2>

        <div className="mt-5 grid gap-3 sm:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-ink/75">
            Objetivo
            <select
              className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
              onChange={(event) => setSelectedGoal(event.target.value as RoutineTemplate["goal"])}
              value={selectedGoal}
            >
              {routineGoals.map((goal) => (
                <option key={goal}>{goal}</option>
              ))}
            </select>
          </label>
          <label className="space-y-2 text-sm font-medium text-ink/75">
            Perfil
            <select
              className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
              onChange={(event) => setSelectedProfile(event.target.value as RoutineTemplate["profile"])}
              value={selectedProfile}
            >
              {routineProfiles.map((profile) => (
                <option key={profile}>{profile}</option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-5 rounded-md border border-line bg-sky p-4">
          <p className="text-sm font-semibold text-steel">Distribución recomendada</p>
          <p className="mt-1 text-lg font-semibold text-ink">{recommendedDistribution.name}</p>
          <p className="mt-2 text-sm text-ink/65">{recommendedDistribution.reason}</p>
        </div>

        <div className="mt-5 grid gap-3">
          {availableTemplates.map((template) => (
            <button
              className={`rounded-md border p-4 text-left transition ${
                selectedTemplate.id === template.id
                  ? "border-moss bg-mint"
                  : "border-line bg-panel/35 hover:bg-panel"
              }`}
              key={template.id}
              onClick={() => applyTemplate(template)}
              type="button"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-ink">{template.name}</p>
                  <p className="mt-1 text-sm text-ink/60">{template.type} - {template.profile}</p>
                </div>
                <span className="rounded-md bg-white px-2 py-1 text-xs font-semibold text-moss">
                  Usar
                </span>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="coach-surface rounded-md p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Editor de rutina</h2>
            <p className="mt-1 text-sm text-ink/55">{selectedTemplate.name}</p>
          </div>
          <select className="h-10 rounded-md border border-line bg-panel/35 px-3 text-sm text-ink outline-none focus:border-moss">
            {clients.map((client) => (
              <option key={client.id}>{client.name}</option>
            ))}
          </select>
        </div>

        <div className="mt-5 overflow-x-auto">
          <table className="w-full min-w-[960px] border-separate border-spacing-y-2 text-left text-sm">
            <thead className="text-xs uppercase tracking-wide text-ink/50">
              <tr>
                <th className="px-3 py-2">Patrón</th>
                <th className="px-3 py-2">Ejercicio</th>
                <th className="px-3 py-2">Series</th>
                <th className="px-3 py-2">Reps</th>
                <th className="px-3 py-2">RIR</th>
                <th className="px-3 py-2">Descanso</th>
                <th className="px-3 py-2">Cambiar por progresion</th>
              </tr>
            </thead>
            <tbody>
              {routineExercises.map((exercise, index) => {
                const alternatives = getRoutineExerciseAlternatives(exercise.pattern);
                const selectableAlternatives =
                  alternatives.length > 0 ? alternatives : [exercise.exercise];

                return (
                  <tr className="bg-panel/45" key={`${exercise.pattern}-${index}`}>
                    <td className="rounded-l-md px-3 py-3 font-medium text-moss">{exercise.pattern}</td>
                    <td className="px-3 py-3 font-semibold text-ink">{exercise.exercise}</td>
                    <td className="px-3 py-3 text-ink/70">{exercise.sets}</td>
                    <td className="px-3 py-3 text-ink/70">{exercise.reps}</td>
                    <td className="px-3 py-3 text-ink/70">{exercise.rir}</td>
                    <td className="px-3 py-3 text-ink/70">{exercise.rest}</td>
                    <td className="rounded-r-md px-3 py-3">
                      <select
                        className="h-10 w-full rounded-md border border-line bg-white px-2 text-ink outline-none focus:border-moss"
                        onChange={(event) => updateRoutineExercise(index, event.target.value)}
                        value={exercise.exercise}
                      >
                        {selectableAlternatives.map((alternative) => (
                          <option key={alternative}>{alternative}</option>
                        ))}
                      </select>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        <div className="mt-5 flex flex-col gap-3 sm:flex-row">
          <button className="flex h-11 items-center justify-center gap-2 rounded-md bg-ink px-4 text-sm font-semibold text-white" type="button">
            <Send size={17} />
            Enviar al calendario
          </button>
          <button className="h-11 rounded-md border border-line px-4 text-sm font-semibold text-ink/70" type="button">
            Guardar como plantilla propia
          </button>
        </div>
      </section>
    </div>
  );
}

function decisionToneClass(status: string) {
  switch (status) {
    case "Rojo":
      return "border-red-200 bg-red-50 text-red-800";
    case "Naranja":
      return "border-orange-200 bg-orange-50 text-orange-800";
    case "Amarillo":
      return "border-amber-200 bg-amber-50 text-amber-800";
    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
}

type AssessmentEntry = ClientAssessment & {
  improvementDirection?: AssessmentImprovementDirection;
  notes?: string;
  unit?: string;
};

function isValidStructuredMetricValue(value?: string) {
  if (!value?.trim()) return false;
  const numericValue = Number(value);
  return Number.isFinite(numericValue) && numericValue >= 0;
}

function getStructuredAssessmentDerivedData(assessment: AssessmentEntry) {
  const test = getAssessmentCatalogTest(assessment.protocolId);
  if (!test?.metrics || !assessment.metrics) return null;
  const normalizedMetrics = assessment.metrics.flatMap((metric) => {
    const definition = test.metrics?.find((candidate) => candidate.id === metric.id);
    if (!definition) return [];
    const normalized = getNormalizedAssessmentMetric(definition, metric.value);
    return normalized ? [{ id: metric.id, ...normalized }] : [];
  });
  const bilateral = test.summary?.mode === "bilateral"
    ? getBilateralAssessmentResult(test.metrics, assessment.metrics, test.summary.metricIds)
    : null;
  return { bilateral, normalizedMetrics, test };
}

function StructuredAssessmentDetails({ assessment, includeMeasured = false }: { assessment: AssessmentEntry; includeMeasured?: boolean }) {
  const derived = getStructuredAssessmentDerivedData(assessment);
  if (!derived || (!includeMeasured && derived.normalizedMetrics.length === 0 && !derived.bilateral)) return null;

  return (
    <div className="mt-2 grid gap-1.5 text-xs text-ink/55">
      {includeMeasured ? assessment.metrics?.map((metric) => {
        const normalized = derived.normalizedMetrics.find((item) => item.id === metric.id);
        return (
          <p className="rounded-md border border-line bg-panel/45 px-2 py-1.5" key={metric.id}>
            <span className="font-semibold text-ink/70">{metric.label}</span> {metric.value} {metric.unit}
            {normalized ? <span> · {normalized.value} {normalized.unit}</span> : null}
          </p>
        );
      }) : derived.normalizedMetrics.map((normalized) => {
        const metric = assessment.metrics?.find((item) => item.id === normalized.id);
        return metric ? (
          <p key={metric.id}>
            <span className="font-semibold text-ink/70">{metric.label}</span> {metric.value} {metric.unit} · {normalized.value} {normalized.unit}
          </p>
        ) : null;
      })}
      {derived.bilateral ? (
        <p className="font-semibold text-ink/60">
          Asimetría {derived.bilateral.asymmetryPercent}% · Lado menor: {derived.bilateral.lowerSide}
        </p>
      ) : null}
    </div>
  );
}

type AssessmentMetricSource = {
  assessment: AssessmentEntry;
  value: number;
};

function getLatestAssessmentMetricSource(
  assessments: AssessmentEntry[],
  protocolId: string,
  metricId: string,
  requirePositive = false
): AssessmentMetricSource | null {
  return assessments
    .flatMap((assessment, index) => {
      if (assessment.protocolId !== protocolId) return [];
      const metric = assessment.metrics?.find((candidate) => candidate.id === metricId);
      const value = Number(metric?.value);
      if (!metric || !Number.isFinite(value) || value < 0 || (requirePositive && value === 0)) return [];
      return [{ assessment, index, value }];
    })
    .sort((left, right) => {
      const dateDifference = getAssessmentDateValue(right.assessment.date) - getAssessmentDateValue(left.assessment.date);
      return dateDifference || left.index - right.index;
    })[0] ?? null;
}

function DsiAnalysisCard({ assessments }: { assessments: AssessmentEntry[] }) {
  const ballisticPeakForce = getLatestAssessmentMetricSource(assessments, "cmj", "peak_force");
  const isometricPeakForce = getLatestAssessmentMetricSource(assessments, "imtp", "peak_force", true);
  const ballisticDate = ballisticPeakForce?.assessment.date && ballisticPeakForce.assessment.date !== "Sin fecha"
    ? new Date(`${ballisticPeakForce.assessment.date}T00:00:00`).getTime()
    : null;
  const isometricDate = isometricPeakForce?.assessment.date && isometricPeakForce.assessment.date !== "Sin fecha"
    ? new Date(`${isometricPeakForce.assessment.date}T00:00:00`).getTime()
    : null;
  const testSeparationDays = ballisticDate !== null && isometricDate !== null && Number.isFinite(ballisticDate) && Number.isFinite(isometricDate)
    ? Math.round(Math.abs(ballisticDate - isometricDate) / 86400000)
    : null;
  const dsi = ballisticPeakForce && isometricPeakForce
    ? ballisticPeakForce.value / isometricPeakForce.value
    : null;
  const validDsi = dsi !== null && Number.isFinite(dsi) && dsi >= 0 ? dsi : null;
  const markerPosition = validDsi === null ? null : Math.min(validDsi, 1) * 100;
  const missingLabel = !ballisticPeakForce && !isometricPeakForce
    ? "Faltan datos"
    : !ballisticPeakForce
      ? "Falta Fuerza pico del CMJ"
      : !isometricPeakForce
        ? "Falta IMTP"
        : "Faltan datos";

  if (validDsi === null) {
    return (
      <details className="rounded-md border border-line bg-panel/30 p-3">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
          <span className="text-sm font-semibold text-ink">DSI</span>
          <span className="text-xs font-semibold text-ink/50">Datos insuficientes ›</span>
        </summary>
        <p className="mt-2 border-t border-line pt-2 text-xs text-ink/50">{missingLabel}. Requiere fuerza pico comparable de CMJ e IMTP.</p>
      </details>
    );
  }

  return (
    <article className="rounded-md border border-line bg-panel/30 p-4 md:col-span-2 xl:col-span-3">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h4 className="font-semibold text-ink">DSI</h4>
          <p className="mt-1 text-sm text-ink/55">Dynamic Strength Index</p>
        </div>
        <span className="rounded-md border border-line bg-white px-3 py-1 text-sm font-semibold text-ink/70">
          {validDsi === null ? missingLabel : validDsi.toFixed(2)}
        </span>
      </div>

      <div className="mt-5">
        <div className="flex items-end justify-between gap-3 text-[11px] font-semibold text-ink/55 sm:text-xs">
          <span className="max-w-32">Fuerza máxima iso</span>
          <span className="max-w-32 text-right">Expresión balística</span>
        </div>
        <div className="relative mt-2 h-3 rounded-full border border-line bg-white/75">
          <div className="absolute inset-y-0 left-0 right-0 rounded-full bg-gradient-to-r from-slate-400/30 via-blue-400/30 to-slate-700/35" />
          {markerPosition !== null ? (
            <span
              aria-label={`DSI ${validDsi?.toFixed(2)}`}
              className="absolute top-1/2 size-5 -translate-x-1/2 -translate-y-1/2 rounded-full border-2 border-white bg-ink shadow-md"
              role="img"
              style={{ left: `clamp(10px, ${markerPosition}%, calc(100% - 10px))` }}
            />
          ) : null}
        </div>
        <div className="mt-2 flex justify-between text-[10px] font-semibold text-ink/35">
          <span>0</span>
          <span>1</span>
        </div>
        {validDsi !== null && validDsi > 1 ? (
          <p className="mt-2 text-xs font-medium text-ink/50">El valor real supera el rango 0–1 representado en la escala.</p>
        ) : null}
      </div>

      <div className="mt-5 rounded-md border border-line bg-white/65 p-3">
        <h5 className="text-xs font-semibold uppercase text-moss">Datos utilizados</h5>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          <div>
            <p className="text-xs font-semibold text-ink/45">CMJ · Fuerza pico</p>
            <p className="mt-1 text-sm font-semibold text-ink">{ballisticPeakForce ? `${ballisticPeakForce.value} N` : "Sin dato"}</p>
            {ballisticPeakForce ? <p className="mt-1 text-xs text-ink/45">{formatDisplayDate(ballisticPeakForce.assessment.date)}</p> : null}
          </div>
          <div>
            <p className="text-xs font-semibold text-ink/45">IMTP · Fuerza pico</p>
            <p className="mt-1 text-sm font-semibold text-ink">{isometricPeakForce ? `${isometricPeakForce.value} N` : "Sin dato"}</p>
            {isometricPeakForce ? <p className="mt-1 text-xs text-ink/45">{formatDisplayDate(isometricPeakForce.assessment.date)}</p> : null}
          </div>
          <div>
            <p className="text-xs font-semibold text-ink/45">DSI</p>
            <p className="mt-1 text-sm font-semibold text-ink">{validDsi === null ? "Sin calcular" : validDsi.toFixed(2)}</p>
          </div>
        </div>
        {testSeparationDays !== null ? (
          <p className="mt-3 border-t border-line pt-2 text-xs font-medium text-ink/50">
            {testSeparationDays === 0 ? "Pruebas realizadas el mismo día" : `Separación entre pruebas: ${testSeparationDays} días`}
          </p>
        ) : null}
      </div>

      <div className="mt-4 grid gap-1.5 text-xs leading-relaxed text-ink/50">
        <p>El DSI expresa la relación entre la fuerza pico producida en una acción balística y la fuerza máxima isométrica registrada.</p>
        <p>El resultado describe el perfil del deportista y debe interpretarse según las demandas del deporte, posición, nivel, fase de entrenamiento e historial individual.</p>
        <p className="font-medium text-ink/55">Izquierda: predominio relativo de fuerza máxima isométrica · Derecha: mayor expresión balística relativa.</p>
      </div>
    </article>
  );
}

function createLoadVelocityId(prefix: string) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function createLoadVelocityPoint(): LoadVelocityPoint {
  return {
    id: createLoadVelocityId("load"),
    loadKg: "",
    repetitions: [{ excluded: false, id: createLoadVelocityId("rep"), mpv: "" }]
  };
}

function getLoadVelocityProfilePoints(profile?: LoadVelocityProfile) {
  if (!profile) return [];
  return profile.loads.flatMap((load) => {
    if (!load.loadKg.trim()) return [];
    const loadKg = Number(load.loadKg);
    if (!Number.isFinite(loadKg) || loadKg < 0) return [];
    const validMpvValues = load.repetitions
      .filter((repetition) => !repetition.excluded && repetition.mpv.trim())
      .map((repetition) => Number(repetition.mpv))
      .filter((mpv) => Number.isFinite(mpv) && mpv >= 0);
    if (validMpvValues.length === 0) return [];
    return [{ loadId: load.id, loadKg, mpv: Math.max(...validMpvValues) }];
  }).sort((left, right) => left.loadKg - right.loadKg);
}

function LoadVelocityProfileChart({ profile }: { profile: LoadVelocityProfile }) {
  const points = getLoadVelocityProfilePoints(profile);
  if (points.length === 0) {
    return <p className="rounded-md border border-dashed border-line bg-panel/30 p-4 text-sm text-ink/50">Sin puntos válidos para representar.</p>;
  }
  const width = 520;
  const height = 240;
  const padding = { bottom: 40, left: 48, right: 20, top: 20 };
  const minLoad = Math.min(...points.map((point) => point.loadKg));
  const maxLoad = Math.max(...points.map((point) => point.loadKg));
  const minMpv = Math.min(...points.map((point) => point.mpv));
  const maxMpv = Math.max(...points.map((point) => point.mpv));
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const getX = (load: number) => padding.left + (maxLoad === minLoad ? plotWidth / 2 : ((load - minLoad) / (maxLoad - minLoad)) * plotWidth);
  const getY = (mpv: number) => padding.top + (maxMpv === minMpv ? plotHeight / 2 : (1 - (mpv - minMpv) / (maxMpv - minMpv)) * plotHeight);

  return (
    <div className="overflow-hidden rounded-md border border-line bg-white/65 p-3">
      <svg aria-label={`Perfil carga–velocidad de ${profile.exercise}`} className="h-auto w-full" role="img" viewBox={`0 0 ${width} ${height}`}>
        <line stroke="currentColor" className="text-ink/20" strokeWidth="1" x1={padding.left} x2={padding.left} y1={padding.top} y2={height - padding.bottom} />
        <line stroke="currentColor" className="text-ink/20" strokeWidth="1" x1={padding.left} x2={width - padding.right} y1={height - padding.bottom} y2={height - padding.bottom} />
        {points.map((point) => (
          <g key={point.loadId}>
            <circle className="fill-blue-600 stroke-white" cx={getX(point.loadKg)} cy={getY(point.mpv)} r="6" strokeWidth="2" />
            <text className="fill-ink/60 text-[10px] font-semibold" textAnchor="middle" x={getX(point.loadKg)} y={getY(point.mpv) - 11}>{point.mpv} m/s</text>
            <text className="fill-ink/45 text-[10px] font-semibold" textAnchor="middle" x={getX(point.loadKg)} y={height - 20}>{point.loadKg}</text>
          </g>
        ))}
        <text className="fill-ink/50 text-[10px] font-semibold" textAnchor="middle" x={width / 2} y={height - 3}>Carga (kg)</text>
        <text className="fill-ink/50 text-[10px] font-semibold" textAnchor="middle" transform={`rotate(-90 12 ${height / 2})`} x="12" y={height / 2}>MPV (m/s)</text>
      </svg>
    </div>
  );
}

function LoadVelocityProfileDetails({ assessment }: { assessment: AssessmentEntry }) {
  const profile = assessment.loadVelocityProfile;
  if (!profile) return null;
  const validPoints = getLoadVelocityProfilePoints(profile);
  return (
    <div className="mt-2 grid gap-3">
      <div className="flex flex-wrap gap-2 text-xs font-semibold text-ink/55">
        <span className="rounded-md border border-line bg-panel/45 px-2 py-1">{profile.exercise || "Ejercicio sin especificar"}</span>
        <span className="rounded-md border border-line bg-panel/45 px-2 py-1">{profile.loads.length} cargas</span>
        <span className="rounded-md border border-line bg-panel/45 px-2 py-1">{validPoints.length} puntos válidos</span>
        {validPoints.length < 2 ? <span className="rounded-md border border-line bg-panel/45 px-2 py-1">Perfil incompleto</span> : null}
      </div>
      <LoadVelocityProfileChart profile={profile} />
      <div className="grid gap-2 sm:grid-cols-2">
        {profile.loads.map((load) => {
          const validRepetitions = load.repetitions.filter((repetition) => !repetition.excluded && isValidStructuredMetricValue(repetition.mpv));
          const bestMpv = validRepetitions.length > 0 ? Math.max(...validRepetitions.map((repetition) => Number(repetition.mpv))) : null;
          return (
            <div className="rounded-md border border-line bg-white/65 p-3" key={load.id}>
              <div className="flex items-center justify-between gap-2">
                <p className="text-sm font-semibold text-ink">{load.loadKg} kg</p>
                <span className="text-xs font-semibold text-ink/50">{bestMpv === null ? "Sin repetición válida" : `Mejor MPV ${bestMpv} m/s`}</span>
              </div>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {load.repetitions.map((repetition, index) => (
                  <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${repetition.excluded ? "border-line bg-panel text-ink/35 line-through" : Number(repetition.mpv) === bestMpv ? "border-blue-200 bg-blue-50 text-blue-800" : "border-line bg-panel/40 text-ink/55"}`} key={repetition.id}>
                    Rep {index + 1}: {repetition.mpv} m/s{repetition.excluded ? " · Excluida" : ""}
                  </span>
                ))}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function LoadVelocityAnalysisCard({ assessments }: { assessments: AssessmentEntry[] }) {
  const latestProfile = assessments.find(
    (assessment) => assessment.protocolId === "load_velocity_profile" && assessment.loadVelocityProfile
  );
  const validPointCount = getLoadVelocityProfilePoints(latestProfile?.loadVelocityProfile).length;
  const isAvailable = validPointCount >= 2;

  return (
    <article className="rounded-md border border-line bg-panel/30 p-3">
      <div className="flex items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-ink">Perfil carga–velocidad</h4>
        <span className="rounded-md border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ink/55">
          {isAvailable ? "Disponible" : "Faltan datos"}
        </span>
      </div>
      <p className="mt-2 text-xs leading-relaxed text-ink/50">
        {isAvailable
          ? `${validPointCount} puntos válidos en el último perfil registrado.`
          : "Necesita al menos dos cargas con una repetición válida."}
      </p>
    </article>
  );
}

const assessmentReadableCategories = [
  ...assessmentCatalog.map((category) => category.label),
  "Salto",
  "Movilidad / FMS",
  "Otro"
];

const assessmentImprovementDirectionLabels: Record<AssessmentImprovementDirection, string> = {
  higher_is_better: "Más alto es mejor",
  lower_is_better: "Más bajo es mejor",
  neutral: "Solo seguimiento / sin interpretación"
};

const emptyAssessmentDraft = {
  category: "Fuerza",
  date: "",
  improvementDirection: "higher_is_better" as AssessmentImprovementDirection,
  name: "",
  notes: "",
  result: "",
  unit: ""
};

type AssessmentGroup = {
  category: string;
  direction: AssessmentImprovementDirection;
  entries: Array<AssessmentEntry & { originalIndex: number; parsedValue: number | null }>;
  key: string;
  name: string;
  unit: string;
};

function normalizeAssessmentCategory(category?: string | null) {
  const value = `${category ?? ""}`.trim();
  if (value === "FMS" || value === "Movilidad") return "Movilidad / FMS";
  if (value === "AntropometrÃ­a") return "Antropometría";
  if (assessmentReadableCategories.includes(value)) return value;
  return "Otro";
}

function normalizeAssessmentKey(value?: string | null) {
  return `${value ?? ""}`
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

function parseAssessmentNumber(value?: string | number | null) {
  if (value === null || value === undefined) return null;
  const match = `${value}`.replace(",", ".").match(/-?\d+(\.\d+)?/);
  if (!match) return null;
  const parsed = Number(match[0]);
  return Number.isFinite(parsed) ? parsed : null;
}

function getAssessmentDisplayUnit(assessment: AssessmentEntry) {
  if (assessment.unit?.trim()) return assessment.unit.trim();
  const match = `${assessment.result ?? ""}`.trim().match(/^-?\d+(?:[.,]\d+)?\s*(.*)$/);
  return match?.[1]?.trim() ?? "";
}

function getAssessmentDisplayValue(assessment: AssessmentEntry) {
  const result = `${assessment.result ?? ""}`.trim();
  const unit = getAssessmentDisplayUnit(assessment);
  if (!unit) return result;
  const escapedUnit = unit.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  return result.replace(new RegExp(`\\s*${escapedUnit}$`, "i"), "").trim() || result;
}

function getAssessmentGroupKey(assessment: AssessmentEntry) {
  const category = normalizeAssessmentCategory(assessment.type);
  const unit = getAssessmentDisplayUnit(assessment);
  return `${normalizeAssessmentKey(category)}|${normalizeAssessmentKey(assessment.name)}|${normalizeAssessmentKey(unit)}`;
}

function getAssessmentDateValue(value?: string | null) {
  if (!value || value === "Sin fecha") return 0;
  const parsed = new Date(`${value}T00:00:00`).getTime();
  return Number.isNaN(parsed) ? 0 : parsed;
}

function getAssessmentStatusLabel(group: AssessmentGroup) {
  const values = group.entries.map((entry) => entry.parsedValue).filter((value): value is number => value !== null);
  if (group.direction === "neutral" || values.length < 2) return "Seguimiento";
  const previous = values[values.length - 2];
  const latest = values[values.length - 1];
  if (latest === previous) return "Estable";
  if (group.direction === "higher_is_better") return latest > previous ? "Mejora" : "Baja";
  return latest < previous ? "Mejora" : "Baja";
}

function getAssessmentChangeLabel(fromValue: number | null, toValue: number | null, unit: string) {
  if (fromValue === null || toValue === null) return "Sin datos";
  const diff = toValue - fromValue;
  const sign = diff > 0 ? "+" : "";
  return `${sign}${Number(diff.toFixed(2))}${unit ? ` ${unit}` : ""}`;
}

function AssessmentReassessmentBadge({ endDate, startDate }: { endDate?: string; startDate?: string }) {
  const state = getAssessmentReassessmentState(startDate, endDate);
  if (!state.label) return null;
  return <span className={`inline-flex shrink-0 rounded border px-1.5 py-0.5 text-[10px] font-semibold ${state.tone}`}>{state.label}</span>;
}

function buildAssessmentGroups(assessments: AssessmentEntry[]) {
  const groups = new Map<string, AssessmentGroup>();

  assessments.forEach((assessment, originalIndex) => {
    const category = normalizeAssessmentCategory(assessment.type);
    const unit = getAssessmentDisplayUnit(assessment);
    const key = getAssessmentGroupKey(assessment);
    const direction = assessment.improvementDirection ?? "neutral";
    const entry = { ...assessment, originalIndex, parsedValue: parseAssessmentNumber(assessment.result) };
    const currentGroup = groups.get(key);

    if (!currentGroup) {
      groups.set(key, {
        category,
        direction,
        entries: [entry],
        key,
        name: assessment.name || "Valoración sin nombre",
        unit
      });
      return;
    }

    currentGroup.entries.push(entry);
    if (currentGroup.direction === "neutral" && direction !== "neutral") currentGroup.direction = direction;
  });

  return [...groups.values()].map((group) => ({
    ...group,
    entries: group.entries.sort((left, right) => getAssessmentDateValue(left.date) - getAssessmentDateValue(right.date))
  }));
}

const regionalEvolutionMethodLabels: Record<string, string> = {
  dynamometer: "Dinamometría",
  isometric: "Isométrico",
  load_repetitions: "Carga / repeticiones",
  machine: "Máquina",
  ...shoulderMethods
};

function getFunctionalAssessmentSideLabel(side?: "right" | "left") {
  return side ? (side === "right" ? "derecha" : "izquierda") : "";
}

function FunctionalAssessmentEvolution({ history }: { history: FunctionalAssessmentHistoryItem[] }) {
  const series = useMemo(() => getFunctionalAssessmentSeries(history), [history]);
  const [selectedId, setSelectedId] = useState("");
  const selected = series.find((item) => item.id === selectedId) ?? series[0];
  if (!selected) return <p className="px-2 py-1 text-xs text-ink/55">Aún no hay medidas con datos suficientes para mostrar la evolución.</p>;

  const { entries, measure } = selected;
  const latest = entries[entries.length - 1];
  const previous = entries[entries.length - 2];
  const change = previous ? Number((latest.parsedValue - previous.parsedValue).toFixed(2)) : null;
  const best = measure.preferHigher ? entries.reduce((highest, entry) => Math.max(highest, entry.parsedValue), latest.parsedValue) : null;

  return (
    <section className="grid min-w-0 gap-2 rounded-md border border-line bg-panel/25 p-2.5">
      <label className="grid gap-1 text-xs font-semibold text-ink">
        Evolución regional · medida
        <select className="h-9 w-full min-w-0 rounded-md border border-line bg-white px-2 font-normal" onChange={(event) => setSelectedId(event.target.value)} value={selected.id}>
          {series.map(({ id, measure }) => {
            const method = regionalEvolutionMethodLabels[measure.protocol.split(":").at(-1) ?? ""];
            const label = [measure.label, getFunctionalAssessmentSideLabel(measure.side), measure.unit, method, measure.context?.position, measure.context?.instrument]
              .filter(Boolean).join(" · ");
            return <option key={id} value={id}>{label}</option>;
          })}
        </select>
      </label>
      <dl className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-ink/65">
        <div><dt className="font-semibold">Último · {formatDisplayDate(latest.date)}</dt><dd>{latest.parsedValue} {measure.unit}</dd></div>
        {best !== null && entries.length > 1 ? <div><dt className="font-semibold">Mejor</dt><dd>{best} {measure.unit}</dd></div> : null}
        {change !== null && previous ? <div><dt className="font-semibold">Cambio · desde {formatDisplayDate(previous.date)}</dt><dd>{change > 0 ? "+" : ""}{change} {measure.unit}</dd></div> : null}
      </dl>
      <AssessmentEvolutionChart compact entries={entries} unit={measure.unit} />
    </section>
  );
}

function getRegionalAssessmentDescription(region: FunctionalAssessmentRegion, assessment: FunctionalAssessmentRecord) {
  if (region === "lumbar") return describeLumbarAssessment(assessment as LumbarAssessment);
  if (region === "shoulder") return describeShoulderAssessment(assessment as ShoulderAssessment);
  return [];
}

function RegionalHistoryDescription({ rows }: { rows: ReturnType<typeof getRegionalAssessmentDescription> }) {
  if (!rows.length) return null;
  return (
    <details className="mt-2">
      <summary className="cursor-pointer text-[11px] font-semibold text-ink/70">Observaciones de la valoración</summary>
      <ul className="mt-1 grid gap-1 break-words text-xs text-ink/65">
        {rows.map(({ id, label, details }) => <li key={id}><strong>{label}</strong> · {details}</li>)}
      </ul>
    </details>
  );
}

function FunctionalAssessmentHistoryCard({
  disabled,
  highlighted,
  history,
  onNew,
  onOpen,
  onUpdateReassessmentSchedule,
  reassessmentDate,
  reassessmentEndDate,
  region
}: {
  disabled: boolean;
  highlighted: boolean;
  history: FunctionalAssessmentHistoryItem[];
  onNew: () => void;
  onOpen: (assessment: FunctionalAssessmentRecord) => void;
  onUpdateReassessmentSchedule: (startDate: string, endDate: string) => void;
  reassessmentDate: string;
  reassessmentEndDate: string;
  region: FunctionalAssessmentRegion;
}) {
  const [startDraft, setStartDraft] = useState(reassessmentDate);
  const [endDraft, setEndDraft] = useState(reassessmentEndDate);
  const latest = history[0] ?? null;
  const latestDescription = latest ? getRegionalAssessmentDescription(region, latest.assessment)[0] : undefined;
  const reassessmentState = getAssessmentReassessmentState(reassessmentDate, reassessmentEndDate);
  const invalidRange = Boolean(endDraft) && (!startDraft || endDraft < startDraft);
  const scheduleChanged = startDraft !== reassessmentDate || endDraft !== reassessmentEndDate;

  useEffect(() => {
    setStartDraft(reassessmentDate);
    setEndDraft(reassessmentEndDate);
  }, [reassessmentDate, reassessmentEndDate]);

  return (
    <article className={`assessment-context-target min-w-0 scroll-mt-24 rounded-md border border-line bg-panel/25 p-3 ${highlighted ? "assessment-context-highlight" : ""}`}
      id={`assessment-result-${getFunctionalAssessmentGroupKey(region)}`}>
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h4 className="text-sm font-semibold text-ink">{functionalAssessmentRegionLabels[region]}</h4>
            <AssessmentReassessmentBadge endDate={reassessmentEndDate} startDate={reassessmentDate} />
          </div>
          <p className="mt-1 text-xs font-medium text-ink/50">
            {latest ? `${history.length} ${history.length === 1 ? "valoración" : "valoraciones"} · última ${formatAssessmentAge(latest.date)}` : "Sin valoración"}
          </p>
        </div>
        <button className="rounded-md border border-line bg-white px-2.5 py-1.5 text-xs font-semibold text-moss disabled:opacity-45" disabled={disabled} onClick={onNew} type="button">+ Nueva</button>
      </div>
      {latestDescription ? <p className="mt-2 break-words text-xs text-ink/70"><strong>{latestDescription.label}</strong> · {latestDescription.details}</p> : null}
      {(region === "lumbar" || region === "shoulder") && reassessmentDate ? (
        <p className="mt-2 text-xs text-ink/65">Próxima reevaluación · {formatAssessmentReassessmentPeriod(reassessmentDate, reassessmentEndDate, formatDisplayDate)}</p>
      ) : null}

      {latest ? (
        <details className="mt-3 rounded-md border border-line bg-white">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-ink/65">
            <span>Evolución e historial completo</span>
            <span>{history.length} ›</span>
          </summary>
          <div className="grid gap-2 border-t border-line p-2">
            <FunctionalAssessmentEvolution history={history} />
            {history.map((item) => (
              <div className="rounded-md bg-panel/35 p-2.5" key={item.id}>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink">{formatDisplayDate(item.date)}</p>
                  <button className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/60" onClick={() => onOpen(item.assessment)} type="button">Ver valoración</button>
                </div>
                <RegionalHistoryDescription rows={getRegionalAssessmentDescription(region, item.assessment)} />
                {item.changes.length > 0 ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[11px] font-semibold text-moss">{item.changes.length} cambios frente a la última medida compatible</summary>
                    <div className="mt-1.5 grid gap-1 text-[11px] text-ink/55">
                      {item.changes.map((change) => (
                        <p key={`${change.protocol}-${change.key}`}>
                          {[change.label, getFunctionalAssessmentSideLabel(change.side)].filter(Boolean).join(" · ")}: {change.previousValue} → {change.value} {change.unit} ({change.delta > 0 ? "+" : ""}{change.delta}) · {formatDisplayDate(change.previousDate)}
                        </p>
                      ))}
                    </div>
                  </details>
                ) : <p className="mt-2 text-[11px] text-ink/40">Sin mediciones anteriores compatibles.</p>}
              </div>
            ))}
          </div>
        </details>
      ) : <p className="mt-3 rounded-md border border-dashed border-line bg-white/60 p-2.5 text-xs text-ink/45">Crea el primer registro para iniciar el historial regional.</p>}

      <details className="mt-2 rounded-md border border-line bg-white">
        <summary className="cursor-pointer px-3 py-2 text-xs font-semibold text-ink/55">Reevaluación</summary>
        <div className="grid gap-2 border-t border-line p-3">
          <div className="grid gap-2 sm:grid-cols-2">
            <label className="text-[11px] font-semibold text-ink/50">Inicio<input className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs" onChange={(event) => setStartDraft(event.target.value)} type="date" value={startDraft} /></label>
            <label className="text-[11px] font-semibold text-ink/50">Final opcional<input className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs" min={startDraft || undefined} onChange={(event) => setEndDraft(event.target.value)} type="date" value={endDraft} /></label>
          </div>
          {invalidRange ? <p className="text-xs font-semibold text-coral">La fecha final no puede ser anterior a la inicial.</p> : reassessmentState.label ? <p className="text-xs text-ink/50">Estado actual: {reassessmentState.label}</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            {reassessmentDate ? <button className="rounded-md border border-coral/30 px-2.5 py-1.5 text-xs font-semibold text-coral" onClick={() => { setStartDraft(""); setEndDraft(""); onUpdateReassessmentSchedule("", ""); }} type="button">Eliminar</button> : null}
            <button className="rounded-md bg-ink px-2.5 py-1.5 text-xs font-semibold text-white disabled:opacity-40" disabled={disabled || !startDraft || invalidRange || !scheduleChanged} onClick={() => onUpdateReassessmentSchedule(startDraft, endDraft)} type="button">Guardar</button>
          </div>
        </div>
      </details>
    </article>
  );
}
type RegionalAssessmentEditor =
  | { region: "lumbar"; assessment?: LumbarAssessment }
  | { region: "shoulder"; assessment?: ShoulderAssessment };

function AssessmentsView({
  client,
  focusRequest,
  onConsumeAnkleRequest,
  onConsumeKneeRequest,
  openAnkleOnLoad,
  openKneeOnLoad,
  onUpdateClient
}: {
  client?: CoachClient | null;
  focusRequest?: AssessmentFocusRequest | null;
  onConsumeAnkleRequest?: () => void;
  onConsumeKneeRequest?: () => void;
  openAnkleOnLoad?: boolean;
  openKneeOnLoad?: boolean;
  onUpdateClient?: (updatedClient: CoachClient) => void;
}) {
  const [showNewAssessmentForm, setShowNewAssessmentForm] = useState(false);
  const [recordingScheduledId, setRecordingScheduledId] = useState<string | null>(null);
  const [showAnkleAssessment, setShowAnkleAssessment] = useState(false);
  const [selectedAnkleAssessment, setSelectedAnkleAssessment] = useState<AnkleAssessment | null>(null);
  const [showKneeAssessment, setShowKneeAssessment] = useState(false);
  const [selectedKneeAssessment, setSelectedKneeAssessment] = useState<KneeAssessment | null>(null);
  const [showHipAssessment, setShowHipAssessment] = useState(false);
  const [selectedHipAssessment, setSelectedHipAssessment] = useState<HipAssessment | null>(null);
  const [regionalEditor, setRegionalEditor] = useState<RegionalAssessmentEditor | null>(null);
  const [assessmentDraft, setAssessmentDraft] = useState(emptyAssessmentDraft);
  const [assessmentFlowCategory, setAssessmentFlowCategory] = useState<AssessmentCatalogCategoryId | null>(null);
  const [assessmentFlowStep, setAssessmentFlowStep] = useState<"category" | "tests" | "manual" | "structured" | "loadVelocity">("category");
  const [selectedCatalogTest, setSelectedCatalogTest] = useState<AssessmentCatalogTest | null>(null);
  const [structuredMetricValues, setStructuredMetricValues] = useState<Record<string, string>>({});
  const [loadVelocityProfile, setLoadVelocityProfile] = useState<LoadVelocityProfile>({ exercise: "", loads: [createLoadVelocityPoint()] });
  const [editingAssessmentIndex, setEditingAssessmentIndex] = useState<number | null>(null);
  const [selectedEvolutionKey, setSelectedEvolutionKey] = useState<string | null>(null);
  const [assessmentHistoryQuery, setAssessmentHistoryQuery] = useState("");
  const [selectedHistoryKey, setSelectedHistoryKey] = useState<string | null>(null);
  const [isContextHighlightVisible, setIsContextHighlightVisible] = useState(false);
  const assessments = useMemo<AssessmentEntry[]>(() => client?.assessments ?? [], [client?.assessments]);
  const assessmentGroups = useMemo(() => buildAssessmentGroups(assessments), [assessments]);
  const isEditingAssessment = editingAssessmentIndex !== null;
  const plannedAssessments = client?.planning.scheduledAssessments;
  const scheduledContext = plannedAssessments?.find(({ id }) => id === focusRequest?.scheduledAssessmentId);
  const recordingSchedule = plannedAssessments?.find(({ id }) => id === recordingScheduledId);
  const recordingTests = (recordingSchedule?.testIds ?? []).flatMap((id) => {
    const test = getAssessmentCatalogTest(id);
    return test ? [test] : [];
  });
  const linkedShoulderAssessment = scheduledContext ? client?.shoulderAssessments?.find(({ scheduledAssessmentId }) => scheduledAssessmentId === scheduledContext.id) : undefined;
  const linkedResults = scheduledContext && client ? [
    ...assessments,
    ...(client.ankleAssessments ?? []).map((result) => ({ ...result, name: "Tobillo" })),
    ...(client.kneeAssessments ?? []).map((result) => ({ ...result, name: "Rodilla" })),
    ...(client.hipAssessments ?? []).map((result) => ({ ...result, name: "Cadera" })),
    ...(client.lumbarAssessments ?? []).map((result) => ({ ...result, name: "Lumbar" })),
    ...(client.shoulderAssessments ?? []).map((result) => ({ ...result, name: "Hombro y escápula" }))
  ].filter((result) => result.scheduledAssessmentId === scheduledContext.id) : [];
  const requiresMeasuredResult = Boolean(recordingSchedule ||
    (editingAssessmentIndex !== null && assessments[editingAssessmentIndex]?.scheduledAssessmentId));
  const favoriteTests = client?.assessmentPreferences?.favoriteTests ?? [];
  const reassessmentDates = client?.assessmentPreferences?.reassessmentDates ?? {};
  const reassessmentEndDates = client?.assessmentPreferences?.reassessmentEndDates ?? {};
  const favoriteGroups = assessmentGroups.filter((group) => favoriteTests.includes(group.key));
  const selectedEvolutionGroup = assessmentGroups.find((group) => group.key === selectedEvolutionKey) ?? null;

  useEffect(() => {
    setShowNewAssessmentForm(false);
    setRecordingScheduledId(null);
    setAssessmentDraft(emptyAssessmentDraft);
    setAssessmentFlowCategory(null);
    setAssessmentFlowStep("category");
    setSelectedCatalogTest(null);
    setStructuredMetricValues({});
    setLoadVelocityProfile({ exercise: "", loads: [createLoadVelocityPoint()] });
    setEditingAssessmentIndex(null);
    setSelectedEvolutionKey(null);
    setAssessmentHistoryQuery("");
    setSelectedHistoryKey(null);
    setSelectedAnkleAssessment(null);
    setShowAnkleAssessment(false);
    setSelectedKneeAssessment(null);
    setShowKneeAssessment(false);
    setSelectedHipAssessment(null);
    setShowHipAssessment(false);
    setRegionalEditor(null);
  }, [client?.id]);

  useEffect(() => {
    if (!openAnkleOnLoad) return;
    setShowAnkleAssessment(true);
    onConsumeAnkleRequest?.();
  }, [onConsumeAnkleRequest, openAnkleOnLoad]);

  useEffect(() => {
    if (!openKneeOnLoad) return;
    setSelectedKneeAssessment(null);
    setShowKneeAssessment(true);
    onConsumeKneeRequest?.();
  }, [onConsumeKneeRequest, openKneeOnLoad]);

  useEffect(() => {
    if (!showNewAssessmentForm && !selectedEvolutionGroup && !regionalEditor) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        if (showNewAssessmentForm) resetAssessmentForm();
        if (regionalEditor) {
          setRegionalEditor(null);
          setRecordingScheduledId(null);
        }
        setSelectedEvolutionKey(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [showNewAssessmentForm, selectedEvolutionGroup, regionalEditor]);

  const updateAssessmentDraft = (field: keyof typeof assessmentDraft, value: string) => {
    setAssessmentDraft((currentDraft) => ({ ...currentDraft, [field]: value }));
  };

  const resetAssessmentForm = () => {
    setRecordingScheduledId(null);
    setAssessmentDraft(emptyAssessmentDraft);
    setAssessmentFlowCategory(null);
    setAssessmentFlowStep("category");
    setSelectedCatalogTest(null);
    setStructuredMetricValues({});
    setLoadVelocityProfile({ exercise: "", loads: [createLoadVelocityPoint()] });
    setEditingAssessmentIndex(null);
    setShowNewAssessmentForm(false);
  };

  function openRegionalAssessment(editor: RegionalAssessmentEditor, scheduledId: string | null = null) {
    resetAssessmentForm();
    setRecordingScheduledId(scheduledId);
    setRegionalEditor(editor);
  }

  function closeRegionalAssessment() {
    setRegionalEditor(null);
    setRecordingScheduledId(null);
  }

  const openNewAssessmentForm = (schedule?: ScheduledAssessment) => {
    if (schedule && isLumbarOnlySchedule(schedule)) {
      openRegionalAssessment({ region: "lumbar" }, schedule.id);
      return;
    }
    if (schedule && isShoulderOnlySchedule(schedule)) {
      openRegionalAssessment({ region: "shoulder" }, schedule.id);
      return;
    }
    setRecordingScheduledId(schedule?.id ?? null);
    setAssessmentDraft(schedule ? { ...emptyAssessmentDraft, date: getLocalAssessmentDate() } : emptyAssessmentDraft);
    const category = schedule?.testIds?.length ? null : schedule?.categoryId ?? null;
    setAssessmentFlowCategory(category);
    setAssessmentFlowStep(category ? "tests" : "category");
    setSelectedCatalogTest(null);
    setStructuredMetricValues({});
    setLoadVelocityProfile({ exercise: "", loads: [createLoadVelocityPoint()] });
    setEditingAssessmentIndex(null);
    setShowNewAssessmentForm(true);
  };

  function openManualAssessment(category = "Otro", name = "", test: AssessmentCatalogTest | null = null) {
    setSelectedCatalogTest(test);
    setAssessmentDraft({ ...emptyAssessmentDraft, category, name, date: recordingSchedule ? getLocalAssessmentDate() : emptyAssessmentDraft.date });
    setAssessmentFlowStep("manual");
  }

  function selectCatalogTest(test: AssessmentCatalogTest, categoryId = assessmentFlowCategory, scheduledId = recordingScheduledId) {
    if (test.mode === "ankle") {
      resetAssessmentForm();
      setRecordingScheduledId(scheduledId);
      setSelectedAnkleAssessment(null);
      setShowAnkleAssessment(true);
      return;
    }
    if (test.mode === "knee") {
      resetAssessmentForm();
      setRecordingScheduledId(scheduledId);
      setSelectedKneeAssessment(null);
      setShowKneeAssessment(true);
      return;
    }
    if (test.mode === "hip") {
      resetAssessmentForm();
      setRecordingScheduledId(scheduledId);
      setSelectedHipAssessment(null);
      setShowHipAssessment(true);
      return;
    }

    if (test.mode === "lumbar" || test.mode === "shoulder") {
      openRegionalAssessment({ region: test.mode }, scheduledId);
      return;
    }

    if (test.mode === "structured") {
      setSelectedCatalogTest(test);
      setStructuredMetricValues({});
      setAssessmentDraft((currentDraft) => ({
        ...currentDraft,
        category: getAssessmentCatalogCategory(categoryId)?.label ?? "Otro",
        name: test.label
      }));
      setAssessmentFlowStep("structured");
      return;
    }

    if (test.mode === "load_velocity") {
      setSelectedCatalogTest(test);
      setLoadVelocityProfile({ exercise: "", loads: [createLoadVelocityPoint()] });
      setAssessmentDraft((currentDraft) => ({
        ...currentDraft,
        category: getAssessmentCatalogCategory(categoryId)?.label ?? "Fuerza",
        name: test.label
      }));
      setAssessmentFlowStep("loadVelocity");
      return;
    }

    const category = getAssessmentCatalogCategory(categoryId);
    openManualAssessment(category?.label ?? "Otro", test.label, test);
  }

  function openNewMeasurement(group: AssessmentGroup) {
    setRecordingScheduledId(null);
    const latestEntry = group.entries[group.entries.length - 1];
    const catalogTest = getAssessmentCatalogTest(latestEntry.protocolId);
    setAssessmentDraft(emptyAssessmentDraft);
    setStructuredMetricValues({});
    setLoadVelocityProfile({ exercise: "", loads: [createLoadVelocityPoint()] });
    setEditingAssessmentIndex(null);
    setSelectedCatalogTest(null);
    setSelectedEvolutionKey(null);
    setShowNewAssessmentForm(true);

    if (!catalogTest) {
      setAssessmentFlowCategory(null);
      openManualAssessment(group.category, group.name);
      return;
    }

    const category = assessmentCatalog.find((catalogCategory) => catalogCategory.subcategories.some((subcategory) => subcategory.tests.some((test) => test.id === catalogTest.id)));
    setAssessmentFlowCategory(category?.id ?? null);
    selectCatalogTest(catalogTest, category?.id ?? null, null);
  }

  function updateAssessmentPreferences(nextPreferences: AssessmentPreferences) {
    if (!client || !onUpdateClient) return;
    onUpdateClient({
      ...client,
      assessmentPreferences: {
        favoriteTests: nextPreferences.favoriteTests ?? client.assessmentPreferences?.favoriteTests ?? [],
        reassessmentDates: nextPreferences.reassessmentDates ?? client.assessmentPreferences?.reassessmentDates ?? {},
        reassessmentEndDates: nextPreferences.reassessmentEndDates ?? client.assessmentPreferences?.reassessmentEndDates ?? {}
      }
    });
  }

  function toggleFavoriteAssessment(groupKey: string) {
    const currentFavorites = client?.assessmentPreferences?.favoriteTests ?? [];
    const nextFavorites = currentFavorites.includes(groupKey)
      ? currentFavorites.filter((key) => key !== groupKey)
      : [...currentFavorites, groupKey];
    updateAssessmentPreferences({ favoriteTests: nextFavorites });
  }

  function updateReassessmentSchedule(groupKey: string, startDate: string, endDate: string) {
    const nextStartDates = { ...(client?.assessmentPreferences?.reassessmentDates ?? {}) };
    const nextEndDates = { ...(client?.assessmentPreferences?.reassessmentEndDates ?? {}) };
    if (!startDate) {
      delete nextStartDates[groupKey];
      delete nextEndDates[groupKey];
    } else {
      nextStartDates[groupKey] = startDate;
      if (endDate && endDate !== startDate) nextEndDates[groupKey] = endDate;
      else delete nextEndDates[groupKey];
    }
    updateAssessmentPreferences({
      reassessmentDates: nextStartDates,
      reassessmentEndDates: nextEndDates
    });
  }

  function storeAssessmentResult(result: AssessmentEntry, hasResult: boolean) {
    if (!client || !onUpdateClient || (requiresMeasuredResult && !hasResult)) return;
    if (editingAssessmentIndex !== null) {
      onUpdateClient({
        ...client,
        assessments: assessments.map((previous, index) => index === editingAssessmentIndex ? {
          ...previous, ...result,
          protocolId: result.protocolId ?? previous.protocolId
        } : previous)
      });
    } else {
      const linked = linkScheduledAssessmentResult(result, recordingScheduledId, plannedAssessments ?? [], hasResult);
      onUpdateClient({
        ...client,
        assessments: [linked.scheduledAssessmentId ? { ...linked, id: createPlanningLocalId() } : linked, ...assessments]
      });
    }
    resetAssessmentForm();
  }

  const handleSaveAssessment = () => {
    if (!client || !onUpdateClient || (!assessmentDraft.name.trim() && !assessmentDraft.result.trim())) return;

    const resultWithUnit = `${assessmentDraft.result.trim()}${assessmentDraft.unit.trim() ? ` ${assessmentDraft.unit.trim()}` : ""}`.trim();
    const newAssessment: AssessmentEntry = {
      action: "Ver evolución",
      date: assessmentDraft.date || "Sin fecha",
      improvementDirection: assessmentDraft.improvementDirection,
      name: assessmentDraft.name.trim() || "Valoración sin nombre",
      notes: assessmentDraft.notes.trim(),
      protocolId: recordingSchedule ? selectedCatalogTest?.id : undefined,
      result: resultWithUnit || "Sin resultado",
      type: assessmentDraft.category,
      unit: assessmentDraft.unit.trim()
    };

    const measured = assessmentDraft.result.trim();
    storeAssessmentResult(newAssessment, Boolean(measured) && !/^sin resultado$/i.test(measured));
  };

  const handleSaveStructuredAssessment = () => {
    if (!client || !onUpdateClient || !selectedCatalogTest?.metrics) return;

    const missingRequiredMetric = selectedCatalogTest.metrics.some(
      (metric) => metric.required && !isValidStructuredMetricValue(structuredMetricValues[metric.id])
    );
    const hasInvalidMetric = selectedCatalogTest.metrics.some((metric) => {
      const value = structuredMetricValues[metric.id];
      return Boolean(value?.trim()) && !isValidStructuredMetricValue(value);
    });
    if (missingRequiredMetric || hasInvalidMetric) return;

    const metrics = selectedCatalogTest.metrics
      .filter((metric) => structuredMetricValues[metric.id]?.trim())
      .map((metric) => ({
        id: metric.id,
        label: metric.label,
        unit: metric.unit,
        value: structuredMetricValues[metric.id].trim()
      }));
    const primaryMetricDefinition = selectedCatalogTest.metrics.find((metric) => metric.primary);
    const primaryMetric = primaryMetricDefinition
      ? metrics.find((metric) => metric.id === primaryMetricDefinition.id)
      : null;
    const bilateralMetrics = selectedCatalogTest.summary?.mode === "bilateral"
      ? selectedCatalogTest.summary.metricIds.map((metricId) => metrics.find((metric) => metric.id === metricId))
      : [];
    if (!primaryMetric && bilateralMetrics.some((metric) => !metric)) return;
    const result = primaryMetric
      ? `${primaryMetric.value} ${primaryMetric.unit}`
      : bilateralMetrics.map((metric) => `${metric?.label} ${metric?.value} ${metric?.unit}`).join(" · ");
    const summaryUnit = primaryMetric?.unit ?? bilateralMetrics[0]?.unit ?? "";

    const newAssessment: AssessmentEntry = {
      action: "Ver evolución",
      date: assessmentDraft.date || "Sin fecha",
      improvementDirection: assessmentDraft.improvementDirection,
      metrics,
      name: selectedCatalogTest.label,
      notes: assessmentDraft.notes.trim(),
      protocolId: selectedCatalogTest.id,
      result,
      type: assessmentDraft.category,
      unit: summaryUnit
    };

    storeAssessmentResult(newAssessment, Boolean(metrics.length && result.trim()));
  };

  const updateLoadVelocityLoad = (loadId: string, value: string) => {
    setLoadVelocityProfile((currentProfile) => ({
      ...currentProfile,
      loads: currentProfile.loads.map((load) => load.id === loadId ? { ...load, loadKg: value } : load)
    }));
  };

  const updateLoadVelocityRepetition = (loadId: string, repetitionId: string, updates: Partial<LoadVelocityPoint["repetitions"][number]>) => {
    setLoadVelocityProfile((currentProfile) => ({
      ...currentProfile,
      loads: currentProfile.loads.map((load) => load.id === loadId
        ? { ...load, repetitions: load.repetitions.map((repetition) => repetition.id === repetitionId ? { ...repetition, ...updates } : repetition) }
        : load)
    }));
  };

  const addLoadVelocityRepetition = (loadId: string) => {
    setLoadVelocityProfile((currentProfile) => ({
      ...currentProfile,
      loads: currentProfile.loads.map((load) => load.id === loadId
        ? { ...load, repetitions: [...load.repetitions, { excluded: false, id: createLoadVelocityId("rep"), mpv: "" }] }
        : load)
    }));
  };

  const removeLoadVelocityRepetition = (loadId: string, repetitionId: string) => {
    setLoadVelocityProfile((currentProfile) => ({
      ...currentProfile,
      loads: currentProfile.loads.map((load) => load.id === loadId && load.repetitions.length > 1
        ? { ...load, repetitions: load.repetitions.filter((repetition) => repetition.id !== repetitionId) }
        : load)
    }));
  };

  const isLoadVelocityProfileValid = Boolean(loadVelocityProfile.exercise.trim()) && loadVelocityProfile.loads.length > 0 && loadVelocityProfile.loads.every((load) =>
    isValidStructuredMetricValue(load.loadKg) && load.repetitions.length > 0 && load.repetitions.every((repetition) => isValidStructuredMetricValue(repetition.mpv))
  );

  const handleSaveLoadVelocityProfile = () => {
    if (!client || !onUpdateClient || !selectedCatalogTest || !isLoadVelocityProfileValid) return;
    const normalizedProfile: LoadVelocityProfile = {
      exercise: loadVelocityProfile.exercise.trim(),
      loads: loadVelocityProfile.loads.map((load) => ({
        ...load,
        loadKg: load.loadKg.trim(),
        repetitions: load.repetitions.map((repetition) => ({ ...repetition, mpv: repetition.mpv.trim() }))
      }))
    };
    const newAssessment: AssessmentEntry = {
      action: "Ver perfil",
      date: assessmentDraft.date || "Sin fecha",
      improvementDirection: "neutral",
      loadVelocityProfile: normalizedProfile,
      name: selectedCatalogTest.label,
      notes: assessmentDraft.notes.trim(),
      protocolId: selectedCatalogTest.id,
      result: `${normalizedProfile.exercise} · ${normalizedProfile.loads.length} ${normalizedProfile.loads.length === 1 ? "carga" : "cargas"}`,
      type: assessmentDraft.category,
      unit: ""
    };
    storeAssessmentResult(newAssessment, true);
  };

  const handleEditAssessment = (assessment: AssessmentEntry, index: number) => {
    setRecordingScheduledId(null);
    setSelectedCatalogTest(null);
    const structuredTest = getAssessmentCatalogTest(assessment.protocolId);
    if (structuredTest?.mode === "load_velocity" && assessment.loadVelocityProfile) {
      setAssessmentDraft({
        category: normalizeAssessmentCategory(assessment.type),
        date: assessment.date === "Sin fecha" ? "" : assessment.date,
        improvementDirection: "neutral",
        name: assessment.name,
        notes: assessment.notes ?? "",
        result: "",
        unit: ""
      });
      setLoadVelocityProfile(assessment.loadVelocityProfile);
      setSelectedCatalogTest(structuredTest);
      setAssessmentFlowCategory(null);
      setAssessmentFlowStep("loadVelocity");
      setEditingAssessmentIndex(index);
      setShowNewAssessmentForm(true);
      return;
    }
    if (structuredTest?.metrics && assessment.metrics) {
      setAssessmentDraft({
        category: normalizeAssessmentCategory(assessment.type),
        date: assessment.date === "Sin fecha" ? "" : assessment.date,
        improvementDirection: assessment.improvementDirection ?? "neutral",
        name: assessment.name,
        notes: assessment.notes ?? "",
        result: "",
        unit: ""
      });
      setStructuredMetricValues(Object.fromEntries(assessment.metrics.map((metric) => [metric.id, metric.value])));
      setSelectedCatalogTest(structuredTest);
      setAssessmentFlowCategory(null);
      setAssessmentFlowStep("structured");
      setEditingAssessmentIndex(index);
      setShowNewAssessmentForm(true);
      return;
    }
    setAssessmentDraft({
      category: normalizeAssessmentCategory(assessment.type),
      date: assessment.date === "Sin fecha" ? "" : assessment.date,
      improvementDirection: assessment.improvementDirection ?? "neutral",
      name: assessment.name,
      notes: assessment.notes ?? "",
      result: getAssessmentDisplayValue(assessment),
      unit: assessment.unit ?? getAssessmentDisplayUnit(assessment)
    });
    setAssessmentFlowCategory(null);
    setAssessmentFlowStep("manual");
    setEditingAssessmentIndex(index);
    setShowNewAssessmentForm(true);
  };

  const handleDeleteAssessment = (targetIndex: number) => {
    if (!client || !onUpdateClient || !window.confirm("¿Borrar esta valoración? Esta acción no se puede deshacer.")) return;
    onUpdateClient({
      ...client,
      assessments: (client.assessments ?? []).filter((_, index) => index !== targetIndex)
    });
    if (editingAssessmentIndex === targetIndex) resetAssessmentForm();
  };

  function deleteKneeAssessment(assessmentId: string) {
    if (!client || !onUpdateClient || !window.confirm("¿Borrar esta valoración? Esta acción no se puede deshacer.")) return;
    onUpdateClient({
      ...client,
      kneeAssessments: (client.kneeAssessments ?? []).filter((assessment) => assessment.id !== assessmentId)
    });
    if (selectedKneeAssessment?.id === assessmentId) {
      setSelectedKneeAssessment(null);
      setShowKneeAssessment(false);
    }
  }

  function deleteAnkleAssessment(assessmentId: string) {
    if (!client || !onUpdateClient || !window.confirm("¿Borrar esta valoración? Esta acción no se puede deshacer.")) return;
    onUpdateClient({
      ...client,
      ankleAssessments: (client.ankleAssessments ?? []).filter((assessment) => assessment.id !== assessmentId)
    });
    if (selectedAnkleAssessment?.id === assessmentId) {
      setSelectedAnkleAssessment(null);
      setShowAnkleAssessment(false);
    }
  }

  function deleteHipAssessment(assessmentId: string) {
    if (!client || !onUpdateClient || !window.confirm("¿Borrar esta valoración? Esta acción no se puede deshacer.")) return;
    onUpdateClient({
      ...client,
      hipAssessments: (client.hipAssessments ?? []).filter((assessment) => assessment.id !== assessmentId)
    });
    if (selectedHipAssessment?.id === assessmentId) {
      setSelectedHipAssessment(null);
      setShowHipAssessment(false);
    }
  }

  const recentAssessmentResults = useMemo(() => assessmentGroups
    .map((group) => ({ group, latest: group.entries[group.entries.length - 1] }))
    .sort((left, right) => getAssessmentDateValue(right.latest.date) - getAssessmentDateValue(left.latest.date))
    .slice(0, 6), [assessmentGroups]);
  const focusedAssessmentKeys = useMemo(() => new Set(focusRequest?.groupKeys ?? []), [focusRequest]);
  const recentAssessmentKeys = useMemo(() => new Set(recentAssessmentResults.map(({ group }) => group.key)), [recentAssessmentResults]);
  const focusedHistoryKey = focusRequest?.groupKeys.find((key) => assessmentGroups.some((group) => group.key === key) && !recentAssessmentKeys.has(key)) ?? null;
  const focusedFunctionalKey = focusRequest?.groupKeys.find((key) => getFunctionalAssessmentRegion(key));
  const hasMissingFocusedAssessment = Boolean(focusRequest?.groupKeys.some((key) =>
    !getFunctionalAssessmentRegion(key) && !assessmentGroups.some((group) => group.key === key)
  ));
  const normalizedAssessmentHistoryQuery = normalizeAssessmentKey(assessmentHistoryQuery);
  const assessmentHistoryMatches = normalizedAssessmentHistoryQuery && !selectedHistoryKey
    ? assessmentGroups
        .filter((group) => normalizeAssessmentKey(`${group.name} ${group.category}`).includes(normalizedAssessmentHistoryQuery))
        .sort((left, right) => left.name.localeCompare(right.name, "es"))
    : [];
  const selectedHistoryGroup = assessmentGroups.find((group) => group.key === selectedHistoryKey) ?? null;

  useEffect(() => {
    if (!focusRequest || focusRequest.clientId !== client?.id) return;
    if (focusRequest.scheduledAssessmentId) {
      const frame = window.requestAnimationFrame(() => document.getElementById("scheduled-assessment-context")?.scrollIntoView({ block: "nearest" }));
      return () => window.cancelAnimationFrame(frame);
    }
    if (focusedHistoryKey) {
      const focusedGroup = assessmentGroups.find((group) => group.key === focusedHistoryKey);
      setAssessmentHistoryQuery(focusedGroup?.name ?? "");
      setSelectedHistoryKey(focusedHistoryKey);
    }
    const recentFocusKey = focusRequest.groupKeys.find((key) => recentAssessmentKeys.has(key));
    const resultFocusKey = focusedFunctionalKey ?? recentFocusKey;
    const targetId = !focusedFunctionalKey && focusedHistoryKey ? "assessment-history-section"
      : resultFocusKey ? `assessment-result-${resultFocusKey}` : "assessment-history-section";
    window.requestAnimationFrame(() => {
      window.requestAnimationFrame(() => document.getElementById(targetId)?.scrollIntoView({ behavior: "smooth", block: "center" }));
    });
  }, [assessmentGroups, client?.id, focusRequest, focusedFunctionalKey, focusedHistoryKey, recentAssessmentKeys]);

  useEffect(() => {
    if (!focusRequest || focusRequest.clientId !== client?.id) {
      setIsContextHighlightVisible(false);
      return;
    }
    setIsContextHighlightVisible(true);
    const timeoutId = window.setTimeout(() => setIsContextHighlightVisible(false), 5000);
    return () => window.clearTimeout(timeoutId);
  }, [client?.id, focusRequest]);
  const hipHistory = getFunctionalAssessmentHistory("hip", client?.hipAssessments ?? []);
  const lumbarHistory = getFunctionalAssessmentHistory("lumbar", client?.lumbarAssessments ?? []);
  const shoulderHistory = getFunctionalAssessmentHistory("shoulder", client?.shoulderAssessments ?? []);
  const functionalAssessmentItems = [
    {
      history: hipHistory,
      onNew: () => { setSelectedHipAssessment(null); setShowHipAssessment(true); },
      onOpen: (assessment: FunctionalAssessmentRecord) => { setSelectedHipAssessment(assessment as HipAssessment); setShowHipAssessment(true); },
      region: "hip" as const
    },
    {
      history: getFunctionalAssessmentHistory("knee", client?.kneeAssessments ?? []),
      onNew: () => { setSelectedKneeAssessment(null); setShowKneeAssessment(true); },
      onOpen: (assessment: FunctionalAssessmentRecord) => { setSelectedKneeAssessment(assessment as KneeAssessment); setShowKneeAssessment(true); },
      region: "knee" as const
    },
    {
      history: getFunctionalAssessmentHistory("ankle", client?.ankleAssessments ?? []),
      onNew: () => { setSelectedAnkleAssessment(null); setShowAnkleAssessment(true); },
      onOpen: (assessment: FunctionalAssessmentRecord) => { setSelectedAnkleAssessment(assessment as AnkleAssessment); setShowAnkleAssessment(true); },
      region: "ankle" as const
    },
    {
      history: lumbarHistory,
      onNew: () => openRegionalAssessment({ region: "lumbar" }),
      onOpen: (assessment: FunctionalAssessmentRecord) => openRegionalAssessment({ region: "lumbar", assessment: assessment as LumbarAssessment }),
      region: "lumbar" as const
    },
    {
      history: shoulderHistory,
      onNew: () => openRegionalAssessment({ region: "shoulder" }),
      onOpen: (assessment: FunctionalAssessmentRecord) => openRegionalAssessment({ region: "shoulder", assessment: assessment as ShoulderAssessment }),
      region: "shoulder" as const
    }
  ];

  return (
    <div className="mt-6 grid gap-6">
      <section className="coach-surface rounded-md p-4">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-moss">Valoraciones</p>
            <h2 className="text-lg font-semibold text-ink">
              {client ? `Valoraciones de ${client.name}` : "Valoraciones"}
            </h2>
            <p className="mt-1 text-sm text-ink/55">Tests, mediciones y reevaluaciones principales del cliente.</p>
          </div>
          <button
            className="inline-flex h-9 items-center justify-center rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink disabled:cursor-not-allowed disabled:opacity-45"
            disabled={!client}
            onClick={() => openNewAssessmentForm()}
            type="button"
          >
            Nueva valoración
          </button>
        </div>
      </section>

      {scheduledContext ? (
        <section className="grid scroll-mt-24 gap-2 rounded-md border border-line bg-panel/25 p-3" aria-label="Valoración programada" id="scheduled-assessment-context">
          <div className="flex flex-wrap items-center gap-2 text-sm text-ink">
            <strong>{scheduledAssessmentTypes[scheduledContext.type]}</strong>
            <ScheduledAssessmentDate date={scheduledContext.date} />
            <ScheduledAssessmentBadge status={getScheduledAssessmentStatus(scheduledContext.date, getLocalAssessmentDate(), linkedResults.length > 0)} />
          </div>
          {getScheduledAssessmentScope(scheduledContext) ? <p className="text-xs text-ink/70">{getScheduledAssessmentScope(scheduledContext)}</p> : null}
          {scheduledContext.notes ? <p className="whitespace-pre-wrap text-xs text-ink/70">{scheduledContext.notes}</p> : null}
          {linkedResults.length ? <p className="text-xs text-ink/70">Resultados vinculados · {linkedResults.map((result) => `${result.name} (${result.date})`).join(" · ")}</p> : null}
          <div className="flex flex-wrap gap-2">
            {linkedShoulderAssessment ? (
              <button type="button" className="w-fit rounded-md border border-line bg-white px-3 py-1.5 text-sm font-semibold text-moss"
                onClick={() => openRegionalAssessment({ region: "shoulder", assessment: linkedShoulderAssessment })}>Ver valoración de hombro</button>
            ) : null}
            {!linkedShoulderAssessment || !isShoulderOnlySchedule(scheduledContext) ? (
              <button type="button" className="w-fit rounded-md bg-ink px-3 py-1.5 text-sm font-semibold text-white"
                onClick={() => openNewAssessmentForm(scheduledContext)}>Registrar valoración</button>
            ) : null}
          </div>
        </section>
      ) : null}

      <section className="coach-surface min-w-0 rounded-md p-4" id="assessment-recent-results">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">Resultados recientes</h3>
            <p className="mt-1 text-sm text-ink/55">Qué se ha medido y cuándo.</p>
          </div>
          <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/50">{recentAssessmentResults.length}</span>
        </div>
        {recentAssessmentResults.length > 0 ? (
          <div className="mt-3 divide-y divide-line rounded-md border border-line bg-panel/20">
            {recentAssessmentResults.map(({ group, latest }) => (
              <div
                className={`assessment-context-target flex min-w-0 scroll-mt-24 flex-wrap items-center justify-between gap-3 px-3 py-2.5 ${isContextHighlightVisible && focusedAssessmentKeys.has(group.key) ? "assessment-context-highlight border-l-2" : ""}`}
                id={`assessment-result-${group.key}`}
                key={group.key}
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="truncate text-sm font-semibold text-ink">{group.name}</p>
                    {favoriteTests.includes(group.key) ? <span className="rounded border border-moss/25 bg-mint px-1.5 py-0.5 text-[10px] font-semibold text-moss">Referencia</span> : null}
                    <AssessmentReassessmentBadge endDate={reassessmentEndDates[group.key]} startDate={reassessmentDates[group.key]} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink/50">{group.category} · {formatAssessmentAge(latest.date)}</p>
                </div>
                <p className="shrink-0 text-sm font-semibold text-ink/75">
                  {getAssessmentDisplayValue(latest) || "—"}{group.unit ? <span className="ml-1 text-xs text-ink/45">{group.unit}</span> : null}
                </p>
                <button className="shrink-0 text-xs font-semibold text-moss" onClick={() => setSelectedEvolutionKey(group.key)} type="button">Ver detalle</button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-md border border-dashed border-line bg-panel/25 p-3 text-sm text-ink/50">Aún no hay resultados registrados.</p>
        )}
      </section>

      <section className="coach-surface min-w-0 rounded-md p-4">
        <div>
          <h3 className="font-semibold text-ink">Valoración funcional</h3>
          <p className="mt-1 text-sm text-ink/55">Accesos a los protocolos y su historial.</p>
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-2 2xl:grid-cols-3">
          {functionalAssessmentItems.map((item) => (
            <FunctionalAssessmentHistoryCard
              disabled={!client}
              highlighted={isContextHighlightVisible && focusedAssessmentKeys.has(getFunctionalAssessmentGroupKey(item.region))}
              history={item.history}
              key={item.region}
              onNew={item.onNew}
              onOpen={item.onOpen}
              onUpdateReassessmentSchedule={(startDate, endDate) => updateReassessmentSchedule(getFunctionalAssessmentGroupKey(item.region), startDate, endDate)}
              reassessmentDate={reassessmentDates[getFunctionalAssessmentGroupKey(item.region)] ?? ""}
              reassessmentEndDate={reassessmentEndDates[getFunctionalAssessmentGroupKey(item.region)] ?? ""}
              region={item.region}
            />
          ))}
        </div>
      </section>

      <section className="hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-moss">Valoraciones funcionales</p>
            <h3 className="mt-1 font-semibold text-ink">Cadera v1</h3>
            <p className="mt-1 text-sm text-ink/55">Localización, tolerancia, movilidad, fuerza y control funcional sin enfoque diagnóstico.</p>
            <p className="mt-2 text-xs font-semibold text-ink/50">{client?.hipAssessments?.length ?? 0} valoraciones{client?.hipAssessments?.length ? ` · última ${formatDisplayDate(client.hipAssessments[0].date)}` : " · sin registros todavía"}</p>
          </div>
          <button className="w-fit rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink disabled:opacity-45" disabled={!client} onClick={() => { setSelectedHipAssessment(null); setShowHipAssessment(true); }} type="button">{client?.hipAssessments?.length ? "Reevaluar" : "Iniciar valoración"}</button>
        </div>
        {client?.hipAssessments?.length ? <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{client.hipAssessments.map((assessment) => {
          const statuses = getHipDomainStatuses(assessment);
          const tones: Record<HipDomainStatus, string> = { incomplete: "bg-panel text-ink/45", adequate: "bg-mint text-moss", finding: "bg-amber-50 text-amber-800", priority: "bg-orange-50 text-orange-800" };
          const dots: Record<HipDomainStatus, string> = { incomplete: "bg-ink/25", adequate: "bg-moss", finding: "bg-amber-500", priority: "bg-orange-500" };
          const mainStatus = (assessment.safetyFlag ? "priority" : Object.values(statuses).find((status) => status === "priority") ?? Object.values(statuses).find((status) => status === "finding") ?? Object.values(statuses).find((status) => status === "incomplete") ?? "adequate") as HipDomainStatus;
          return <article className="flex items-center justify-between gap-3 rounded-md border border-line bg-white p-3" key={assessment.id}><div className="min-w-0"><p className="text-xs font-semibold uppercase text-moss">Cadera</p><p className="mt-1 text-sm font-semibold text-ink">{formatDisplayDate(assessment.date)}</p><span className={`mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold ${tones[mainStatus]}`}><span className={`size-1.5 rounded-full ${dots[mainStatus]}`} />{hipStatusLabels[mainStatus]}</span></div><div className="flex shrink-0 gap-1.5"><button aria-label={`Ver valoración de cadera del ${formatDisplayDate(assessment.date)}`} className="grid size-8 place-items-center rounded-md border border-line bg-panel text-ink/65 transition hover:text-ink" onClick={() => { setSelectedHipAssessment(assessment); setShowHipAssessment(true); }} title="Ver valoración" type="button"><Search size={15} /></button><button aria-label={`Borrar valoración de cadera del ${formatDisplayDate(assessment.date)}`} className="grid size-8 place-items-center rounded-md border border-coral/35 bg-coral/10 text-coral transition hover:bg-coral/15" onClick={() => deleteHipAssessment(assessment.id)} title="Borrar" type="button"><Trash2 size={15} /></button></div></article>;
        })}</div> : <p className="mt-4 rounded-md border border-dashed border-line bg-panel/25 p-3 text-sm text-ink/50">Sin valoración. Inicia un primer registro para facilitar futuros retests.</p>}
      </section>

      <section className="hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-moss">Valoraciones funcionales</p>
            <h3 className="mt-1 font-semibold text-ink">Rodilla v1</h3>
            <p className="mt-1 text-sm text-ink/55">Valoración breve de tolerancia, movilidad, fuerza, control y performance.</p>
            <p className="mt-2 text-xs font-semibold text-ink/50">{client?.kneeAssessments?.length ?? 0} valoraciones{client?.kneeAssessments?.length ? ` · última ${formatDisplayDate(client.kneeAssessments[0].date)}` : " · sin registros todavía"}</p>
          </div>
          <button className="w-fit rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink disabled:opacity-45" disabled={!client} onClick={() => { setSelectedKneeAssessment(null); setShowKneeAssessment(true); }} type="button">{client?.kneeAssessments?.length ? "Repetir valoración" : "+ Valoración de rodilla"}</button>
        </div>
        {client?.kneeAssessments?.length ? <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{client.kneeAssessments.map((assessment) => {
          const statuses = getKneeDomainStatuses(assessment);
          const tones: Record<KneeDomainStatus, string> = { incomplete: "bg-panel text-ink/45", adequate: "bg-mint text-moss", finding: "bg-amber-50 text-amber-800", priority: "bg-orange-50 text-orange-800" };
          const dots: Record<KneeDomainStatus, string> = { incomplete: "bg-ink/25", adequate: "bg-moss", finding: "bg-amber-500", priority: "bg-orange-500" };
          const mainStatus = (Object.values(statuses).find((status) => status === "priority") ?? Object.values(statuses).find((status) => status === "finding") ?? Object.values(statuses).find((status) => status === "incomplete") ?? "adequate") as KneeDomainStatus;
          return <article className="flex items-center justify-between gap-3 rounded-md border border-line bg-white p-3" key={assessment.id}><div className="min-w-0"><p className="text-xs font-semibold uppercase text-moss">Rodilla</p><p className="mt-1 text-sm font-semibold text-ink">{formatDisplayDate(assessment.date)}</p><span className={`mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold ${tones[mainStatus]}`}><span className={`size-1.5 rounded-full ${dots[mainStatus]}`} />{kneeStatusLabels[mainStatus]}</span></div><div className="flex shrink-0 gap-1.5"><button aria-label={`Ver valoración de rodilla del ${formatDisplayDate(assessment.date)}`} className="grid size-8 place-items-center rounded-md border border-line bg-panel text-ink/65 transition hover:text-ink" onClick={() => { setSelectedKneeAssessment(assessment); setShowKneeAssessment(true); }} title="Ver valoración" type="button"><Search size={15} /></button><button aria-label={`Borrar valoración de rodilla del ${formatDisplayDate(assessment.date)}`} className="grid size-8 place-items-center rounded-md border border-coral/35 bg-coral/10 text-coral transition hover:bg-coral/15" onClick={() => deleteKneeAssessment(assessment.id)} title="Borrar" type="button"><Trash2 size={15} /></button></div></article>;
        })}</div> : <p className="mt-4 rounded-md border border-dashed border-line bg-panel/25 p-3 text-sm text-ink/50">Inicia una valoración para crear un primer registro y facilitar futuros retests.</p>}
      </section>

      <section className="hidden">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase text-moss">Valoraciones funcionales</p>
            <h3 className="mt-1 font-semibold text-ink">Tobillo v1</h3>
            <p className="mt-1 text-sm text-ink/55">Evaluación breve por dominios para ordenar información y facilitar retests.</p>
            <p className="mt-2 text-xs font-semibold text-ink/50">{client?.ankleAssessments?.length ?? 0} valoraciones{client?.ankleAssessments?.length ? ` · última ${formatDisplayDate(client.ankleAssessments[0].date)}` : " · sin registros todavía"}</p>
          </div>
          <button className="w-fit rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink disabled:opacity-45" disabled={!client} onClick={() => { setSelectedAnkleAssessment(null); setShowAnkleAssessment(true); }} type="button">{client?.ankleAssessments?.length ? "Repetir valoración" : "+ Valoración de tobillo"}</button>
        </div>
        {client?.ankleAssessments?.length ? <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">{client.ankleAssessments.map((assessment) => {
          const ankleStatuses = getAnkleDomainStatuses(assessment);
          const ankleTone: Record<AnkleDomainStatus, string> = { incomplete: "bg-panel text-ink/45", adequate: "bg-mint text-moss", finding: "bg-amber-50 text-amber-800", priority: "bg-orange-50 text-orange-800" };
          const ankleDots: Record<AnkleDomainStatus, string> = { incomplete: "bg-ink/25", adequate: "bg-moss", finding: "bg-amber-500", priority: "bg-orange-500" };
          const mainStatus = (Object.values(ankleStatuses).find((status) => status === "priority") ?? Object.values(ankleStatuses).find((status) => status === "finding") ?? Object.values(ankleStatuses).find((status) => status === "incomplete") ?? "adequate") as AnkleDomainStatus;
          return <article className="flex items-center justify-between gap-3 rounded-md border border-line bg-white p-3" key={assessment.id}><div className="min-w-0"><p className="text-xs font-semibold uppercase text-moss">Tobillo</p><p className="mt-1 text-sm font-semibold text-ink">{formatDisplayDate(assessment.date)}</p><span className={`mt-2 inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold ${ankleTone[mainStatus]}`}><span className={`size-1.5 rounded-full ${ankleDots[mainStatus]}`} />{ankleStatusLabels[mainStatus]}</span></div><div className="flex shrink-0 gap-1.5"><button aria-label={`Ver valoración de tobillo del ${formatDisplayDate(assessment.date)}`} className="grid size-8 place-items-center rounded-md border border-line bg-panel text-ink/65 transition hover:text-ink" onClick={() => { setSelectedAnkleAssessment(assessment); setShowAnkleAssessment(true); }} title="Ver valoración" type="button"><Search size={15} /></button><button aria-label={`Borrar valoración de tobillo del ${formatDisplayDate(assessment.date)}`} className="grid size-8 place-items-center rounded-md border border-coral/35 bg-coral/10 text-coral transition hover:bg-coral/15" onClick={() => deleteAnkleAssessment(assessment.id)} title="Borrar" type="button"><Trash2 size={15} /></button></div></article>;
        })}</div> : <p className="mt-4 rounded-md border border-dashed border-line bg-panel/25 p-3 text-sm text-ink/50">Inicia una valoración para crear un primer registro y facilitar futuros retests.</p>}
      </section>

      <section className="hidden">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h3 className="font-semibold text-ink">Valoraciones principales</h3>
            <p className="mt-1 text-sm text-ink/55">Marca las pruebas clave que quieres tener presentes al planificar.</p>
          </div>
          <span className="w-fit rounded-md border border-line bg-panel/60 px-3 py-1 text-xs font-semibold text-ink/60">{favoriteGroups.length}</span>
        </div>
        {favoriteGroups.length > 0 ? (
          <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
            {favoriteGroups.map((group) => {
              const latestEntry = group.entries[group.entries.length - 1];
              return (
                <article className="rounded-md border border-line bg-panel/35 p-3" key={group.key}>
                  <p className="text-xs font-semibold uppercase text-moss">{group.category}</p>
                  <p className="mt-1 font-semibold text-ink">{group.name}</p>
                  <p className="mt-1 text-sm font-semibold text-ink/70">{latestEntry.result}</p>
                  <p className="mt-2 text-xs font-semibold text-ink/50">{getAssessmentStatusLabel(group)}</p>
                </article>
              );
            })}
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-dashed border-line bg-panel/35 p-4 text-sm font-semibold text-ink/55">
            Marca valoraciones principales para seguirlas en la planificación.
          </p>
        )}
      </section>

      <section className="coach-surface rounded-md p-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">Análisis disponibles</h3>
            <p className="mt-1 text-sm text-ink/55">Análisis derivados de tests compatibles, sin reconstruir datos ausentes.</p>
          </div>
          <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/50">Lectura orientativa</span>
        </div>
        <div className="mt-4 grid gap-2 md:grid-cols-2 xl:grid-cols-3">
          {assessmentAnalysisRequirements.map((analysis) => analysis.id === "dsi" ? (
            <DsiAnalysisCard assessments={assessments} key={analysis.id} />
          ) : analysis.id === "load-velocity" ? (
            <LoadVelocityAnalysisCard assessments={assessments} key={analysis.id} />
          ) : (
            <article className="rounded-md border border-line bg-panel/30 p-3" key={analysis.id}>
              <div className="flex items-center justify-between gap-2">
                <h4 className="text-sm font-semibold text-ink">{analysis.label}</h4>
                <span className="rounded-md border border-line bg-white px-2 py-1 text-[11px] font-semibold text-ink/55">Faltan datos</span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-ink/50">{analysis.requirement}</p>
            </article>
          ))}
        </div>
      </section>

      <section
        className={`assessment-context-target coach-surface scroll-mt-24 rounded-md p-4 ${isContextHighlightVisible && (focusedHistoryKey || hasMissingFocusedAssessment) ? "assessment-context-highlight" : ""}`}
        id="assessment-history-section"
      >
        <div className="flex items-center justify-between gap-3">
          <div>
            <h3 className="font-semibold text-ink">Historial</h3>
            <p className="mt-1 text-sm text-ink/55">Busca cualquier test para consultar sus registros.</p>
            {focusRequest && focusRequest.groupKeys.length > 1 ? <p className="mt-1 text-xs font-semibold text-blue-700">{focusRequest.groupKeys.length} tests requieren revisión.</p> : null}
          </div>
          <span className="text-xs font-semibold text-ink/40">{assessmentGroups.length} disponibles</span>
        </div>
        {assessmentGroups.length > 0 ? (
          <div className="relative mt-3">
            <div className="flex gap-2">
              <input
                aria-label="Buscar test en el historial"
                className="h-10 min-w-0 flex-1 rounded-md border border-line bg-white px-3 text-sm text-ink outline-none placeholder:text-ink/35 focus:border-moss"
                onChange={(event) => {
                  setAssessmentHistoryQuery(event.target.value);
                  setSelectedHistoryKey(null);
                }}
                placeholder="Buscar test por nombre o categoría..."
                type="search"
                value={assessmentHistoryQuery}
              />
              {assessmentHistoryQuery || selectedHistoryKey ? (
                <button
                  className="h-10 shrink-0 rounded-md border border-line bg-white px-3 text-xs font-semibold text-ink/55 transition hover:bg-panel hover:text-ink"
                  onClick={() => {
                    setAssessmentHistoryQuery("");
                    setSelectedHistoryKey(null);
                  }}
                  type="button"
                >
                  Limpiar
                </button>
              ) : null}
            </div>

            {assessmentHistoryMatches.length > 0 ? (
              <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-56 overflow-y-auto rounded-md border border-line bg-white p-1 shadow-lg">
                {assessmentHistoryMatches.map((group) => (
                  <button
                    className="flex w-full min-w-0 items-center justify-between gap-3 rounded px-2.5 py-2 text-left transition hover:bg-panel"
                    key={group.key}
                    onClick={() => {
                      setAssessmentHistoryQuery(group.name);
                      setSelectedHistoryKey(group.key);
                    }}
                    type="button"
                  >
                    <span className="min-w-0 flex-1">
                      <span className="flex min-w-0 items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink/70">{group.name}</span>
                        <AssessmentReassessmentBadge endDate={reassessmentEndDates[group.key]} startDate={reassessmentDates[group.key]} />
                      </span>
                      <span className="block truncate text-[11px] font-medium text-ink/40">{group.category}</span>
                    </span>
                    <span className="shrink-0 text-[11px] font-medium text-ink/40">{group.entries.length} registros</span>
                  </button>
                ))}
              </div>
            ) : normalizedAssessmentHistoryQuery && !selectedHistoryGroup ? (
              <p className="mt-2 px-1 text-xs font-medium text-ink/45">No hay tests que coincidan con la búsqueda.</p>
            ) : null}

            {selectedHistoryGroup ? (
              <div className={`assessment-context-target mt-2 flex min-w-0 flex-wrap items-center justify-between gap-3 rounded-md border px-3 py-2.5 ${isContextHighlightVisible && focusedAssessmentKeys.has(selectedHistoryGroup.key) ? "assessment-context-highlight" : "border-line bg-panel/25"}`}>
                <div className="min-w-0">
                  <div className="flex min-w-0 items-center gap-2">
                    <p className="truncate text-sm font-semibold text-ink">{selectedHistoryGroup.name}</p>
                    <AssessmentReassessmentBadge endDate={reassessmentEndDates[selectedHistoryGroup.key]} startDate={reassessmentDates[selectedHistoryGroup.key]} />
                  </div>
                  <p className="mt-0.5 text-xs text-ink/45">{selectedHistoryGroup.category} · {selectedHistoryGroup.entries.length} registros</p>
                </div>
                <button className="shrink-0 text-xs font-semibold text-moss" onClick={() => setSelectedEvolutionKey(selectedHistoryGroup.key)} type="button">Ver detalle</button>
              </div>
            ) : null}
          </div>
        ) : (
          <p className="mt-3 rounded-md border border-dashed border-line bg-panel/25 p-3 text-sm text-ink/50">Aún no hay tests en el historial.</p>
        )}
      </section>

      {assessments.length === 0 ? (
        <div className="rounded-md border border-dashed border-line bg-panel/35 p-5 text-center text-sm text-ink/55">
          No hay valoraciones registradas todavía.
        </div>
      ) : null}

      {showNewAssessmentForm ? (
        <div aria-labelledby="assessment-modal-title" aria-modal="true" className="assessment-modal-overlay" onClick={resetAssessmentForm} role="dialog">
          <form className="assessment-modal-panel" onClick={(event) => event.stopPropagation()} onSubmit={(event) => event.preventDefault()}>
            <header className="assessment-modal-header flex items-start justify-between gap-4 px-5 py-4">
              <div>
                <h3 className="text-xl font-semibold text-ink" id="assessment-modal-title">{isEditingAssessment ? "Editar valoración" : "Añadir valoración"}</h3>
                {recordingSchedule ? (
                  <p className="mt-1 text-sm text-ink/65">Vinculada a la programación del <ScheduledAssessmentDate date={recordingSchedule.date} /></p>
                ) : <p className="mt-1 text-sm text-ink/55">Registra una valoración objetiva sin modificar cálculos de carga.</p>}
              </div>
              <button aria-label="Cerrar" className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-white text-ink/60 transition hover:bg-panel hover:text-ink" onClick={resetAssessmentForm} type="button">
                <X size={18} />
              </button>
            </header>

            <div className="assessment-modal-body px-5 py-5">
              {assessmentFlowStep === "category" && recordingTests.length > 0 ? (
                <div>
                  <h4 className="font-semibold text-ink">Pruebas programadas</h4>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {recordingTests.map((test) => (
                      <button key={test.id} className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink"
                        onClick={() => {
                          const category = assessmentCatalog.find((item) => item.subcategories.some((sub) => sub.tests.some(({ id }) => id === test.id)));
                          selectCatalogTest(test, category?.id ?? null);
                        }} type="button">{test.label}</button>
                    ))}
                  </div>
                </div>
              ) : null}
              {assessmentFlowStep === "category" && !recordingTests.length ? (
                <div>
                  <h4 className="font-semibold text-ink">¿Qué quieres valorar?</h4>
                  <p className="mt-1 text-sm text-ink/55">Selecciona una categoría para ver los tests disponibles.</p>
                  <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {assessmentCatalog.map((category) => (
                      <button
                        className="rounded-md border border-line bg-white px-3 py-3 text-left text-sm font-semibold text-ink transition hover:border-moss/50 hover:bg-panel"
                        key={category.id}
                        onClick={() => {
                          setAssessmentFlowCategory(category.id);
                          setAssessmentFlowStep("tests");
                        }}
                        type="button"
                      >
                        {category.label}
                      </button>
                    ))}
                  </div>
                  <button className="mt-3 rounded-md border border-dashed border-line px-3 py-2 text-sm font-semibold text-ink/65" onClick={() => openManualAssessment()} type="button">
                    Otro / Registro manual
                  </button>
                </div>
              ) : null}

              {assessmentFlowStep === "tests" ? (() => {
                const category = getAssessmentCatalogCategory(assessmentFlowCategory);
                if (!category) return null;
                return (
                  <div>
                    <button className="text-sm font-semibold text-moss" onClick={() => setAssessmentFlowStep("category")} type="button">← Volver a categorías</button>
                    <h4 className="mt-3 text-lg font-semibold text-ink">{category.label}</h4>
                    <div className="mt-4 grid gap-3 sm:grid-cols-2">
                      {category.subcategories.map((subcategory) => (
                        <section className="rounded-md border border-line bg-panel/30 p-3" key={subcategory.id}>
                          <h5 className="text-sm font-semibold text-ink">{subcategory.label}</h5>
                          {subcategory.tests.length > 0 ? (
                            <div className="mt-2 flex flex-wrap gap-2">
                              {subcategory.tests.map((test) => (
                                <button className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70 transition hover:border-moss/50 hover:text-ink" key={test.id} onClick={() => selectCatalogTest(test)} type="button">
                                  {test.label}
                                </button>
                              ))}
                            </div>
                          ) : (
                            <p className="mt-2 text-xs text-ink/45">Sin tests activos todavía.</p>
                          )}
                        </section>
                      ))}
                    </div>
                    {category.id !== "functionality" ? (
                      <button className="mt-3 rounded-md border border-dashed border-line px-3 py-2 text-sm font-semibold text-ink/65" onClick={() => openManualAssessment(category.label)} type="button">
                        Registro manual en {category.label}
                      </button>
                    ) : null}
                  </div>
                );
              })() : null}

              {assessmentFlowStep === "manual" ? (
                <div>
                  {!isEditingAssessment ? <button className="mb-3 text-sm font-semibold text-moss" onClick={() => setAssessmentFlowStep(recordingTests.length || !assessmentFlowCategory ? "category" : "tests")} type="button">← Volver</button> : null}
                  <div className="mb-4 rounded-md border border-line bg-panel/35 px-3 py-2 text-sm text-ink/60">
                    <span className="font-semibold text-ink">Registro manual</span> · {assessmentDraft.category}
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                      Nombre del test / valoración
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("name", event.target.value)} value={assessmentDraft.name} />
                    </label>
                    <label className="text-sm font-semibold text-ink/70">
                      Fecha
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("date", event.target.value)} type="date" value={assessmentDraft.date} />
                    </label>
                    <label className="text-sm font-semibold text-ink/70">
                      Valor
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("result", event.target.value)} value={assessmentDraft.result} />
                    </label>
                    <label className="text-sm font-semibold text-ink/70">
                      Unidad
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("unit", event.target.value)} placeholder="kg, cm, segundos, puntos, %, m, W" value={assessmentDraft.unit} />
                    </label>
                    <label className="text-sm font-semibold text-ink/70">
                      Dirección de mejora
                      <select className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("improvementDirection", event.target.value as AssessmentImprovementDirection)} value={assessmentDraft.improvementDirection}>
                        {Object.entries(assessmentImprovementDirectionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                    <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                      Notas
                      <textarea className="mt-1 min-h-28 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("notes", event.target.value)} value={assessmentDraft.notes} />
                    </label>
                  </div>
                </div>
              ) : null}

              {assessmentFlowStep === "structured" && selectedCatalogTest?.metrics ? (
                <div>
                  {!isEditingAssessment ? (
                    <button className="mb-3 text-sm font-semibold text-moss" onClick={() => setAssessmentFlowStep(recordingTests.length ? "category" : "tests")} type="button">
                      ← Volver
                    </button>
                  ) : null}
                  <div className="mb-4 rounded-md border border-line bg-panel/35 px-3 py-2">
                    <p className="text-sm font-semibold text-ink">{selectedCatalogTest.label}</p>
                    <p className="mt-1 text-xs text-ink/50">Introduce los valores medidos. Las unidades están definidas por el protocolo.</p>
                  </div>
                  <div className="grid gap-3 md:grid-cols-2">
                    <label className="text-sm font-semibold text-ink/70">
                      Fecha
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("date", event.target.value)} type="date" value={assessmentDraft.date} />
                    </label>
                    <label className="text-sm font-semibold text-ink/70">
                      Dirección de mejora
                      <select className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("improvementDirection", event.target.value as AssessmentImprovementDirection)} value={assessmentDraft.improvementDirection}>
                        {Object.entries(assessmentImprovementDirectionLabels).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
                      </select>
                    </label>
                    <div className="grid gap-3 md:col-span-2 md:grid-cols-2">
                      {selectedCatalogTest.metrics.map((metric) => {
                        const normalized = getNormalizedAssessmentMetric(metric, structuredMetricValues[metric.id] ?? "");
                        return (
                          <label className="text-sm font-semibold text-ink/70" key={metric.id}>
                            <span className="flex items-center justify-between gap-2">
                              <span>{metric.label}</span>
                              <span className="text-xs font-medium text-ink/40">{metric.required ? "Requerida" : "Opcional"}</span>
                            </span>
                            <span className="mt-1 flex h-11 overflow-hidden rounded-md border border-line bg-white focus-within:border-moss">
                              <input
                                aria-label={`${metric.label} en ${metric.unit}`}
                                className="min-w-0 flex-1 bg-transparent px-3 text-sm text-ink outline-none"
                                inputMode="decimal"
                                min="0"
                                onChange={(event) => setStructuredMetricValues((currentValues) => ({ ...currentValues, [metric.id]: event.target.value }))}
                                required={metric.required}
                                step="any"
                                type="number"
                                value={structuredMetricValues[metric.id] ?? ""}
                              />
                              <span className="grid min-w-14 place-items-center border-l border-line bg-panel/55 px-3 text-xs font-semibold text-ink/60">{metric.unit}</span>
                            </span>
                            {normalized ? <span className="mt-1 block text-xs font-medium text-ink/45">≈ {normalized.value} {normalized.unit}</span> : null}
                          </label>
                        );
                      })}
                    </div>
                    {selectedCatalogTest.summary?.mode === "bilateral" ? (() => {
                      const currentMetrics = selectedCatalogTest.metrics
                        .filter((metric) => isValidStructuredMetricValue(structuredMetricValues[metric.id]))
                        .map((metric) => ({ id: metric.id, label: metric.label, unit: metric.unit, value: structuredMetricValues[metric.id] }));
                      const bilateral = getBilateralAssessmentResult(
                        selectedCatalogTest.metrics,
                        currentMetrics,
                        selectedCatalogTest.summary.metricIds
                      );
                      return bilateral ? (
                        <div className="rounded-md border border-line bg-panel/35 px-3 py-2 text-sm text-ink/60 md:col-span-2">
                          <span className="font-semibold text-ink">Asimetría: {bilateral.asymmetryPercent}%</span>
                          <span className="mx-2 text-ink/25">·</span>
                          Lado menor: {bilateral.lowerSide}
                        </div>
                      ) : null;
                    })() : null}
                    <label className="text-sm font-semibold text-ink/70 md:col-span-2">
                      Notas
                      <textarea className="mt-1 min-h-28 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("notes", event.target.value)} value={assessmentDraft.notes} />
                    </label>
                  </div>
                </div>
              ) : null}

              {assessmentFlowStep === "loadVelocity" ? (
                <div>
                  {!isEditingAssessment ? <button className="mb-3 text-sm font-semibold text-moss" onClick={() => setAssessmentFlowStep(recordingTests.length ? "category" : "tests")} type="button">← Volver</button> : null}
                  <div className="mb-4 rounded-md border border-line bg-panel/35 px-3 py-2">
                    <p className="text-sm font-semibold text-ink">Perfil carga–velocidad</p>
                    <p className="mt-1 text-xs text-ink/50">Registra todas las repeticiones. La gráfica utiliza la mejor MPV válida de cada carga.</p>
                  </div>
                  <div className="grid gap-3 sm:grid-cols-2">
                    <label className="text-sm font-semibold text-ink/70">
                      Ejercicio
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => setLoadVelocityProfile((profile) => ({ ...profile, exercise: event.target.value }))} placeholder="Ej. Sentadilla" value={loadVelocityProfile.exercise} />
                    </label>
                    <label className="text-sm font-semibold text-ink/70">
                      Fecha
                      <input className="mt-1 h-11 w-full rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("date", event.target.value)} type="date" value={assessmentDraft.date} />
                    </label>
                  </div>

                  <div className="mt-4 grid gap-3">
                    {loadVelocityProfile.loads.map((load, loadIndex) => {
                      const validMpvValues = load.repetitions
                        .filter((repetition) => !repetition.excluded && isValidStructuredMetricValue(repetition.mpv))
                        .map((repetition) => Number(repetition.mpv));
                      const bestMpv = validMpvValues.length > 0 ? Math.max(...validMpvValues) : null;
                      return (
                        <section className="rounded-md border border-line bg-panel/30 p-3" key={load.id}>
                          <div className="flex flex-wrap items-end justify-between gap-3">
                            <label className="min-w-40 flex-1 text-sm font-semibold text-ink/70">
                              Carga {loadIndex + 1}
                              <span className="mt-1 flex h-10 overflow-hidden rounded-md border border-line bg-white focus-within:border-moss">
                                <input aria-label={`Carga ${loadIndex + 1} en kg`} className="min-w-0 flex-1 bg-transparent px-3 text-sm text-ink outline-none" inputMode="decimal" min="0" onChange={(event) => updateLoadVelocityLoad(load.id, event.target.value)} step="any" type="number" value={load.loadKg} />
                                <span className="grid min-w-14 place-items-center border-l border-line bg-panel/55 px-3 text-xs font-semibold text-ink/60">kg</span>
                              </span>
                            </label>
                            {loadVelocityProfile.loads.length > 1 ? (
                              <button aria-label={`Eliminar carga ${loadIndex + 1}`} className="grid size-9 place-items-center rounded-md border border-line bg-white text-ink/50 transition hover:text-coral" onClick={() => setLoadVelocityProfile((profile) => ({ ...profile, loads: profile.loads.filter((candidate) => candidate.id !== load.id) }))} title="Eliminar carga" type="button"><Trash2 size={15} /></button>
                            ) : null}
                          </div>

                          <div className="mt-3 grid gap-2">
                            {load.repetitions.map((repetition, repetitionIndex) => {
                              const isBest = !repetition.excluded && bestMpv !== null && Number(repetition.mpv) === bestMpv;
                              return (
                                <div className={`grid gap-2 rounded-md border p-2 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:items-center ${repetition.excluded ? "border-line bg-panel/60 opacity-70" : isBest ? "border-blue-200 bg-blue-50/70" : "border-line bg-white"}`} key={repetition.id}>
                                  <label className="text-xs font-semibold text-ink/60">
                                    Rep {repetitionIndex + 1}{isBest ? " · Mejor válida" : ""}
                                    <span className="mt-1 flex h-9 overflow-hidden rounded-md border border-line bg-white focus-within:border-moss">
                                      <input aria-label={`Carga ${loadIndex + 1}, repetición ${repetitionIndex + 1} MPV`} className="min-w-0 flex-1 bg-transparent px-2 text-sm text-ink outline-none" inputMode="decimal" min="0" onChange={(event) => updateLoadVelocityRepetition(load.id, repetition.id, { mpv: event.target.value })} step="any" type="number" value={repetition.mpv} />
                                      <span className="grid min-w-14 place-items-center border-l border-line bg-panel/55 px-2 text-[11px] font-semibold text-ink/60">m/s</span>
                                    </span>
                                  </label>
                                  <label className="flex min-h-9 items-center gap-2 text-xs font-semibold text-ink/55">
                                    <input checked={repetition.excluded} onChange={(event) => updateLoadVelocityRepetition(load.id, repetition.id, { excluded: event.target.checked })} type="checkbox" />
                                    Excluir
                                  </label>
                                  {load.repetitions.length > 1 ? (
                                    <button aria-label={`Eliminar repetición ${repetitionIndex + 1} de carga ${loadIndex + 1}`} className="grid size-9 place-items-center rounded-md border border-line bg-white text-ink/45 transition hover:text-coral" onClick={() => removeLoadVelocityRepetition(load.id, repetition.id)} title="Eliminar repetición" type="button"><Trash2 size={14} /></button>
                                  ) : null}
                                </div>
                              );
                            })}
                          </div>
                          <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                            <button className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-ink/65" onClick={() => addLoadVelocityRepetition(load.id)} type="button">+ Añadir repetición</button>
                            <span className="text-xs font-semibold text-ink/50">{bestMpv === null ? "Sin repetición válida" : `Punto: ${load.loadKg || "—"} kg · ${bestMpv} m/s`}</span>
                          </div>
                        </section>
                      );
                    })}
                  </div>

                  <button className="mt-3 rounded-md border border-dashed border-line px-3 py-2 text-sm font-semibold text-ink/65" onClick={() => setLoadVelocityProfile((profile) => ({ ...profile, loads: [...profile.loads, createLoadVelocityPoint()] }))} type="button">+ Añadir carga</button>

                  <div className="mt-4">
                    <LoadVelocityProfileChart profile={loadVelocityProfile} />
                    {getLoadVelocityProfilePoints(loadVelocityProfile).length < 2 ? <p className="mt-2 text-xs font-medium text-ink/50">Perfil incompleto · añade al menos dos cargas con una repetición válida para visualizar una relación multipunto.</p> : null}
                  </div>

                  <label className="mt-4 block text-sm font-semibold text-ink/70">
                    Notas
                    <textarea className="mt-1 min-h-24 w-full rounded-md border border-line bg-white px-3 py-2 text-sm text-ink outline-none focus:border-moss" onChange={(event) => updateAssessmentDraft("notes", event.target.value)} value={assessmentDraft.notes} />
                  </label>
                </div>
              ) : null}
            </div>

            <footer className="assessment-modal-footer flex flex-wrap justify-end gap-2 px-5 py-4">
              <button className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70" onClick={resetAssessmentForm} type="button">Cancelar</button>
              {assessmentFlowStep === "manual" ? (
                <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white disabled:opacity-45" disabled={requiresMeasuredResult && (!assessmentDraft.result.trim() || /^sin resultado$/i.test(assessmentDraft.result.trim()))} onClick={handleSaveAssessment} type="button">
                  {isEditingAssessment ? "Guardar cambios" : "Guardar valoración"}
                </button>
              ) : null}
              {assessmentFlowStep === "structured" ? (
                <button
                  className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45"
                  disabled={(requiresMeasuredResult && !Object.values(structuredMetricValues).some((value) => value.trim())) || selectedCatalogTest?.metrics?.some((metric) => {
                    const value = structuredMetricValues[metric.id];
                    return metric.required ? !isValidStructuredMetricValue(value) : Boolean(value?.trim()) && !isValidStructuredMetricValue(value);
                  })}
                  onClick={handleSaveStructuredAssessment}
                  type="button"
                >
                  {isEditingAssessment ? "Guardar cambios" : "Guardar valoración"}
                </button>
              ) : null}
              {assessmentFlowStep === "loadVelocity" ? (
                <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45" disabled={!isLoadVelocityProfileValid} onClick={handleSaveLoadVelocityProfile} type="button">
                  {isEditingAssessment ? "Guardar cambios" : "Guardar perfil"}
                </button>
              ) : null}
            </footer>
          </form>
        </div>
      ) : null}

      {showAnkleAssessment && client && onUpdateClient ? (
        <CoachAnkleAssessment
          assessment={selectedAnkleAssessment ?? undefined}
          clientName={client.name}
          history={client.ankleAssessments ?? []}
          onClose={() => { setShowAnkleAssessment(false); setSelectedAnkleAssessment(null); setRecordingScheduledId(null); }}
          onSave={(assessment) => onUpdateClient({
            ...client,
            ankleAssessments: [linkScheduledAssessmentResult(assessment, recordingScheduledId, plannedAssessments ?? [], true), ...(client.ankleAssessments ?? [])]
          })}
          requireRecordedResult={Boolean(recordingSchedule)}
          readOnly={Boolean(selectedAnkleAssessment)}
        />
      ) : null}

      {showKneeAssessment && client && onUpdateClient ? (
        <CoachKneeAssessment
          assessment={selectedKneeAssessment ?? undefined}
          clientName={client.name}
          history={client.kneeAssessments ?? []}
          onClose={() => { setShowKneeAssessment(false); setSelectedKneeAssessment(null); setRecordingScheduledId(null); }}
          onSave={(assessment) => onUpdateClient({
            ...client,
            kneeAssessments: [linkScheduledAssessmentResult(assessment, recordingScheduledId, plannedAssessments ?? [], true), ...(client.kneeAssessments ?? [])]
          })}
          requireRecordedResult={Boolean(recordingSchedule)}
          readOnly={Boolean(selectedKneeAssessment)}
        />
      ) : null}

      {showHipAssessment && client && onUpdateClient ? (
        <CoachHipAssessment
          assessment={selectedHipAssessment ?? undefined}
          clientName={client.name}
          history={client.hipAssessments ?? []}
          onClose={() => { setShowHipAssessment(false); setSelectedHipAssessment(null); setRecordingScheduledId(null); }}
          onSave={(assessment) => onUpdateClient({
            ...client,
            hipAssessments: [linkScheduledAssessmentResult(assessment, recordingScheduledId, plannedAssessments ?? [], true), ...(client.hipAssessments ?? [])]
          })}
          requireRecordedResult={Boolean(recordingSchedule)}
          readOnly={Boolean(selectedHipAssessment)}
          kneeAssessments={client.kneeAssessments ?? []}
          key={`${client.id}:${selectedHipAssessment?.id ?? "new"}`}
          evolution={selectedHipAssessment ? <FunctionalAssessmentEvolution history={hipHistory} /> : null}
        />
      ) : null}

      {regionalEditor?.region === "lumbar" && client && onUpdateClient ? (
        <CoachLumbarAssessment
          assessment={regionalEditor.assessment}
          clientName={client.name}
          createId={createPlanningLocalId}
          evolution={regionalEditor.assessment ? <FunctionalAssessmentEvolution history={lumbarHistory} /> : null}
          key={`${client.id}:${regionalEditor.assessment?.id ?? "new"}`}
          onClose={closeRegionalAssessment}
          onSave={(assessment) => {
            const records = client.lumbarAssessments ?? [];
            if (regionalEditor.assessment) {
              if (assessment.id !== regionalEditor.assessment.id) return;
              onUpdateClient({
                ...client,
                lumbarAssessments: records.map((record) => record.id === assessment.id
                  ? updateLumbarPainLocations(record, assessment.painLocations ?? [])
                  : record)
              });
            } else {
              if (!canSaveLumbarAssessment(assessment)) return;
              const linked = linkScheduledAssessmentResult(assessment, recordingScheduledId, plannedAssessments ?? [], hasLumbarAssessmentResult(assessment));
              onUpdateClient({ ...client, lumbarAssessments: [linked, ...records] });
            }
            closeRegionalAssessment();
          }}
          scheduled={Boolean(recordingSchedule)}
        />
      ) : null}

      {regionalEditor?.region === "shoulder" && client && onUpdateClient ? (
        <CoachShoulderAssessment
          assessment={regionalEditor.assessment}
          clientName={client.name}
          createId={createPlanningLocalId}
          evolution={regionalEditor.assessment ? <FunctionalAssessmentEvolution history={shoulderHistory} /> : null}
          key={`${client.id}:${regionalEditor.assessment?.id ?? "new"}`}
          onClose={closeRegionalAssessment}
          onSave={(assessment) => {
            const saved = saveShoulderAssessment(client.shoulderAssessments ?? [], assessment, recordingScheduledId, plannedAssessments ?? []);
            if (!saved) return;
            onUpdateClient({ ...client, shoulderAssessments: saved });
            closeRegionalAssessment();
          }}
          scheduled={Boolean(recordingSchedule)}
        />
      ) : null}

      {selectedEvolutionGroup ? (
        <AssessmentEvolutionModal
          group={selectedEvolutionGroup}
          isFavorite={favoriteTests.includes(selectedEvolutionGroup.key)}
          onClose={() => setSelectedEvolutionKey(null)}
          onDeleteEntry={handleDeleteAssessment}
          onEditEntry={handleEditAssessment}
          onNewMeasurement={() => openNewMeasurement(selectedEvolutionGroup)}
          onToggleFavorite={() => toggleFavoriteAssessment(selectedEvolutionGroup.key)}
          onUpdateReassessmentSchedule={(startDate, endDate) => updateReassessmentSchedule(selectedEvolutionGroup.key, startDate, endDate)}
          reassessmentDate={reassessmentDates[selectedEvolutionGroup.key] ?? ""}
          reassessmentEndDate={reassessmentEndDates[selectedEvolutionGroup.key] ?? ""}
        />
      ) : null}
    </div>
  );
}

function AssessmentEvolutionChart({ compact = false, entries, unit }: {
  compact?: boolean;
  entries: readonly { date: string; parsedValue: number | null }[];
  unit: string;
}) {
  const chartEntries = entries.slice(compact ? -4 : -6);
  if (chartEntries.length === 0) {
    return <p className="rounded-md border border-dashed border-line bg-panel/30 p-5 text-center text-sm text-ink/50">No hay registros válidos y comparables para representar.</p>;
  }

  const width = compact ? 450 : 720;
  const height = compact ? 160 : 300;
  const padding = compact
    ? { bottom: 32, left: 65, right: 45, top: 26 }
    : { bottom: 48, left: 58, right: 24, top: 28 };
  const values = chartEntries.map((entry) => entry.parsedValue as number);
  const minValue = Math.min(...values);
  const maxValue = Math.max(...values);
  const valueRange = maxValue - minValue;
  const paddedMin = valueRange === 0 ? minValue - Math.max(Math.abs(minValue) * 0.08, 1) : minValue - valueRange * 0.12;
  const paddedMax = valueRange === 0 ? maxValue + Math.max(Math.abs(maxValue) * 0.08, 1) : maxValue + valueRange * 0.12;
  const plotWidth = width - padding.left - padding.right;
  const plotHeight = height - padding.top - padding.bottom;
  const getX = (index: number) => padding.left + (chartEntries.length === 1 ? plotWidth / 2 : (index / (chartEntries.length - 1)) * plotWidth);
  const getY = (value: number) => padding.top + (1 - (value - paddedMin) / Math.max(1, paddedMax - paddedMin)) * plotHeight;
  const points = chartEntries.map((entry, index) => `${getX(index)},${getY(entry.parsedValue as number)}`).join(" ");

  return (
    <div className="max-w-full overscroll-x-contain overflow-x-auto rounded-md border border-line bg-panel/40 p-2 sm:p-3">
      <svg aria-label={`Evolución de las últimas ${chartEntries.length} valoraciones`} className={compact ? "mx-auto h-auto w-full max-w-[32rem]" : "h-auto min-w-[34rem] w-full"} role="img" viewBox={`0 0 ${width} ${height}`}>
        {[0, 0.5, 1].map((position) => {
          const y = padding.top + position * plotHeight;
          const value = paddedMax - position * (paddedMax - paddedMin);
          return (
            <g key={position}>
              <line className="text-ink/10" stroke="currentColor" strokeWidth="1" x1={padding.left} x2={width - padding.right} y1={y} y2={y} />
              <text className={`fill-ink/45 font-semibold ${compact ? "text-sm" : "text-[11px]"}`} textAnchor="end" x={padding.left - 10} y={y + 4}>{Number(value.toFixed(2))}</text>
            </g>
          );
        })}
        {chartEntries.length > 1 ? <polyline className="fill-none stroke-moss" points={points} strokeLinecap="round" strokeLinejoin="round" strokeWidth="3" /> : null}
        {chartEntries.map((entry, index) => {
          const value = entry.parsedValue as number;
          const label = `${formatDisplayDate(entry.date)}: ${value}${unit ? ` ${unit}` : ""}`;
          return (
            <g aria-label={label} key={`${index}-${entry.date}`} role="img" tabIndex={0}>
              <title>{label}</title>
              <circle className="fill-moss stroke-white" cx={getX(index)} cy={getY(value)} r="6" strokeWidth="3" />
              <text className={`fill-ink/65 font-semibold ${compact ? "text-sm" : "text-[11px]"}`} textAnchor="middle" x={getX(index)} y={getY(value) - 13}>{value}</text>
              <text className={`fill-ink/45 font-semibold ${compact ? "text-sm" : "text-[10px]"}`} textAnchor="middle" x={getX(index)} y={height - 18}>{formatDisplayDate(entry.date)}</text>
            </g>
          );
        })}
        <text className="fill-ink/40 text-[10px] font-semibold" textAnchor="middle" transform={`rotate(-90 13 ${height / 2})`} x="13" y={height / 2}>{unit || "Resultado"}</text>
      </svg>
    </div>
  );
}

function AssessmentEvolutionModal({
  group,
  isFavorite,
  onClose,
  onDeleteEntry,
  onEditEntry,
  onNewMeasurement,
  onToggleFavorite,
  onUpdateReassessmentSchedule,
  reassessmentDate,
  reassessmentEndDate
}: {
  group: AssessmentGroup;
  isFavorite: boolean;
  onClose: () => void;
  onDeleteEntry: (index: number) => void;
  onEditEntry: (assessment: AssessmentEntry, index: number) => void;
  onNewMeasurement: () => void;
  onToggleFavorite: () => void;
  onUpdateReassessmentSchedule: (startDate: string, endDate: string) => void;
  reassessmentDate: string;
  reassessmentEndDate: string;
}) {
  const [reassessmentStartDraft, setReassessmentStartDraft] = useState(reassessmentDate);
  const [reassessmentEndDraft, setReassessmentEndDraft] = useState(reassessmentEndDate);
  useEffect(() => {
    setReassessmentStartDraft(reassessmentDate);
    setReassessmentEndDraft(reassessmentEndDate);
  }, [reassessmentDate, reassessmentEndDate]);
  const latestEntry = group.entries[group.entries.length - 1];
  const isBilateral = getAssessmentCatalogTest(latestEntry.protocolId)?.summary?.mode === "bilateral";
  const isLoadVelocity = Boolean(latestEntry.loadVelocityProfile);
  const comparableEntries = isLoadVelocity ? [] : group.entries.filter((entry) => {
    if (entry.parsedValue === null || getAssessmentDateValue(entry.date) === 0) return false;
    return latestEntry.protocolId ? entry.protocolId === latestEntry.protocolId : !entry.protocolId;
  });
  const previousComparableEntry = comparableEntries[comparableEntries.length - 2] ?? null;
  const bestEntry = comparableEntries.length > 0
    ? comparableEntries.reduce((best, entry) => {
        if (group.direction === "lower_is_better") return (entry.parsedValue ?? Infinity) < (best.parsedValue ?? Infinity) ? entry : best;
        return (entry.parsedValue ?? -Infinity) > (best.parsedValue ?? -Infinity) ? entry : best;
      })
    : latestEntry;
  const reassessmentState = getAssessmentReassessmentState(reassessmentDate, reassessmentEndDate);
  const hasInvalidReassessmentRange = Boolean(reassessmentEndDraft) && (!reassessmentStartDraft || reassessmentEndDraft < reassessmentStartDraft);
  const hasReassessmentChanges = reassessmentStartDraft !== reassessmentDate || reassessmentEndDraft !== reassessmentEndDate;

  return (
    <div aria-modal="true" className="assessment-modal-overlay" onClick={onClose} role="dialog">
      <div className="assessment-modal-panel" onClick={(event) => event.stopPropagation()}>
        <header className="assessment-modal-header flex min-w-0 items-start justify-between gap-3 px-4 py-4 sm:gap-4 sm:px-5">
          <div className="min-w-0">
            <p className="text-xs font-semibold uppercase text-moss">Evolución</p>
            <h3 className="break-words text-xl font-semibold text-ink">{group.name}</h3>
            <div className="mt-1 flex flex-wrap items-center gap-2">
              <p className="text-sm text-ink/55">{group.category} · {assessmentImprovementDirectionLabels[group.direction]}</p>
              <AssessmentReassessmentBadge endDate={reassessmentEndDate} startDate={reassessmentDate} />
            </div>
          </div>
          <button aria-label="Cerrar" className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-white text-ink/60 transition hover:bg-panel hover:text-ink" onClick={onClose} type="button">
            <X size={18} />
          </button>
        </header>
        <div className="assessment-modal-body grid min-w-0 gap-4 px-3 py-4 sm:px-5 sm:py-5">
          <section className="min-w-0">
            <div className="mb-3 flex flex-wrap items-end justify-between gap-2">
              <div>
                <h4 className="font-semibold text-ink">Evolución</h4>
                <p className="mt-1 text-xs text-ink/50">Últimas seis mediciones válidas del mismo test, protocolo y unidad.</p>
              </div>
              <span className="text-xs font-semibold text-ink/40">{group.unit || "Sin unidad"}</span>
            </div>
            <AssessmentEvolutionChart entries={comparableEntries} unit={group.unit} />
          </section>

          <div className="grid min-w-0 grid-cols-1 gap-2 min-[360px]:grid-cols-2 lg:grid-cols-5">
            <ClientInfoCard label={isLoadVelocity ? "Último perfil" : "Último valor"} value={latestEntry.result} />
            <ClientInfoCard label="Mejor resultado" value={isLoadVelocity || isBilateral || group.direction === "neutral" || comparableEntries.length === 0 ? "—" : bestEntry.result} />
            <ClientInfoCard label="Cambio anterior" value={isLoadVelocity || isBilateral ? "—" : getAssessmentChangeLabel(previousComparableEntry?.parsedValue ?? null, comparableEntries.at(-1)?.parsedValue ?? null, group.unit)} />
            <ClientInfoCard label="Registros" value={`${group.entries.length}`} />
            <ClientInfoCard label="Próxima reevaluación" value={formatAssessmentReassessmentPeriod(reassessmentDate, reassessmentEndDate, formatDisplayDate)} />
          </div>

          <section className="min-w-0 rounded-md border border-line bg-panel/30 p-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h4 className="font-semibold text-ink">Reevaluación</h4>
                <p className="mt-0.5 text-xs text-ink/50">Programa una fecha concreta o un periodo.</p>
              </div>
              {reassessmentState.label ? <span className={`inline-flex rounded-md border px-2 py-1 text-xs font-semibold ${reassessmentState.tone}`}>{reassessmentState.label}</span> : null}
            </div>
            <div className="mt-3 grid min-w-0 gap-3 sm:grid-cols-2">
              <label className="min-w-0 text-xs font-semibold text-ink/55">
                Fecha de inicio
                <input className="mt-1 h-11 w-full min-w-0 rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" onChange={(event) => setReassessmentStartDraft(event.target.value)} type="date" value={reassessmentStartDraft} />
              </label>
              <label className="min-w-0 text-xs font-semibold text-ink/55">
                Fecha final opcional
                <input className="mt-1 h-11 w-full min-w-0 rounded-md border border-line bg-white px-3 text-sm text-ink outline-none focus:border-moss" min={reassessmentStartDraft || undefined} onChange={(event) => setReassessmentEndDraft(event.target.value)} type="date" value={reassessmentEndDraft} />
              </label>
            </div>
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <p className={`text-xs font-medium ${hasInvalidReassessmentRange ? "text-coral" : "text-ink/45"}`}>
                {hasInvalidReassessmentRange ? "La fecha final no puede ser anterior a la inicial." : reassessmentDate ? `Periodo guardado: ${formatAssessmentReassessmentPeriod(reassessmentDate, reassessmentEndDate, formatDisplayDate)}` : "Sin programación guardada."}
              </p>
              <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
                {reassessmentDate ? <button className="rounded-md border border-coral/30 bg-white px-3 py-1.5 text-xs font-semibold text-coral" onClick={() => { setReassessmentStartDraft(""); setReassessmentEndDraft(""); onUpdateReassessmentSchedule("", ""); }} type="button">Eliminar programación</button> : null}
                <button className="rounded-md bg-ink px-3 py-2 text-xs font-semibold text-white disabled:cursor-not-allowed disabled:opacity-45" disabled={!reassessmentStartDraft || hasInvalidReassessmentRange || !hasReassessmentChanges} onClick={() => onUpdateReassessmentSchedule(reassessmentStartDraft, reassessmentEndDraft)} type="button">Guardar programación</button>
              </div>
            </div>
            <details className="mt-3 border-t border-line pt-3">
              <summary className="w-fit cursor-pointer text-xs font-semibold text-ink/55">Más acciones</summary>
              <div className="mt-2 flex flex-col gap-2 sm:flex-row">
                <button className={`rounded-md border px-3 py-2 text-xs font-semibold transition ${isFavorite ? "border-moss bg-mint text-moss" : "border-line bg-white text-ink/65 hover:bg-panel"}`} onClick={onToggleFavorite} type="button">
                  {isFavorite ? "Quitar de referencias" : "Marcar como referencia"}
                </button>
                <button className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-ink/65 transition hover:bg-panel" onClick={() => { onClose(); onEditEntry(latestEntry, latestEntry.originalIndex); }} type="button">Configurar test</button>
              </div>
            </details>
          </section>

          <section className="min-w-0 rounded-md border border-line bg-panel/35 p-3 sm:p-4" id={`assessment-history-${group.key}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-semibold text-ink">Historial detallado</h4>
                <span className="text-xs font-semibold text-ink/40">{group.entries.length} registros</span>
              </div>
              <button className="rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-moss transition hover:bg-panel" onClick={onNewMeasurement} type="button">+ Nueva medición</button>
            </div>
            <div className="mt-3 grid gap-2">
              {[...group.entries].reverse().map((entry) => (
                <details className="group rounded-md border border-line bg-white px-3 py-2 text-sm" key={`${entry.date}-${entry.result}-${entry.originalIndex}`}>
                  <summary className="flex cursor-pointer list-none flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-ink">{entry.result}</span>
                    <span className="text-ink/50">{formatDisplayDate(entry.date)} · Ver registro ›</span>
                  </summary>
                  <div className="mt-3 border-t border-line pt-3">
                    {entry.notes ? <p className="text-ink/60"><span className="font-semibold text-ink/70">Observaciones:</span> {entry.notes}</p> : <p className="text-ink/40">Sin observaciones.</p>}
                    {entry.loadVelocityProfile ? <LoadVelocityProfileDetails assessment={entry} /> : <StructuredAssessmentDetails assessment={entry} includeMeasured />}
                    <div className="mt-3 flex justify-end gap-2">
                      <button className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink/60" onClick={() => { onClose(); onEditEntry(entry, entry.originalIndex); }} type="button">Editar registro</button>
                      <button className="rounded-md border border-coral/35 bg-coral/10 px-3 py-1.5 text-xs font-semibold text-coral" onClick={() => onDeleteEntry(entry.originalIndex)} type="button">Eliminar registro</button>
                    </div>
                  </div>
                </details>
              ))}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
function FatigueMapView() {
  const calculatedFatigue = calculateMuscleFatigue();
  const frontalMuscles = calculatedFatigue.filter((item) => item.side === "Frontal");
  const posteriorMuscles = calculatedFatigue.filter((item) => item.side === "Posterior");
  const highPriority = calculatedFatigue.filter((item) => ["Rojo", "Naranja"].includes(item.status));
  const [bodySex, setBodySex] = useState<"Hombre" | "Mujer">("Hombre");

  return (
    <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_0.8fr]">
      <section className="coach-surface rounded-md p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-ink">Mapa corporal</h2>
          </div>
          <div className="grid grid-cols-2 rounded-md border border-line bg-panel/45 p-1">
            {(["Hombre", "Mujer"] as const).map((sex) => (
              <button
                className={`rounded px-3 py-2 text-sm font-semibold ${
                  bodySex === sex ? "bg-ink text-white" : "text-ink/65"
                }`}
                key={sex}
                onClick={() => setBodySex(sex)}
                type="button"
              >
                {sex}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-6 md:grid-cols-2">
          <BodySilhouette sex={bodySex} title="Frontal" muscles={frontalMuscles} />
          <BodySilhouette sex={bodySex} title="Posterior" muscles={posteriorMuscles} />
        </div>

        <div className="mt-6 grid gap-2 sm:grid-cols-4">
          {fatigueLegend.map((item) => (
            <div className="rounded-md border border-line bg-panel/35 p-3" key={item.status}>
              <span className={`inline-flex rounded-md px-2 py-1 text-xs font-semibold ${fatigueColorClass(item.status)}`}>
                {item.status}
              </span>
            </div>
          ))}
        </div>
      </section>

      <aside className="rounded-md border border-line bg-ink p-5 text-white shadow-soft">
        <h2 className="text-lg font-semibold">Decisiones rapidas</h2>
        <div className="mt-4 space-y-2.5">
          {highPriority.map((item) => (
            <article className="rounded-md bg-white/10 p-4" key={item.muscle}>
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-semibold text-white">{item.muscle}</h3>
                  <p className="mt-1 text-sm text-white/60">{item.lastStimulus}</p>
                </div>
                <span className={`rounded-md px-2 py-1 text-xs font-semibold ${fatigueColorClass(item.status)}`}>
                  {item.status}
                </span>
              </div>
              <p className="mt-3 text-sm text-white/80">{item.recommendation}</p>
              <p className="mt-2 text-xs text-white/50">{item.supportingData}</p>
            </article>
          ))}
        </div>
      </aside>
    </div>
  );
}

type FatigueMuscle = ReturnType<typeof calculateMuscleFatigue>[number];

function BodySilhouette({
  muscles,
  sex,
  title
}: {
  muscles: FatigueMuscle[];
  sex: "Hombre" | "Mujer";
  title: "Frontal" | "Posterior";
}) {
  return (
    <div className="rounded-md border border-line bg-panel/35 p-4">
      <h3 className="text-center font-semibold text-ink">{title}</h3>
      <svg className="mx-auto mt-4 h-[430px] w-full max-w-xs" viewBox="0 0 240 430" role="img" aria-label={`${sex} ${title}`}>
        <g fill="#ffffff" stroke="#8d99a6" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2">
          <HumanOutline sex={sex} title={title} />
        </g>
        {muscles.map((item) => (
          <FatigueMuscleShape item={item} key={item.muscle} side={title} />
        ))}
      </svg>
    </div>
  );
}

function HumanOutline({ sex, title }: { sex: "Hombre" | "Mujer"; title: "Frontal" | "Posterior" }) {
  const isWoman = sex === "Mujer";
  const torsoPath = isWoman
    ? "M82 102 C78 136 76 168 88 202 C97 220 143 220 152 202 C164 168 162 136 158 102 C148 92 92 92 82 102 Z"
    : "M76 102 C72 136 78 178 90 204 C102 214 138 214 150 204 C162 178 168 136 164 102 C150 92 90 92 76 102 Z";
  const hipPath = isWoman
    ? "M88 204 C94 234 146 234 152 204 C142 218 98 218 88 204 Z"
    : "M92 204 C100 222 140 222 148 204 C137 214 103 214 92 204 Z";

  return (
    <>
      <path d={title === "Frontal" ? "M94 38 C94 20 146 20 146 38 C148 66 138 84 120 84 C102 84 92 66 94 38 Z" : "M94 38 C94 18 146 18 146 38 C148 68 138 84 120 84 C102 84 92 68 94 38 Z"} />
      <path d={torsoPath} />
      <path d={hipPath} />
      <path d="M78 112 C50 124 43 172 39 222 C37 244 53 246 58 224 C64 177 70 148 88 130" />
      <path d="M162 112 C190 124 197 172 201 222 C203 244 187 246 182 224 C176 177 170 148 152 130" />
      <path d="M96 218 C88 260 86 318 91 385 C92 410 112 410 113 384 C115 322 116 272 120 224" />
      <path d="M144 218 C152 260 154 318 149 385 C148 410 128 410 127 384 C125 322 124 272 120 224" />
      <path d="M102 388 C92 402 88 416 112 416" />
      <path d="M138 388 C148 402 152 416 128 416" />
      {title === "Frontal" ? (
        <>
          <path d="M101 126 C108 122 114 122 120 126 C126 122 132 122 139 126" fill="none" />
          <path d="M116 165 L124 165" fill="none" />
        </>
      ) : (
        <>
          <path d="M96 112 C108 128 132 128 144 112" fill="none" />
          <path d="M104 132 C108 160 108 180 104 198" fill="none" />
          <path d="M136 132 C132 160 132 180 136 198" fill="none" />
        </>
      )}
      {isWoman && title === "Frontal" && <path d="M91 148 C105 160 135 160 149 148" fill="none" />}
      {isWoman && title === "Posterior" && <path d="M93 156 C106 166 134 166 147 156" fill="none" />}
    </>
  );
}

function FatigueMuscleShape({ item, side }: { item: FatigueMuscle; side: "Frontal" | "Posterior" }) {
  const shape = muscleShape(item.muscle, side);
  if (!shape) return null;

  return (
    <g>
      <title>{`${item.muscle}: ${item.fatigueScore}/100 - ${item.supportingData}`}</title>
      <ellipse
        cx={shape.cx}
        cy={shape.cy}
        fill={fatigueSvgColor(item.status)}
        opacity="0.82"
        rx={shape.rx}
        ry={shape.ry}
        stroke="#ffffff"
        strokeWidth="1.5"
      />
      {shape.mirror && (
        <ellipse
          cx={240 - shape.cx}
          cy={shape.cy}
          fill={fatigueSvgColor(item.status)}
          opacity="0.82"
          rx={shape.rx}
          ry={shape.ry}
          stroke="#ffffff"
          strokeWidth="1.5"
        />
      )}
    </g>
  );
}

function muscleShape(muscle: string, side: "Frontal" | "Posterior") {
  const frontal: Record<string, { cx: number; cy: number; mirror?: boolean; rx: number; ry: number }> = {
    Pectoral: { cx: 107, cy: 130, mirror: true, rx: 14, ry: 11 },
    Deltoides: { cx: 75, cy: 126, mirror: true, rx: 10, ry: 16 },
    Cuádriceps: { cx: 103, cy: 274, mirror: true, rx: 13, ry: 38 }
  };
  const posterior: Record<string, { cx: number; cy: number; mirror?: boolean; rx: number; ry: number }> = {
    Dorsal: { cx: 104, cy: 145, mirror: true, rx: 16, ry: 33 },
    Gluteo: { cx: 104, cy: 214, mirror: true, rx: 16, ry: 15 },
    Isquios: { cx: 104, cy: 286, mirror: true, rx: 12, ry: 36 },
    Gemelo: { cx: 103, cy: 358, mirror: true, rx: 10, ry: 28 }
  };

  return side === "Frontal" ? frontal[muscle] : posterior[muscle];
}

function fatigueSvgColor(status: string) {
  switch (status) {
    case "Rojo":
      return "#ef4444";
    case "Naranja":
      return "#f97316";
    case "Amarillo":
      return "#f59e0b";
    default:
      return "#22c55e";
  }
}

function fatigueColorClass(status: string) {
  switch (status) {
    case "Rojo":
      return "border-red-200 bg-red-50 text-red-800";
    case "Naranja":
      return "border-orange-200 bg-orange-50 text-orange-800";
    case "Amarillo":
      return "border-amber-200 bg-amber-50 text-amber-800";
    default:
      return "border-emerald-200 bg-emerald-50 text-emerald-800";
  }
}

function calculateMuscleFatigue(sessions: TrainingSessionInput[] = []) {
  const weeklyMuscleSets = calculateWeeklyMuscleSets(
    sessions,
    exerciseLibrary
  );
  const grouped = Object.entries(weeklyMuscleSets).reduce<
    Record<string, { muscle: string; rawSets: number; side: string }>
  >((acc, [muscleKey, weightedSets]) => {
    const group = getFatigueDisplayGroup(muscleKey);
    if (!group) return acc;

    const current = acc[group.muscle] ?? {
      muscle: group.muscle,
      rawSets: 0,
      side: group.side
    };

    current.rawSets += weightedSets;
    acc[group.muscle] = current;
    return acc;
  }, {});

  return Object.values(grouped).map((item) => {
    const fatigueScore = Math.min(100, Math.round(item.rawSets * 10));
    const status =
      fatigueScore >= 76
        ? "Rojo"
        : fatigueScore >= 51
          ? "Naranja"
          : fatigueScore >= 26
            ? "Amarillo"
            : "Verde";
    const recommendation =
      status === "Rojo"
        ? `Evitar carga intensa de ${item.muscle.toLowerCase()} hoy.`
        : status === "Naranja"
          ? `Usar tecnica, movilidad o volumen moderado para ${item.muscle.toLowerCase()}.`
          : status === "Amarillo"
            ? `Permite trabajo moderado si no hay molestias.`
            : "Disponible para carga normal.";

    return {
      fatigueScore,
      lastStimulus: "Semana actual",
      muscle: item.muscle,
      recommendation,
      side: item.side,
      status,
      supportingData: `${item.rawSets.toFixed(1)} series efectivas ponderadas`
    };
  });
}

function getFatigueDisplayGroup(muscleKey: string) {
  const groups: Record<string, { muscle: string; side: string }> = {
    anteriorDelts: { muscle: "Deltoides", side: "Frontal" },
    biceps: { muscle: "Dorsal", side: "Posterior" },
    calves: { muscle: "Gemelo", side: "Posterior" },
    chest: { muscle: "Pectoral", side: "Frontal" },
    glutes: { muscle: "Gluteo", side: "Posterior" },
    hamstrings: { muscle: "Isquios", side: "Posterior" },
    lats: { muscle: "Dorsal", side: "Posterior" },
    midBack: { muscle: "Dorsal", side: "Posterior" },
    quadriceps: { muscle: "Cuádriceps", side: "Frontal" },
    rearDelts: { muscle: "Deltoides", side: "Posterior" },
    triceps: { muscle: "Pectoral", side: "Frontal" },
    upperBack: { muscle: "Dorsal", side: "Posterior" },
    upperTraps: { muscle: "Deltoides", side: "Posterior" }
  };

  return groups[muscleKey] ?? null;
}

type CoachSessionType = "Fuerza" | "Cardio" | "Mixta";
type CoachSessionPanel = "planner" | "history" | null;
type StrengthSessionBlock = "activation" | "auxiliary" | "main";
type SessionExerciseBlock = "activation" | "main" | "complementary";
type StrengthIntensityMethod = "rir" | "rpe" | "percent_1rm" | "velocity" | "kg" | "external_load";
type EnduranceIntensityMethod = "zones" | "rounds" | "thresholds";
type PlannedStrengthExerciseDraft = SetStructure & {
  balanceConfiguration?: BalanceExerciseConfiguration;
  bandColor?: string;
  bandResistance?: string;
  block: StrengthSessionBlock;
  exerciseId: string;
  exerciseSearch: string;
  exerciseGroupId?: string;
  executionMode?: SessionExerciseExecutionMode;
  id: string;
  intensityMethod?: "" | StrengthIntensityMethod;
  load: string;
  athleteObservation?: string;
  observation: string;
  percent1RM?: string;
  prescriptionBlockId?: string;
  prescriptionRole?: PlanningPrescriptionRole;
  prescriptionSource?: "default" | "custom" | "legacy";
  prescriptionMode?: "standard" | "custom";
  sessionBlock?: SessionExerciseBlock;
  reps: string;
  rest: string;
  restSource?: SessionRestSource;
  selectedEquipment?: string;
  selectedVariantId?: string;
  selectedVariantName?: string;
  setMethod?: SetMethod;
  clusterConfig?: ClusterConfig;
  clusterRepsDraft?: string;
  clusterRepsError?: string;
  tempo?: ExerciseTempo;
  sets: string;
  targetRir: string;
  targetRpe: string;
  targetVelocity?: string;
  videoNote?: string;
  videoUrl?: string;
};
type SessionTemplateExercise = PlannedStrengthExerciseDraft;
type SessionTemplateCategory = "Fuerza" | "Potencia" | "Resistencia" | "Mixto" | "Recuperación";
type SessionTemplate = {
  mixedBlockOrder?: MixedBlockOrder;
  cardioPlanDraft?: CardioPlanDraft;
  category?: SessionTemplateCategory;
  createdAt: string;
  description: string;
  durationApprox?: string;
  enduranceMethod?: EnduranceIntensityMethod;
  exerciseGroups?: ExerciseGroup[];
  id: string;
  isSystem?: boolean;
  name: string;
  objective?: string;
  resistanceMethodId?: string;
  resistanceSport?: ResistanceSport;
  sessionType: CoachSessionType;
  strengthMethod?: StrengthIntensityMethod;
  strengthExercises: SessionTemplateExercise[];
  summary: string;
  targetResistanceZoneId?: PlannedResistanceZoneId;
  targetRpe?: string;
};
type CoachSessionQuantifier = {
  fields: string[];
  primary: string[];
};

const setMethodOptions: Array<{ description: string; id: SetMethod; label: string; visual: string }> = [
  { description: "Misma estructura entre series", id: "straight", label: "Lineal", visual: "▆ ▆ ▆ ▆" },
  { description: "Evolución progresiva", id: "ascending", label: "Ascendente", visual: "▂ ▄ ▆ █" },
  { description: "Evolución descendente", id: "descending", label: "Descendente", visual: "█ ▆ ▄ ▂" },
  { description: "Repeticiones agrupadas", id: "cluster", label: "Cluster", visual: "▮▮ · ▮▮ · ▮▮" },
  { description: "Reducciones dentro de una serie", id: "drop_set", label: "Drop set", visual: "█ ▅ ▂" }
];

function getSetMethodLabel(method?: SetMethod | null) {
  return setMethodOptions.find((option) => option.id === (method ?? "straight"))?.label ?? "Lineal";
}

const coachSessionQuantifiers: Record<CoachSessionType, CoachSessionQuantifier> = {
  Cardio: {
    primary: ["Carga interna", "iTRIMP", "tiempo en zona", "distancia", "ritmo/potencia"],
    fields: [
      "Duración planificada",
      "RPE esperado",
      "FC medía objetivo",
      "FC máxima estimada",
      "Tiempo Z1-Z2",
      "Tiempo Z3-Z4",
      "Distancia / metros",
      "Ritmo, potencia o VAM/CSS/CP",
      "Cadencia / brazada"
    ]
  },
  Fuerza: {
    primary: ["tonelaje", "series duras", "RPE/RIR", "volumen-carga", "velocidad"],
    fields: [
      "Ejercicio",
      "Patrón de movimiento",
      "Series",
      "Repeticiones",
      "Carga",
      "Descanso",
      "RPE/RIR",
      "Velocidad o pérdida de velocidad",
      "Observaciones"
    ]
  },
  Mixta: {
    primary: ["Carga interna", "volumen-carga", "tiempo de trabajo", "rounds/esfuerzos", "carga semanal"],
    fields: [
      "Bloque de fuerza",
      "Bloque metabólico",
      "Duración total",
      "RPE esperado",
      "Rounds / esfuerzos",
      "Tiempo de trabajo",
      "Volumen-carga",
      "FC objetivo",
      "Notas de transición"
    ]
  }
};

const cardioZoneOptions: Array<{ label: string; value: CardioZone }> = [
  { label: "Z1", value: "z1" },
  { label: "Z2", value: "z2" },
  { label: "Z3", value: "z3" },
  { label: "Z4", value: "z4" },
  { label: "Z5", value: "z5" }
];
const strengthIntensityMethodOptions: Array<{ label: string; value: StrengthIntensityMethod }> = [
  { label: "RPE", value: "rpe" },
  { label: "RIR", value: "rir" },
  { label: "%1RM", value: "percent_1rm" },
  { label: "Velocidad de barra", value: "velocity" }
];
const bandColorOptions = ["Amarilla", "Roja", "Verde", "Azul", "Negra", "Otra"];
const resistanceZoneMetricLabels: Array<{ key: keyof NonNullable<ResistanceZone["metrics"]>; label: string }> = [
  { key: "masPercent", label: "MAS" },
  { key: "mapPercent", label: "MAP" },
  { key: "vo2maxPercent", label: "VO2max" },
  { key: "hrMaxPercent", label: "HRmax" },
  { key: "hrrPercent", label: "HRR" },
  { key: "mlssPowerPercent", label: "W-MLSS" },
  { key: "rpe", label: "Borg (6–20)" }
];
type CardioPlanDraft = CardioDraft;

function getResistanceMethodLabel(method?: ResistanceMethod | null) {
  return method ? `${method.method} · ${method.name}` : "";
}

function getResistanceZoneMetrics(zone?: ResistanceZone | null) {
  if (!zone) return [];
  return resistanceZoneMetricLabels
    .map((metric) => {
      const value = zone.metrics?.[metric.key];
      return value ? `${metric.label} ${value}` : "";
    })
    .filter(Boolean);
}

function getResistanceZoneGuide(sport?: ResistanceSport, zoneId?: string | null) {
  const profile = getSportZoneProfile(sport ?? "generic");
  const zone = profile.zones.find((item) => item.id === zoneId)
    ?? getSportZoneProfile("generic").zones.find((item) => item.id === zoneId) ?? null;
  return { metrics: getResistanceZoneMetrics(zone), profile, zone };
}

const techniqueVideoViewLabels: Record<TechniqueVideoView, string> = {
  back: "Posterior",
  front: "Frontal",
  other: "Otra",
  side: "Lateral"
};

const techniqueReviewStatusLabels: Record<TechniqueReviewStatus, string> = {
  high_compensation: "Compensación alta",
  minor_compensation: "Compensación leve",
  moderate_compensation: "Compensación moderada",
  not_reviewed: "Sin revisar",
  ok: "Técnica correcta"
};

const techniqueCompensationTags = [
  "Valgo dinámico",
  "Asimetría derecha/izquierda",
  "Pérdida de rango",
  "Pérdida de control excéntrico",
  "Flexión lumbar",
  "Compensación lumbar",
  "Elevación de hombro",
  "Inestabilidad pélvica",
  "Técnica correcta",
  "Otro"
];

const techniqueAssessmentStatusLabels: Record<TechniqueAssessmentStatus, string> = {
  issue: "Problema",
  ok: "Correcto",
  watch: "Vigilar"
};

const techniqueAssessmentSideLabels: Record<TechniqueAssessmentSide, string> = {
  both: "Ambos",
  left: "Izquierda",
  not_applicable: "No aplica",
  right: "Derecha"
};

const techniqueAssessmentSeverityLabels: Record<TechniqueAssessmentSeverity, string> = {
  high: "Alta",
  low: "Leve",
  moderate: "Moderada"
};

const techniqueGlobalScoreLabels: Record<TechniqueGlobalScore, string> = {
  acceptable: "Aceptable",
  good: "Bien",
  high_priority: "Prioridad alta",
  needs_work: "Necesita trabajo"
};

const techniquePlanningDecisionLabels: Record<Exclude<TechniquePlanningDecision, "">, string> = {
  change_exercise: "Cambiar ejercicio",
  keep_progression: "Mantener progresión",
  mobility_or_control_focus: "Enfocar movilidad/control",
  reduce_load: "Reducir carga",
  regress: "Regresar ejercicio",
  repeat_exercise: "Repetir ejercicio"
};

const techniqueAssessmentPresets: Record<string, string[]> = {
  "Core / Trunk Control": [
    "Control lumbar",
    "Control pélvico",
    "Respiración / brace",
    "Compensación cervical",
    "Simetría",
    "Pérdida de posición"
  ],
  "Hinge / Horizontal Force": [
    "Bisagra de cadera clara",
    "Columna neutra",
    "Barra/carga cerca del cuerpo",
    "Tensión dorsal",
    "Control de pelvis",
    "Simetría derecha/izquierda",
    "Control excéntrico"
  ],
  "Lunge / Unilateral Force": [
    "Alineación rodilla-pie",
    "Estabilidad pélvica",
    "Control frontal de rodilla",
    "Control excéntrico",
    "Rango adecuado",
    "Simetría derecha/izquierda",
    "Estabilidad del pie"
  ],
  "Olympic derivatives": [
    "Posición de salida",
    "Extensión potente de cadera",
    "Trayectoria de la barra",
    "Recepción estable",
    "Timing",
    "Control del tronco"
  ],
  "Plyometrics / Jumps": [
    "Aterrizaje estable",
    "Valgo dinámico",
    "Rigidez adecuada",
    "Control de tronco",
    "Simetría derecha/izquierda",
    "Contacto reactivo si aplica"
  ],
  "Pull / Upper Body Pull": [
    "Control escapular",
    "Rango adecuado",
    "Compensación cervical",
    "Compensación lumbar",
    "Simetría derecha/izquierda",
    "Control excéntrico"
  ],
  "Push / Upper Body Press": [
    "Control escapular",
    "Rango adecuado",
    "Trayectoria estable",
    "Compensación lumbar",
    "Simetría derecha/izquierda",
    "Control excéntrico"
  ],
  "Squat / Vertical Force": [
    "Alineación rodilla-pie",
    "Profundidad adecuada",
    "Control de pelvis",
    "Columna neutra",
    "Talones apoyados",
    "Simetría derecha/izquierda",
    "Control excéntrico"
  ]
};

const fallbackTechniqueAssessmentPreset = [
  "Rango adecuado",
  "Control técnico",
  "Simetría",
  "Compensaciones visibles",
  "Dolor o molestia reportada",
  "Observaciones del entrenador"
];

function getTechniqueAssessmentPreset(pattern?: string | null): TechniqueAssessmentItem[] {
  const labels = techniqueAssessmentPresets[pattern ?? ""] ?? fallbackTechniqueAssessmentPreset;
  const idPrefix = (pattern ?? "fallback")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

  return labels.map((label, index) => ({
    id: `${idPrefix}-${index + 1}`,
    label,
    severity: "low",
    side: "not_applicable",
    status: "ok"
  }));
}

function isDirectVideoFileUrl(url?: string | null) {
  return Boolean(url?.trim().match(/\.(mp4|mov|webm|m4v)(\?.*)?$/i));
}

function createSystemTemplateExercise(
  exerciseId: string,
  block: StrengthSessionBlock,
  prescription: Partial<Pick<PlannedStrengthExerciseDraft, "intensityMethod" | "load" | "observation" | "percent1RM" | "reps" | "rest" | "selectedEquipment" | "sets" | "targetRir" | "targetRpe" | "targetVelocity">> = {}
): SessionTemplateExercise {
  const exercise = getExerciseById(exerciseId);
  const sessionBlock: SessionExerciseBlock = block === "auxiliary" ? "complementary" : block;

  return {
    block,
    exerciseId,
    exerciseSearch: exercise?.name ?? "",
    executionMode: getDefaultSessionExerciseExecutionMode(exerciseId),
    id: `system-template-exercise-${exerciseId}-${block}`,
    intensityMethod: prescription.intensityMethod ?? "rir",
    load: prescription.load ?? "",
    observation: prescription.observation ?? "",
    percent1RM: prescription.percent1RM ?? "",
    prescriptionSource: "custom",
    reps: prescription.reps ?? "",
    rest: prescription.rest ?? "",
    selectedEquipment: prescription.selectedEquipment ?? "",
    selectedVariantId: "",
    selectedVariantName: "",
    sessionBlock,
    sets: prescription.sets ?? "",
    targetRir: prescription.targetRir ?? "",
    targetRpe: prescription.targetRpe ?? "",
    targetVelocity: prescription.targetVelocity ?? ""
  };
}

const systemSessionTemplates: SessionTemplate[] = [
  {
    category: "Fuerza",
    createdAt: "system",
    description: "Sentadilla, bisagra, unilateral y core para tren inferior.",
    durationApprox: "60-75 min",
    id: "system-strength-lower-body",
    isSystem: true,
    name: "Fuerza tren inferior",
    objective: "Construir fuerza de tren inferior con estructura simple y editable.",
    sessionType: "Fuerza",
    strengthMethod: "rir",
    strengthExercises: [
      createSystemTemplateExercise("squat-vertical-force-strength-5", "main", { reps: "5", rest: "03:00", selectedEquipment: "Barra", sets: "4", targetRir: "2" }),
      createSystemTemplateExercise("hinge-horizontal-force-strength-4", "main", { reps: "6", rest: "02:30", selectedEquipment: "Barra", sets: "3", targetRir: "2" }),
      createSystemTemplateExercise("lunge-unilateral-force-strength-2", "auxiliary", { reps: "8", rest: "02:00", sets: "3", targetRir: "3" }),
      createSystemTemplateExercise("core-trunk-control-anti-flexion-extension-3", "auxiliary", { reps: "30-45 s", rest: "01:00", sets: "3", targetRir: "3" })
    ],
    summary: "Fuerza tren inferior"
  },
  {
    category: "Fuerza",
    createdAt: "system",
    description: "Empuje, tracción, hombro/espalda y core.",
    durationApprox: "55-70 min",
    id: "system-strength-upper-body",
    isSystem: true,
    name: "Fuerza tren superior",
    objective: "Organizar una sesión básica de fuerza de tren superior.",
    sessionType: "Fuerza",
    strengthMethod: "rir",
    strengthExercises: [
      createSystemTemplateExercise("push-upper-body-press-strength-3", "main", { reps: "5", rest: "03:00", selectedEquipment: "Barra", sets: "4", targetRir: "2" }),
      createSystemTemplateExercise("pull-upper-body-pull-hypertrophy-4", "main", { reps: "8", rest: "02:00", selectedEquipment: "Polea", sets: "4", targetRir: "2" }),
      createSystemTemplateExercise("upper-body-accessories-shoulders-4", "auxiliary", { reps: "12", rest: "01:30", selectedEquipment: "Polea", sets: "3", targetRir: "3" }),
      createSystemTemplateExercise("core-trunk-control-anti-rotation-1", "auxiliary", { reps: "10/lado", rest: "01:00", selectedEquipment: "Banda elástica", sets: "3", targetRir: "3" })
    ],
    summary: "Fuerza tren superior"
  },
  {
    category: "Potencia",
    createdAt: "system",
    description: "Aterrizaje, salto reactivo, derivado olímpico y core.",
    durationApprox: "45-60 min",
    id: "system-power-plyometrics",
    isSystem: true,
    name: "Potencia + pliometría",
    objective: "Preparar una sesión sencilla de potencia y reactividad.",
    sessionType: "Fuerza",
    strengthMethod: "rpe",
    strengthExercises: [
      createSystemTemplateExercise("squat-vertical-force-plyometrics-2", "activation", { intensityMethod: "rpe", reps: "3", rest: "01:30", sets: "3", targetRpe: "6" }),
      createSystemTemplateExercise("squat-vertical-force-plyometrics-4", "main", { intensityMethod: "rpe", reps: "6", rest: "02:00", sets: "4", targetRpe: "7" }),
      createSystemTemplateExercise("olympic-derivatives-power-1", "main", { intensityMethod: "rpe", reps: "3", rest: "02:30", selectedEquipment: "Barra", sets: "4", targetRpe: "7" }),
      createSystemTemplateExercise("core-trunk-control-anti-rotation-1", "auxiliary", { intensityMethod: "rpe", reps: "8/lado", rest: "01:00", sets: "3", targetRpe: "6" })
    ],
    summary: "Potencia + pliometría"
  },
  {
    cardioPlanDraft: { notes: "Continuo extensivo editable.", sport: "run", targetDistanceMeters: "", targetDurationMinutes: "45", targetRpeMax: "4", targetRpeMin: "2", targetZone: "" },
    category: "Resistencia",
    createdAt: "system",
    description: "Cardio continuo suave en R1.",
    durationApprox: "40-60 min",
    enduranceMethod: "zones",
    id: "system-endurance-ce-r1",
    isSystem: true,
    name: "Continuo extensivo R1",
    objective: "Planificar una sesión continua extensiva editable.",
    resistanceMethodId: "ce",
    resistanceSport: "running",
    sessionType: "Cardio",
    strengthExercises: [],
    summary: "CE · Continuo extensivo R1",
    targetResistanceZoneId: "R1",
    targetRpe: "3"
  },
  {
    cardioPlanDraft: { notes: "Intervalos medios editables.", sport: "run", targetDistanceMeters: "", targetDurationMinutes: "45", targetRpeMax: "8", targetRpeMin: "6", targetZone: "" },
    category: "Resistencia",
    createdAt: "system",
    description: "Estructura base para intervalos medios.",
    durationApprox: "40-55 min",
    enduranceMethod: "zones",
    id: "system-endurance-iem",
    isSystem: true,
    name: "Intervalos medios",
    objective: "Cargar una base de intervalos medios y ajustar detalles.",
    resistanceMethodId: "iem",
    resistanceSport: "running",
    sessionType: "Cardio",
    strengthExercises: [],
    summary: "IEM · Intervalos medios",
    targetResistanceZoneId: "R3",
    targetRpe: "7"
  },
  {
    cardioPlanDraft: { notes: "Resistencia suave tras fuerza.", sport: "run", targetDistanceMeters: "", targetDurationMinutes: "20", targetRpeMax: "4", targetRpeMin: "2", targetZone: "" },
    category: "Mixto",
    createdAt: "system",
    description: "Fuerza breve y resistencia suave.",
    durationApprox: "55-70 min",
    enduranceMethod: "zones",
    id: "system-mixed-strength-easy-endurance",
    isSystem: true,
    name: "Fuerza + resistencia suave",
    objective: "Combinar fuerza básica con cardio suave editable.",
    resistanceMethodId: "ce",
    resistanceSport: "running",
    sessionType: "Mixta",
    strengthMethod: "rir",
    strengthExercises: [
      createSystemTemplateExercise("squat-vertical-force-strength-2", "main", { reps: "6", rest: "02:00", sets: "3", targetRir: "3" }),
      createSystemTemplateExercise("push-upper-body-press-strength-2", "main", { reps: "8", rest: "01:30", sets: "3", targetRir: "3" }),
      createSystemTemplateExercise("core-trunk-control-anti-rotation-1", "auxiliary", { reps: "10/lado", rest: "01:00", sets: "2", targetRir: "3" })
    ],
    summary: "Fuerza + resistencia suave",
    targetResistanceZoneId: "R1",
    targetRpe: "4"
  },
  {
    category: "Recuperación",
    createdAt: "system",
    description: "Movilidad suave y core de baja carga.",
    durationApprox: "30-45 min",
    id: "system-recovery-mobility-core",
    isSystem: true,
    name: "Movilidad + core",
    objective: "Dar estructura a una sesión suave de movilidad y control.",
    sessionType: "Fuerza",
    strengthMethod: "rpe",
    strengthExercises: [
      createSystemTemplateExercise("mobility-movement-prep-neck-spine-2", "activation", { intensityMethod: "rpe", reps: "6-8", rest: "00:45", sets: "2", targetRpe: "3" }),
      createSystemTemplateExercise("mobility-movement-prep-upper-body-3", "activation", { intensityMethod: "rpe", reps: "8", rest: "00:45", sets: "2", targetRpe: "3" }),
      createSystemTemplateExercise("core-trunk-control-anti-flexion-extension-1", "main", { intensityMethod: "rpe", reps: "8/lado", rest: "01:00", sets: "2", targetRpe: "4" })
    ],
    summary: "Movilidad + core"
  },
  {
    category: "Recuperación",
    createdAt: "system",
    description: "Sesión suave para volver a mover y tolerar carga baja.",
    durationApprox: "35-50 min",
    id: "system-recovery-soft-reconditioning",
    isSystem: true,
    name: "Readaptación suave",
    objective: "Plantilla ligera y editable para retomar movimiento.",
    sessionType: "Fuerza",
    strengthMethod: "rpe",
    strengthExercises: [
      createSystemTemplateExercise("mobility-movement-prep-upper-body-1", "activation", { intensityMethod: "rpe", reps: "5/lado", rest: "00:45", sets: "2", targetRpe: "3" }),
      createSystemTemplateExercise("squat-vertical-force-strength-1", "main", { intensityMethod: "rpe", reps: "8", rest: "01:30", sets: "3", targetRpe: "4" }),
      createSystemTemplateExercise("core-trunk-control-anti-lateral-flexion-1", "auxiliary", { intensityMethod: "rpe", reps: "20 s/lado", rest: "01:00", sets: "2", targetRpe: "4" })
    ],
    summary: "Readaptación suave"
  }
];

const sessionTemplateCategories: Array<"Todas" | SessionTemplateCategory> = ["Todas", "Fuerza", "Potencia", "Resistencia", "Mixto", "Recuperación"];

function getPlanningWeekNumber(currentWeek: string) {
  return Number(currentWeek.match(/\d+/)?.[0] ?? 0);
}

function getSavedSessionGuide(session: ClientSessionRecord): PlanningSessionGuide {
  return session.planningOrigin?.guide ?? {
    blockName: session.block || "Mesociclo",
    sessionName: session.summary,
    sessionType: getPlanningSessionType(session.sessionTypeId)?.label ?? session.type,
    sessionGoal: getPlanningSessionGoal(session.sessionTypeId, session.sessionGoalId)?.label ?? "Sin objetivo",
    sessionGoalId: session.sessionGoalId,
    sessionTypeId: session.sessionTypeId,
    notes: session.notes ?? undefined
  };
}

function CoachTrainingPlanner({
  client,
  clients,
  onConsumeTargetTrainingSession,
  onGoClients,
  onUpdateClient,
  sessionTemplates,
  setSessionTemplates,
  targetTrainingSession
}: {
  client?: CoachClient | null;
  clients: CoachClient[];
  onConsumeTargetTrainingSession: () => void;
  onGoClients: () => void;
  onUpdateClient: (updatedClient: CoachClient) => void;
  sessionTemplates: SessionTemplate[];
  setSessionTemplates: React.Dispatch<React.SetStateAction<SessionTemplate[]>>;
  targetTrainingSession: TargetTrainingSession | null;
}) {
  const [activeSessionPanel, setActiveSessionPanel] = useState<CoachSessionPanel>("history");
  const [selectedSessionClientId, setSelectedSessionClientId] = useState(client?.id ?? "");
  const activeSessionClient =
    client ?? clients.find((listedClient) => listedClient.id === selectedSessionClientId) ?? null;
  const activePlanningWeek = activeSessionClient ? getPlanningWeekNumber(activeSessionClient.planning.currentWeek) : 0;
  const [selectedBlockWeek, setSelectedBlockWeek] = useState(0);
  const [draftPlanningOrigin, setDraftPlanningOrigin] = useState<PlanningSessionOrigin>();
  const [showPlanningGuidePicker, setShowPlanningGuidePicker] = useState(false);
  const [draftDateWasChosen, setDraftDateWasChosen] = useState(false);
  const sessionSaved = useRef(false);
  const [sessionDate, setSessionDate] = useState("");
  const [sessionType, setSessionType] = useState<CoachSessionType>("Fuerza");
  const [sessionStrengthMethod, setSessionStrengthMethod] = useState<StrengthIntensityMethod>("rir");
  const [sessionEnduranceMethod, setSessionEnduranceMethod] = useState<EnduranceIntensityMethod>("zones");
  const [selectedResistanceMethodId, setSelectedResistanceMethodId] = useState("");
  const [selectedResistanceSport, setSelectedResistanceSport] = useState<ResistanceSport>("generic");
  const [targetResistanceZoneId, setTargetResistanceZoneId] = useState<PlannedResistanceZoneId>("");
  const [sessionSummary, setSessionSummary] = useState(plannedSession.title);
  const [sessionObservation, setSessionObservation] = useState("");
  const [sessionTargetRpe, setSessionTargetRpe] = useState("");
  const [cardioPlanDraft, setCardioPlanDraft] = useState<CardioPlanDraft>(() => restoreCardioDraft());
  const [sessionSendMessage, setSessionSendMessage] = useState("");
  const [showPlannerModal, setShowPlannerModal] = useState(false);
  const [sessionWizardStep, setSessionWizardStep] = useState(0);
  const [showCardioCooldown, setShowCardioCooldown] = useState(false);
  const [mixedBlockOrder, setMixedBlockOrder] = useState<MixedBlockOrder>("strength-first");
  const [showMixedStrength, setShowMixedStrength] = useState(true);
  const [showMixedCardio, setShowMixedCardio] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [localEditSessionId, setLocalEditSessionId] = useState<string | null>(null);
  const [viewingSession, setViewingSession] = useState<TargetTrainingSession | null>(null);
  const [strengthExercises, setStrengthExercises] = useState<PlannedStrengthExerciseDraft[]>([]);
  const [exerciseGroups, setExerciseGroups] = useState<ExerciseGroup[]>([]);
  const [groupSelectionByBlock, setGroupSelectionByBlock] = useState<Partial<Record<SessionExerciseBlock, string[]>>>({});
  const [groupPickerBlock, setGroupPickerBlock] = useState<SessionExerciseBlock | null>(null);
  const [groupMethodByBlock, setGroupMethodByBlock] = useState<Partial<Record<SessionExerciseBlock, ExerciseGroupMethod>>>({});
  const [expandedStrengthExerciseId, setExpandedStrengthExerciseId] = useState("");
  const [showAthleteSessionPreview, setShowAthleteSessionPreview] = useState(false);
  const [collapsedStrengthBlocks, setCollapsedStrengthBlocks] = useState<Record<StrengthSessionBlock, boolean>>({
    activation: false,
    auxiliary: false,
    main: false
  });
  const [showTemplateForm, setShowTemplateForm] = useState(false);
  const [showTemplateLibrary, setShowTemplateLibrary] = useState(false);
  const [templateCategoryFilter, setTemplateCategoryFilter] = useState<"Todas" | SessionTemplateCategory>("Todas");
  const [templateDescription, setTemplateDescription] = useState("");
  const [templateName, setTemplateName] = useState("");
  const [templateSearchTerm, setTemplateSearchTerm] = useState("");
  const completeResistanceMethods = getCompleteResistanceMethods();
  const selectedResistanceMethod = getResistanceMethodById(selectedResistanceMethodId);
  const [cardioNotice, setCardioNotice] = useState("");
  const normalizedTemplateSearch = templateSearchTerm.trim().toLowerCase();
  const filterTemplate = (template: SessionTemplate) => {
    if (!canLoadSessionTemplate(sessionType, template.sessionType)) return false;
    const matchesCategory = templateCategoryFilter === "Todas" || template.category === templateCategoryFilter;
    const searchable = [template.name, template.description, template.summary, template.objective, template.category, template.sessionType]
      .filter(Boolean)
      .join(" ")
      .toLowerCase();
    return matchesCategory && (!normalizedTemplateSearch || searchable.includes(normalizedTemplateSearch));
  };
  const visibleSystemTemplates = systemSessionTemplates.filter(filterTemplate);
  const visibleCustomTemplates = sessionTemplates.filter(filterTemplate);
  const activePlanningRoadmap = buildPlanningRoadmap(activeSessionClient?.planning.blocks ?? []);
  const selectedSessionPlanningBlock = activePlanningRoadmap.find((block) =>
    draftPlanningOrigin ? block.id === draftPlanningOrigin.blockId : selectedBlockWeek >= block.startWeek && selectedBlockWeek <= block.endWeek
  );
  const editingSession = editingSessionId
    ? activeSessionClient?.sessionRecords.find((session) => session.id === editingSessionId)
    : undefined;
  const editorGuide = draftPlanningOrigin?.guide ?? (editingSession?.planningOrigin ? getSavedSessionGuide(editingSession) : undefined);
  const editorProgressionStrategyIds = getPlanningProgressionIds(editorGuide?.progressionStrategyIds ?? selectedSessionPlanningBlock?.progressionStrategyIds);
  const guideType = getSessionTypeId({ sessionTypeId: editorGuide?.sessionTypeId, sessionType: editorGuide?.sessionType });
  const guideGoal = editorGuide?.sessionGoalId ?? getPlanningSessionGoal(guideType, editorGuide?.sessionGoal)?.id;
  const blockGoal = selectedSessionPlanningBlock ? getBlockPrimaryGoalId(selectedSessionPlanningBlock) : undefined;
  const prescriptionKind = getSessionPrescriptionKind(sessionType, guideType);
  const preset = prescriptionKind === "strength"
    ? getContextualStrengthPreset(editorGuide ? guideGoal : blockGoal, selectedSessionPlanningBlock?.phaseId)
    : undefined;

  const getExerciseRecommendation = (
    block: SessionExerciseBlock | undefined,
    historicalRole?: PlanningPrescriptionRole,
    historicalBlockId?: string | null
  ) => {
    const role = getContextualStrengthRole(block, historicalRole);
    if (prescriptionKind !== "strength" || !role) return undefined;
    const historicalBlock = historicalBlockId
      ? activePlanningRoadmap.find((block) => block.id === historicalBlockId)
      : selectedSessionPlanningBlock;
    const canUseHistorical = Boolean(historicalBlockId) || !guideGoal || guideGoal === blockGoal;
    const historical = canUseHistorical ? historicalBlock?.prescriptionDefaults?.[role] : undefined;
    if (hasPrescriptionValues(historical)) return historical;
    return preset ? getPrescriptionFromPreset(role, preset) : undefined;
  };
  const strengthRecommendation = getExerciseRecommendation("main");
  const currentBlockLabel = editorGuide?.blockName ?? editingSession?.block ?? selectedSessionPlanningBlock?.name ?? "Sin mesociclo";
  const editorContext = [
    activeSessionClient?.name,
    currentBlockLabel,
    selectedBlockWeek > 0 ? `Semana ${selectedBlockWeek}` : null
  ].filter(Boolean).join(" · ");

  const getDraftWeek = useCallback((date: string, preferredWeek?: number) => {
    const planning = activeSessionClient?.planning;
    const week = preferredWeek ?? resolvePlanningWeek(date, planning?.startDate, activePlanningWeek);
    const totalWeeks = planning?.blocks?.reduce((total, block) => total + block.durationWeeks, 0) ?? 0;
    return week && week <= totalWeeks ? week : 0;
  }, [activeSessionClient?.planning, activePlanningWeek]);

  const beginSessionDraft = useCallback(({
    date,
    week,
    summary = "",
    type,
    origin,
    chooseGuide = false,
    dateWasChosen = false
  }: {
    date: string;
    week: number;
    summary?: string;
    type?: string;
    origin?: PlanningSessionOrigin;
    chooseGuide?: boolean;
    dateWasChosen?: boolean;
  }) => {
    sessionSaved.current = false;
    setSessionDate(date);
    setDraftDateWasChosen(dateWasChosen);
    setSelectedBlockWeek(week);
    setDraftPlanningOrigin(origin);
    setShowPlanningGuidePicker(chooseGuide && week > 0);
    setSessionType(getCoachDraftSessionType(type, origin?.guide?.sessionTypeId));
    setSessionSummary(summary);
    setSessionObservation("");
    setSessionTargetRpe("");
    setSessionStrengthMethod("rir");
    setSessionEnduranceMethod("zones");
    setSelectedResistanceMethodId("");
    setSelectedResistanceSport("generic");
    setTargetResistanceZoneId("");
    setShowCardioCooldown(false);
    setMixedBlockOrder("strength-first");
    setShowMixedStrength(true);
    setShowMixedCardio(false);
    setCardioPlanDraft(restoreCardioDraft());
    setStrengthExercises([]);
    setExerciseGroups([]);
    setGroupSelectionByBlock({});
    setGroupPickerBlock(null);
    setExpandedStrengthExerciseId("");
    setShowAthleteSessionPreview(false);
    setSessionSendMessage("");
    setCardioNotice("");
    setEditingSessionId(null);
    setSessionWizardStep(0);
    setActiveSessionPanel("planner");
    setShowPlannerModal(true);
  }, []);

  const openNewSession = () => {
    const date = getPlanningDateKey(new Date());
    beginSessionDraft({ date, week: getDraftWeek(date), chooseGuide: true });
  };

  const updateDraftDate = (date: string) => {
    setSessionDate(date);
    setDraftDateWasChosen(true);
    if (!draftPlanningOrigin && !editingSessionId) {
      const undatedPlanWeek = activeSessionClient?.planning.startDate ? undefined : selectedBlockWeek || undefined;
      setSelectedBlockWeek(getDraftWeek(date, undatedPlanWeek));
    }
  };

  const fatigueAlerts = calculateMuscleFatigue(getClientTrainingSessionInputs(activeSessionClient))
    .filter((item) => ["Rojo", "Naranja"].includes(item.status))
    .slice(0, 4);
  const planningLoadData = activeSessionClient ? getClientLoadData(activeSessionClient) : null;
  const planningActionAlerts = [
    ...(planningLoadData && planningLoadData.weeklyLoad >= 2200
      ? [{ label: "Carga interna semanal", tone: "high", value: `${Math.round(planningLoadData.weeklyLoad).toLocaleString("es-ES")} UA` }]
      : []),
    ...(planningLoadData && planningLoadData.acwrStatus !== "Controlado"
      ? [{ label: "ACWR", tone: planningLoadData.acwrStatus === "Alto" ? "high" : "moderate", value: planningLoadData.acwr.toFixed(2) }]
      : []),
    ...(planningLoadData && planningLoadData.hooperStatus !== "Controlado"
      ? [{ label: "Wellness", tone: planningLoadData.hooperStatus === "Alto" ? "high" : "moderate", value: `${planningLoadData.hooper}/25` }]
      : []),
    ...(activeSessionClient && activeSessionClient.hooper.sleep > 0 && activeSessionClient.hooper.sleep <= 2
      ? [{ label: "Sueño", tone: "moderate", value: `${activeSessionClient.hooper.sleep}/5` }]
      : []),
    ...(activeSessionClient && activeSessionClient.hooper.fatigue >= 4
      ? [{ label: "Fatiga", tone: "moderate", value: `${activeSessionClient.hooper.fatigue}/5` }]
      : []),
    ...(activeSessionClient?.injuries
      ? [{ label: "Molestias / limitaciones", tone: "moderate", value: "Registradas" }]
      : [])
  ];
  const cardioActivation = editingSession && getCoachDraftSessionType(editingSession.type) === "Cardio"
    ? (editingSession.plannedExercises ?? []).filter((exercise) => exercise.sessionBlock === "activation" || exercise.block === "activation")
    : [];
  const cardioEditorSteps = getCardioEditorSteps(sessionType);
  const sessionPanel = getSessionEditorPanel(sessionType, sessionWizardStep);
  const sessionWizardSteps = [
    { id: 0, label: "Datos básicos" },
    sessionType !== "Fuerza" ? { id: 1, label: "Calentamiento" } : { id: 1, label: "Activación", count: strengthExercises.filter((exercise) => exercise.sessionBlock === "activation").length },
    sessionType === "Mixta" ? { id: 2, label: "Bloques" } : sessionType === "Cardio" ? { id: 2, label: "Bloque principal" } : { id: 2, label: "Bloque principal", count: strengthExercises.filter((exercise) => exercise.sessionBlock === "main").length },
    { id: 3, label: "Bloque complementario", count: strengthExercises.filter((exercise) => exercise.sessionBlock === "complementary").length },
    { id: 4, label: "Revisión" }
  ].filter((step) => cardioEditorSteps.includes(step.id));
  useEffect(() => {
    if (client?.id) setSelectedSessionClientId(client.id);
  }, [client?.id]);
  useEffect(() => {
    if (!activeSessionClient || (!targetTrainingSession && !localEditSessionId)) return;
    if (targetTrainingSession?.viewSessionOnly ||
        (targetTrainingSession?.clientId && targetTrainingSession.clientId !== activeSessionClient.id)) return;

    const targetSessionId = targetTrainingSession?.sessionId ?? localEditSessionId;
    const existingSessionIndex = targetSessionId
      ? (activeSessionClient.sessionRecords ?? []).findIndex((session) => session.id === targetSessionId)
      : targetTrainingSession?.sessionIndex ?? -1;
    const existingSession = existingSessionIndex >= 0
      ? (activeSessionClient.sessionRecords ?? [])[existingSessionIndex]
      : null;

    if (existingSession?.id) {
      setSessionSendMessage("");
      setDraftPlanningOrigin(existingSession.planningOrigin);
      setShowPlanningGuidePicker(false);
      sessionSaved.current = false;
      const legacyExercises = (existingSession as ClientSessionRecord & { exercises?: ConnectedSessionExercise[] }).exercises ?? [];
      const sourceExercises = existingSession.plannedExercises?.length ? existingSession.plannedExercises : legacyExercises;
      setEditingSessionId(existingSession.id ?? null);
      setSessionWizardStep(0);
      setSessionDate(existingSession.date ?? "");
      setSessionType(getCoachDraftSessionType(existingSession.type));
      setSessionSummary(existingSession.summary ?? "");
      setSessionObservation(existingSession.athleteObservation ?? "");
      setSessionTargetRpe(String(existingSession.targetRpe ?? ""));
      setSelectedBlockWeek(existingSession.planningOrigin?.weekNumber || Number(existingSession.week) || 0);
      setSessionStrengthMethod(existingSession.strengthMethod ?? "rir");
      setSessionEnduranceMethod(existingSession.enduranceMethod ?? "zones");
      setSelectedResistanceMethodId(existingSession.resistanceMethodId ?? "");
      setSelectedResistanceSport(existingSession.resistanceSport ?? "generic");
      setTargetResistanceZoneId(existingSession.targetResistanceZoneId ?? "");
      setStrengthExercises(sourceExercises.map((exercise, index) => ({
        balanceConfiguration: normalizeBalanceExerciseConfiguration(exercise.balanceConfiguration),
        bandColor: exercise.bandColor ?? "",
        bandResistance: exercise.bandResistance ?? "",
        block: (exercise.block === "activation" || exercise.block === "main" || exercise.block === "auxiliary") ? exercise.block : "main",
        exerciseId: exercise.exerciseId ?? "",
        exerciseSearch: exercise.exerciseName ?? "",
        exerciseGroupId: exercise.exerciseGroupId ?? undefined,
        executionMode: exercise.executionMode ?? undefined,
        id: exercise.id ?? `exercise-${Date.now()}-${index}`,
        intensityMethod: exercise.intensityMethod ?? "",
        load: String(exercise.plannedLoad ?? ""),
        athleteObservation: exercise.athleteObservation ?? "",
        observation: exercise.observation ?? "",
        percent1RM: String(exercise.percent1RM ?? ""),
        prescriptionBlockId: exercise.prescriptionBlockId ?? undefined,
        prescriptionRole: exercise.prescriptionRole ?? undefined,
        prescriptionSource: exercise.prescriptionSource ?? "legacy",
        prescriptionMode: exercise.prescriptionMode ?? ((
          (exercise.setMethod && exercise.setMethod !== "straight") ||
          exercise.tempo ||
          (exercise.intensityMethod && exercise.intensityMethod !== "rir" && exercise.intensityMethod !== "rpe") ||
          exercise.videoUrl ||
          exercise.videoNote ||
          exercise.selectedEquipment ||
          exercise.selectedVariantId
        ) ? "custom" : "standard"),
        plannedSetReps: exercise.plannedSetReps,
        plannedSetLoads: exercise.plannedSetLoads,
        progressionVariable: exercise.progressionVariable,
        seriesTargetsExplicit: exercise.seriesTargetsExplicit,
        dropSets: exercise.dropSets,
        dropSetOrdinaryTargets: exercise.dropSetOrdinaryTargets,
        setMethod: exercise.setMethod ?? undefined,
        clusterConfig: exercise.clusterConfig ?? undefined,
        clusterRepsDraft: (exercise.clusterConfig?.repsPerMiniSet ?? []).join("+"),
        clusterRepsError: "",
        tempo: exercise.tempo ?? undefined,
        reps: String(exercise.plannedReps ?? ""),
        rest: formatPrescriptionRest(String(exercise.plannedRest ?? "")),
        restSource: exercise.restSource ?? (exercise.prescriptionSource === "default" ? "default" : "legacy"),
        selectedEquipment: exercise.selectedEquipment ?? "",
        selectedVariantId: exercise.selectedVariantId ?? "",
        selectedVariantName: exercise.selectedVariantName ?? "",
        sessionBlock: exercise.sessionBlock ?? (isMixedSessionType(existingSession.type) && isLegacyActivation(exercise) ? "activation" : undefined),
        sets: String(exercise.plannedSets ?? ""),
        targetRir: String(exercise.plannedRir ?? exercise.targetRir ?? ""),
        targetRpe: String(exercise.plannedRpe ?? ""),
        targetVelocity: String(exercise.targetVelocity ?? ""),
        videoNote: exercise.videoNote ?? "",
        videoUrl: exercise.videoUrl ?? ""
      })));
      setExerciseGroups(existingSession.exerciseGroups ?? []);
      setShowCardioCooldown(false);
      setMixedBlockOrder(existingSession.mixedBlockOrder ?? "strength-first");
      setShowMixedStrength(existingSession.mixedBlockOrder !== "cardio-first");
      setShowMixedCardio(existingSession.mixedBlockOrder === "cardio-first");
      setCardioPlanDraft(restoreCardioDraft(existingSession.cardioPlan, existingSession.resistanceSport));
      setCardioNotice("");
      setActiveSessionPanel("planner");
      setShowPlannerModal(true);
      if (targetTrainingSession) onConsumeTargetTrainingSession();
      setLocalEditSessionId(null);
      return;
    }

    if (targetTrainingSession && (
      targetTrainingSession.draftPlanningWeek !== undefined ||
      targetTrainingSession.draftSessionType ||
      targetTrainingSession.draftSessionSummary
    )) {
      const date = targetTrainingSession.sessionDate || getPlanningDateKey(new Date());
      beginSessionDraft({
        date,
        week: getDraftWeek(date, targetTrainingSession.draftPlanningWeek),
        summary: targetTrainingSession.draftSessionSummary,
        type: targetTrainingSession.draftSessionType,
        origin: targetTrainingSession.draftPlanningOrigin,
        chooseGuide: targetTrainingSession.choosePlanningGuide,
        dateWasChosen: Boolean(targetTrainingSession.sessionDate)
      });
      onConsumeTargetTrainingSession();
      return;
    }

    if (targetTrainingSession?.clientId === activeSessionClient.id) {
      setActiveSessionPanel("history");
    }
  }, [activeSessionClient, beginSessionDraft, getDraftWeek, localEditSessionId, onConsumeTargetTrainingSession, targetTrainingSession]);

  if (!activeSessionClient) {
    return (
      <div className="mt-5 xl:mt-6">
        <section className="rounded-md border border-line bg-white p-6 text-center shadow-soft">
          <p className="text-xs font-semibold uppercase text-ink/45">Sesiones</p>
          <h2 className="mt-1 text-xl font-semibold text-ink">Selecciona un deportista</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-ink/60">
            Elige un deportista para revisar sus sesiones anteriores o planificar una nueva sesión.
          </p>
          {clients.length > 0 ? (
            <div className="mx-auto mt-5 grid max-w-xl gap-3 sm:grid-cols-[1fr_auto]">
              <select
                className="h-11 rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                onChange={(event) => setSelectedSessionClientId(event.target.value)}
                value={selectedSessionClientId}
              >
                <option value="">Selecciona deportista</option>
                {clients.map((listedClient) => (
                  <option key={listedClient.id} value={listedClient.id}>{listedClient.name}</option>
                ))}
              </select>
              <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={onGoClients} type="button">
                Ir a Gestión
              </button>
            </div>
          ) : (
            <button className="mt-5 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={onGoClients} type="button">
              Ir a Gestión
            </button>
          )}
        </section>
      </div>
    );
  }

  const activeSessionAccessInfo = getClientAccessInfo(activeSessionClient);

  const moveExerciseFieldFocus = (
    event: React.KeyboardEvent<HTMLInputElement | HTMLSelectElement>,
    exerciseId: string,
    currentField: string
  ) => {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;

    const fields = ["sets", "reps", "load", "rest", "intensity"]
      .map((field) => document.querySelector<HTMLElement>(`[data-planner-field="${exerciseId}-${field}"]`))
      .filter((field) => field !== null);
    const currentIndex = fields.findIndex((field) => field.dataset.plannerField === `${exerciseId}-${currentField}`);
    const target = fields[currentIndex + (event.key === "ArrowRight" ? 1 : -1)];
    if (currentIndex < 0 || !target) return;

    event.preventDefault();
    target.focus();
  };
  const addStrengthExercise = (sessionBlock: SessionExerciseBlock) => {
    const block: StrengthSessionBlock = sessionBlock === "complementary" ? "auxiliary" : sessionBlock;
    const exerciseId = `exercise-${Date.now()}-${strengthExercises.length}`;
    setStrengthExercises((current) => [
      ...current,
      {
        bandColor: "",
        bandResistance: "",
        block,
        exerciseId: "",
        exerciseSearch: "",
        executionMode: "set_tracking",
        id: exerciseId,
        intensityMethod: "",
        load: "",
        observation: "",
        percent1RM: "",
        prescriptionMode: "standard",
        prescriptionSource: "custom",
        reps: "",
        rest: "",
        restSource: undefined,
        sessionBlock,
        setMethod: "straight",
        plannedSetReps: [],
        clusterConfig: { intraClusterRestSeconds: "", repsPerMiniSet: [] },
        clusterRepsDraft: "",
        clusterRepsError: "",
        tempo: undefined,
        sets: "",
        targetRir: "",
        targetRpe: "",
        targetVelocity: "",
        videoNote: "",
        videoUrl: ""
      }
    ]);
    setExpandedStrengthExerciseId(exerciseId);
  };
  const refreshGroupAfterRestChange = (exerciseId: string, rest: string) => {
    const exercise = strengthExercises.find((candidate) => candidate.id === exerciseId);
    if (!exercise?.exerciseGroupId || exercise.rest === rest) return;
    const groupId = exercise.exerciseGroupId;
    const memberRests = getExercisesForGroup(strengthExercises, groupId)
      .map((member) => member.id === exerciseId ? rest : member.rest);
    setExerciseGroups((groups) => groups.map((group) =>
      group.id === groupId ? refreshAutomaticGroupRests(group, memberRests) : group
    ));
  };
  const updateStrengthExercise = (
    exerciseId: string,
    updates: Partial<PlannedStrengthExerciseDraft>
  ) => {
    if (updates.rest !== undefined) refreshGroupAfterRestChange(exerciseId, updates.rest);
    setStrengthExercises((current) =>
      current.map((exercise) => exercise.id === exerciseId ? { ...exercise, ...updates } : exercise)
    );
  };
  const updateStrengthPrescription = (exerciseId: string, updates: Partial<PlannedStrengthExerciseDraft>) => {
    if (updates.rest !== undefined) refreshGroupAfterRestChange(exerciseId, updates.rest);
    setStrengthExercises((current) => current.map((exercise) => exercise.id === exerciseId ? {
      ...exercise,
      ...updates,
      prescriptionSource: exercise.prescriptionSource === "default" ? "custom" : exercise.prescriptionSource ?? "legacy"
    } : exercise));
  };
  const updateStrengthExerciseRest = (exerciseId: string, value: string, shouldFormat = false) => {
    updateStrengthPrescription(exerciseId, {
      rest: shouldFormat ? formatPrescriptionRest(value) : value,
      restSource: "custom"
    });
  };
  const updateClusterRepsDraft = (exerciseId: string, value: string) => {
    updateStrengthExercise(exerciseId, { clusterRepsDraft: value, clusterRepsError: "" });
  };
  const commitClusterRepsDraft = (exerciseId: string) => {
    const exercise = strengthExercises.find((candidate) => candidate.id === exerciseId);
    if (!exercise) return;
    const draft = exercise.clusterRepsDraft ?? (exercise.clusterConfig?.repsPerMiniSet ?? []).join("+");
    const parsed = parseClusterRepsInput(draft);
    if (!parsed.valid) {
      updateStrengthExercise(exerciseId, { clusterRepsDraft: draft, clusterRepsError: parsed.message });
      return;
    }
    updateStrengthPrescription(exerciseId, {
      clusterConfig: { ...exercise.clusterConfig, repsPerMiniSet: parsed.values },
      clusterRepsDraft: parsed.values.join("+"),
      clusterRepsError: ""
    });
  };
  const changeStrengthSetMethod = (exerciseId: string, setMethod: SetMethod) => {
    const exercise = strengthExercises.find((candidate) => candidate.id === exerciseId);
    if (!exercise || (exercise.setMethod ?? "straight") === setMethod) return;
    updateStrengthPrescription(exerciseId, {
      clusterConfig: exercise.clusterConfig ?? { intraClusterRestSeconds: "", repsPerMiniSet: [] },
      clusterRepsDraft: exercise.clusterRepsDraft ?? (exercise.clusterConfig?.repsPerMiniSet ?? []).join("+"),
      clusterRepsError: "",
      plannedSetReps: exercise.plannedSetReps ?? [],
      progressionVariable: isProgressiveMethod(setMethod) ? exercise.progressionVariable ?? "reps" : exercise.progressionVariable,
      prescriptionMode: "custom",
      ...(setMethod === "drop_set" || isProgressiveMethod(setMethod) ? { executionMode: "set_tracking" as const } : {}),
      setMethod
    });
  };
  const getRecommendationRest = (defaults?: PlanningPrescriptionDefault) =>
    defaults ? formatPrescriptionRest(getPrescriptionRange(defaults.restMinSeconds, defaults.restMaxSeconds)) : "";
  const applyStrengthRecommendation = (exercise: PlannedStrengthExerciseDraft) => {
    const defaults = getExerciseRecommendation(exercise.sessionBlock, exercise.prescriptionRole, exercise.prescriptionBlockId);
    if (!defaults) return;
    const reps = getPrescriptionRange(defaults.repsMin, defaults.repsMax);
    const restUpdate = getContextualExerciseRest(exercise.rest, exercise.restSource, getRecommendationRest(defaults));
    const rir = getPrescriptionRange(defaults.rirMin, defaults.rirMax);
    const rpe = getPrescriptionRange(defaults.rpeMin ?? "", defaults.rpeMax ?? "");
    const suggestedSets = defaults.sets || defaults.seriesReferenceMin || defaults.seriesReferenceMax;
    updateStrengthExercise(exercise.id, {
      prescriptionBlockId: exercise.prescriptionBlockId ?? (!guideGoal || guideGoal === blockGoal ? selectedSessionPlanningBlock?.id : undefined),
      prescriptionSource: "default",
      ...(reps ? { reps } : {}),
      ...restUpdate,
      ...(suggestedSets ? { sets: suggestedSets } : {}),
      ...(defaults.effortScale === "rpe" && rpe ? { intensityMethod: "rpe" as const, targetRir: "", targetRpe: rpe } : {}),
      ...(defaults.effortScale !== "rpe" && rir ? { intensityMethod: "rir" as const, targetRir: rir, targetRpe: "" } : {})
    });
  };
  const moveStrengthExercise = (exerciseId: string, direction: -1 | 1) => {
    setStrengthExercises((current) => {
      const sourceIndex = current.findIndex((exercise) => exercise.id === exerciseId);
      if (sourceIndex < 0) return current;
      const source = current[sourceIndex];
      const sourceGroupId = source.exerciseGroupId;
      const sameBlockIndexes = current
        .map((exercise, index) => ({ exercise, index }))
        .filter(({ exercise }) => exercise.sessionBlock === source.sessionBlock && exercise.exerciseGroupId === sourceGroupId)
        .map(({ index }) => index);
      const position = sameBlockIndexes.indexOf(sourceIndex);
      const targetIndex = sameBlockIndexes[position + direction];
      if (targetIndex === undefined) return current;
      const next = [...current];
      [next[sourceIndex], next[targetIndex]] = [next[targetIndex], next[sourceIndex]];
      return next;
    });
  };
  const selectStrengthLibraryExercise = (draftExerciseId: string, libraryExercise: ExerciseDefinition) => {
    const exercise = strengthExercises.find((candidate) => candidate.id === draftExerciseId);
    const defaults = exercise && exercise.prescriptionMode !== "custom"
      ? getExerciseRecommendation(exercise.sessionBlock, exercise.prescriptionRole, exercise.prescriptionBlockId)
      : undefined;
    const { equipmentOptions } = getExerciseVariantOptions(libraryExercise);
    const initialSelection = getExerciseSelectionAfterMaterialChange(libraryExercise, {},
      equipmentOptions.length === 1 ? equipmentOptions[0] : "");
    updateStrengthExercise(draftExerciseId, {
      ...(exercise ? getContextualExerciseRest(exercise.rest, exercise.restSource, getRecommendationRest(defaults)) : {}),
      balanceConfiguration: getDefaultBalanceExerciseConfiguration(libraryExercise.balanceConfigurationOptions),
      exerciseId: libraryExercise.id,
      exerciseSearch: libraryExercise.name,
      executionMode: exercise?.setMethod === "drop_set" || isProgressiveMethod(exercise?.setMethod)
        ? "set_tracking" : getDefaultSessionExerciseExecutionMode(libraryExercise.id),
      ...(exercise?.exerciseId !== libraryExercise.id ? initialSelection : undefined)
    });
  };
  const removeStrengthExercise = (exerciseId: string) => {
    setStrengthExercises((current) => {
      const cleaned = cleanupOrphanGroups(current.filter((exercise) => exercise.id !== exerciseId), exerciseGroups);
      setExerciseGroups(cleaned.groups);
      return cleaned.exercises;
    });
  };
  const toggleGroupExerciseSelection = (sessionBlock: SessionExerciseBlock, exerciseId: string) => {
    setGroupSelectionByBlock((current) => {
      const selected = current[sessionBlock] ?? [];
      return {
        ...current,
        [sessionBlock]: selected.includes(exerciseId) ? selected.filter((id) => id !== exerciseId) : [...selected, exerciseId]
      };
    });
  };
  const createExerciseGroup = (sessionBlock: SessionExerciseBlock) => {
    const selectedIds = groupSelectionByBlock[sessionBlock] ?? [];
    const method = groupMethodByBlock[sessionBlock] ?? "series";
    if (!isExerciseGroupCardinalityValid(method, selectedIds.length)) return;
    const selectedExercises = strengthExercises.filter((exercise) => selectedIds.includes(exercise.id));
    const restDefaults = getExerciseGroupRestDefaults(selectedExercises.map((exercise) => exercise.rest), method);
    const group: ExerciseGroup = {
      id: `exercise-group-${Date.now()}`,
      method,
      restBetweenExercises: restDefaults.restBetweenExercises,
      restBetweenExercisesSource: restDefaults.restBetweenExercises ? "default" : undefined,
      restBetweenRounds: restDefaults.restBetweenRounds,
      restBetweenRoundsSource: restDefaults.restBetweenRounds ? "default" : undefined,
      sessionBlock
    };
    const next = groupExercises(strengthExercises, exerciseGroups, group, selectedIds);
    setStrengthExercises(next.exercises);
    setExerciseGroups(next.groups);
    setGroupSelectionByBlock((current) => ({ ...current, [sessionBlock]: [] }));
    setGroupMethodByBlock((current) => ({ ...current, [sessionBlock]: "series" }));
    setGroupPickerBlock(null);
  };
  const updateExerciseGroup = (groupId: string, updates: Partial<ExerciseGroup>) => {
    setExerciseGroups((current) => current.map((group) => {
      if (group.id !== groupId) return group;
      if (!updates.method || updates.method === group.method) return { ...group, ...updates };
      const members = getExercisesForGroup(strengthExercises, groupId);
      if (!isExerciseGroupCardinalityValid(updates.method, members.length)) return group;
      return refreshAutomaticGroupRests({ ...group, ...updates }, members.map(({ rest }) => rest));
    }));
  };
  const restoreExerciseGroupRestDefaults = (groupId: string) => {
    const members = getExercisesForGroup(strengthExercises, groupId);
    const defaults = getExerciseGroupRestDefaults(members.map((exercise) => exercise.rest), exerciseGroups.find(({ id }) => id === groupId)?.method);
    updateExerciseGroup(groupId, {
      restBetweenExercises: defaults.restBetweenExercises,
      restBetweenExercisesSource: defaults.restBetweenExercises ? "default" : undefined,
      restBetweenRounds: defaults.restBetweenRounds,
      restBetweenRoundsSource: defaults.restBetweenRounds ? "default" : undefined
    });
  };
  const removeExerciseGroup = (groupId: string) => {
    const next = ungroupExercises(strengthExercises, exerciseGroups, groupId);
    setStrengthExercises(next.exercises);
    setExerciseGroups(next.groups);
  };
  const changeResistanceMethod = (id: string) => {
    const nextMethod = getResistanceMethodById(id);
    const selection = changeMethodZone(nextMethod ?? undefined, targetResistanceZoneId);
    if (sessionType === "Mixta" && nextMethod &&
        (selection.zone !== targetResistanceZoneId ||
          (cardioPlanDraft.prescription && cardioPlanDraft.prescription.kind !== getCardioMethodKind(nextMethod))) &&
        !window.confirm("La zona o la estructura de la prescripción puede cambiar con este método. ¿Quieres continuar?")) return;
    setSelectedResistanceMethodId(id);
    setTargetResistanceZoneId(selection.zone);
    setCardioNotice(selection.requiresZone ? "La zona anterior es incompatible. Selecciona una nueva zona de trabajo."
      : targetResistanceZoneId && !selection.zone ? "La zona anterior se ha retirado. Este método carece de una zona R documentada." : "");
  };

  const applyResistanceMethodTemplate = () => {
    if (!selectedResistanceMethod) return;
    const template = getMethodTemplate(selectedResistanceMethod, targetResistanceZoneId);
    const update = getTemplateUpdates(cardioPlanDraft.prescription, template.prescription);
    const changesDuration = template.durationMinutes !== undefined && Boolean(cardioPlanDraft.targetDurationMinutes)
      && Number(cardioPlanDraft.targetDurationMinutes) !== template.durationMinutes;
    const changesZone = Boolean(targetResistanceZoneId && targetResistanceZoneId !== template.zone);
    if ((update.wouldReplace || changesDuration || changesZone) &&
        !window.confirm("La plantilla cambiará valores existentes. ¿Quieres aplicarla?")) return;
    setCardioPlanDraft((current) => ({
      ...current,
      prescription: update.prescription,
      targetDurationMinutes: template.durationMinutes === undefined ? current.targetDurationMinutes : String(template.durationMinutes)
    }));
    setTargetResistanceZoneId(template.zone);
    setCardioNotice(template.zone || !getMethodWorkZones(selectedResistanceMethod).length ? "" : "Selecciona la zona de trabajo entre las opciones del método.");
  };

  const markSessionAsReviewed = (sessionIndex: number, reviewNotes = "") => {
    onUpdateClient({
      ...activeSessionClient,
      sessionRecords: (activeSessionClient.sessionRecords ?? []).map((session, index) =>
        index === sessionIndex
          ? {
              ...session,
              reviewedAt: new Date().toISOString(),
              reviewNotes,
              reviewStatus: "reviewed"
            }
          : session
      )
    });
  };
  const updateSessionTechniqueReview = (
    sessionIndex: number,
    exerciseIndex: number,
    review: TechniqueReview
  ) => {
    onUpdateClient({
      ...activeSessionClient,
      sessionRecords: (activeSessionClient.sessionRecords ?? []).map((session, index) => {
        if (index !== sessionIndex) return session;
        return {
          ...session,
          performedExercises: (session.performedExercises ?? []).map((exercise, performedIndex) =>
            performedIndex === exerciseIndex
              ? {
                  ...exercise,
                  techniqueReview: review
                }
              : exercise
          )
        };
      })
    });
  };
  const plannedTemplateExercises = strengthExercises.map((exercise) => ({
    balanceConfiguration: sanitizeBalanceExerciseConfiguration(
      getExerciseById(exercise.exerciseId)?.balanceConfigurationOptions,
      exercise.balanceConfiguration
    ),
    bandColor: exercise.bandColor || undefined,
    bandResistance: exercise.bandResistance || undefined,
    block: exercise.block,
    exerciseId: exercise.exerciseId,
    exerciseSearch: exercise.exerciseSearch,
    exerciseGroupId: exercise.exerciseGroupId,
    executionMode: exercise.executionMode,
    id: exercise.id,
    intensityMethod: exercise.intensityMethod,
    load: exercise.load,
    athleteObservation: exercise.athleteObservation?.trim() || undefined,
    observation: exercise.observation,
    percent1RM: exercise.percent1RM,
    prescriptionBlockId: exercise.prescriptionBlockId,
    prescriptionRole: exercise.prescriptionRole,
    prescriptionMode: exercise.prescriptionMode,
    prescriptionSource: exercise.prescriptionSource,
    sessionBlock: exercise.sessionBlock,
    plannedSetReps: exercise.plannedSetReps,
    plannedSetLoads: exercise.plannedSetLoads,
    progressionVariable: exercise.progressionVariable,
    seriesTargetsExplicit: exercise.seriesTargetsExplicit,
    dropSets: exercise.dropSets,
    dropSetOrdinaryTargets: exercise.dropSetOrdinaryTargets,
    setMethod: exercise.setMethod,
    clusterConfig: exercise.clusterConfig,
    tempo: exercise.tempo,
    reps: exercise.reps,
    rest: exercise.rest,
    restSource: exercise.restSource,
    selectedEquipment: exercise.selectedEquipment || undefined,
    selectedVariantId: exercise.selectedVariantId || undefined,
    selectedVariantName: exercise.selectedVariantName || undefined,
    sets: exercise.sets,
    targetRir: exercise.targetRir,
    targetRpe: exercise.targetRpe,
    targetVelocity: exercise.targetVelocity || undefined,
    videoNote: exercise.videoNote || undefined,
    videoUrl: exercise.videoUrl || undefined
  }));
  const sendSessionToAthlete = () => {
    if (sessionSaved.current) return;
    if (!sessionDate) {
      setSessionSendMessage("Selecciona una fecha antes de enviar la sesión.");
      return;
    }

    if (sessionType !== "Fuerza") {
      const warmupError = getCardioActivityError(cardioPlanDraft.warmup);
      if (warmupError) {
        setSessionWizardStep(1);
        setSessionSendMessage(warmupError);
        return;
      }
      const cooldownError = getCardioActivityError(cardioPlanDraft.cooldown, "cooldown");
      if (cooldownError) {
        setShowCardioCooldown(true);
        setSessionWizardStep(2);
        setSessionSendMessage(cooldownError);
        return;
      }
      const zones = getMethodWorkZones(selectedResistanceMethod ?? undefined);
      const legacySelection = Boolean(editingSession && editingSession.resistanceMethodId === selectedResistanceMethodId &&
        (editingSession.targetResistanceZoneId ?? "") === targetResistanceZoneId);
      if (zones.length && (!targetResistanceZoneId || !zones.includes(targetResistanceZoneId)) && !legacySelection) {
        setShowMixedCardio(true);
        setSessionWizardStep(2);
        setSessionSendMessage("Selecciona una zona de trabajo compatible con el método.");
        return;
      }
      if (!isCardioIntensityValid(cardioPlanDraft.prescription?.intensity)) {
        setShowMixedCardio(true);
        setSessionWizardStep(2);
        setSessionSendMessage("Revisa el valor y la escala de la intensidad prescrita.");
        return;
      }
      const { repetitions, sets } = cardioPlanDraft.prescription ?? {};
      if (selectedResistanceMethod && getCardioMethodKind(selectedResistanceMethod) === "intervals" &&
          ((repetitions !== undefined && !Number.isInteger(repetitions)) || (sets !== undefined && !Number.isInteger(sets)))) {
        setShowMixedCardio(true);
        setSessionWizardStep(2);
        setSessionSendMessage("Indica números enteros para las series y los intervalos.");
        return;
      }
    }

    if (sessionType !== "Cardio" && strengthExercises.some((exercise) => exercise.tempo && !isCompleteExerciseTempo(exercise.tempo))) {
      setSessionSendMessage("Completa las cuatro fases del tempo o quítalo antes de guardar.");
      return;
    }

    const invalidClusterExercise = sessionType === "Cardio" ? undefined : strengthExercises.find((exercise) => {
      if (exercise.setMethod !== "cluster") return false;
      const draft = exercise.clusterRepsDraft ?? (exercise.clusterConfig?.repsPerMiniSet ?? []).join("+");
      return !parseClusterRepsInput(draft).valid;
    });
    if (invalidClusterExercise) {
      setShowMixedStrength(true);
      setSessionWizardStep(sessionType === "Mixta" && invalidClusterExercise.sessionBlock === "activation" ? 1 : 2);
      setExpandedStrengthExerciseId(invalidClusterExercise.id);
      setSessionSendMessage("Completa una estructura cluster válida, por ejemplo 2+2+2.");
      return;
    }

    if (sessionType !== "Cardio") {
      for (const exercise of strengthExercises) {
        const error = getSetStructureError(exercise);
        if (!error) continue;
        setShowMixedStrength(true);
        setSessionWizardStep(exercise.sessionBlock === "activation" ? 1 : exercise.sessionBlock === "complementary" && sessionType === "Fuerza" ? 3 : 2);
        setExpandedStrengthExerciseId(exercise.id);
        setSessionSendMessage(error);
        return;
      }
    }

    const incompleteMainExercise = sessionType === "Cardio" ? undefined : strengthExercises.find((exercise) =>
      exercise.sessionBlock === "main" && !isContextualPrescriptionComplete(exercise)
    );
    if (incompleteMainExercise) {
      setShowMixedStrength(true);
      setSessionWizardStep(2);
      setExpandedStrengthExerciseId(incompleteMainExercise.id);
      setSessionSendMessage("Completa la prescripción de los ejercicios del bloque principal antes de guardar.");
      return;
    }

    const existingRecord = editingSession;
    if (editingSessionId && !existingRecord) {
      setSessionSendMessage("La sesión ya no está disponible.");
      return;
    }

    const records = activeSessionClient.sessionRecords;
    if (draftPlanningOrigin && findLinkedPlanningSession(records, draftPlanningOrigin, editingSessionId)) {
      setSessionSendMessage("Ya existe una sesión vinculada a esta guía. Ábrela para editarla.");
      return;
    }

    const sessionNumber = existingRecord?.sessionNumber ?? records.reduce(
      (highest, session) => (Number(session.week) || 0) === selectedBlockWeek
        ? Math.max(highest, Number(session.sessionNumber) || 0)
        : highest,
      0
    ) + 1;

    const plannedExercises: ConnectedSessionExercise[] = strengthExercises.map((exercise) => ({
      balanceConfiguration: sanitizeBalanceExerciseConfiguration(
        getExerciseById(exercise.exerciseId)?.balanceConfigurationOptions,
        exercise.balanceConfiguration
      ),
      block: exercise.block,
      bandColor: exercise.bandColor || undefined,
      bandResistance: exercise.bandResistance || undefined,
      exerciseId: exercise.exerciseId || null,
      exerciseName: getExerciseById(exercise.exerciseId)?.name ?? (exercise.exerciseSearch.trim() || "Ejercicio sin especificar"),
      exerciseGroupId: exercise.exerciseGroupId,
      executionMode: exercise.executionMode,
      id: exercise.id,
      intensityMethod: exercise.intensityMethod || undefined,
      athleteObservation: exercise.athleteObservation?.trim() || undefined,
      observation: exercise.observation,
      percent1RM: exercise.percent1RM,
      prescriptionBlockId: exercise.prescriptionBlockId,
      prescriptionRole: exercise.prescriptionRole,
      prescriptionMode: exercise.prescriptionMode,
      prescriptionSource: exercise.prescriptionSource ?? "legacy",
      sessionBlock: exercise.sessionBlock,
      plannedSetReps: exercise.plannedSetReps ? Array.from(exercise.plannedSetReps, (value) => value ?? null) : undefined,
      plannedSetLoads: exercise.plannedSetLoads ? Array.from(exercise.plannedSetLoads, (value) => value ?? null) : undefined,
      progressionVariable: exercise.progressionVariable,
      seriesTargetsExplicit: exercise.seriesTargetsExplicit,
      dropSets: exercise.dropSets,
      dropSetOrdinaryTargets: exercise.dropSetOrdinaryTargets,
      setMethod: exercise.setMethod,
      clusterConfig: exercise.clusterConfig ? {
        intraClusterRestSeconds: Number(exercise.clusterConfig.intraClusterRestSeconds) || undefined,
        repsPerMiniSet: exercise.setMethod === "cluster"
          ? parseClusterRepsInput(exercise.clusterRepsDraft ?? (exercise.clusterConfig.repsPerMiniSet ?? []).join("+")).values
          : (exercise.clusterConfig.repsPerMiniSet ?? []).map(Number).filter((value) => Number.isFinite(value) && value > 0)
      } : undefined,
      tempo: normalizeExerciseTempo(exercise.tempo),
      plannedLoad: exercise.load,
      plannedReps: exercise.reps,
      plannedRest: exercise.rest,
      restSource: exercise.restSource,
      plannedRir: exercise.targetRir,
      plannedRpe: exercise.targetRpe,
      plannedSets: exercise.sets,
      planningSlotId: existingRecord?.plannedExercises?.find((previous) => previous.id === exercise.id)?.planningSlotId,
      targetVelocity: exercise.targetVelocity,
      videoNote: exercise.videoNote || undefined,
      videoUrl: exercise.videoUrl || undefined,
      selectedEquipment: exercise.selectedEquipment || undefined,
      selectedVariantId: exercise.selectedVariantId || undefined,
      selectedVariantName: exercise.selectedVariantName || undefined,
      section: exercise.block
    }));
    const plannedRecord: ClientSessionRecord = {
      ...existingRecord,
      ...buildSessionCardioPrescription(sessionType, cardioPlanDraft, {
        method: selectedResistanceMethod,
        methodId: selectedResistanceMethodId,
        sport: selectedResistanceSport,
        zone: targetResistanceZoneId
      }, existingRecord?.cardioPlan),
      block: existingRecord ? existingRecord.block : selectedSessionPlanningBlock?.name ?? draftPlanningOrigin?.guide?.blockName,
      mixedBlockOrder: sessionType === "Mixta" ? mixedBlockOrder : undefined,
      completed: existingRecord?.completed ?? false,
      date: sessionDate,
      enduranceMethod: sessionEnduranceMethod,
      exerciseGroups,
      id: existingRecord?.id ?? `session-${createPlanningLocalId()}`,
      performedExercises: existingRecord?.performedExercises ?? [],
      plannedExercises,
      planningOrigin: existingRecord?.planningOrigin ?? draftPlanningOrigin,
      sessionNumber: existingRecord?.sessionNumber ?? sessionNumber,
      status: existingRecord?.status ?? "Planificada",
      strengthMethod: sessionStrengthMethod,
      summary: sessionSummary.trim() || "Sesión planificada",
      athleteObservation: sessionObservation.trim() || undefined,
      targetRpe: sessionTargetRpe,
      type: sessionType,
      week: existingRecord ? existingRecord.week : selectedBlockWeek || undefined,
      weekLabel: existingRecord ? existingRecord.weekLabel : selectedBlockWeek ? `Semana ${selectedBlockWeek}` : undefined
    };

    sessionSaved.current = true;
    const nextSessionRecords = editingSessionId
      ? (activeSessionClient.sessionRecords ?? []).map((session) => session.id === editingSessionId ? plannedRecord : session)
      : [plannedRecord, ...(activeSessionClient.sessionRecords ?? [])];
    onUpdateClient({
      ...activeSessionClient,
      sessionRecords: nextSessionRecords
    });
    setSessionSendMessage(editingSessionId ? "Sesión actualizada." : "Sesión enviada al deportista.");
    setShowPlannerModal(false);
    setActiveSessionPanel("history");
  };
  const resetTemplateForm = () => {
    setShowTemplateForm(false);
    setTemplateDescription("");
    setTemplateName("");
  };
  const saveCurrentSessionAsTemplate = () => {
    if (!templateName.trim()) return;
    if (!sessionSummary.trim() && plannedTemplateExercises.length === 0) return;

    setSessionTemplates((currentTemplates) => [
      {
        cardioPlanDraft: sessionType !== "Fuerza" ? cardioPlanDraft : undefined,
        mixedBlockOrder: sessionType === "Mixta" ? mixedBlockOrder : undefined,
        category: sessionType === "Cardio" ? "Resistencia" : sessionType === "Mixta" ? "Mixto" : "Fuerza",
        createdAt: new Date().toISOString(),
        description: templateDescription.trim(),
        durationApprox: cardioPlanDraft.targetDurationMinutes ? `${cardioPlanDraft.targetDurationMinutes} min` : undefined,
        enduranceMethod: sessionEnduranceMethod,
        exerciseGroups,
        id: `template-${Date.now()}`,
        name: templateName.trim(),
        objective: sessionSummary.trim(),
        resistanceMethodId: selectedResistanceMethodId || undefined,
        resistanceSport: sessionType !== "Fuerza" ? selectedResistanceSport : undefined,
        sessionType,
        strengthMethod: sessionStrengthMethod,
        strengthExercises: plannedTemplateExercises,
        summary: sessionSummary.trim(),
        targetResistanceZoneId: sessionType !== "Fuerza" ? targetResistanceZoneId || undefined : undefined,
        targetRpe: sessionTargetRpe,
      },
      ...currentTemplates
    ]);
    resetTemplateForm();
  };
  const loadSessionTemplate = (template: SessionTemplate) => {
    if (!canLoadSessionTemplate(sessionType, template.sessionType)) return;
    const hasCardioContent = Boolean(
      selectedResistanceMethodId ||
      targetResistanceZoneId ||
      sessionTargetRpe ||
      Object.values(cardioPlanDraft).some((value) => String(value).trim())
    );
    const hasCurrentContent =
      strengthExercises.length > 0 ||
      hasCardioContent ||
      Boolean(sessionSummary.trim() && sessionSummary !== plannedSession.title);

    if (hasCurrentContent && !window.confirm("Esto reemplazará el contenido actual de la sesión. ¿Quieres continuar?")) return;

    setSessionType(getCoachDraftSessionType(template.sessionType));
    setSessionWizardStep(0);
    setSessionStrengthMethod(template.strengthMethod ?? "rir");
    setSessionEnduranceMethod(template.enduranceMethod ?? "zones");
    setSessionSummary(template.summary);
    setSelectedResistanceMethodId(template.resistanceMethodId ?? "");
    setSelectedResistanceSport(template.resistanceSport ?? "generic");
    setCardioNotice("");
    setTargetResistanceZoneId(template.targetResistanceZoneId ?? "");
    setSessionTargetRpe(template.targetRpe ?? "");
    setShowCardioCooldown(false);
    setMixedBlockOrder(template.mixedBlockOrder ?? "strength-first");
    setShowMixedStrength(template.mixedBlockOrder !== "cardio-first");
    setShowMixedCardio(template.mixedBlockOrder === "cardio-first");
    setCardioPlanDraft(template.cardioPlanDraft ?? restoreCardioDraft(undefined, template.resistanceSport));
    setStrengthExercises(
      template.strengthExercises.map((exercise, index) => {
        const sessionBlock = exercise.sessionBlock ?? (
          exercise.block === "activation" ? "activation" : exercise.block === "auxiliary" ? "complementary" : exercise.block === "main" ? "main" : undefined
        );
        const prescriptionSource = "custom" as const;

        return {
          ...exercise,
          balanceConfiguration: normalizeBalanceExerciseConfiguration(exercise.balanceConfiguration),
          executionMode: exercise.executionMode ?? getDefaultSessionExerciseExecutionMode(exercise.exerciseId),
          id: `exercise-${Date.now()}-${index}`,
          intensityMethod: exercise.intensityMethod ?? "",
          bandColor: exercise.bandColor ?? "",
          bandResistance: exercise.bandResistance ?? "",
          percent1RM: exercise.percent1RM ?? "",
          clusterRepsDraft: (exercise.clusterConfig?.repsPerMiniSet ?? []).join("+"),
          clusterRepsError: "",
          prescriptionBlockId: undefined,
          prescriptionSource,
          rest: formatPrescriptionRest(exercise.rest ?? ""),
          restSource: exercise.restSource ?? (exercise.rest ? "legacy" : undefined),
          selectedEquipment: exercise.selectedEquipment ?? "",
          selectedVariantId: exercise.selectedVariantId ?? "",
          selectedVariantName: exercise.selectedVariantName ?? "",
          sessionBlock,
          targetRir: exercise.targetRir ?? "",
          targetRpe: exercise.targetRpe ?? "",
          targetVelocity: exercise.targetVelocity ?? "",
          videoNote: exercise.videoNote ?? "",
          videoUrl: exercise.videoUrl ?? ""
        };
      })
    );
    setExerciseGroups(template.exerciseGroups ?? []);
    setShowTemplateLibrary(false);
    setSessionSendMessage("Plantilla cargada. Revisa y ajusta antes de enviar.");
  };
  const deleteSessionTemplate = (templateId: string) => {
    setSessionTemplates((currentTemplates) => currentTemplates.filter((template) => template.id !== templateId));
  };
  const getExerciseIntensitySummary = (exercise: PlannedStrengthExerciseDraft) => {
    const method = exercise.intensityMethod || "rir";
    if (method === "rpe" && exercise.targetRpe) return `RPE ${exercise.targetRpe}`;
    if (method === "rir" && exercise.targetRir) return `RIR ${exercise.targetRir}`;
    if (method === "percent_1rm" && exercise.percent1RM) return `${exercise.percent1RM}%1RM`;
    if (method === "velocity" && exercise.targetVelocity) return `${exercise.targetVelocity} m/s`;
    return "";
  };
  const getExerciseSummaryLine = (exercise: PlannedStrengthExerciseDraft) => {
    const name = getExerciseById(exercise.exerciseId)?.name ?? (exercise.exerciseSearch.trim() || "Ejercicio sin especificar");
    const method = exercise.setMethod ?? "straight";
    const sequence = isProgressiveMethod(method) ? Array.from({ length: getPrescribedSetCount(exercise) }, (_, index) =>
      formatSetTargets(getSetTargets(exercise, index + 1)) || "—") : [];
    const clusterReps = (exercise.clusterConfig?.repsPerMiniSet ?? []).map(String).filter((value) => value.trim());
    const normalSeries = method === "drop_set" ? getDropSetCompanionTargets(exercise)
      .map(({ setNumber, target }) => `S${setNumber} · ${target}`) : [];
    const volume = method === "drop_set" ? [`${getPrescribedSetCount(exercise)} series`, ...normalSeries].join(" · ")
      : method === "cluster" && clusterReps.length > 0
      ? `${exercise.sets || "—"} × (${clusterReps.join("+")})`
      : (method === "ascending" || method === "descending") && sequence.length > 0
        ? `${exercise.sets || sequence.length} series · ${sequence.join(" → ")}`
        : [exercise.sets, exercise.reps].filter(Boolean).length === 2
          ? `${exercise.sets}×${exercise.reps}`
          : [exercise.sets ? `${exercise.sets} series` : "", exercise.reps ? `${exercise.reps} reps` : ""].filter(Boolean).join(" · ");
    const intensity = getExerciseIntensitySummary(exercise);
    const rest = exercise.rest ?? "";
    const intraClusterRest = method === "cluster" && exercise.clusterConfig?.intraClusterRestSeconds
      ? `${exercise.clusterConfig.intraClusterRestSeconds} s intra`
      : "";
    const tempo = formatExerciseTempo(exercise.tempo);
    const prescription = [volume, intensity, intraClusterRest, rest].filter(Boolean).join(" · ");
    const advanced = [method !== "straight" ? getSetMethodLabel(method) : "", tempo ? `Tempo ${tempo}` : ""].filter(Boolean).join(" · ");
    const bandSummary = formatExerciseElasticResistance(exercise);
    const selectionDisplay = getExerciseSelectionDisplay(getExerciseById(exercise.exerciseId), exercise);
    const variantLine = [
      selectionDisplay.equipment ? `Material: ${selectionDisplay.equipment}` : "",
      selectionDisplay.variant ? `Variante: ${selectionDisplay.variant}` : "",
      bandSummary
    ].filter(Boolean).join(" · ");

    return {
      advanced,
      main: [name, prescription].filter(Boolean).join(" · "),
      name,
      prescription,
      variant: variantLine
    };
  };
  const renderStrengthBlock = (sessionBlock: SessionExerciseBlock | "unclassified", title: string) => {
    const blockExercises = strengthExercises.filter((exercise) =>
      sessionBlock === "unclassified" ? !exercise.sessionBlock : exercise.sessionBlock === sessionBlock
    );
    const legacyBlock: StrengthSessionBlock = sessionBlock === "complementary" ? "auxiliary" : sessionBlock === "unclassified" ? "main" : sessionBlock;
    const isCollapsed = collapsedStrengthBlocks[legacyBlock];
    const blockLabel = title.toUpperCase();
    const exerciseCountLabel = `${blockExercises.length} ${blockExercises.length === 1 ? "ejercicio" : "ejercicios"}`;
    const validSeries = blockExercises.map((exercise) => Number(exercise.sets));
    const hasReliableSeriesTotal = validSeries.length > 0 && validSeries.every((sets) => Number.isFinite(sets) && sets > 0);
    const blockSummary = `${exerciseCountLabel}${hasReliableSeriesTotal ? ` · ${validSeries.reduce((total, sets) => total + sets, 0)} series` : ""}`;
    const sectionGroups = sessionBlock === "unclassified" ? [] : getExplicitGroupsForSection(exerciseGroups, sessionBlock, blockExercises);
    const groupSelection = sessionBlock === "unclassified" ? [] : groupSelectionByBlock[sessionBlock] ?? [];
    const groupPickerMethod = sessionBlock === "unclassified" ? "series" : groupMethodByBlock[sessionBlock] ?? "series";

    return (
      <section className="mt-5 rounded-md border border-line bg-panel/35 p-4">
        <div className="flex items-center justify-between gap-3">
          <button
            className="flex min-w-0 items-center gap-2 rounded-md px-1 py-1 text-left text-sm font-semibold uppercase tracking-wide text-ink transition hover:text-moss"
            onClick={() => setCollapsedStrengthBlocks((current) => ({ ...current, [legacyBlock]: !current[legacyBlock] }))}
            type="button"
          >
            <span className="text-lg leading-none">{isCollapsed ? "›" : "⌄"}</span>
            <span>{blockLabel} · {blockSummary}</span>
          </button>
          {sessionBlock !== "unclassified" ? (
            <div className="flex flex-wrap justify-end gap-2">
            {blockExercises.filter((exercise) => !exercise.exerciseGroupId).length >= 2 ? <button className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink/65" onClick={() => setGroupPickerBlock((current) => current === sessionBlock ? null : sessionBlock)} type="button">Agrupar ejercicios</button> : null}
            <button
              className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white"
              onClick={() => addStrengthExercise(sessionBlock)}
              type="button"
            >
              <Plus size={14} />
              Añadir ejercicio
            </button>
            </div>
          ) : null}
        </div>
        {!isCollapsed ? (
        <>
        {sessionBlock !== "unclassified" && groupPickerBlock === sessionBlock ? <div className="mt-3 rounded-md border border-line bg-white p-3">
          <p className="text-xs font-semibold text-ink">Selecciona al menos dos ejercicios independientes</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {blockExercises.filter((exercise) => !exercise.exerciseGroupId).map((exercise) => <label className="inline-flex items-center gap-2 rounded-md border border-line bg-panel/35 px-2.5 py-2 text-xs font-semibold text-ink/70" key={exercise.id}>
              <input checked={groupSelection.includes(exercise.id)} onChange={() => toggleGroupExerciseSelection(sessionBlock, exercise.id)} type="checkbox" />
              {(getExerciseById(exercise.exerciseId)?.name ?? exercise.exerciseSearch) || "Ejercicio sin especificar"}
            </label>)}
          </div>
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <ExerciseGroupMethodSelect count={groupSelection.length} method={groupPickerMethod} onChange={(method) => setGroupMethodByBlock((current) => ({ ...current, [sessionBlock]: method }))} />
            <button className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-40" disabled={!isExerciseGroupCardinalityValid(groupPickerMethod, groupSelection.length)} onClick={() => createExerciseGroup(sessionBlock)} type="button">Crear grupo</button>
            <button className="rounded-md border border-line px-3 py-1.5 text-xs font-semibold text-ink/60" onClick={() => setGroupPickerBlock(null)} type="button">Cancelar</button>
            {!isExerciseGroupCardinalityValid(groupPickerMethod, groupSelection.length) && groupSelection.length >= 2 ? <p className="basis-full text-xs font-semibold text-coral">{groupPickerMethod === "contrast" ? "Contraste requiere exactamente dos ejercicios." : "La selección no es compatible con este método."}</p> : null}
          </div>
        </div> : null}
        <div className="mt-4 grid gap-3">
          {blockExercises.length === 0 ? (
            <div className="rounded-md border border-dashed border-line bg-white px-4 py-5 text-sm font-medium text-ink/45">
              Sin ejercicios añadidos.
            </div>
          ) : blockExercises.map((exercise) => {
            const sessionSection = sessionBlock === "activation" ? "activation" : sessionBlock === "main" ? "main" : "accessory";
            const exerciseSuggestions = searchExercises(exercise.exerciseSearch, { section: sessionSection });
            const selectedLibraryExercise = getExerciseById(exercise.exerciseId);
            const effectiveIntensityMethod = exercise.intensityMethod ?? "";
            const variantOptions = selectedLibraryExercise
              ? getExerciseVariantOptions(selectedLibraryExercise, exercise)
              : null;
            const equipmentOptions = variantOptions?.equipmentOptions ?? [];
            const selectableVariants = variantOptions?.selectableTechnicalVariants ?? [];
            const hasUnknownVariant = variantOptions?.hasUnknownVariant ?? false;
            const conflictingMaterial = variantOptions?.conflictingMaterial ?? false;
            const selectedVariant = variantOptions?.selectedTechnicalVariant ?? null;
            const selectedEquipmentValue = variantOptions?.selectedEquipment ?? exercise.selectedEquipment ?? "";
            const hasElasticMaterial = isElasticExerciseMaterial(selectedEquipmentValue);
            const balanceOptions = selectedLibraryExercise?.balanceConfigurationOptions;
            const balanceConfiguration = exercise.balanceConfiguration ?? {};
            const compatiblePositions = balanceOptions
              ? getCompatibleBalanceAxisValues(balanceOptions, balanceConfiguration, "position", balanceOptions.positions ?? [])
              : [];
            const compatibleSurfaces = balanceOptions
              ? getCompatibleBalanceAxisValues(balanceOptions, balanceConfiguration, "surface", balanceOptions.surfaces ?? [])
              : [];
            const compatibleAdditionalTasks = balanceOptions
              ? getCompatibleBalanceAxisValues(balanceOptions, balanceConfiguration, "additionalTask", balanceOptions.additionalTasks ?? [])
              : [];
            const compatibleMovementPatterns = balanceOptions
              ? getCompatibleBalanceAxisValues(balanceOptions, balanceConfiguration, "movementPattern", balanceOptions.movementPatterns ?? [])
              : [];
            const compatibleDirections = balanceOptions
              ? getCompatibleBalanceAxisValues(balanceOptions, balanceConfiguration, "direction", balanceOptions.directions ?? [])
              : [];
            const compatibleDualTasks = balanceOptions
              ? getCompatibleBalanceAxisValues(balanceOptions, balanceConfiguration, "dualTask", balanceOptions.dualTasks ?? [])
              : [];
            const balanceRequiresSupervision = balanceConfigurationRequiresSupervision(balanceOptions, balanceConfiguration);
            const isExpanded = expandedStrengthExerciseId === exercise.id;
            const exerciseSummary = getExerciseSummaryLine(exercise);
            const prescriptionRules = getContextualPrescriptionRules(exercise.sessionBlock);
            const generalFields = getGeneralSetFieldVisibility(exercise.setMethod);
            const exerciseRecommendation = getExerciseRecommendation(exercise.sessionBlock, exercise.prescriptionRole, exercise.prescriptionBlockId);
            const isPrescriptionComplete = isContextualPrescriptionComplete(exercise);
            const sourceLabel = exercise.prescriptionSource === "default" ? "Default del mesociclo" : exercise.prescriptionSource === "custom" ? "Personalizado" : "Legacy";
            const group = exercise.exerciseGroupId ? sectionGroups.find((candidate) => candidate.id === exercise.exerciseGroupId) : undefined;
            const groupMembers = group ? getExercisesForGroup(blockExercises, group.id) : [];
            const groupLabel = group ? getGroupLabel(exerciseGroups, group.id, group.sessionBlock, blockExercises) : "";
            const groupPosition = group ? getExerciseGroupPosition(blockExercises, exercise) : null;
            const isFirstGroupMember = groupMembers[0]?.id === exercise.id;

            return (
            <div className={group ? "rounded-md border border-moss/20 bg-mint/20 p-2" : ""} key={exercise.id}>
            {group && isFirstGroupMember ? <div className="mb-2 rounded-md border border-line bg-white p-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs font-bold uppercase tracking-wide text-moss">{groupLabel} · {getExerciseGroupMethodLabel(group.method, groupMembers.length)}</p>
                <div className="flex flex-wrap items-center justify-end gap-2">
                  <ExerciseGroupMethodSelect count={groupMembers.length} method={group.method} onChange={(method) => updateExerciseGroup(group.id, { method })} />
                  <button className="text-xs font-semibold text-steel" onClick={() => restoreExerciseGroupRestDefaults(group.id)} type="button">Restaurar descansos</button>
                  <button className="text-xs font-semibold text-clay" onClick={() => removeExerciseGroup(group.id)} type="button">Desagrupar</button>
                </div>
              </div>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                <label className="text-[11px] font-semibold text-ink/55">Entre ejercicios {group.restBetweenExercisesSource ? <span className="font-normal text-ink/35">· {group.restBetweenExercisesSource === "default" ? "Default" : "Personalizado"}</span> : null}<input className="mt-1 h-9 w-full rounded-md border border-line bg-panel/35 px-2 text-sm font-semibold text-ink" inputMode="numeric" onBlur={(event) => updateExerciseGroup(group.id, { restBetweenExercises: formatPrescriptionRest(event.target.value), restBetweenExercisesSource: "custom" })} onChange={(event) => updateExerciseGroup(group.id, { restBetweenExercises: event.target.value, restBetweenExercisesSource: "custom" })} placeholder="MM:SS" value={group.restBetweenExercises ?? ""} /></label>
                <label className="text-[11px] font-semibold text-ink/55">Entre rondas {group.restBetweenRoundsSource ? <span className="font-normal text-ink/35">· {group.restBetweenRoundsSource === "default" ? "Default" : "Personalizado"}</span> : null}<input className="mt-1 h-9 w-full rounded-md border border-line bg-panel/35 px-2 text-sm font-semibold text-ink" inputMode="numeric" onBlur={(event) => updateExerciseGroup(group.id, { restBetweenRounds: formatPrescriptionRest(event.target.value), restBetweenRoundsSource: "custom" })} onChange={(event) => updateExerciseGroup(group.id, { restBetweenRounds: event.target.value, restBetweenRoundsSource: "custom" })} placeholder="MM:SS" value={group.restBetweenRounds ?? ""} /></label>
              </div>
            </div> : null}
            <article className="rounded-md border border-line bg-white p-3">
              <div className={`flex items-start gap-2 ${isExpanded ? "mb-3" : ""}`}>
                <div className="min-w-0 flex-1">
                  {exercise.exerciseId ? (
                    <button
                      aria-expanded={isExpanded}
                      className="w-full text-left"
                      onClick={() => setExpandedStrengthExerciseId((current) => current === exercise.id ? "" : exercise.id)}
                      type="button"
                    >
                      <span className="block truncate text-sm font-semibold text-ink">{group && groupPosition ? <span className="mr-2 text-moss">{groupLabel}{groupPosition}</span> : null}{exerciseSummary.name}</span>
                      <span className="mt-0.5 block text-[11px] font-semibold text-ink/45">{sourceLabel}</span>
                      {!isPrescriptionComplete ? <span className="mt-1 inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">Prescripción incompleta</span> : null}
                      {exerciseSummary.prescription ? <span className="mt-1 block text-sm font-medium text-ink/65">{exerciseSummary.prescription}</span> : null}
                      {exerciseSummary.advanced ? <span className="mt-1 block text-xs font-semibold text-steel">{exerciseSummary.advanced}</span> : null}
                      {!isExpanded && exercise.observation ? <span className="mt-1 block truncate text-xs font-medium text-ink/55">Nota · {exercise.observation}</span> : null}
                    </button>
                  ) : (
                    <div>
                      <input
                        aria-label="Buscar ejercicio"
                        className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                        onChange={(event) => updateStrengthExercise(exercise.id, { exerciseSearch: event.target.value })}
                        onFocus={() => setExpandedStrengthExerciseId(exercise.id)}
                        placeholder="Buscar ejercicio..."
                        type="search"
                        value={exercise.exerciseSearch}
                      />
                      {exercise.exerciseSearch && isExpanded ? (
                        <div className="mt-2 max-h-56 overflow-y-auto rounded-md border border-line bg-white shadow-soft">
                          {exerciseSuggestions.length > 0 ? exerciseSuggestions.map((libraryExercise) => (
                            <button
                              className="block w-full border-b border-line px-3 py-2 text-left last:border-b-0 hover:bg-panel/50"
                              key={libraryExercise.id}
                              onClick={() => selectStrengthLibraryExercise(exercise.id, libraryExercise)}
                              type="button"
                            >
                              <span className="block text-sm font-semibold text-ink">{libraryExercise.name}</span>
                              <span className="mt-0.5 block text-xs font-medium text-ink/55">{libraryExercise.pattern} · {libraryExercise.block} · {getExerciseVariantOptions(libraryExercise).compatibleMaterials.join(" / ")}</span>
                            </button>
                          )) : <p className="px-3 py-3 text-sm font-medium text-ink/50">Sin coincidencias.</p>}
                        </div>
                      ) : null}
                    </div>
                  )}
                </div>
                <div className="flex shrink-0 gap-1" aria-label="Acciones del ejercicio">
                  <button aria-label="Subir ejercicio" className="grid size-9 place-items-center rounded-md border border-line bg-white text-sm font-bold text-ink/60" onClick={() => moveStrengthExercise(exercise.id, -1)} title="Subir ejercicio" type="button">↑</button>
                  <button aria-label="Bajar ejercicio" className="grid size-9 place-items-center rounded-md border border-line bg-white text-sm font-bold text-ink/60" onClick={() => moveStrengthExercise(exercise.id, 1)} title="Bajar ejercicio" type="button">↓</button>
                  <button
                  aria-label="Eliminar ejercicio"
                  className="grid size-9 shrink-0 place-items-center rounded-md border border-line text-ink/45 transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                  onClick={() => removeStrengthExercise(exercise.id)}
                  title="Eliminar ejercicio"
                  type="button"
                >
                  <Trash2 size={16} />
                  </button>
                </div>
              </div>
              {isExpanded ? <>
              <div className="mb-3 flex flex-wrap items-center gap-2 rounded-md border border-line bg-panel/20 p-2">
                <span className="text-xs font-semibold text-ink/45">Prescripción</span>
                {(["standard", "custom"] as const).map((mode) => (
                  <button
                    className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold ${(exercise.prescriptionMode ?? "standard") === mode ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/60"}`}
                    key={mode}
                    onClick={() => updateStrengthExercise(exercise.id, { prescriptionMode: mode, ...(mode === "standard" ? { setMethod: "straight" } : {}) })}
                    type="button"
                  >
                    {mode === "standard" ? "Estándar" : "Personalizado"}
                  </button>
                ))}
                {!hasUnknownVariant && (equipmentOptions.length > 1 || (equipmentOptions.length === 1 && !selectedEquipmentValue)) && selectedLibraryExercise ? (
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink/50">
                    Material
                    <select
                      aria-invalid={conflictingMaterial || undefined}
                      className="h-8 rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink outline-none focus:border-moss"
                      onChange={(event) => {
                        const selection = getExerciseSelectionAfterMaterialChange(selectedLibraryExercise, exercise, event.target.value);
                        if (!selection) return;
                        updateStrengthExercise(exercise.id, {
                          ...selection,
                          ...(isElasticExerciseMaterial(selection.selectedEquipment) && materialsMatch(selectedEquipmentValue, selection.selectedEquipment)
                            ? {} : { bandColor: "", bandResistance: "" })
                        });
                      }}
                      value={selectedEquipmentValue}
                    >
                      <option value="">Seleccionar</option>
                      {equipmentOptions.map((equipment) => <option key={equipment} value={equipment} disabled={conflictingMaterial && equipment === selectedEquipmentValue}>{equipment}</option>)}
                    </select>
                  </label>
                ) : selectedEquipmentValue ? (
                  <span className="text-xs text-ink/65"><span className="font-semibold">Material</span> · {selectedEquipmentValue}</span>
                ) : null}
                {conflictingMaterial ? (
                  <span className="basis-full text-xs text-clay">El material guardado no es compatible con la variante. Elige un material compatible o quita la variante en Más opciones.</span>
                ) : null}
                {hasElasticMaterial ? <>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink/50">Color<select className="h-8 rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { bandColor: event.target.value })} value={exercise.bandColor ?? ""}><option value="">Sin especificar</option>{bandColorOptions.map((color) => <option key={color} value={color}>{color}</option>)}</select></label>
                  <label className="inline-flex items-center gap-2 text-xs font-semibold text-ink/50">Nivel elástico<input className="h-8 w-32 rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" list="session-elastic-resistance-levels" onChange={(event) => updateStrengthExercise(exercise.id, { bandResistance: event.target.value })} placeholder="Ej. Media" value={exercise.bandResistance ?? ""} /></label>
                </> : null}
                {exercise.exerciseId && exerciseRecommendation ? (
                  <button
                    className="rounded-md border border-moss/25 bg-mint px-3 py-2 text-xs font-semibold text-moss"
                    onClick={() => applyStrengthRecommendation(exercise)}
                    title={getPrescriptionDefaultSummary(exerciseRecommendation)}
                    type="button"
                  >{exercise.prescriptionSource === "default" ? "Reaplicar recomendación" : "Aplicar recomendación"}</button>
                ) : null}
              </div>
              {balanceOptions ? (
                <div className="mb-3 rounded-md border border-line bg-panel/20 p-2.5">
                  <div className="flex flex-wrap items-end gap-2">
                    <span className="pb-2 text-xs font-bold uppercase tracking-wide text-ink/45">Equilibrio</span>
                    {compatiblePositions.length ? <label className="min-w-36 flex-1 text-[11px] font-semibold text-ink/55">Posición<select className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, position: (event.target.value || undefined) as BalanceExerciseConfiguration["position"] } })} value={balanceConfiguration.position ?? ""}><option value="">Sin especificar</option>{compatiblePositions.map((value) => <option key={value} value={value}>{balancePositionLabels[value]}</option>)}</select></label> : null}
                    {compatibleSurfaces.length ? <label className="min-w-44 flex-1 text-[11px] font-semibold text-ink/55">Superficie<select className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, surface: (event.target.value || undefined) as BalanceExerciseConfiguration["surface"] } })} value={balanceConfiguration.surface ?? ""}><option value="">Sin especificar</option>{compatibleSurfaces.map((value) => <option key={value} value={value}>{balanceSurfaceLabels[value]}</option>)}</select></label> : null}
                    {compatibleDirections.length ? <label className="min-w-36 flex-1 text-[11px] font-semibold text-ink/55">Dirección<select className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, direction: (event.target.value || undefined) as BalanceExerciseConfiguration["direction"] } })} value={balanceConfiguration.direction ?? ""}><option value="">Sin especificar</option>{compatibleDirections.map((value) => <option key={value} value={value}>{balanceDirectionLabels[value]}</option>)}</select></label> : null}
                    {compatibleMovementPatterns.length ? <label className="min-w-44 flex-1 text-[11px] font-semibold text-ink/55">Patrón<select className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, movementPattern: (event.target.value || undefined) as BalanceExerciseConfiguration["movementPattern"] } })} value={balanceConfiguration.movementPattern ?? ""}><option value="">Sin especificar</option>{compatibleMovementPatterns.map((value) => <option key={value} value={value}>{balanceMovementPatternLabels[value]}</option>)}</select></label> : null}
                  </div>
                  {(compatibleAdditionalTasks.length || compatibleDualTasks.length || balanceOptions.movementOptions?.length || balanceOptions.supportsDistance || balanceOptions.supportsDuration) ? <details className="mt-2 border-t border-line pt-2"><summary className="cursor-pointer text-xs font-semibold text-steel">Opciones adicionales</summary><div className="mt-2 grid gap-2 sm:grid-cols-3">
                    {compatibleAdditionalTasks.length ? <label className="text-[11px] font-semibold text-ink/55">Tarea adicional<select className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, additionalTask: (event.target.value || undefined) as BalanceExerciseConfiguration["additionalTask"] } })} value={balanceConfiguration.additionalTask ?? ""}><option value="">Sin tarea adicional</option>{compatibleAdditionalTasks.map((value) => <option key={value} value={value}>{balanceAdditionalTaskLabels[value]}</option>)}</select></label> : null}
                    {compatibleDualTasks.length ? <label className="text-[11px] font-semibold text-ink/55">Doble tarea<select className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-xs font-semibold text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, dualTask: (event.target.value || undefined) as BalanceExerciseConfiguration["dualTask"] } })} value={balanceConfiguration.dualTask ?? ""}><option value="">Sin doble tarea</option>{compatibleDualTasks.map((value) => <option key={value} value={value}>{balanceDualTaskLabels[value]}</option>)}</select></label> : null}
                    {balanceOptions.supportsDuration ? <label className="text-[11px] font-semibold text-ink/55">Duración (s)<input className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-sm font-semibold text-ink" inputMode="numeric" min="1" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, durationSeconds: event.target.value ? Number(event.target.value) : undefined } })} type="number" value={balanceConfiguration.durationSeconds ?? ""} /></label> : null}
                    {balanceOptions.supportsDistance ? <label className="text-[11px] font-semibold text-ink/55">Distancia (m)<input className="mt-1 h-9 w-full rounded-md border border-line bg-white px-2 text-sm font-semibold text-ink" inputMode="numeric" min="1" onChange={(event) => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, distanceMeters: event.target.value ? Number(event.target.value) : undefined } })} type="number" value={balanceConfiguration.distanceMeters ?? ""} /></label> : null}
                    {balanceOptions.supportsRepetitions ? <p className="self-end pb-2 text-xs font-medium text-ink/45">Las repeticiones se prescriben en el control principal.</p> : null}
                    {balanceOptions.movementOptions?.length ? <fieldset className="sm:col-span-3"><legend className="text-[11px] font-semibold text-ink/55">Opciones técnicas</legend><div className="mt-1 flex flex-wrap gap-2">{balanceOptions.movementOptions.map((value) => { const selected = balanceConfiguration.movementOptions?.includes(value) ?? false; return <label className="inline-flex items-center gap-1.5 rounded-md border border-line bg-white px-2 py-1.5 text-xs font-semibold text-ink/65" key={value}><input checked={selected} onChange={() => updateStrengthExercise(exercise.id, { balanceConfiguration: { ...balanceConfiguration, movementOptions: selected ? balanceConfiguration.movementOptions?.filter((item) => item !== value) : [...(balanceConfiguration.movementOptions ?? []), value] } })} type="checkbox" />{balanceMovementOptionLabels[value]}</label>; })}</div></fieldset> : null}
                  </div></details> : null}
                  {balanceRequiresSupervision ? <p className="mt-2 rounded-md bg-amber-50 px-2.5 py-2 text-xs font-semibold text-amber-800">Esta configuración requiere supervisión directa y un entorno de protección.</p> : null}
                </div>
              ) : null}
              {selectedLibraryExercise && selectedVariant ? (
                <div className="mt-3 flex flex-wrap items-start gap-3">
                  {selectedVariant ? (
                    <div className="basis-full rounded-md border border-line bg-panel/35 p-3 text-xs font-medium text-ink/65">
                      <p className="font-semibold text-ink">
                        {selectedVariant.difficulty ? exerciseVariantDifficultyLabels[selectedVariant.difficulty] : "Variante"} · {exerciseVariantTypeLabels[selectedVariant.type]}
                      </p>
                      {selectedVariant.coachingNotes ? (
                        <p className="mt-1">{selectedVariant.coachingNotes}</p>
                      ) : selectedVariant.description ? (
                        <p className="mt-1">{selectedVariant.description}</p>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              ) : null}
              <div className="mt-3 grid grid-cols-2 gap-2 md:grid-cols-3 lg:grid-cols-6">
                {prescriptionRules.showAdvancedByDefault ? <label className="space-y-1 text-xs font-semibold text-ink/55">
                  Control de intensidad
                  <select
                    className="h-10 w-full rounded-md border border-line bg-panel/35 px-2 text-sm font-semibold text-ink outline-none focus:border-moss"
                    onChange={(event) =>
                      updateStrengthExercise(exercise.id, { intensityMethod: event.target.value as PlannedStrengthExerciseDraft["intensityMethod"] })
                    }
                    value={exercise.intensityMethod ?? ""}
                  >
                    <option value="">Sin objetivo de intensidad</option>
                    {strengthIntensityMethodOptions.filter((option) => exercise.prescriptionMode === "custom" || option.value === "rir" || option.value === "rpe").map((option) => (
                      <option key={option.value} value={option.value}>{option.label}</option>
                    ))}
                  </select>
                </label> : null}
                <label className="space-y-1 text-xs font-semibold text-ink/55">
                  Series
                  <input
                    className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                    data-planner-field={`${exercise.id}-sets`}
                    inputMode="numeric"
                    onChange={(event) => updateStrengthPrescription(exercise.id, { sets: event.target.value })}
                    onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "sets")}
                    type="text"
                    value={exercise.sets}
                  />
                </label>
                {generalFields.reps ? <label className="space-y-1 text-xs font-semibold text-ink/55">
                  Reps
                  <input
                    className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                    data-planner-field={`${exercise.id}-reps`}
                    inputMode="numeric"
                    onChange={(event) => updateStrengthPrescription(exercise.id, { reps: event.target.value })}
                    onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "reps")}
                    type="text"
                    value={exercise.reps}
                  />
                </label> : null}
                {prescriptionRules.showAdvancedByDefault ? <>{generalFields.load && (!hasElasticMaterial || exercise.load || ["kg", "external_load"].includes(effectiveIntensityMethod)) ? <label className="space-y-1 text-xs font-semibold text-ink/55">
                  {hasElasticMaterial ? "Carga adicional" : "Carga"}
                  <div className="flex h-10 overflow-hidden rounded-md border border-line bg-panel/35 focus-within:border-moss">
                    <input
                      className="min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold text-ink outline-none"
                      data-planner-field={`${exercise.id}-load`}
                      inputMode="decimal"
                      onChange={(event) => updateStrengthExercise(exercise.id, { load: event.target.value })}
                      onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "load")}
                      type="text"
                      value={exercise.load}
                    />
                    <span className="flex items-center bg-white px-2 text-xs font-semibold text-ink/50">kg</span>
                  </div>
                </label> : null}
                {!group ? <label className="space-y-1 text-xs font-semibold text-ink/55">
                  Descanso {exercise.restSource ? <span className="font-normal text-ink/35">· {exercise.restSource === "default" ? "Default" : exercise.restSource === "custom" ? "Personalizado" : "Existente"}</span> : null}
                  <input
                    className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                    data-planner-field={`${exercise.id}-rest`}
                    onChange={(event) => updateStrengthExerciseRest(exercise.id, event.target.value)}
                    onBlur={(event) => updateStrengthExerciseRest(exercise.id, event.target.value, true)}
                    onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "rest")}
                    inputMode="numeric"
                    placeholder="MM:SS"
                    value={exercise.rest}
                  />
                </label> : null}
                {effectiveIntensityMethod === "rpe" ? (
                  <label className="space-y-1 text-xs font-semibold text-ink/55">
                    RPE
                    <input
                      className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                      data-planner-field={`${exercise.id}-intensity`}
                      inputMode="decimal"
                      onChange={(event) => {
                        if (isPrescriptionIntensityInputAllowed(event.target.value, 1, 10)) updateStrengthPrescription(exercise.id, { targetRpe: event.target.value });
                      }}
                      onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "intensity")}
                      placeholder="1-10"
                      type="text"
                      value={exercise.targetRpe}
                    />
                  </label>
                ) : effectiveIntensityMethod === "percent_1rm" ? (
                  <label className="space-y-1 text-xs font-semibold text-ink/55">
                    %1RM
                    <input
                      className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                      data-planner-field={`${exercise.id}-intensity`}
                      inputMode="decimal"
                      onChange={(event) => updateStrengthPrescription(exercise.id, { percent1RM: event.target.value })}
                      onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "intensity")}
                      placeholder="%"
                      type="text"
                      value={exercise.percent1RM ?? ""}
                    />
                  </label>
                ) : effectiveIntensityMethod === "velocity" ? (
                  <label className="space-y-1 text-xs font-semibold text-ink/55">
                    Velocidad
                    <div className="flex h-10 overflow-hidden rounded-md border border-line bg-panel/35 focus-within:border-moss">
                      <input
                        className="min-w-0 flex-1 bg-transparent px-3 text-sm font-semibold text-ink outline-none"
                        data-planner-field={`${exercise.id}-intensity`}
                        inputMode="decimal"
                        onChange={(event) => updateStrengthPrescription(exercise.id, { targetVelocity: event.target.value })}
                        onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "intensity")}
                        placeholder="m/s"
                        type="text"
                        value={exercise.targetVelocity ?? ""}
                      />
                      <span className="flex items-center bg-white px-2 text-xs font-semibold text-ink/50">m/s</span>
                    </div>
                  </label>
                ) : effectiveIntensityMethod === "rir" ? (
                  <label className="space-y-1 text-xs font-semibold text-ink/55">
                    RIR
                    <input
                      className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                      data-planner-field={`${exercise.id}-intensity`}
                      inputMode="decimal"
                      onChange={(event) => {
                        if (isPrescriptionIntensityInputAllowed(event.target.value, 0, 6)) updateStrengthPrescription(exercise.id, { targetRir: event.target.value });
                      }}
                      onKeyDown={(event) => moveExerciseFieldFocus(event, exercise.id, "intensity")}
                      placeholder="0-6"
                      type="text"
                      value={exercise.targetRir}
                    />
                  </label>
                ) : null}</> : null}
              </div>
              {exercise.prescriptionMode === "custom" ? <section className="mt-3 border-t border-line pt-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-xs font-semibold text-ink/60">Estructura de series</p>
                  {generalFields.reps && exercise.reps ? (
                    <details className="group min-w-0">
                      <summary className="cursor-pointer list-none text-xs font-semibold text-steel">{exercise.reps} reps · Ver perfil</summary>
                      <div className="mt-2"><RepetitionSpectrum reps={exercise.reps} /></div>
                    </details>
                  ) : null}
                </div>
                <div className="mt-2 grid grid-cols-2 gap-2 xl:grid-cols-5">
                  {setMethodOptions.map((option) => {
                    const active = (exercise.setMethod ?? "straight") === option.id;
                    const heights = option.id === "ascending" ? [7, 12, 17, 22] : option.id === "descending" ? [22, 17, 12, 7] : option.id === "drop_set" ? [22, 14, 7] : [16, 16, 16, 16];
                    return (
                      <button
                        className={`flex min-h-24 flex-col rounded-md border p-2.5 text-left transition ${active ? "border-ink bg-ink text-white" : "border-line bg-white text-ink"}`}
                        key={option.id}
                        onClick={() => changeStrengthSetMethod(exercise.id, option.id)}
                        type="button"
                      >
                        <span className="text-xs font-semibold">{option.label}</span>
                        <span className="mt-2 flex h-6 items-end gap-1" aria-hidden="true">
                          {option.id === "cluster" ? [0, 1, 2].map((group) => (
                            <span className="flex items-end gap-0.5" key={group}>
                              <span className={`h-4 w-1.5 rounded-sm ${active ? "bg-white/85" : "bg-steel/70"}`} />
                              <span className={`h-4 w-1.5 rounded-sm ${active ? "bg-white/85" : "bg-steel/70"}`} />
                              {group < 2 ? <span className={`mx-0.5 mb-1 size-1 rounded-full ${active ? "bg-white/45" : "bg-ink/25"}`} /> : null}
                            </span>
                          )) : heights.map((height, index) => <span className={`w-1.5 rounded-sm ${active ? "bg-white/85" : "bg-steel/70"}`} key={index} style={{ height }} />)}
                        </span>
                        <span className={`mt-auto pt-1 text-[11px] leading-tight ${active ? "text-white/65" : "text-ink/50"}`}>{option.description}</span>
                      </button>
                    );
                  })}
                </div>
                <SetMethodFields exercise={exercise} elastic={hasElasticMaterial} onChange={(changes) => updateStrengthPrescription(exercise.id, changes)} />
                {exercise.setMethod === "cluster" ? (
                  <div className="mt-3 grid gap-2 sm:grid-cols-2">
                    <label className="text-xs font-semibold text-ink/55">
                      Estructura cluster
                      <input
                        aria-invalid={Boolean(exercise.clusterRepsError)}
                        className="mt-1 h-9 w-full rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink"
                        onBlur={() => commitClusterRepsDraft(exercise.id)}
                        onChange={(event) => updateClusterRepsDraft(exercise.id, event.target.value)}
                        placeholder="2+2+2"
                        value={exercise.clusterRepsDraft ?? (exercise.clusterConfig?.repsPerMiniSet ?? []).join("+")}
                      />
                      {exercise.clusterRepsError ? <span className="mt-1 block text-[11px] font-medium text-coral">{exercise.clusterRepsError}</span> : null}
                    </label>
                    <label className="text-xs font-semibold text-ink/55">Pausa intra-cluster<input className="mt-1 h-9 w-full rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink" inputMode="numeric" onChange={(event) => updateStrengthPrescription(exercise.id, { clusterConfig: { ...exercise.clusterConfig, intraClusterRestSeconds: event.target.value } })} placeholder="20 s" value={exercise.clusterConfig?.intraClusterRestSeconds ?? ""} /></label>
                  </div>
                ) : null}
              </section> : null}
              <details className="mt-3 border-t border-line pt-3">
                <summary className="cursor-pointer list-none text-xs font-semibold text-ink/60">
                  Más opciones
                </summary>
                {(selectableVariants.length > 0 || hasUnknownVariant || conflictingMaterial) && selectedLibraryExercise ? (
                  <label className="mt-2 block text-xs font-semibold text-ink/70">
                    Variante técnica o configuración
                    <select className="mt-1 block h-8 max-w-full rounded-md border border-line bg-white px-2 text-xs text-ink"
                      value={selectedVariant?.id ?? (hasUnknownVariant || conflictingMaterial ? "__historical__" : "")}
                      onChange={(event) => {
                        const variant = selectableVariants.find((item) => item.id === event.target.value);
                        const selection = getExerciseSelectionAfterTechnicalVariantChange(selectedLibraryExercise, exercise, variant ?? null);
                        if (!selection) return;
                        updateStrengthExercise(exercise.id, {
                          ...selection,
                          ...(isElasticExerciseMaterial(selection.selectedEquipment) && materialsMatch(selectedEquipmentValue, selection.selectedEquipment)
                            ? {} : { bandColor: "", bandResistance: "" })
                        });
                      }}>
                      <option value="">Sin variante técnica</option>
                      {hasUnknownVariant || (conflictingMaterial && !selectedVariant) ? (
                        <option value="__historical__" disabled>{exercise.selectedVariantName || variantOptions?.selectedMaterialVariant?.name || "Variante histórica"}</option>
                      ) : null}
                      {sortExerciseVariantsByDifficulty(selectableVariants).map((variant) => (
                        <option key={variant.id} value={variant.id} disabled={conflictingMaterial && variant.id === selectedVariant?.id}>{variant.name}</option>
                      ))}
                    </select>
                    {!conflictingMaterial && (selectedVariant || hasUnknownVariant) ? <span className="mt-1 block font-normal text-ink/55">Quita la variante para elegir otro material.</span> : null}
                  </label>
                ) : null}
                <div className="mt-3">
                  <div className="mb-2 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold text-ink">Tempo específico</p>
                      <p className="text-[11px] text-ink/45">{exercise.tempo ? formatExerciseTempo(exercise.tempo) || "Configuración incompleta" : "Sin especificar"}</p>
                    </div>
                    {!exercise.tempo ? (
                      <button
                        className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink/60"
                        onClick={() => updateStrengthPrescription(exercise.id, { prescriptionMode: "custom", tempo: { concentric: "", eccentric: "", postConcentricPause: "", postEccentricPause: "" } })}
                        type="button"
                      >
                        Configurar
                      </button>
                    ) : null}
                  </div>
                  {exercise.tempo ? (
                    <ExerciseTempoEditor
                      onChange={(tempo) => updateStrengthPrescription(exercise.id, { prescriptionMode: "custom", tempo })}
                      onRemove={() => updateStrengthPrescription(exercise.id, { prescriptionMode: "custom", tempo: undefined })}
                      tempo={exercise.tempo}
                    />
                  ) : null}
                </div>
                <div className="mt-3 grid gap-3">
                  <label className="space-y-1 text-xs font-semibold text-ink/70">
                    Enlace de técnica
                    <input className="h-9 w-full rounded-md border border-line bg-panel/35 px-3 text-sm text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { videoUrl: event.target.value })} placeholder="https://…" type="url" value={exercise.videoUrl ?? ""} />
                  </label>
                  <label className="space-y-1 text-xs font-semibold text-ink/70">
                    Observaciones
                    <textarea className="min-h-20 w-full rounded-md border border-line bg-panel/35 px-3 py-2 text-sm text-ink" onChange={(event) => updateStrengthExercise(exercise.id, { athleteObservation: event.target.value })} placeholder="Indicaciones visibles para el deportista" value={exercise.athleteObservation ?? ""} />
                  </label>
                </div>
              </details>
              </> : null}
            </article>
            </div>
            );
          })}
        </div>
        </>
        ) : null}
      </section>
    );
  };

  const cardioPrescriptionEditor = (
            <CardioPrescriptionEditor
              draft={cardioPlanDraft}
              mixed={sessionType === "Mixta"}
              method={selectedResistanceMethod}
              methods={completeResistanceMethods}
              notice={cardioNotice}
              onChange={(patch) => setCardioPlanDraft((current) => ({ ...current, ...patch }))}
              onMethod={changeResistanceMethod}
              onSport={(sport) => {
                setCardioPlanDraft((current) => ({ ...current, sport }));
                setSelectedResistanceSport(sport === "run" ? "running" : sport === "ride" ? "cycling" : sport === "swim" ? "swimming" : "generic");
              }}
              onTemplate={applyResistanceMethodTemplate}
              onZone={(zone) => { setTargetResistanceZoneId(zone); setCardioNotice(""); }}
              sport={selectedResistanceSport}
              suggested={suggestResistanceMethod(guideGoal ?? blockGoal, completeResistanceMethods)}
              workZone={targetResistanceZoneId}
            />
  );
  const cardioCooldownEditor = (
            <details className="mt-3 rounded-md border border-line bg-panel/25" open={showCardioCooldown}
              onToggle={(event) => setShowCardioCooldown(event.currentTarget.open)}>
              <summary className="flex cursor-pointer items-center gap-1.5 px-3 py-2 text-sm font-semibold text-ink [&::-webkit-details-marker]:hidden">
                <Plus size={14} aria-hidden="true" /> Vuelta a la calma
              </summary>
              <div className="border-t border-line px-3 py-2">
                <CardioActivityEditor
                  createId={createPlanningLocalId}
                  parts={cardioPlanDraft.cooldown ?? []}
                  phase="cooldown"
                  onChange={(cooldown) => {
                    setCardioPlanDraft((current) => ({ ...current, cooldown }));
                    setSessionSendMessage("");
                  }}
                />
              </div>
            </details>
  );
  const mixedSessionPlan = sessionType === "Mixta" ? (
    <MixedSessionPlan
      exercises={strengthExercises.map((exercise) => ({
        ...exercise,
        exerciseName: getExerciseById(exercise.exerciseId)?.name ?? exercise.exerciseSearch.trim()
      }))}
      groups={exerciseGroups}
      cardioPlan={buildCardioPlanFromDraft(cardioPlanDraft, selectedResistanceMethod)}
      cardioMethod={selectedResistanceMethod ? getResistanceMethodLabel(selectedResistanceMethod) : undefined}
      observation={sessionObservation}
      order={mixedBlockOrder}
      zone={targetResistanceZoneId.replace("_PLUS", "+")}
    />
  ) : null;

  return (
    <div className="mt-5 xl:mt-6">
      <datalist id="session-elastic-resistance-levels">
        {["Ligera", "Media", "Fuerte", "Muy fuerte"].map((level) => <option key={level} value={level} />)}
      </datalist>
      <div className="grid gap-3 lg:grid-cols-3">
        <div className="rounded-md border border-line border-l-clay border-l-4 bg-white p-4 shadow-soft">
          <p className="text-sm font-semibold text-ink">Lesiones / limitaciones</p>
          <p className="mt-2 text-sm text-ink/65">{activeSessionClient.injuries || "Sin lesiones registradas."}</p>
        </div>
        <div className="rounded-md border border-line border-l-coral border-l-4 bg-white p-4 shadow-soft">
          <p className="text-sm font-semibold text-ink">Fatiga muscular a vigilar</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {fatigueAlerts.length > 0 ? fatigueAlerts.map((item) => (
              <span className="rounded-md border border-line bg-panel/70 px-2 py-1 text-xs font-semibold text-coral" key={item.muscle}>
                {item.muscle} {item.fatigueScore}%
              </span>
            )) : (
              <span className="text-sm text-ink/65">Sin grupos en alerta alta.</span>
            )}
          </div>
        </div>
        <div className="rounded-md border border-line bg-white p-4 shadow-soft">
          <p className="text-sm font-semibold text-ink">Indicadores a vigilar</p>
          <div className="mt-2 flex flex-wrap gap-2">
            {planningActionAlerts.length > 0 ? planningActionAlerts.map((alert) => (
              <div
                className={`rounded-md border border-line bg-panel/70 px-2 py-1 text-xs font-semibold ${
                  alert.tone === "high" ? "text-coral" : "text-clay"
                }`}
                key={`${alert.label}-${alert.value}`}
              >
                {alert.label} {"\u00b7"} {alert.value}
              </div>
            )) : (
              <span className="text-sm font-medium text-ink/55">Sin alertas relevantes.</span>
            )}
          </div>
        </div>
      </div>

      <button
        className="mt-4 flex min-h-12 w-full items-center justify-center rounded-md bg-ink px-4 py-3 text-sm font-semibold text-white shadow-soft transition hover:bg-ink/90"
        onClick={openNewSession}
        type="button"
      >
        Planificar sesión
      </button>

      <section className="mt-5 rounded-md border border-line bg-white p-4 shadow-soft sm:p-5 xl:mt-6">
        {activeSessionPanel === "planner" && showPlannerModal ? (
        <div
          aria-labelledby="session-planner-modal-title"
          aria-modal="true"
          className="assessment-modal-overlay"
          onClick={() => {
            setShowPlannerModal(false);
            setActiveSessionPanel("history");
          }}
          role="dialog"
        >
          <div className="assessment-modal-panel max-w-7xl" onClick={(event) => event.stopPropagation()}>
            <header className="assessment-modal-header grid grid-cols-[minmax(0,1fr)_auto] items-start gap-2 px-4 py-3 sm:grid-cols-[minmax(0,1fr)_auto_auto] sm:px-5">
              <div>
                <h2 className="text-xl font-semibold text-ink" id="session-planner-modal-title">{editingSessionId ? "Editar sesión" : "Crear sesión"}</h2>
                <p className="mt-1 text-sm font-semibold text-moss">{editorContext}</p>
              </div>
              <label className="col-span-2 col-start-1 row-start-2 flex w-fit max-w-full flex-wrap items-center gap-2 text-xs font-semibold text-ink/70 sm:col-span-1 sm:col-start-2 sm:row-start-1">
                {showPlanningGuidePicker ? "Fecha de referencia" : "Fecha"}
                <input
                  className="h-9 max-w-full min-w-0 rounded-md border border-line bg-panel/35 px-2 text-sm text-ink outline-none focus:border-moss"
                  onChange={(event) => updateDraftDate(event.target.value)}
                  type="date"
                  value={sessionDate}
                />
              </label>
              <button
                aria-label="Cerrar planificador"
                className="col-start-2 row-start-1 grid size-9 shrink-0 sm:col-start-3 place-items-center rounded-md border border-line bg-white text-ink/60 transition hover:bg-panel hover:text-ink"
                onClick={() => {
                  setShowPlannerModal(false);
                  setActiveSessionPanel("history");
                }}
                type="button"
              >
                <X size={18} />
              </button>
            </header>
            <div className="assessment-modal-body px-5 py-5" key={showPlanningGuidePicker ? "planning-guide" : "session-editor"}>
              {showPlanningGuidePicker ? (
                <section aria-label="Sesiones previstas">
                  <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
                    <h3 className="font-semibold text-ink">Sesiones previstas</h3>
                  </div>
                  {selectedSessionPlanningBlock ? (
                    <PlanningGuideChoices
                      block={selectedSessionPlanningBlock}
                      days={getWeeklyGuideRows(selectedSessionPlanningBlock.weeklyTemplate)}
                      onChoose={(day) => {
                        const origin = createPlanningOrigin(selectedSessionPlanningBlock, selectedBlockWeek, day);
                        const suggestedDate = getPlanningGuideDate(activeSessionClient.planning.startDate, selectedBlockWeek, day.dayIndex);
                        beginSessionDraft({
                          date: draftDateWasChosen ? sessionDate : suggestedDate || sessionDate,
                          week: selectedBlockWeek,
                          origin,
                          summary: origin.guide?.sessionName,
                          type: origin.guide?.sessionType
                        });
                      }}
                      onOpenSession={(session) => {
                        if (session.id && getPlanningOccurrenceStatus(session) !== "Realizada") {
                          setLocalEditSessionId(session.id);
                        } else {
                          setViewingSession({ clientId: activeSessionClient.id, sessionId: session.id, sessionIndex: activeSessionClient.sessionRecords.indexOf(session) });
                          setShowPlannerModal(false);
                          setActiveSessionPanel("history");
                        }
                      }}
                      sessions={activeSessionClient.sessionRecords}
                      weekNumber={selectedBlockWeek}
                    />
                  ) : <p className="text-sm text-ink/60">No hay un mesociclo para esta fecha.</p>}
                  <button className="mt-4 rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink" onClick={() => setShowPlanningGuidePicker(false)} type="button">Sesión libre</button>
                </section>
              ) : <>
              {(draftPlanningOrigin && editorGuide) || editorProgressionStrategyIds.length ? (
                <details className="mb-3">
                  <summary className="inline-flex cursor-pointer list-none items-center gap-1.5 rounded-md border border-line bg-panel/25 px-2.5 py-1.5 text-xs font-semibold text-moss marker:hidden">
                    <BookOpen aria-hidden="true" size={14} />
                    Ver guía
                  </summary>
                  <div className="mt-1 w-fit max-w-full rounded-md border border-line bg-panel/30 px-3 py-2">
                    <PlanningGuideFields guide={editorGuide} progressionStrategyIds={editorProgressionStrategyIds} />
                  </div>
                </details>
              ) : null}
              <nav aria-label="Pasos de la sesión" className="mb-5 flex gap-2 overflow-x-auto pb-1">
                {sessionWizardSteps.map((step) => (
                  <button
                    className={`shrink-0 rounded-md border px-3 py-2 text-sm font-semibold transition ${sessionWizardStep === step.id ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/60 hover:text-ink"}`}
                    key={step.id}
                    onClick={() => setSessionWizardStep(step.id)}
                    type="button"
                  >
                    {step.label}{"count" in step ? ` · ${step.count}` : ""}
                  </button>
                ))}
              </nav>
        {activeSessionAccessInfo.status === "expired" ? (
          <div className="mt-4 rounded-md border border-line border-l-4 border-l-coral bg-panel/35 p-4">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink">Acceso finalizado</p>
                <p className="mt-1 text-sm text-ink/65">{activeSessionAccessInfo.text}</p>
              </div>
              <span className={`w-fit rounded-md border px-2.5 py-1 text-xs font-semibold ${activeSessionAccessInfo.badgeClass}`}>
                {activeSessionAccessInfo.label}
              </span>
            </div>
          </div>
        ) : null}

        {sessionWizardStep === 0 ? <section className="rounded-md border border-line bg-panel/35 p-4">
        <h3 className="mt-2 font-semibold text-ink">Datos básicos</h3>
        <div className="mt-3 grid gap-3 md:grid-cols-2">
          <label className="space-y-2 text-sm font-medium text-ink/75">
            Nombre / resumen de la sesión
            <input className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss" onChange={(event) => setSessionSummary(event.target.value)} placeholder="Ej: Fuerza tren inferior" value={sessionSummary} />
          </label>
          <label className="space-y-2 text-sm font-medium text-ink/75">
            Tipo de sesión
            <select
              className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
              onChange={(event) => {
                setSessionType(event.target.value as CoachSessionType);
                setSessionWizardStep(0);
              }}
              value={sessionType}
            >
              {Object.keys(coachSessionQuantifiers).map((type) => (
                <option key={type}>{type}</option>
              ))}
            </select>
          </label>
        </div>
        </section> : null}

        {sessionWizardStep === 0 && strengthRecommendation ? (
          <p className="mt-3 rounded-md border border-line bg-panel/30 px-3 py-2 text-sm text-ink/70">
            <span className="font-semibold text-ink">Sugerencia para el bloque principal</span> · {getPrescriptionDefaultSummary(strengthRecommendation)}
          </p>
        ) : null}

        {sessionWizardStep === 0 ? <section className="mt-4 rounded-md border border-line bg-panel/35 p-3">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
            <h3 className="text-sm font-semibold text-ink">Plantillas de sesión</h3>
            <div className="flex flex-wrap gap-2">
              <button
                className="inline-flex w-fit items-center justify-center rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink/70"
                onClick={() => setShowTemplateLibrary((current) => !current)}
                type="button"
              >
                Usar plantilla
              </button>
              <button
                className="inline-flex w-fit items-center justify-center rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white"
                onClick={() => setShowTemplateForm((current) => !current)}
                type="button"
              >
                Guardar como plantilla
              </button>
            </div>
          </div>

          {showTemplateLibrary ? (
            <div className="mt-4 rounded-md border border-line bg-white p-4">
              <div className="grid gap-3 md:grid-cols-[1fr_auto] md:items-center">
                <input
                  className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm text-ink outline-none focus:border-moss"
                  onChange={(event) => setTemplateSearchTerm(event.target.value)}
                  placeholder="Buscar plantilla"
                  value={templateSearchTerm}
                />
                <div className="flex flex-wrap gap-2">
                  {sessionTemplateCategories.map((category) => (
                    <button
                      className={`rounded-md border px-3 py-1.5 text-xs font-semibold ${
                        templateCategoryFilter === category
                          ? "border-ink bg-ink text-white"
                          : "border-line bg-panel/50 text-ink/60"
                      }`}
                      key={category}
                      onClick={() => setTemplateCategoryFilter(category)}
                      type="button"
                    >
                      {category}
                    </button>
                  ))}
                </div>
              </div>

              <div className="mt-4 space-y-5">
                <div>
                  <p className="text-xs font-semibold uppercase text-ink/45">Plantillas del sistema</p>
                  {visibleSystemTemplates.length > 0 ? (
                    <div className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {visibleSystemTemplates.map((template) => (
                        <article className="rounded-md border border-line bg-panel/35 p-4" key={template.id}>
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold text-ink">{template.name}</p>
                            <span className="rounded-md border border-line bg-white px-2 py-1 text-[11px] font-semibold uppercase text-ink/45">Sistema</span>
                          </div>
                          <p className="mt-1 text-sm text-ink/60">{template.description}</p>
                          <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold text-ink/55">
                            <span className="rounded-md border border-line bg-white px-2 py-1">{template.category}</span>
                            <span className="rounded-md border border-line bg-white px-2 py-1">{template.sessionType}</span>
                            {template.durationApprox ? <span className="rounded-md border border-line bg-white px-2 py-1">{template.durationApprox}</span> : null}
                          </div>
                          {template.objective ? <p className="mt-3 text-xs font-medium text-ink/50">{template.objective}</p> : null}
                          <button
                            className="mt-4 rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white"
                            onClick={() => loadSessionTemplate(template)}
                            type="button"
                          >
                            Cargar
                          </button>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 rounded-md border border-dashed border-line bg-panel/35 px-4 py-3 text-sm font-medium text-ink/45">No hay plantillas del sistema con ese filtro.</p>
                  )}
                </div>

                <div>
                  <p className="text-xs font-semibold uppercase text-ink/45">Mis plantillas guardadas</p>
                  {visibleCustomTemplates.length > 0 ? (
                    <div className="mt-2 grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                      {visibleCustomTemplates.map((template) => (
                        <article className="rounded-md border border-line bg-white p-4" key={template.id}>
                          <div className="flex items-start justify-between gap-3">
                            <p className="font-semibold text-ink">{template.name}</p>
                            <span className="rounded-md border border-line bg-panel/50 px-2 py-1 text-[11px] font-semibold uppercase text-ink/45">Propia</span>
                          </div>
                          {template.description ? (
                            <p className="mt-1 text-sm text-ink/60">{template.description}</p>
                          ) : null}
                          <p className="mt-2 text-xs font-semibold text-moss">
                            {template.sessionType} · {template.strengthExercises.length} ejercicios
                          </p>
                          <div className="mt-4 flex flex-wrap gap-2">
                            <button
                              className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white"
                              onClick={() => loadSessionTemplate(template)}
                              type="button"
                            >
                              Cargar
                            </button>
                            <button
                              className="rounded-md border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-semibold text-red-700"
                              onClick={() => deleteSessionTemplate(template.id)}
                              type="button"
                            >
                              Eliminar
                            </button>
                          </div>
                        </article>
                      ))}
                    </div>
                  ) : (
                    <p className="mt-2 rounded-md border border-dashed border-line bg-panel/35 px-4 py-3 text-sm font-medium text-ink/45">Todavía no hay plantillas propias con ese filtro.</p>
                  )}
                </div>
              </div>
            </div>
          ) : null}

          {showTemplateForm ? (
            <div className="mt-4 rounded-md border border-line bg-white p-4">
              <div className="grid gap-3 md:grid-cols-2">
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Nombre de plantilla
                  <input
                    className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setTemplateName(event.target.value)}
                    placeholder="Ej: Fuerza tren inferior"
                    value={templateName}
                  />
                </label>
                <label className="space-y-2 text-sm font-medium text-ink/75">
                  Descripción breve
                  <input
                    className="h-11 w-full rounded-md border border-line bg-panel/35 px-3 text-ink outline-none focus:border-moss"
                    onChange={(event) => setTemplateDescription(event.target.value)}
                    placeholder="Ej: Sentadilla + hinge + accesorios"
                    value={templateDescription}
                  />
                </label>
              </div>
              <div className="mt-3 flex flex-wrap gap-2">
                <button
                  className="rounded-md border border-line px-3 py-2 text-sm font-semibold text-ink/70"
                  onClick={resetTemplateForm}
                  type="button"
                >
                  Cancelar
                </button>
                <button
                  className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white"
                  onClick={saveCurrentSessionAsTemplate}
                  type="button"
                >
                  Guardar plantilla
                </button>
              </div>
            </div>
          ) : null}
        </section> : null}

        {sessionPanel === "strength" ? (
          <>
            {sessionWizardStep === 1 ? renderStrengthBlock("activation", "Activación") : null}
            {sessionWizardStep === 1 && strengthExercises.some((exercise) => !exercise.sessionBlock) ? renderStrengthBlock("unclassified", "Sin clasificar") : null}
            {sessionWizardStep === 2 ? renderStrengthBlock("main", "Bloque principal") : null}
            {sessionWizardStep === 3 ? renderStrengthBlock("complementary", "Bloque complementario") : null}
            {sessionWizardStep === 4 ? (
              <section className="mt-5 grid gap-3">
                <div className="rounded-md border border-line bg-white p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Datos básicos</p>
                    <button className="rounded-md border border-line bg-panel/50 px-3 py-1.5 text-xs font-semibold text-ink/70" onClick={() => setShowAthleteSessionPreview(true)} type="button">Ver como deportista</button>
                  </div>
                  <div className="mt-3 grid gap-2 sm:grid-cols-3">
                    <ClientInfoCard label="Sesión" value={sessionSummary.trim() || "Sin nombre"} />
                    <ClientInfoCard label="Fecha" value={sessionDate ? formatDisplayDate(sessionDate) : "Sin fecha"} />
                    <ClientInfoCard label="Tipo" value={sessionType} />
                  </div>
                  <p className="mt-3 text-xs text-ink/50">{editorContext}</p>
                </div>
                {(["activation", "main", "complementary", "unclassified"] as const).map((blockKey) => {
                  const labels = { activation: "Activación", main: "Bloque principal", complementary: "Bloque complementario", unclassified: "Sin clasificar" };
                  const exercises = strengthExercises.filter((exercise) => blockKey === "unclassified" ? !exercise.sessionBlock : exercise.sessionBlock === blockKey);
                  if (exercises.length === 0) return null;
                  return (
                    <div className="rounded-md border border-line bg-white p-4" key={blockKey}>
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">{labels[blockKey]} · {exercises.length}</p>
                        {blockKey !== "unclassified" ? <button className="text-xs font-semibold text-moss" onClick={() => setSessionWizardStep(blockKey === "activation" ? 1 : blockKey === "main" ? 2 : 3)} type="button">Editar {labels[blockKey].toLowerCase()}</button> : null}
                      </div>
                      <div className="mt-3 grid gap-2">
                        {exercises.map((exercise) => {
                          const summary = getExerciseSummaryLine(exercise);
                          const group = exercise.exerciseGroupId ? exerciseGroups.find((candidate) => candidate.id === exercise.exerciseGroupId) : undefined;
                          const groupLabel = group ? getGroupLabel(exerciseGroups, group.id, group.sessionBlock, exercises) : "";
                          const groupPosition = group ? getExerciseGroupPosition(exercises, exercise) : null;
                          return <div className="rounded-md bg-panel/35 px-3 py-2" key={exercise.id}><p className="text-sm font-semibold text-ink">{group && groupPosition ? <span className="mr-2 text-moss">{groupLabel}{groupPosition}</span> : null}{summary.name}</p>{summary.prescription ? <p className="mt-1 text-sm text-ink/65">{summary.prescription}</p> : null}{summary.advanced ? <p className="mt-1 text-xs font-semibold text-steel">{summary.advanced}</p> : null}<AthleteObservation observation={exercise.athleteObservation} /></div>;
                        })}
                      </div>
                    </div>
                  );
                })}
              </section>
            ) : null}
          </>
        ) : sessionPanel === "cardio-warmup" ? (
          <>
            <CardioActivityEditor
              allowHold={sessionType === "Mixta"}
              createId={createPlanningLocalId}
              parts={cardioPlanDraft.warmup ?? []}
              onChange={(warmup) => {
                setCardioPlanDraft((current) => ({ ...current, warmup }));
                setSessionSendMessage("");
              }}
            />
            {sessionType === "Mixta" && strengthExercises.some((exercise) => exercise.sessionBlock === "activation") ? renderStrengthBlock("activation", "Activación guardada") : null}
            {sessionType === "Cardio" && !cardioPlanDraft.warmup?.length && cardioActivation.length ? (
              <div className="mt-2 text-xs text-ink/70">
                <p className="font-semibold">Activación guardada</p>
                <ul className="mt-1 grid gap-1">
                  {cardioActivation.map((exercise, index) => (
                    <li key={exercise.id ?? index}>{[exercise.exerciseName, exercise.plannedSets, exercise.plannedReps, exercise.athleteObservation].filter(Boolean).join(" · ")}</li>
                  ))}
                </ul>
              </div>
            ) : null}
          </>
        ) : sessionPanel === "cardio-prescription" ? (
          <>
            {cardioPrescriptionEditor}
            {cardioCooldownEditor}
          </>
        ) : sessionPanel === "cardio-review" ? (
            <div className="mt-4 rounded-md border border-line bg-panel/30 p-4 text-sm">
              <h3 className="font-semibold text-ink">Resumen de cardio</h3>
              <CardioPhaseSummary className="mt-2" parts={cardioPlanDraft.warmup} />
              <h4 className="mt-2 text-sm font-semibold text-ink">Bloque principal</h4>
              <p>{[getResistanceMethodLabel(selectedResistanceMethod), targetResistanceZoneId.replace("_PLUS", "+"), cardioPlanDraft.targetDurationMinutes && `${cardioPlanDraft.targetDurationMinutes} min`, cardioPlanDraft.targetDistanceMeters && `${cardioPlanDraft.targetDistanceMeters} m`].filter(Boolean).join(" · ") || "Pendiente de prescripción"}</p>
              {getCardioPrescriptionLines(buildCardioPlanFromDraft(cardioPlanDraft, selectedResistanceMethod)?.prescription).map((line) => <p key={line}>{line}</p>)}
              <CardioPhaseSummary className="mt-3" phase="cooldown" parts={cardioPlanDraft.cooldown} />
              <AthleteSessionObservations observation={sessionObservation} cardioNotes={cardioPlanDraft.notes} />
              <button className="mt-2 text-xs font-semibold text-moss underline" onClick={() => setShowAthleteSessionPreview(true)} type="button">Vista del deportista</button>
            </div>
        ) : sessionPanel === "mixed" ? (
          <div className="mt-4 grid gap-2">
            <label className="flex flex-wrap items-center gap-2 text-sm font-semibold text-ink">
              Orden de los bloques
              <select className="rounded-md border border-line bg-panel/35 px-2 py-1 text-sm font-normal text-ink"
                onChange={(event) => {
                  const order = event.target.value as MixedBlockOrder;
                  setMixedBlockOrder(order);
                  setShowMixedStrength(order === "strength-first");
                  setShowMixedCardio(order === "cardio-first");
                }}
                value={mixedBlockOrder}>
                <option value="strength-first">Fuerza → Cardio</option>
                <option value="cardio-first">Cardio → Fuerza</option>
              </select>
            </label>
            <MixedSessionBlocks
              order={mixedBlockOrder}
              strength={
                <details className="rounded-md border border-line bg-panel/25" open={showMixedStrength} onToggle={(event) => setShowMixedStrength(event.currentTarget.open)}>
                  <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-ink">Fuerza</summary>
                  <div className="px-3 pb-3">
                    {renderStrengthBlock("main", "Principal")}
                    {renderStrengthBlock("complementary", "Complementario")}
                    {strengthExercises.some((exercise) => !exercise.sessionBlock) ? renderStrengthBlock("unclassified", "Sin clasificar") : null}
                  </div>
                </details>
              }
              cardio={
                <details className="rounded-md border border-line bg-panel/25" open={showMixedCardio} onToggle={(event) => setShowMixedCardio(event.currentTarget.open)}>
                  <summary className="cursor-pointer px-3 py-2 text-sm font-semibold text-ink">Cardio</summary>
                  <div className="px-3 pb-3">{cardioPrescriptionEditor}</div>
                </details>
              }
            />
            {cardioCooldownEditor}
          </div>
        ) : sessionPanel === "mixed-review" ? (
          <div className="mt-4">
            {mixedSessionPlan}
            <button className="mt-2 text-xs font-semibold text-moss underline" onClick={() => setShowAthleteSessionPreview(true)} type="button">Vista del deportista</button>
          </div>
        ) : null}

        {showAthleteSessionPreview ? (
          <div aria-labelledby="athlete-session-preview-title" aria-modal="true" className="fixed inset-0 z-[70] flex items-end justify-center bg-ink/55 p-2 backdrop-blur-sm sm:items-center sm:p-5" onClick={() => setShowAthleteSessionPreview(false)} role="dialog">
            <div className="max-h-[calc(100dvh-1rem)] w-full max-w-3xl overflow-y-auto rounded-xl border border-line bg-white p-4 shadow-soft sm:max-h-[90vh] sm:p-6" onClick={(event) => event.stopPropagation()}>
              <div className="flex items-start justify-between gap-3 border-b border-line pb-4">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wide text-moss">Sesión</p>
                  <h3 className="mt-1 text-xl font-semibold text-ink" id="athlete-session-preview-title">{sessionSummary.trim() || "Sesión planificada"}</h3>
                  <p className="mt-1 text-sm text-ink/55">{sessionDate ? formatDisplayDate(sessionDate) : "Fecha por definir"}</p>
                </div>
                <button aria-label="Cerrar previsualización" className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-panel text-ink" onClick={() => setShowAthleteSessionPreview(false)} type="button"><X size={17} /></button>
              </div>
              <div className="mt-5">
                {sessionType !== "Mixta" ? <AthleteSessionObservations observation={sessionObservation} cardioNotes={sessionType === "Cardio" ? cardioPlanDraft.notes : undefined} /> : null}
                {sessionType === "Cardio" ? (
                  <div className="space-y-2 text-sm text-ink/70">
                    <CardioPhaseSummary parts={cardioPlanDraft.warmup} />
                    <p className="font-semibold text-ink">Bloque principal</p>
                    <p>{[getResistanceMethodLabel(selectedResistanceMethod), targetResistanceZoneId.replace("_PLUS", "+"), cardioPlanDraft.targetDurationMinutes && `${cardioPlanDraft.targetDurationMinutes} min`, cardioPlanDraft.targetDistanceMeters && `${cardioPlanDraft.targetDistanceMeters} m`].filter(Boolean).join(" · ")}</p>
                    {getCardioPrescriptionLines(buildCardioPlanFromDraft(cardioPlanDraft, selectedResistanceMethod)?.prescription).map((line) => <p key={line}>{line}</p>)}
                    <CardioPhaseSummary phase="cooldown" parts={cardioPlanDraft.cooldown} />
                  </div>
                ) : sessionType === "Mixta" ? mixedSessionPlan : <AthleteSessionPlan exerciseGroups={exerciseGroups} exercises={strengthExercises} />}
              </div>
              <p className="mt-5 border-t border-line pt-3 text-xs text-ink/45">Previsualización. No guarda ni modifica la sesión.</p>
            </div>
          </div>
        ) : null}

        {sessionType !== "Cardio" && sessionWizardStep === 4 ? (
          <label className="mt-4 block text-sm font-semibold text-ink/70">
            Observaciones para el deportista
            <textarea rows={2} className="mt-1 block w-full rounded-md border border-line bg-white px-3 py-2 text-sm font-normal text-ink" value={sessionObservation} onChange={(event) => setSessionObservation(event.target.value)} />
          </label>
        ) : null}

        <footer className="sticky bottom-0 z-10 mt-5 flex items-center justify-between gap-3 border-t border-line bg-white/95 py-4 backdrop-blur">
          <button
            className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70 disabled:cursor-not-allowed disabled:opacity-40"
            disabled={sessionWizardStep === 0}
            onClick={() => setSessionWizardStep(cardioEditorSteps[cardioEditorSteps.indexOf(sessionWizardStep) - 1] ?? 0)}
            type="button"
          >
            Atrás
          </button>
          {sessionWizardStep < 4 ? (
            <button className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={() => setSessionWizardStep(cardioEditorSteps[cardioEditorSteps.indexOf(sessionWizardStep) + 1] ?? 4)} type="button">Continuar</button>
          ) : (
            <button className="flex items-center gap-2 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white" onClick={sendSessionToAthlete} type="button"><Send size={17} />Guardar sesión</button>
          )}
        </footer>
        {sessionSendMessage ? (
          <p className="mt-3 text-sm font-medium text-ink/65">{sessionSendMessage}</p>
        ) : null}
              </>}
            </div>
          </div>
        </div>
        ) : activeSessionPanel === "history" ? (
          <SessionHistoryPanel
            client={activeSessionClient}
            onConsumeTargetTrainingSession={viewingSession ? () => setViewingSession(null) : onConsumeTargetTrainingSession}
            onMarkSessionReviewed={markSessionAsReviewed}
            onEditSession={(sessionId) => setLocalEditSessionId(sessionId)}
            onPlanNewSession={openNewSession}
            onUpdateTechniqueReview={updateSessionTechniqueReview}
            targetTrainingSession={viewingSession ?? targetTrainingSession}
          />
        ) : (
          <div className="flex min-h-80 items-center justify-center rounded-md border border-dashed border-line bg-panel/35 p-8 text-center">
            <p className="text-sm font-semibold text-ink/55">
              Selecciona Planificar sesión o Sesiones anteriores.
            </p>
          </div>
        )}
      </section>

    </div>
  );
}

type ReviewSessionExercise = SessionExerciseInput & SetStructure & {
  materialSubstituted?: boolean;
  setMethod?: SetMethod | null;
  balanceConfiguration?: BalanceExerciseConfiguration | null;
  actualRest?: number | string | null;
  actualRpe?: number | string | null;
  athleteNotes?: string | null;
  bandColor?: string | null;
  bandResistance?: string | null;
  block?: string | null;
  exerciseRpe?: number | string | null;
  id?: string | null;
  name?: string | null;
  notes?: string | null;
  observation?: string | null;
  percent1RM?: number | string | null;
  plannedRest?: number | string | null;
  plannedRir?: number | string | null;
  plannedRpe?: number | string | null;
  perceivedExertion?: number | string | null;
  rest?: number | string | null;
  rir?: number | string | null;
  rpe?: number | string | null;
  section?: string | null;
  selectedEquipment?: string | null;
  selectedVariantId?: string | null;
  selectedVariantName?: string | null;
  setDetails?: SetRecord[];
  intensityMethod?: StrengthIntensityMethod | null;
  targetRir?: number | string | null;
  targetRpe?: number | string | null;
  targetVelocity?: number | string | null;
  techniqueReview?: TechniqueReview;
  techniqueVideoNote?: string | null;
  techniqueVideoUrl?: string | null;
  techniqueVideoView?: TechniqueVideoView | null;
  videoNote?: string | null;
  videoUrl?: string | null;
};

type SessionReviewStatus = "pending" | "reviewed";

type ReviewSessionRecord = ClientSessionRecord & {
  actualDurationMinutes?: number | string | null;
  athleteQuickFeedback?: "up" | "down" | null;
  athleteQuickFeedbackNote?: string | null;
  block?: string | null;
  cardioPlan?: CardioPlan;
  cardioResult?: ResistanceCardioResult;
  completed?: boolean;
  discomfort?: SessionDiscomfort;
  exercises?: ReviewSessionExercise[];
  finalNotes?: string | null;
  finalRpe?: number | string | null;
  mesocycle?: string | null;
  performedExercises?: ReviewSessionExercise[];
  plannedExercises?: ReviewSessionExercise[];
  resistanceMethodId?: string;
  reviewedAt?: string;
  reviewNotes?: string;
  reviewStatus?: SessionReviewStatus;
  sessionNumber?: number | string | null;
  srpe?: number | string | null;
  sRPE?: number | string | null;
  status?: string | null;
  week?: number | string | null;
  weekLabel?: string | null;
};

function hasDisplayValue(value: unknown) {
  return value !== null && value !== undefined && `${value}`.trim() !== "";
}

function getAthleteQuickFeedbackLabel(value?: "up" | "down" | null) {
  if (value === "up") return "👍 Feedback positivo";
  if (value === "down") return "👎 Feedback negativo";
  return "";
}

function displayValue(value: unknown, fallback = "Sin especificar") {
  return hasDisplayValue(value) ? `${value}` : fallback;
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

function formatDisplayTime(value?: string | null) {
  if (!value) return "";
  const rawValue = value.trim();
  const timeMatch = rawValue.match(/T?(\d{2}):(\d{2})/);
  return timeMatch ? `${timeMatch[1]}:${timeMatch[2]}` : "";
}

function formatDisplayDateTime(value?: string | null, fallback = "Sin fecha") {
  const date = formatDisplayDate(value, fallback);
  const time = formatDisplayTime(value);
  return time ? `${date} · ${time}` : date;
}

function getCardioConnectionLabel(status?: CardioConnectionStatus["status"]) {
  if (status === "connected") return "Conectado";
  if (status === "pending") return "Pendiente";
  return "No conectado";
}

function formatCardioSyncDate(value?: string) {
  if (!value) return "Sin sincronizar";
  return formatDisplayDateTime(value);
}

function formatDurationSeconds(seconds: number | null) {
  if (seconds === null) return "Sin datos";
  const minutes = Math.round(seconds / 60);
  return `${minutes} min`;
}

function formatCardioZones(timeInZones?: CardioResult["timeInZones"]) {
  if (!timeInZones) return [];
  return cardioZoneOptions
    .map((zone) => ({
      label: zone.label,
      seconds: timeInZones[zone.value] ?? 0
    }))
    .filter((zone) => zone.seconds > 0);
}

function parseResistanceNumber(value: unknown) {
  const parsed = Number(`${value ?? ""}`.replace(",", "."));
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

function formatResistanceDistance(distanceMeters?: number | string | null) {
  const meters = parseResistanceNumber(distanceMeters);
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
      return entry.reps;
    case "load":
      return entry.load;
    case "rest":
      return entry.actualRest ?? entry.rest;
    case "rir":
      return entry.rir ?? entry.targetRir;
  }
}

function parseReviewNumber(value: unknown) {
  const parsed = Number(`${value ?? ""}`.replace(",", "."));
  return Number.isFinite(parsed) ? parsed : null;
}

function formatReviewLoad(value: unknown) {
  if (!hasDisplayValue(value)) return "";
  const parsed = parseReviewNumber(value);
  if (parsed !== null) return parsed > 0 ? `${parsed.toLocaleString("es-ES")} kg` : "";
  return `${value}`;
}

function getSetDetailsReps(entry?: ReviewSessionExercise) {
  return (entry?.setDetails ?? [])
    .map(getRecordedSetReps)
    .filter((reps): reps is number => reps !== null && reps > 0);
}

function getExerciseMetaLabel(entry?: ReviewSessionExercise) {
  const bandSummary = formatExerciseElasticResistance(entry);
  const dropSummary = entry?.setDetails?.filter(({ segments }) => segments?.length).map((detail) => `S${detail.setNumber ?? "—"} · ${formatDropSetResult(detail)}`).join(" · ");
  const volume = entry?.setDetails?.length ? formatExternalVolume(getExternalVolume(entry)) : "";
  const selectionDisplay = getExerciseSelectionDisplay(getExerciseById(entry?.exerciseId ?? ""), entry ?? {});
  const meta = [
    selectionDisplay.equipment ? `${getExecutionMaterialLabel(entry)}: ${selectionDisplay.equipment}` : "",
    selectionDisplay.variant ? `Variante: ${selectionDisplay.variant}` : "",
    bandSummary,
    dropSummary,
    volume
  ].filter(Boolean);

  return meta.join(" · ");
}

function getExerciseDifferenceLabel(planned?: ReviewSessionExercise, performed?: ReviewSessionExercise) {
  if (!performed) return "Sin registro real";

  const structured = planned?.setMethod === "drop_set" || isProgressiveMethod(planned?.setMethod);
  const plannedSets = structured ? getPrescribedSetCount(planned) : parseReviewNumber(getPlannedValue(planned, "sets"));
  const performedSets = performed.setDetails?.length ? performed.setDetails.filter(isCompletedSet).length : parseReviewNumber(getPerformedValue(performed, "sets"));
  const plannedReps = parseReviewNumber(getPlannedValue(planned, "reps"));
  const setDetailsReps = getSetDetailsReps(performed).reduce((total, reps) => total + reps, 0);
  const performedReps = setDetailsReps > 0 ? setDetailsReps : parseReviewNumber(getPerformedValue(performed, "reps"));
  const plannedLoad = parseReviewNumber(getPlannedValue(planned, "load"));
  const performedLoad = parseReviewNumber(getPerformedValue(performed, "load"));
  const changes: string[] = [];

  if (plannedSets !== null && performedSets !== null && plannedSets !== performedSets) {
    changes.push(`${performedSets - plannedSets > 0 ? "+" : ""}${performedSets - plannedSets} series`);
  }

  const bounds = planned && isProgressiveMethod(planned.setMethod) ? getPrescribedRepsBounds(planned) : null;
  const expectedReps = bounds && performedReps !== null
    ? Math.max(bounds.minimum, Math.min(bounds.maximum, performedReps))
    : !structured && plannedReps !== null ? (plannedSets ?? 1) * plannedReps : null;
  if (expectedReps !== null && performedReps !== null && expectedReps !== performedReps) {
    const difference = performedReps - expectedReps;
    changes.push(`${difference > 0 ? "+" : ""}${difference} reps`);
  }

  if (!structured && !performed.materialSubstituted && plannedLoad !== null && performedLoad !== null && plannedLoad !== performedLoad) {
    changes.push(`${performedLoad - plannedLoad > 0 ? "+" : ""}${performedLoad - plannedLoad} carga`);
  }

  return changes.length > 0 ? changes.join(" · ") : "Dentro de lo previsto";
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
    (!session.planningOrigin && hasDisplayValue(session.notes)) ||
    (session.performedExercises?.length ?? 0) > 0
  );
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

function getSessionReviewStatus(session: ReviewSessionRecord): SessionReviewStatus | null {
  if (session.reviewStatus === "reviewed") return "reviewed";
  if (hasRealSessionData(session)) return "pending";
  return null;
}

function getSessionStatus(session: ReviewSessionRecord) {
  if (session.status) return session.status;
  if (session.completed || hasDisplayValue(session.duration) || hasDisplayValue(session.rpe) || hasDisplayValue(session.finalRpe)) {
    return "Completada";
  }
  if ((session.plannedExercises?.length ?? 0) > 0 || (session.exercises?.length ?? 0) > 0) return "Planificada";
  return "Pendiente";
}

function getStatusBadgeClass(status: string) {
  if (status === "Completada") return "border border-line bg-mint text-moss";
  if (status === "Planificada") return "border border-line bg-panel text-ink/70";
  return "border border-line bg-wheat text-ink";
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

type ReviewExerciseDetail = {
  blockLabel: string;
  differenceLabel: string;
  exerciseName: string;
  metaLabel: string;
  performedLabel: string;
  plannedLabel: string;
};

type ReviewFeedbackModal = {
  sessionIndex: number;
  sessionKey: string;
  suggestedReviewNotes: string;
};

function getReviewBlockKey(entry?: ReviewSessionExercise): StrengthSessionBlock {
  const rawBlock = `${entry?.block ?? entry?.section ?? ""}`.toLowerCase();
  if (rawBlock.includes("activ")) return "activation";
  if (rawBlock.includes("aux") || rawBlock.includes("opcional")) return "auxiliary";
  return "main";
}

function getReviewBlockLabel(block: StrengthSessionBlock) {
  if (block === "activation") return "ACTIVACI\u00d3N";
  if (block === "auxiliary") return "BLOQUE AUXILIAR / OPCIONAL";
  return "BLOQUE PRINCIPAL";
}

function getGroupedReviewRows(rows: Array<{ performed?: ReviewSessionExercise; planned?: ReviewSessionExercise }>) {
  const groups: Array<{
    block: StrengthSessionBlock;
    rows: Array<{ performed?: ReviewSessionExercise; planned?: ReviewSessionExercise; originalIndex: number }>;
  }> = [
    { block: "activation", rows: [] },
    { block: "main", rows: [] },
    { block: "auxiliary", rows: [] }
  ];

  rows.forEach((row, originalIndex) => {
    const block = getReviewBlockKey(row.performed ?? row.planned);
    groups.find((group) => group.block === block)?.rows.push({ ...row, originalIndex });
  });

  return groups.filter((group) => group.rows.length > 0);
}

function getCompactSetLabel(entry?: ReviewSessionExercise, source: "planned" | "performed" = "planned") {
  if (!entry) return "Sin datos";

  if (source === "planned" && entry.setMethod === "drop_set") {
    return [`${getPrescribedSetCount(entry)} series`, ...(entry.dropSets ?? []).map((set) => `S${set.setNumber} · ${formatDropSetCount(set.segments)}`),
      ...getDropSetCompanionTargets(entry).map(({ setNumber, target }) => `S${setNumber} · ${target}`)].join(" · ");
  }
  if (source === "planned" && isProgressiveMethod(entry.setMethod)) {
    return Array.from({ length: getPrescribedSetCount(entry) }, (_, index) =>
      `S${index + 1} · ${formatSetTargets(getSetTargets(entry, index + 1)) || "Sin objetivo específico"}`).join(" / ");
  }

  if (source === "performed") {
    if (entry.setDetails?.some(({ segments }) => segments?.length)) {
      return `${entry.setDetails.filter(isCompletedSet).length} series realizadas · ${getSetDetailsReps(entry).reduce((total, reps) => total + reps, 0)} reps totales`;
    }
    const setDetails = getSetDetailsReps(entry);
    if (setDetails.length > 0) {
      const allSame = setDetails.every((reps) => reps === setDetails[0]);
      return allSame ? `${setDetails.length}x${setDetails[0]}` : `${setDetails.length}x(${setDetails.join("/")})`;
    }
  }

  const sets = source === "planned" ? getPlannedValue(entry, "sets") : getPerformedValue(entry, "sets");
  const reps = source === "planned" ? getPlannedValue(entry, "reps") : getPerformedValue(entry, "reps");

  if (hasDisplayValue(sets) && hasDisplayValue(reps)) return `${sets}x${reps}`;
  if (hasDisplayValue(reps)) return `${reps} reps`;
  return "Sin datos";
}

function getReviewExerciseRpe(entry?: ReviewSessionExercise) {
  if (entry?.exerciseEffort?.type === "rpe") return entry.exerciseEffort.value;
  return entry?.exerciseRpe ?? entry?.rpe ?? entry?.actualRpe ?? entry?.perceivedExertion;
}

function getReviewExerciseRir(entry?: ReviewSessionExercise) {
  if (entry?.exerciseEffort?.type === "rir") return entry.exerciseEffort.value;
  return getPerformedValue(entry, "rir");
}

function getReviewIntensityMethod(planned?: ReviewSessionExercise, performed?: ReviewSessionExercise): StrengthIntensityMethod | null {
  const explicitMethod = performed?.intensityMethod ?? planned?.intensityMethod;
  if (explicitMethod) return explicitMethod;
  if (hasDisplayValue(performed?.targetVelocity ?? planned?.targetVelocity)) return "velocity";
  if (hasDisplayValue(planned?.percent1RM ?? performed?.percent1RM)) return "percent_1rm";
  if (hasDisplayValue(planned?.plannedRpe ?? planned?.targetRpe ?? getReviewExerciseRpe(performed))) return "rpe";
  if (hasDisplayValue(getPlannedValue(planned, "rir") ?? getPerformedValue(performed, "rir"))) return "rir";
  if (hasDisplayValue(getPlannedValue(planned, "load") ?? getPerformedValue(performed, "load"))) return "kg";
  return null;
}

function getReviewIntensityLabel(planned?: ReviewSessionExercise, performed?: ReviewSessionExercise, source: "planned" | "performed" = "performed") {
  const method = getReviewIntensityMethod(planned, performed);

  if (method === "velocity") {
    const value = planned?.targetVelocity ?? performed?.targetVelocity;
    return hasDisplayValue(value) ? `Velocidad: ${value} m/s` : "";
  }

  if (method === "percent_1rm") {
    const value = planned?.percent1RM ?? performed?.percent1RM;
    return hasDisplayValue(value) ? `%1RM: ${value}%` : "";
  }

  if (method === "rpe") {
    const value = source === "planned"
      ? planned?.plannedRpe ?? planned?.targetRpe
      : getReviewExerciseRpe(performed);
    return hasDisplayValue(value) ? `RPE: ${value}` : "";
  }

  if (method === "rir") {
    const value = source === "planned" ? getPlannedValue(planned, "rir") : getReviewExerciseRir(performed);
    return hasDisplayValue(value) ? `RIR: ${value}` : "";
  }

  if (method === "kg" || method === "external_load") {
    const value = source === "planned" ? getPlannedValue(planned, "load") : getPerformedValue(performed, "load");
    const loadLabel = formatReviewLoad(value);
    return loadLabel ? `Carga: ${loadLabel}` : "";
  }

  return "";
}

function getRpeToneClass(value: unknown) {
  const parsed = Number(`${value ?? ""}`.replace(",", "."));
  if (!Number.isFinite(parsed)) return "border-line bg-panel/70 text-ink/65";
  if (parsed <= 3) return "border-moss/30 bg-mint text-moss";
  if (parsed <= 6) return "border-wheat bg-wheat/70 text-ink";
  if (parsed <= 8) return "border-clay/25 bg-clay/10 text-clay";
  return "border-red-300 bg-red-50 text-red-700";
}

function getRirToneClass(value: unknown) {
  const parsed = Number(`${value ?? ""}`.replace(",", "."));
  if (!Number.isFinite(parsed)) return "border-line bg-panel/70 text-ink/65";
  if (parsed >= 5) return "border-moss/30 bg-mint text-moss";
  if (parsed >= 3) return "border-wheat bg-wheat/70 text-ink";
  if (parsed >= 1) return "border-clay/25 bg-clay/10 text-clay";
  return "border-red-300 bg-red-50 text-red-700";
}

function getReviewIntensityToneClass(label: string) {
  const value = label.match(/[-+]?\d+(?:[,.]\d+)?/)?.[0];
  if (label.startsWith("RPE")) return getRpeToneClass(value);
  if (label.startsWith("RIR")) return getRirToneClass(value);
  return "border-line bg-panel/70 text-ink/65";
}

function getCompactExerciseLabel(planned?: ReviewSessionExercise, performed?: ReviewSessionExercise, source: "planned" | "performed" = "planned") {
  const entry = source === "planned" ? planned : performed;
  if (!entry) return source === "planned" ? "Sin datos planificados" : "Sin registro real";
  const structured = entry.setMethod === "drop_set" || isProgressiveMethod(entry.setMethod);
  const pieces = [
    getCompactSetLabel(entry, source),
    source === "planned" && !structured ? formatReviewLoad(getPlannedValue(entry, "load")) : "",
    source === "performed" && !structured ? formatReviewLoad(getPerformedValue(entry, "load")) : "",
    getReviewIntensityLabel(planned, performed, source)
  ].filter(Boolean);

  return pieces.length > 0 ? pieces.join(" \u00b7 ") : source === "planned" ? "Sin datos planificados" : "Sin registro real";
}

function getSessionHistoryTypeMeta(session: ReviewSessionRecord) {
  const label = `${session.type ?? ""} ${session.summary ?? ""}`.toLowerCase();

  if (label.includes("concurrent") || label.includes("mixt")) {
    return { dotClass: "bg-clay", label: "Concurrente" };
  }
  if (label.includes("resistencia") || label.includes("cardio") || label.includes("z2") || label.includes("series")) {
    return { dotClass: "bg-steel", label: "Resistencia" };
  }
  if (label.includes("descanso") || label.includes("recovery") || label.includes("recuperaci")) {
    return { dotClass: "bg-moss", label: "Descanso activo" };
  }
  if (label.includes("fuerza") || label.includes("strength")) {
    return { dotClass: "bg-indigo-500", label: "Fuerza" };
  }

  return { dotClass: "bg-ink/35", label: "Otro" };
}

function getSessionHistoryTitle(session: ReviewSessionRecord) {
  const typeMeta = getSessionHistoryTypeMeta(session);
  const summary = hasDisplayValue(session.summary) ? `${session.summary}` : "";
  const normalizedSummary = summary.toLowerCase();

  if (!summary) return typeMeta.label;
  if (normalizedSummary.includes(typeMeta.label.toLowerCase())) return summary;
  return `${typeMeta.label} · ${summary}`;
}

function SessionHistoryPanel({
  client,
  onConsumeTargetTrainingSession,
  onEditSession,
  onMarkSessionReviewed,
  onPlanNewSession,
  onUpdateTechniqueReview,
  targetTrainingSession
}: {
  client: CoachClient;
  onConsumeTargetTrainingSession: () => void;
  onEditSession: (sessionId: string) => void;
  onMarkSessionReviewed: (sessionIndex: number, reviewNotes?: string) => void;
  onPlanNewSession: () => void;
  onUpdateTechniqueReview: (sessionIndex: number, exerciseIndex: number, review: TechniqueReview) => void;
  targetTrainingSession: TargetTrainingSession | null;
}) {
  const [openSessionKey, setOpenSessionKey] = useState("");
  const [executionDetail, setExecutionDetail] = useState<{ block: SessionComparisonBlock; sessionKey: string } | null>(null);
  const [openSessionBlockStates, setOpenSessionBlockStates] = useState<Record<string, boolean>>({});
  const [reviewDrafts, setReviewDrafts] = useState<Record<string, string>>({});
  const [selectedExerciseDetail, setSelectedExerciseDetail] = useState<ReviewExerciseDetail | null>(null);
  const [reviewFeedbackModal, setReviewFeedbackModal] = useState<ReviewFeedbackModal | null>(null);
  const [techniqueReviewDrafts, setTechniqueReviewDrafts] = useState<Record<string, TechniqueReview>>({});
  const sessions = useMemo(
    () => [...(client.sessionRecords ?? [])] as ReviewSessionRecord[],
    [client.sessionRecords]
  );
  const sessionGroups = useMemo(() => groupSessionsByBlockAndWeek(sessions), [sessions]);
  const feedbackSession = reviewFeedbackModal ? sessions[reviewFeedbackModal.sessionIndex] : null;

  function getReviewDraft(sessionKey: string, session: ReviewSessionRecord, suggestedReviewNotes = "") {
    return reviewDrafts[sessionKey] ?? session.reviewNotes ?? suggestedReviewNotes;
  }

  function updateReviewDraft(sessionKey: string, value: string) {
    setReviewDrafts((current) => ({ ...current, [sessionKey]: value }));
  }

  function openFeedbackModal(sessionIndex: number, sessionKey: string, session: ReviewSessionRecord, suggestedReviewNotes = "") {
    const defaultFeedback = suggestedReviewNotes || "Enhorabuena, buen entreno.";
    updateReviewDraft(sessionKey, getReviewDraft(sessionKey, session, defaultFeedback));
    setReviewFeedbackModal({ sessionIndex, sessionKey, suggestedReviewNotes: defaultFeedback });
  }

  function saveReview(sessionIndex: number, sessionKey: string, session: ReviewSessionRecord, suggestedReviewNotes = "") {
    onMarkSessionReviewed(sessionIndex, getReviewDraft(sessionKey, session, suggestedReviewNotes));
    setReviewFeedbackModal(null);
  }

  function getTechniqueReviewDraft(reviewKey: string, exercise: ReviewSessionExercise): TechniqueReview {
    return techniqueReviewDrafts[reviewKey] ?? exercise.techniqueReview ?? { compensationTags: [], markedAsReference: false, status: "not_reviewed" };
  }

  function updateTechniqueReviewDraft(reviewKey: string, updates: TechniqueReview) {
    setTechniqueReviewDrafts((current) => ({
      ...current,
      [reviewKey]: {
        ...(current[reviewKey] ?? { compensationTags: [], markedAsReference: false, status: "not_reviewed" }),
        ...updates
      }
    }));
  }

  function toggleTechniqueReviewTag(reviewKey: string, exercise: ReviewSessionExercise, tag: string) {
    const currentDraft = getTechniqueReviewDraft(reviewKey, exercise);
    const currentTags = currentDraft.compensationTags ?? [];
    const nextTags = currentTags.includes(tag)
      ? currentTags.filter((currentTag) => currentTag !== tag)
      : [...currentTags, tag];
    updateTechniqueReviewDraft(reviewKey, { compensationTags: nextTags });
  }

  function getTechniqueExercisePattern(exercise: ReviewSessionExercise) {
    return getExerciseById(exercise.exerciseId ?? "")?.pattern ?? null;
  }

  function loadTechniqueChecklistPreset(reviewKey: string, exercise: ReviewSessionExercise) {
    const currentDraft = getTechniqueReviewDraft(reviewKey, exercise);
    updateTechniqueReviewDraft(reviewKey, {
      ...currentDraft,
      checklist: getTechniqueAssessmentPreset(getTechniqueExercisePattern(exercise))
    });
  }

  function updateTechniqueChecklistItem(
    reviewKey: string,
    exercise: ReviewSessionExercise,
    itemId: string,
    updates: Partial<TechniqueAssessmentItem>
  ) {
    const currentDraft = getTechniqueReviewDraft(reviewKey, exercise);
    const currentChecklist = currentDraft.checklist?.length
      ? currentDraft.checklist
      : getTechniqueAssessmentPreset(getTechniqueExercisePattern(exercise));

    updateTechniqueReviewDraft(reviewKey, {
      ...currentDraft,
      checklist: currentChecklist.map((item) => (item.id === itemId ? { ...item, ...updates } : item))
    });
  }

  useEffect(() => {
    if (targetTrainingSession?.clientId !== client.id || targetTrainingSession.draftPlanningWeek !== undefined ||
        targetTrainingSession.draftSessionType || targetTrainingSession.draftSessionSummary) return;

    const targetIndex = targetTrainingSession.sessionId
      ? sessions.findIndex((session) => session.id === targetTrainingSession.sessionId)
      : targetTrainingSession.sessionIndex ??
        sessions.findIndex((session) => session.date === targetTrainingSession.sessionDate);

    if (targetIndex >= 0 && sessions[targetIndex]) {
      setOpenSessionKey(getSessionHistoryKey(sessions[targetIndex], targetIndex));
      const targetBlock = sessionGroups.find((blockGroup) =>
        blockGroup.weeks.some((weekGroup) =>
          weekGroup.sessions.some(({ originalIndex }) => originalIndex === targetIndex)
        )
      );
      if (targetBlock) {
        setOpenSessionBlockStates((current) => ({ ...current, [targetBlock.label]: true }));
      }
    }

    onConsumeTargetTrainingSession();
  }, [client.id, onConsumeTargetTrainingSession, sessionGroups, sessions, targetTrainingSession]);

  useEffect(() => {
    if (!openSessionKey && !selectedExerciseDetail && !reviewFeedbackModal) return;

    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      if (selectedExerciseDetail) {
        setSelectedExerciseDetail(null);
        return;
      }
      if (reviewFeedbackModal) {
        setReviewFeedbackModal(null);
        return;
      }
      if (executionDetail) {
        setExecutionDetail(null);
        return;
      }
      setOpenSessionKey("");
    };

    window.addEventListener("keydown", handleKeyDown);

    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [executionDetail, openSessionKey, reviewFeedbackModal, selectedExerciseDetail]);

  return (
    <div>
      <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-ink">Sesiones anteriores</h2>
          <p className="mt-1 text-sm text-ink/55">{`Revisi\u00f3n de sesiones planificadas y completadas de ${client.name}.`}</p>
        </div>
        <span className="rounded-md bg-mint px-3 py-1 text-xs font-semibold text-moss">
          {sessions.length} sesiones
        </span>
      </div>

      {sessions.length > 0 ? (
        <div className="mt-5 grid gap-4">
          {sessionGroups.map((blockGroup, blockIndex) => {
            const blockSessions = blockGroup.weeks.flatMap((week) => week.sessions.map(({ session }) => session));
            const blockCompleted = blockSessions.filter((session) => getSessionStatus(session) === "Completada").length;
            const blockPending = blockSessions.length - blockCompleted;
            const blockDates = blockSessions
              .map((session) => getReviewSessionDate(session.date))
              .filter((date): date is Date => Boolean(date))
              .sort((left, right) => left.getTime() - right.getTime());
            const firstBlockDate = blockDates[0];
            const lastBlockDate = blockDates.at(-1);
            const blockDateRange = firstBlockDate && lastBlockDate
              ? `${firstBlockDate.toLocaleDateString("es-ES", { day: "numeric", month: "short" })} – ${lastBlockDate.toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" })}`
              : "";

            return (
            <details
              className="coach-surface min-w-0 rounded-md p-3 shadow-soft sm:p-4"
              key={blockGroup.label}
              onToggle={(event) => {
                const isOpen = event.currentTarget.open;
                setOpenSessionBlockStates((current) => current[blockGroup.label] === isOpen
                  ? current
                  : { ...current, [blockGroup.label]: isOpen });
              }}
              open={openSessionBlockStates[blockGroup.label] ?? blockIndex === 0}
            >
              <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-3 border-b border-line pb-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-ink/45">Mesociclo / bloque</p>
                  <h3 className="mt-1 break-words text-base font-semibold text-ink sm:text-lg">{blockGroup.label}</h3>
                  <p className="mt-1 text-xs font-medium text-ink/55">
                    {blockGroup.weeks.length} {blockGroup.weeks.length === 1 ? "semana" : "semanas"} · {blockSessions.length} {blockSessions.length === 1 ? "sesión" : "sesiones"} · {blockCompleted} {blockCompleted === 1 ? "completada" : "completadas"}{blockPending > 0 ? ` · ${blockPending} ${blockPending === 1 ? "pendiente" : "pendientes"}` : ""}
                  </p>
                  {blockDateRange ? <p className="mt-1 text-xs text-ink/45">{blockDateRange}</p> : null}
                </div>
                <span className="shrink-0 rounded-md border border-line bg-panel/60 px-2.5 py-1 text-xs font-semibold text-ink/55">
                  {blockIndex === 0 ? "Bloque reciente" : "Ver bloque"}
                </span>
              </summary>
              <div className="mt-3 grid gap-3">
                {blockGroup.weeks.map((weekGroup) => {
                  const weekSessions = weekGroup.sessions.map(({ session }) => session);
                  const weekCompleted = weekSessions.filter((session) => getSessionStatus(session) === "Completada").length;
                  const weekPending = weekSessions.length - weekCompleted;
                  const weekReviewed = weekSessions.filter((session) => getSessionReviewStatus(session) === "reviewed").length;
                  return (
                  <section className="min-w-0 rounded-md border border-line bg-panel/25 p-3" key={`${blockGroup.label}-${weekGroup.label}`}>
                    <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line/70 pb-2">
                      <h4 className="text-sm font-semibold text-ink sm:text-base">{weekGroup.label}</h4>
                      <p className="text-xs font-medium text-ink/50">
                        {weekSessions.length} {weekSessions.length === 1 ? "sesión" : "sesiones"} · {weekCompleted} {weekCompleted === 1 ? "completada" : "completadas"}{weekPending > 0 ? ` · ${weekPending} ${weekPending === 1 ? "pendiente" : "pendientes"}` : ""}{weekReviewed > 0 ? ` · ${weekReviewed} ${weekReviewed === 1 ? "revisada" : "revisadas"}` : ""}
                      </p>
                    </div>
                    <div className="grid gap-2">
          {weekGroup.sessions.map(({ session, originalIndex: sessionIndex }) => {
            const sessionKey = getSessionHistoryKey(session, sessionIndex);
            const isOpen = openSessionKey === sessionKey;
            const status = getSessionStatus(session);
            const impact = hasRealSessionData(session) || status === "Completada" ? getSessionImpact(session) : null;
            const impactStyle = impact ? getSessionImpactStyle(impact.level) : null;
            const reviewStatus = getSessionReviewStatus(session);
            const { plannedExercises, performedExercises } = getReviewExercises(session);
            const setProgress = getSessionPlanVsActualProgress({ plannedExercises, performedExercises });
            const hasSetExecution = setProgress.completedSets > 0 || performedExercises.some((exercise) => exercise.setDetails?.some((set) => set.segments?.length));
            const hasOmittedSets = performedExercises.some((exercise) => Boolean(exercise.omittedSetNumbers?.length));
            const executionBlockOptions = setProgress.blocks;
            const isExecutionDetailOpen = executionDetail?.sessionKey === sessionKey;
            const activeExecutionBlock = executionBlockOptions.some((block) => block.key === executionDetail?.block)
              ? executionDetail?.block
              : executionBlockOptions[0]?.key;
            const exerciseCount = Math.max(plannedExercises.length, performedExercises.length);
            const srpe = getSessionSrpe(session);
            const notes = session.finalNotes ?? session.notes;
            const sessionDeviation = calculateSessionDeviation(session);
            const resistanceMethod = getResistanceMethodById(session.resistanceMethodId);
            const resistanceZoneGuide = getResistanceZoneGuide(session.resistanceSport, session.targetResistanceZoneId);
            const cardioDeviation = session.cardioPlan || session.cardioResult
              ? analyzeCardioDeviation(session.cardioPlan, session.cardioResult)
              : null;
            const athleteQuickFeedbackLabel = getAthleteQuickFeedbackLabel(session.athleteQuickFeedback);
            const hasResistanceData = hasResistancePerformedData(session);
            const isMixed = isMixedSessionType(session.type);
            const hasCardioPhases = session.type === "Cardio" && hasSeparateCardioPhases(session.cardioPlan);
            const resistanceDuration = session.cardioResult?.durationMinutes ?? (isMixed || hasCardioPhases ? undefined : session.actualDurationMinutes);
            const complianceLabel = sessionDeviation.globalCompletionPct !== null
              ? `${Math.round(sessionDeviation.globalCompletionPct)}%`
              : "";
            const typeMeta = getSessionHistoryTypeMeta(session);
            const rawWeekLabel = `${session.week ?? session.weekLabel ?? ""}`.trim();
            const compactMetaItems = [
              formatDisplayDate(session.date),
              displayValue(session.type, ""),
              session.block || session.mesocycle ? `${session.block ?? session.mesocycle}` : "",
              rawWeekLabel ? (/^semana\b/i.test(rawWeekLabel) ? rawWeekLabel : `Semana ${rawWeekLabel}`) : ""
            ].filter((item) => hasDisplayValue(item));
            const suggestedReviewNotes = [
              sessionDeviation.suggestedReviewNotes,
              cardioDeviation ? generateCardioFeedbackSuggestion(cardioDeviation) : ""
            ].filter(Boolean).join(" ");
            const detailRows = Array.from({ length: exerciseCount }, (_, index) => ({
              performed: performedExercises[index],
              planned: plannedExercises[index]
            })).filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "set_tracking");
            const groupedRows = getGroupedReviewRows(detailRows);
            const techniqueVideoRows = performedExercises
              .map((exercise, index) => ({ exercise, index }))
              .filter(({ exercise }) => hasDisplayValue(exercise.techniqueVideoUrl));
            const hasRealRegister = performedExercises.length > 0 || status === "Completada";
            const canReviewSession = reviewStatus === "reviewed" || reviewStatus === "pending";
            const showStrengthReview = groupedRows.length > 0;
            const cardioZoneDistribution = formatCardioZones(session.cardioResult?.timeInZones);
            const resistanceInfoItems = [
              hasDisplayValue(resistanceDuration) ? [isMixed ? "Duración real de Cardio" : hasCardioPhases ? "Duración real del bloque principal" : "Duración real", `${resistanceDuration} min`] : null,
              parseResistanceNumber(session.cardioResult?.distanceMeters) > 0 ? ["Distancia real", formatResistanceDistance(session.cardioResult?.distanceMeters)] : null,
              isMixed ? (hasDisplayValue(session.cardioResult?.perceivedRpe) ? ["RPE de Cardio", `${session.cardioResult?.perceivedRpe}/10`] : null)
                : hasDisplayValue(session.finalRpe) ? ["Esfuerzo global (sRPE)", `${session.finalRpe}/10`] : null,
              resistanceZoneGuide.zone || hasDisplayValue(session.resistanceSport) ? ["Deporte", resistanceZoneGuide.profile.name] : null,
              resistanceZoneGuide.zone || session.cardioPlan?.targetZone ? ["Zona objetivo", resistanceZoneGuide.zone?.label ?? session.cardioPlan?.targetZone?.toUpperCase() ?? ""] : null,
              resistanceMethod ? ["Método", getResistanceMethodLabel(resistanceMethod)] : null,
              ...getCardioPrescriptionLines(session.cardioPlan?.prescription).map((line) => ["Prescripción", line]),
              session.cardioResult?.intervalsCompleted ? ["Repeticiones / intervalos", session.cardioResult.intervalsCompleted] : null,
              session.cardioResult?.intensityCompleted ? ["Intensidad realizada", session.cardioResult.intensityCompleted] : null,
              session.cardioResult?.recoveryCompleted ? ["Recuperación realizada", session.cardioResult.recoveryCompleted] : null
            ].filter((item): item is [string, string] => Boolean(item && hasDisplayValue(item[1])));
            const cardioDeviationItems = cardioDeviation ? [
              session.cardioPlan?.targetDurationMinutes || session.cardioResult?.durationMinutes
                ? ["Duración planificada vs real", `${session.cardioPlan?.targetDurationMinutes ? `${session.cardioPlan.targetDurationMinutes} min` : "Plan sin especificar"} / ${session.cardioResult?.durationMinutes ? `${session.cardioResult.durationMinutes} min` : "Real sin registrar"}`]
                : null,
              cardioDeviation.durationCompletionPct !== null
                ? ["Cumplimiento de duración", `${Math.round(cardioDeviation.durationCompletionPct)}% · ${getCardioCompletionLabel(cardioDeviation.durationStatus)}`]
                : null,
              session.cardioPlan?.targetZone ? ["Zona objetivo", session.cardioPlan.targetZone.toUpperCase()] : null,
              cardioDeviation.targetZonePct !== null ? ["Tiempo en zona", `${Math.round(cardioDeviation.targetZonePct)}% · ${cardioDeviation.zoneStatusLabel}`] : null,
              (cardioDeviation.timeBelowTargetZoneSeconds ?? 0) > 0 ? ["Por debajo de zona", formatDurationSeconds(cardioDeviation.timeBelowTargetZoneSeconds ?? 0)] : null,
              (cardioDeviation.timeAboveTargetZoneSeconds ?? 0) > 0 ? ["Por encima de zona", formatDurationSeconds(cardioDeviation.timeAboveTargetZoneSeconds ?? 0)] : null,
              session.cardioResult?.perceivedRpe && (session.cardioPlan?.targetRpeMin || session.cardioPlan?.targetRpeMax)
                ? ["RPE objetivo vs real", `${session.cardioPlan?.targetRpeMin ?? "-"}-${session.cardioPlan?.targetRpeMax ?? "-"} / real ${session.cardioResult.perceivedRpe} · ${cardioDeviation.rpeLabel}`]
                : null,
              cardioDeviation.distanceCompletionPct !== null
                ? ["Distancia", `${Math.round(cardioDeviation.distanceCompletionPct)}% · ${getCardioCompletionLabel(cardioDeviation.distanceStatus)}`]
                : null
            ].filter((item): item is [string, string] => Boolean(item && hasDisplayValue(item[1]))) : [];
            const performedSummaryItems = [
              hasDisplayValue(session.actualDurationMinutes ?? session.duration) ? ["Duración real", `${session.actualDurationMinutes ?? session.duration} min`] : null,
              hasDisplayValue(session.finalRpe ?? session.rpe) ? ["Esfuerzo global (sRPE)", `${session.finalRpe ?? session.rpe}/10`] : null,
              srpe !== null ? ["Carga interna", `${srpe} UA`] : null,
              complianceLabel ? ["Cumplimiento", complianceLabel] : null,
              parseResistanceNumber(session.cardioResult?.distanceMeters) > 0 ? ["Distancia", formatResistanceDistance(session.cardioResult?.distanceMeters)] : null,
              athleteQuickFeedbackLabel ? ["Feedback rápido", athleteQuickFeedbackLabel] : null
            ].filter((item): item is [string, string] => Boolean(item && hasDisplayValue(item[1])));
            const compactResistanceDuration = hasDisplayValue(resistanceDuration) ? `${resistanceDuration} min` : "";
            const compactResistanceDistance = parseResistanceNumber(session.cardioResult?.distanceMeters) > 0
              ? formatResistanceDistance(session.cardioResult?.distanceMeters)
              : "";
            return (
              <article className="min-w-0 rounded-md border border-line bg-white px-3 py-2.5 sm:px-4" key={sessionKey}>
                <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
                  <div className="flex min-w-0 gap-3">
                    <span className={`mt-1 size-2.5 shrink-0 rounded-full ${typeMeta.dotClass}`} />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h3 className="truncate text-sm font-semibold text-ink sm:text-base">{getSessionHistoryTitle(session)}</h3>
                        {impact && impactStyle ? (
                          <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-semibold ${impactStyle.badgeClassName}`}>
                            <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${impactStyle.dotClassName}`} />
                            {impact.label}
                          </span>
                        ) : null}
                        <span className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${getStatusBadgeClass(status)}`}>
                          {status}
                        </span>
                        {reviewStatus === "reviewed" ? (
                          <span className="rounded-md border border-line bg-mint px-2 py-0.5 text-[11px] font-semibold text-moss">
                            Revisada
                          </span>
                        ) : canReviewSession ? (
                          <span className="rounded-md border border-line bg-panel px-2 py-0.5 text-[11px] font-semibold text-ink/60">
                            Sin revisar
                          </span>
                        ) : null}
                      </div>
                      <p className="mt-1 truncate text-xs font-semibold text-ink/50">
                        {compactMetaItems.join(" · ")}
                      </p>
                      {hasDisplayValue(notes) ? (
                        <p className="mt-1 truncate text-xs text-ink/55">
                          <span className="font-semibold text-ink/65">Nota:</span> {notes}
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5 lg:justify-end">
                    {srpe !== null ? (
                      <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/65">
                        Carga interna {srpe} UA
                      </span>
                    ) : null}
                    {hasDisplayValue(session.finalRpe ?? session.rpe) ? (
                      <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${getRpeToneClass(session.finalRpe ?? session.rpe)}`}>
                        RPE {session.finalRpe ?? session.rpe}/10
                      </span>
                    ) : null}
                    {complianceLabel ? (
                      <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/65">
                        Cumpl. {complianceLabel}
                      </span>
                    ) : null}
                    {compactResistanceDuration ? (
                      <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/65">
                        {compactResistanceDuration}
                      </span>
                    ) : null}
                    {compactResistanceDistance ? (
                      <span className="rounded-md border border-line bg-panel/60 px-2 py-1 text-xs font-semibold text-ink/65">
                        {compactResistanceDistance}
                      </span>
                    ) : null}
                    <button
                      className="rounded-md bg-ink px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-ink/85"
                      onClick={() => setOpenSessionKey(sessionKey)}
                      type="button"
                    >
                      Ver detalle
                    </button>
                  </div>
                </div>

                {isOpen ? (
                  <div
                    aria-labelledby={`session-detail-title-${sessionIndex}`}
                    aria-modal="true"
                    className="fixed inset-0 z-50 flex items-center justify-center bg-ink/55 p-3 backdrop-blur-sm sm:p-5"
                    onClick={() => {
                      setExecutionDetail(null);
                      setOpenSessionKey("");
                    }}
                    role="dialog"
                  >
                    <div
                      className="max-h-[calc(100dvh-1.5rem)] w-full max-w-4xl overflow-x-hidden overflow-y-auto rounded-xl border border-line bg-white p-4 shadow-soft sm:max-h-[90vh] sm:p-5"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <div className="mb-4 flex items-start justify-between gap-3">
                        <div>
                          <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Detalle de sesi{"\u00f3"}n</p>
                          <h4 className="mt-1 text-xl font-semibold text-ink" id={`session-detail-title-${sessionIndex}`}>{displayValue(session.type, "Tipo sin especificar")}</h4>
                          <p className="mt-1 text-sm text-ink/55">{formatDisplayDate(session.date)} {"\u00b7"} {client.name}</p>
                          {session.planningOrigin ? (
                            <p className="mt-1 text-xs font-semibold text-steel">Desde planificación · {session.planningOrigin.guide?.blockName || session.block || "Mesociclo"} · Semana {session.planningOrigin.weekNumber} · {planningWeekdayLabels[session.planningOrigin.templateDayIndex]}</p>
                          ) : null}
                        </div>
                        <div className="flex shrink-0 items-center gap-2">
                          {session.id && status !== "Completada" ? (
                            <button
                              className="rounded-md border border-line bg-panel px-3 py-2 text-xs font-semibold text-ink/70 transition hover:bg-mint hover:text-ink"
                              onClick={() => {
                                setExecutionDetail(null);
                                setOpenSessionKey("");
                                onEditSession(session.id as string);
                              }}
                              type="button"
                            >
                              Editar sesión
                            </button>
                          ) : null}
                          <button
                            aria-label="Cerrar detalle"
                            className="grid size-9 place-items-center rounded-md border border-line bg-panel text-lg font-semibold text-ink transition hover:bg-mint"
                            onClick={() => {
                              setExecutionDetail(null);
                              setOpenSessionKey("");
                            }}
                            type="button"
                          >
                            ×
                          </button>
                        </div>
                      </div>
                      {isExecutionDetailOpen ? (
                        <div className="grid gap-4">
                          <button
                            className="w-fit rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink/70 transition hover:bg-mint hover:text-ink"
                            onClick={() => setExecutionDetail(null)}
                            type="button"
                          >
                            ← Volver al resumen
                          </button>

                          <div className="rounded-xl border border-line bg-panel/25 p-4">
                            <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">Ejecución de la sesión</p>
                            <p className="mt-1 text-sm text-ink/60">
                              {[
                                setProgress.plannedCompletionExercises > 0 ? `${setProgress.completedExercises}/${setProgress.plannedCompletionExercises} ejercicios completados` : "",
                                setProgress.plannedSets > 0 ? `${setProgress.completedSets}/${setProgress.plannedSets} series registradas` : ""
                              ].filter(Boolean).join(" · ") || "Sin ejecución registrada"}
                            </p>
                            {executionBlockOptions.length > 1 ? (
                              <div aria-label="Bloques de la sesión" className="mt-4 flex flex-wrap gap-2" role="tablist">
                                {executionBlockOptions.map((block) => {
                                  const selected = activeExecutionBlock === block.key;
                                  return (
                                    <button
                                      aria-selected={selected}
                                      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${selected ? "border-ink bg-ink text-white" : "border-line bg-white text-ink/65 hover:bg-mint"}`}
                                      key={block.key}
                                      onClick={() => setExecutionDetail({ block: block.key, sessionKey })}
                                      role="tab"
                                      type="button"
                                    >
                                      {block.label} · {[
                                        block.plannedExercises > 0 ? `${block.completedExercises}/${block.plannedExercises} ejercicios` : "",
                                        block.plannedSets > 0 ? `${block.completedSets}/${block.plannedSets} series` : ""
                                      ].filter(Boolean).join(" · ")}
                                    </button>
                                  );
                                })}
                              </div>
                            ) : null}
                          </div>

                          {(hasSetExecution || hasOmittedSets || setProgress.plannedCompletionExercises > 0) && activeExecutionBlock ? (
                            <SessionPlanVsActual
                              date={formatDisplayDate(session.date)}
                              performedExercises={performedExercises}
                              plannedExercises={plannedExercises}
                              showHeader={false}
                              summary={getSessionHistoryTitle(session)}
                              type={displayValue(session.type, "Sesión")}
                              visibleBlock={activeExecutionBlock}
                            />
                          ) : (
                            <p className="rounded-xl border border-line bg-panel/35 p-4 text-sm font-medium text-ink/55">Sin ejecución serie a serie registrada.</p>
                          )}
                        </div>
                      ) : (
                        <>
                      {status === "Completada" ? (
                        <div className="mb-4 grid gap-4">
                          <section className="rounded-xl border border-line bg-panel/25 p-4">
                            <div className="flex flex-wrap items-center gap-2">
                              <span className={`rounded-md px-2 py-1 text-xs font-semibold ${getStatusBadgeClass(status)}`}>{status}</span>
                              {reviewStatus === "reviewed" ? (
                                <span className="rounded-md border border-line bg-mint px-2 py-1 text-xs font-semibold text-moss">
                                  Revisada{session.reviewedAt ? ` · ${formatDisplayDate(session.reviewedAt)}` : ""}
                                </span>
                              ) : (
                                <span className="rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink/60">Pendiente de revisión</span>
                              )}
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
                              <ClientInfoCard
                                label="Series realizadas"
                                value={setProgress.plannedSets > 0 && hasSetExecution ? `${setProgress.completedSets}/${setProgress.plannedSets}` : "Sin registro por series"}
                              />
                              {setProgress.plannedCompletionExercises > 0 ? <ClientInfoCard label="Ejercicios simples" value={`${setProgress.completedExercises}/${setProgress.plannedCompletionExercises}`} /> : null}
                              <ClientInfoCard
                                label="Esfuerzo global"
                                value={hasDisplayValue(session.finalRpe ?? session.rpe) ? `${session.finalRpe ?? session.rpe}/10` : "Sin registrar"}
                              />
                              <ClientInfoCard
                                label="Duración"
                                value={hasDisplayValue(session.actualDurationMinutes ?? session.duration) ? `${session.actualDurationMinutes ?? session.duration} min` : "Sin registrar"}
                              />
                              <ClientInfoCard label="Carga interna" value={srpe !== null ? `${srpe} UA` : "Sin registrar"} />
                            </div>
                          </section>

                          {(hasDisplayValue(notes) || athleteQuickFeedbackLabel) ? (
                            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
                              {hasDisplayValue(notes) ? (
                                <section className={`rounded-xl border border-line bg-panel/25 p-4 ${athleteQuickFeedbackLabel ? "" : "md:col-span-2"}`}>
                                  <h5 className="text-sm font-semibold text-ink">Comentario del deportista</h5>
                                  <p className="mt-2 whitespace-pre-wrap text-sm leading-6 text-ink/70">{notes}</p>
                                </section>
                              ) : null}
                              {athleteQuickFeedbackLabel ? (
                                <section className={`rounded-xl border border-line bg-panel/25 p-4 text-sm text-ink/65 ${hasDisplayValue(notes) ? "" : "md:col-span-2"}`}>
                                  <h5 className="text-sm font-semibold text-ink">Feedback rápido del deportista</h5>
                                  <p className="mt-2">{athleteQuickFeedbackLabel}</p>
                                  {session.athleteQuickFeedbackNote ? <p className="mt-1">{session.athleteQuickFeedbackNote}</p> : null}
                                </section>
                              ) : null}
                            </div>
                          ) : null}

                          {session.discomfort?.hasDiscomfort ? (
                            <section className="rounded-xl border border-amber-300/70 bg-amber-50/80 p-4 dark:border-amber-400/35 dark:bg-amber-950/25">
                              <h5 className="text-sm font-semibold text-amber-950 dark:text-amber-100">Molestia registrada</h5>
                              <p className="mt-2 text-sm font-semibold text-amber-950/80 dark:text-amber-100/80">
                                {session.discomfort.bodyArea || "Zona sin especificar"}{hasDisplayValue(session.discomfort.intensity) ? ` · ${session.discomfort.intensity}/10` : ""}
                              </p>
                              {(session.discomfort.phase || session.discomfort.exerciseName || session.discomfort.notes) ? (
                                <details className="mt-2 text-sm text-amber-950/70 dark:text-amber-100/70">
                                  <summary className="cursor-pointer font-semibold text-amber-950/80 dark:text-amber-100/80">Ver detalle</summary>
                                  <div className="mt-2 grid gap-1">
                                    {session.discomfort.phase ? <p>Momento: {session.discomfort.phase}</p> : null}
                                    {session.discomfort.exerciseName ? <p>Ejercicio: {session.discomfort.exerciseName}</p> : null}
                                    {session.discomfort.notes ? <p>{session.discomfort.notes}</p> : null}
                                  </div>
                                </details>
                              ) : null}
                            </section>
                          ) : null}

                          <section className="rounded-xl border border-line bg-panel/25 p-4">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                              <div>
                                <h5 className="text-sm font-semibold text-ink">Ejecución de la sesión</h5>
                                <p className="mt-1 text-sm text-ink/55">
                                  {[
                                    setProgress.plannedCompletionExercises > 0 ? `${setProgress.completedExercises}/${setProgress.plannedCompletionExercises} ejercicios completados` : "",
                                    setProgress.plannedSets > 0 ? `${setProgress.completedSets}/${setProgress.plannedSets} series registradas` : ""
                                  ].filter(Boolean).join(" · ") || "Sin ejecución registrada"}
                                </p>
                              </div>
                              {(hasSetExecution || hasOmittedSets || setProgress.plannedCompletionExercises > 0) && executionBlockOptions[0] ? (
                                <button
                                  className="rounded-md border border-line bg-white px-3 py-1.5 text-xs font-semibold text-ink/65 transition hover:bg-mint hover:text-ink"
                                  onClick={() => setExecutionDetail({ block: executionBlockOptions[0].key, sessionKey })}
                                  type="button"
                                >
                                  Ver detalle
                                </button>
                              ) : null}
                            </div>
                          </section>
                        </div>
                      ) : null}

                      {status !== "Completada" ? <section className="mb-4 rounded-md border border-line bg-panel/25 p-4">
                        {impact && impactStyle ? (
                          <div className="mb-4">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2 py-1 text-xs font-semibold ${impactStyle.badgeClassName}`}>
                              <span aria-hidden="true" className={`size-1.5 shrink-0 rounded-full ${impactStyle.dotClassName}`} />
                              {impact.label}
                            </span>
                            {impact.reasons.length > 0 ? (
                              <details className="mt-2 text-sm text-ink/65">
                                <summary className="cursor-pointer font-semibold">
                                  Motivos de impacto
                                </summary>
                                <ul className="mt-2 list-disc space-y-1 pl-5">
                                  {impact.reasons.map((reason) => <li key={reason}>{reason}</li>)}
                                </ul>
                              </details>
                            ) : null}
                          </div>
                        ) : null}
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h5 className="font-semibold text-ink">Resumen de sesión</h5>
                            <p className="mt-1 text-sm text-ink/55">
                              Vista rápida de lo realizado por el deportista.
                            </p>
                          </div>
                          <span className={`w-fit rounded-md px-2 py-1 text-xs font-semibold ${getStatusBadgeClass(status)}`}>
                            {status}
                          </span>
                        </div>
                        <div className="mt-4">
                          <div className="rounded-md border border-line bg-white p-3">
                            <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">Realizado</p>
                            {performedSummaryItems.length > 0 ? (
                              <div className="mt-3 flex flex-wrap gap-2">
                                {performedSummaryItems.map(([label, value]) => (
                                  <span className={`rounded-md border px-2.5 py-1.5 text-xs font-semibold ${label === "Esfuerzo global (sRPE)" ? getRpeToneClass(value) : "border-line bg-panel/60 text-ink/65"}`} key={label}>
                                    {label}: {value}
                                  </span>
                                ))}
                              </div>
                            ) : (
                              <p className="mt-2 text-sm font-semibold text-ink/50">Sin registro real todavía.</p>
                            )}
                            {hasDisplayValue(notes) ? (
                              <p className="mt-3 line-clamp-2 rounded-md border border-line bg-panel/45 px-3 py-2 text-sm text-ink/70">
                                <span className="font-semibold text-ink">Notas del deportista:</span> {notes}
                              </p>
                            ) : null}
                          </div>
                        </div>
                      </section> : null}
                  {isMixed ? (
                    <MixedSessionPlan
                      exercises={plannedExercises.length ? plannedExercises : performedExercises}
                      groups={session.exerciseGroups}
                      cardioPlan={session.cardioPlan}
                      cardioResult={session.cardioResult}
                      cardioMethod={resistanceMethod ? getResistanceMethodLabel(resistanceMethod) : undefined}
                      zone={resistanceZoneGuide.zone?.label ?? session.targetResistanceZoneId}
                      observation={session.athleteObservation}
                      order={session.mixedBlockOrder}
                    />
                  ) : null}
                  {status !== "Completada" && showStrengthReview && !isMixed ? (
                  <div className="rounded-md border border-line bg-panel/25 p-4">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <h4 className="font-semibold text-ink">Planificado vs realizado</h4>
                        <p className="mt-1 text-sm text-ink/55">{"Ejercicios agrupados por bloque, con cumplimiento, ca\u00edda e intensidad real."}</p>
                      </div>
                      {!hasRealRegister ? (
                        <span className="rounded-md border border-line bg-wheat px-2 py-1 text-xs font-semibold text-ink">
                          {"Sin registro real todav\u00eda"}
                        </span>
                      ) : null}
                    </div>

                    {exerciseCount > 0 ? (
                      <div className="mt-4 grid gap-4">
                        {groupedRows.map((group) => (
                          <section className="grid gap-2" key={`${sessionKey}-${group.block}`}>
                            <h5 className="text-xs font-semibold uppercase tracking-wide text-ink/45">
                              {getReviewBlockLabel(group.block)} {"\u00b7"} {group.rows.length} {group.rows.length === 1 ? "ejercicio" : "ejercicios"}
                            </h5>
                            <div className="grid gap-2">
                              {group.rows.map(({ planned, performed, originalIndex }) => {
                                const exerciseName = getExerciseLabel(performed ?? planned);
                                const exerciseMeta = getExerciseMetaLabel(performed ?? planned);
                                const exerciseDeviation = sessionDeviation.exerciseSummaries.find((summary) => summary.exerciseName === exerciseName) ?? sessionDeviation.exerciseSummaries[originalIndex];
                                const completionLabel = exerciseDeviation?.completionPct !== null && exerciseDeviation?.completionPct !== undefined
                                  ? `${Math.round(exerciseDeviation.completionPct)}%`
                                  : "\u2014";
                                const dropLabel = exerciseDeviation?.dropPct !== null && exerciseDeviation?.dropPct !== undefined
                                  ? `${Math.round(exerciseDeviation.dropPct)}%`
                                  : "\u2014";
                                const intensityLabel = getReviewIntensityLabel(planned, performed) || "Intensidad: \u2014";
                                const plannedLabel = getCompactExerciseLabel(planned, performed, "planned");
                                const performedLabel = getCompactExerciseLabel(planned, performed, "performed");
                                const differenceLabel = getExerciseDifferenceLabel(planned, performed);

                                return (
                                  <button
                                    className="rounded-md border border-line bg-white p-3 text-left transition hover:border-moss hover:bg-panel/60"
                                    key={`${sessionKey}-${group.block}-${originalIndex}`}
                                    onClick={() => setSelectedExerciseDetail({
                                      blockLabel: getReviewBlockLabel(group.block),
                                      differenceLabel,
                                      exerciseName,
                                      metaLabel: exerciseMeta,
                                      performedLabel,
                                      plannedLabel
                                    })}
                                    type="button"
                                  >
                                    <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
                                      <div className="min-w-0">
                                        <p className="font-semibold text-ink">{exerciseName}</p>
                                        {exerciseMeta ? <p className="mt-1 text-xs font-medium text-ink/55">{exerciseMeta}</p> : null}
                                      </div>
                                      <div className="flex flex-wrap gap-2 text-xs font-semibold text-ink/65">
                                        <span className="rounded-md border border-line bg-panel/70 px-2 py-1">Cumplimiento: {completionLabel}</span>
                                        <span className="rounded-md border border-line bg-panel/70 px-2 py-1">{`Ca\u00edda: ${dropLabel}`}</span>
                                        <span className={`rounded-md border px-2 py-1 ${getReviewIntensityToneClass(intensityLabel)}`}>{intensityLabel}</span>
                                      </div>
                                    </div>
                                  </button>
                                );
                              })}
                            </div>
                          </section>
                        ))}
                      </div>
                    ) : null}

                  </div>
                  ) : null}

                    {session.type === "Cardio" ? <CardioPhaseSummary className="mt-4" parts={session.cardioPlan?.warmup} /> : null}
                    {hasResistanceData ? (
                      <details className="mt-4 rounded-md border border-line bg-panel/35 p-3">
                        <summary className="cursor-pointer text-sm font-semibold text-ink">Información técnica de resistencia</summary>
                        {resistanceInfoItems.length > 0 ? (
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {resistanceInfoItems.map(([label, value]) => (
                              <ClientInfoCard key={label} label={label} value={value} />
                            ))}
                          </div>
                        ) : null}
                        {session.cardioResult?.notes ? (
                          <p className="mt-3 rounded-md border border-line bg-white px-3 py-2 text-sm text-ink/70">
                            {session.cardioResult.notes}
                          </p>
                        ) : null}
                      </details>
                    ) : null}

                    {session.type === "Cardio" ? <CardioPhaseSummary className="mt-4" phase="cooldown" parts={session.cardioPlan?.cooldown} /> : null}

                    {cardioDeviation ? (
                      <details className="mt-4 rounded-md border border-line bg-panel/35 p-3">
                        <summary className="cursor-pointer text-sm font-semibold text-ink">Detalle técnico de cardio</summary>
                        <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="mt-1 text-sm text-ink/55">Lectura orientativa del cardio planificado frente al registrado.</p>
                          </div>
                          <span className="w-fit rounded-md border border-line bg-white px-3 py-1 text-xs font-semibold text-ink/65">
                            {cardioDeviation.reading}
                          </span>
                        </div>
                        {cardioDeviationItems.length > 0 ? (
                          <div className="mt-3 grid gap-2 sm:grid-cols-2">
                            {cardioDeviationItems.map(([label, value]) => (
                              <ClientInfoCard key={label} label={label} value={value} />
                            ))}
                          </div>
                        ) : null}
                        {cardioZoneDistribution.length > 0 ? (
                          <div className="mt-3 rounded-md border border-line bg-white p-3">
                            <p className="text-xs font-semibold uppercase text-ink/45">{"Distribuci\u00f3n Z1-Z5"}</p>
                            <div className="mt-2 flex flex-wrap gap-2">
                              {cardioZoneDistribution.map((zone) => (
                                <span className="rounded-md bg-panel/70 px-3 py-1 text-xs font-semibold text-ink/65" key={zone.label}>
                                  {zone.label}: {formatDurationSeconds(zone.seconds)}
                                </span>
                              ))}
                            </div>
                          </div>
                        ) : null}
                      </details>
                    ) : null}

                    {status !== "Completada" && session.discomfort?.hasDiscomfort ? (
                      <div className="mt-4 rounded-md border border-line border-l-4 border-l-clay bg-white p-3 text-sm text-ink/70">
                        <p className="font-semibold text-ink">Molestia reportada</p>
                        <p className="mt-1">
                          Zona: {session.discomfort.bodyArea || "Sin especificar"} {"\u00b7"} Fase: {session.discomfort.phase || "Sin especificar"} {"\u00b7"} Intensidad: {session.discomfort.intensity ?? "Sin especificar"}/10
                        </p>
                        {session.discomfort.exerciseName ? <p className="mt-1">Ejercicio: {session.discomfort.exerciseName}</p> : null}
                        {session.discomfort.notes ? <p className="mt-1">{session.discomfort.notes}</p> : null}
                      </div>
                    ) : null}

                    {techniqueVideoRows.length > 0 ? (
                      <details className="mt-4 rounded-md border border-line bg-panel/35 p-3">
                        <summary className="cursor-pointer text-sm font-semibold text-ink">Vídeos y revisión técnica</summary>
                        <div className="flex flex-col gap-1 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <p className="mt-1 text-sm text-ink/55">
                              Revisión manual del entrenador. La app no detecta compensaciones automáticamente.
                            </p>
                          </div>
                          <p className="text-xs font-medium text-ink/45">
                            Descarga o guarda vídeos solo si tienes permiso del deportista.
                          </p>
                        </div>
                        <div className="mt-3 grid gap-3">
                          {techniqueVideoRows.map(({ exercise, index }) => {
                            const reviewKey = `${sessionKey}-${index}-technique`;
                            const reviewDraft = getTechniqueReviewDraft(reviewKey, exercise);
                            const videoUrl = `${exercise.techniqueVideoUrl ?? ""}`;
                            const directFile = isDirectVideoFileUrl(videoUrl);
                            const exercisePattern = getTechniqueExercisePattern(exercise);
                            const checklist = reviewDraft.checklist ?? [];

                            return (
                              <article className="rounded-md border border-line bg-white p-3" key={reviewKey}>
                                <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
                                  <div>
                                    <p className="font-semibold text-ink">{getExerciseLabel(exercise)}</p>
                                    <p className="mt-1 text-sm text-ink/60">
                                      Vista: {techniqueVideoViewLabels[exercise.techniqueVideoView ?? "other"]}
                                    </p>
                                    {exercise.techniqueVideoNote ? (
                                      <p className="mt-1 text-sm text-ink/60">Nota del deportista: {exercise.techniqueVideoNote}</p>
                                    ) : null}
                                  </div>
                                  <div className="flex flex-wrap gap-2">
                                    <a
                                      className="rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink"
                                      href={videoUrl}
                                      rel="noreferrer"
                                      target="_blank"
                                    >
                                      Abrir vídeo
                                    </a>
                                    <a
                                      className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white"
                                      download
                                      href={videoUrl}
                                      rel="noreferrer"
                                      target="_blank"
                                    >
                                      {directFile ? "Descargar vídeo" : "Abrir / descargar"}
                                    </a>
                                  </div>
                                </div>
                                <p className="mt-2 text-xs text-ink/45">
                                  La descarga depende de los permisos del enlace. Si no se descarga, ábrelo y guárdalo desde la plataforma.
                                </p>

                                <div className="mt-4 grid gap-3">
                                  <section className="rounded-md border border-line bg-panel/35 p-3">
                                    <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                                      <div>
                                        <h6 className="font-semibold text-ink">Evaluación técnica</h6>
                                        <p className="mt-1 text-xs text-ink/45">
                                          Evaluación manual del entrenador basada en el vídeo enviado. No es un diagnóstico médico ni un análisis automático.
                                        </p>
                                        <p className="mt-1 text-xs font-semibold text-ink/50">
                                          Patrón sugerido: {exercisePattern ?? "Otros / fallback"}
                                        </p>
                                      </div>
                                      <button
                                        className="w-fit rounded-md border border-line bg-white px-3 py-2 text-xs font-semibold text-ink"
                                        onClick={() => loadTechniqueChecklistPreset(reviewKey, exercise)}
                                        type="button"
                                      >
                                        Cargar checklist sugerido
                                      </button>
                                    </div>

                                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                                      <label className="space-y-1 text-xs font-semibold text-ink/55">
                                        Valoración global
                                        <select
                                          className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                                          onChange={(event) => updateTechniqueReviewDraft(reviewKey, {
                                            ...getTechniqueReviewDraft(reviewKey, exercise),
                                            globalScore: event.target.value ? event.target.value as TechniqueGlobalScore : undefined
                                          })}
                                          value={reviewDraft.globalScore ?? ""}
                                        >
                                          <option value="">Sin valoración</option>
                                          {Object.entries(techniqueGlobalScoreLabels).map(([value, label]) => (
                                            <option key={value} value={value}>{label}</option>
                                          ))}
                                        </select>
                                      </label>
                                      <label className="space-y-1 text-xs font-semibold text-ink/55">
                                        Decisión para planificación
                                        <select
                                          className="h-10 w-full rounded-md border border-line bg-white px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                                          onChange={(event) => updateTechniqueReviewDraft(reviewKey, {
                                            ...getTechniqueReviewDraft(reviewKey, exercise),
                                            planningDecision: event.target.value as TechniquePlanningDecision
                                          })}
                                          value={reviewDraft.planningDecision ?? ""}
                                        >
                                          <option value="">Sin decisión</option>
                                          {Object.entries(techniquePlanningDecisionLabels).map(([value, label]) => (
                                            <option key={value} value={value}>{label}</option>
                                          ))}
                                        </select>
                                      </label>
                                    </div>

                                    {checklist.length > 0 ? (
                                      <div className="mt-3 grid gap-2">
                                        {checklist.map((item) => (
                                          <div className="rounded-md border border-line bg-white p-3" key={item.id}>
                                            <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
                                              <p className="text-sm font-semibold text-ink">{item.label}</p>
                                              <div className="grid gap-2 sm:grid-cols-3 lg:min-w-[520px]">
                                                <select
                                                  aria-label={`Estado ${item.label}`}
                                                  className="h-9 rounded-md border border-line bg-panel/35 px-2 text-xs font-semibold text-ink outline-none focus:border-moss"
                                                  onChange={(event) => updateTechniqueChecklistItem(reviewKey, exercise, item.id, { status: event.target.value as TechniqueAssessmentStatus })}
                                                  value={item.status}
                                                >
                                                  {Object.entries(techniqueAssessmentStatusLabels).map(([value, label]) => (
                                                    <option key={value} value={value}>{label}</option>
                                                  ))}
                                                </select>
                                                <select
                                                  aria-label={`Lado ${item.label}`}
                                                  className="h-9 rounded-md border border-line bg-panel/35 px-2 text-xs font-semibold text-ink outline-none focus:border-moss"
                                                  onChange={(event) => updateTechniqueChecklistItem(reviewKey, exercise, item.id, { side: event.target.value as TechniqueAssessmentSide })}
                                                  value={item.side ?? "not_applicable"}
                                                >
                                                  {Object.entries(techniqueAssessmentSideLabels).map(([value, label]) => (
                                                    <option key={value} value={value}>{label}</option>
                                                  ))}
                                                </select>
                                                <select
                                                  aria-label={`Severidad ${item.label}`}
                                                  className="h-9 rounded-md border border-line bg-panel/35 px-2 text-xs font-semibold text-ink outline-none focus:border-moss"
                                                  onChange={(event) => updateTechniqueChecklistItem(reviewKey, exercise, item.id, { severity: event.target.value as TechniqueAssessmentSeverity })}
                                                  value={item.severity ?? "low"}
                                                >
                                                  {Object.entries(techniqueAssessmentSeverityLabels).map(([value, label]) => (
                                                    <option key={value} value={value}>{label}</option>
                                                  ))}
                                                </select>
                                              </div>
                                            </div>
                                            <input
                                              className="mt-2 h-9 w-full rounded-md border border-line bg-panel/35 px-3 text-sm text-ink outline-none focus:border-moss"
                                              onChange={(event) => updateTechniqueChecklistItem(reviewKey, exercise, item.id, { note: event.target.value })}
                                              placeholder="Nota breve opcional"
                                              type="text"
                                              value={item.note ?? ""}
                                            />
                                          </div>
                                        ))}
                                      </div>
                                    ) : (
                                      <p className="mt-3 rounded-md border border-dashed border-line bg-white p-3 text-sm font-semibold text-ink/50">
                                        Carga el checklist sugerido para revisar este vídeo de forma estructurada.
                                      </p>
                                    )}
                                  </section>
                                  <label className="space-y-1 text-xs font-semibold text-ink/55">
                                    Estado de revisión técnica
                                    <select
                                      className="h-10 w-full rounded-md border border-line bg-panel/35 px-3 text-sm font-semibold text-ink outline-none focus:border-moss"
                                      onChange={(event) => updateTechniqueReviewDraft(reviewKey, { ...getTechniqueReviewDraft(reviewKey, exercise), status: event.target.value as TechniqueReviewStatus })}
                                      value={reviewDraft.status ?? "not_reviewed"}
                                    >
                                      {Object.entries(techniqueReviewStatusLabels).map(([value, label]) => (
                                        <option key={value} value={value}>{label}</option>
                                      ))}
                                    </select>
                                  </label>
                                  <div>
                                    <p className="text-xs font-semibold text-ink/55">Etiquetas manuales</p>
                                    <div className="mt-2 flex flex-wrap gap-2">
                                      {techniqueCompensationTags.map((tag) => {
                                        const selected = reviewDraft.compensationTags?.includes(tag);
                                        return (
                                          <button
                                            className={`rounded-md border px-2 py-1 text-xs font-semibold ${
                                              selected ? "border-ink bg-ink text-white" : "border-line bg-panel/60 text-ink/65"
                                            }`}
                                            key={tag}
                                            onClick={() => toggleTechniqueReviewTag(reviewKey, exercise, tag)}
                                            type="button"
                                          >
                                            {tag}
                                          </button>
                                        );
                                      })}
                                    </div>
                                  </div>
                                  <label className="space-y-1 text-xs font-semibold text-ink/55">
                                    Feedback técnico
                                    <textarea
                                      className="min-h-20 w-full rounded-md border border-line bg-panel/35 px-3 py-2 text-sm text-ink outline-none focus:border-moss"
                                      onChange={(event) => updateTechniqueReviewDraft(reviewKey, { ...getTechniqueReviewDraft(reviewKey, exercise), coachFeedback: event.target.value })}
                                      placeholder="Feedback manual sobre técnica, control o compensaciones observadas."
                                      value={reviewDraft.coachFeedback ?? ""}
                                    />
                                  </label>
                                  <label className="flex items-center gap-2 text-sm font-semibold text-ink/65">
                                    <input
                                      checked={Boolean(reviewDraft.markedAsReference)}
                                      onChange={(event) => updateTechniqueReviewDraft(reviewKey, { ...getTechniqueReviewDraft(reviewKey, exercise), markedAsReference: event.target.checked })}
                                      type="checkbox"
                                    />
                                    Marcar como vídeo de referencia
                                  </label>
                                  <button
                                    className="w-fit rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white"
                                    onClick={() => onUpdateTechniqueReview(sessionIndex, index, reviewDraft)}
                                    type="button"
                                  >
                                    Guardar revisión técnica
                                  </button>
                                </div>
                              </article>
                            );
                          })}
                        </div>
                      </details>
                    ) : null}

                    {canReviewSession ? (
                      <section className="mt-4 rounded-md border border-line bg-white p-3">
                        <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                          <div>
                            <h5 className="text-sm font-semibold text-ink">{"Revisi\u00f3n del entrenador"}</h5>
                            {session.reviewedAt ? (
                              <p className="mt-1 text-xs font-medium text-ink/50">
                                Revisada: {formatDisplayDateTime(session.reviewedAt)}
                              </p>
                            ) : null}
                            {reviewStatus === "reviewed" ? (
                              <p className="mt-2 text-sm text-ink/65">{session.reviewNotes || "Sesi\u00f3n revisada sin comentario."}</p>
                            ) : (
                              <p className="mt-2 text-sm text-ink/55">Pendiente de revisión interna.</p>
                            )}
                          </div>
                          <button
                            className={`w-fit rounded-md px-3 py-2 text-sm font-semibold ${reviewStatus === "reviewed" ? "border border-line bg-panel text-ink/65" : "bg-ink text-white"}`}
                            onClick={() => openFeedbackModal(sessionIndex, sessionKey, session, suggestedReviewNotes)}
                            type="button"
                          >
                            {reviewStatus === "reviewed" ? "Editar revisión" : "Marcar como revisada"}
                          </button>
                        </div>
                      </section>
                    ) : null}
                        </>
                      )}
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
        <div className="mt-5 rounded-md border border-dashed border-line bg-panel/35 p-8 text-center">
          <p className="text-sm font-semibold text-ink">{"No hay sesiones registradas todav\u00eda."}</p>
          <p className="mt-2 text-sm text-ink/55">{"Puedes crear la primera sesi\u00f3n desde el planificador."}</p>
          <button
            className="mt-4 rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white"
            onClick={onPlanNewSession}
            type="button"
          >
            {"Planificar nueva sesi\u00f3n"}
          </button>
        </div>
      )}

      {selectedExerciseDetail ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-md border border-line bg-white p-5 shadow-soft">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-ink/45">{selectedExerciseDetail.blockLabel}</p>
                <h3 className="mt-1 text-xl font-semibold text-ink">{selectedExerciseDetail.exerciseName}</h3>
                {selectedExerciseDetail.metaLabel ? <p className="mt-1 text-sm text-ink/55">{selectedExerciseDetail.metaLabel}</p> : null}
              </div>
              <button
                className="rounded-md border border-line bg-panel px-3 py-2 text-sm font-semibold text-ink"
                onClick={() => setSelectedExerciseDetail(null)}
                type="button"
              >
                Cerrar
              </button>
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-3">
              <section className="rounded-md border border-line bg-panel/35 p-3">
                <p className="text-xs font-semibold uppercase text-ink/45">Planificado</p>
                <p className="mt-2 text-sm font-semibold text-ink">{selectedExerciseDetail.plannedLabel}</p>
              </section>
              <section className="rounded-md border border-line bg-panel/35 p-3">
                <p className="text-xs font-semibold uppercase text-ink/45">Realizado</p>
                <p className="mt-2 text-sm font-semibold text-ink">{selectedExerciseDetail.performedLabel}</p>
              </section>
              <section className="rounded-md border border-line bg-panel/35 p-3">
                <p className="text-xs font-semibold uppercase text-ink/45">Diferencia</p>
                <p className="mt-2 text-sm font-semibold text-ink">{selectedExerciseDetail.differenceLabel}</p>
              </section>
            </div>
          </div>
        </div>
      ) : null}

      {reviewFeedbackModal && feedbackSession ? (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/45 p-4 backdrop-blur-sm" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg rounded-md border border-line bg-white p-5 shadow-soft">
            <h3 className="text-xl font-semibold text-ink">Revisión interna de la sesión</h3>
            <p className="mt-2 text-sm text-ink/55">{"La nota se guardar\u00e1 en la sesi\u00f3n y no se enviar\u00e1 al deportista."}</p>
            <textarea
              className="mt-4 min-h-32 w-full rounded-md border border-line bg-panel/35 px-3 py-3 text-sm text-ink outline-none focus:border-moss"
              onChange={(event) => updateReviewDraft(reviewFeedbackModal.sessionKey, event.target.value)}
              value={getReviewDraft(reviewFeedbackModal.sessionKey, feedbackSession, reviewFeedbackModal.suggestedReviewNotes)}
            />
            <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                className="rounded-md border border-line bg-white px-4 py-2 text-sm font-semibold text-ink/70"
                onClick={() => setReviewFeedbackModal(null)}
                type="button"
              >
                Cancelar
              </button>
              <button
                className="rounded-md bg-ink px-4 py-2 text-sm font-semibold text-white"
                onClick={() => saveReview(reviewFeedbackModal.sessionIndex, reviewFeedbackModal.sessionKey, feedbackSession, reviewFeedbackModal.suggestedReviewNotes)}
                type="button"
              >
                Marcar como revisada
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
