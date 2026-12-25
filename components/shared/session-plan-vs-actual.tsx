"use client";

import { formatExerciseTempo, type ExerciseTempo } from "@/lib/exercise-tempo";
import { getExerciseById } from "@/lib/exercises";
import { getExerciseSelectionDisplay } from "@/lib/exercise-variant-options";
import { getExecutionMaterialLabel } from "@/lib/session-execution-material";
import { formatBalanceExerciseConfiguration, type BalanceExerciseConfiguration } from "@/lib/exercise-balance-configuration";
import type { ClusterConfig, SetMethod } from "@/lib/training-prescription";
import { formatDropSetCount, formatDropSetPlanList, formatDropSetResult, formatExternalVolume, getDropSetPlan, getExternalVolume, getPrescribedSetCount, getSetTargets, isCompletedSet, isOmittedDropSet, type SetRecord, type SetStructure } from "@/lib/session-set-methods";
import {
  getSessionSetByNumber,
  getSessionExerciseExecutionMode,
  resolveSessionSetNumbers,
  type SessionExerciseCompletion,
  type SessionExerciseEffort,
  type SessionExerciseExecutionMode
} from "@/lib/session-execution";

type SessionSetDetail = SetRecord;

export type SessionComparisonExercise = SetStructure & {
  materialSubstituted?: boolean;
  selectedVariantId?: string | null;
  selectedVariantName?: string | null;
  selectedEquipment?: string | null;
  balanceConfiguration?: BalanceExerciseConfiguration | null;
  block?: string | null;
  clusterConfig?: ClusterConfig | null;
  completion?: SessionExerciseCompletion | null;
  exerciseEffort?: SessionExerciseEffort | null;
  executionMode?: SessionExerciseExecutionMode | null;
  exerciseId?: string | null;
  exerciseName?: string | null;
  id?: string | null;
  intensityMethod?: string | null;
  load?: number | string | null;
  name?: string | null;
  omittedSetNumbers?: number[] | null;
  plannedLoad?: number | string | null;
  plannedReps?: number | string | null;
  plannedRest?: number | string | null;
  plannedRir?: number | string | null;
  plannedRpe?: number | string | null;
  plannedSets?: number | string | null;
  reps?: number | string | null;
  section?: string | null;
  sessionBlock?: "activation" | "main" | "complementary" | null;
  setDetails?: SessionSetDetail[] | null;
  setMethod?: SetMethod | null;
  sets?: number | string | null;
  targetRir?: number | string | null;
  targetRpe?: number | string | null;
  targetVelocity?: number | string | null;
  tempo?: ExerciseTempo | null;
};

export type SessionComparisonBlock = "activation" | "main" | "complementary";

export function getSessionPlanVsActualProgress({
  performedExercises,
  plannedExercises
}: {
  performedExercises: SessionComparisonExercise[];
  plannedExercises: SessionComparisonExercise[];
}) {
  const rows = Array.from({ length: Math.max(plannedExercises.length, performedExercises.length) }, (_, index) => ({
    performed: performedExercises[index],
    planned: plannedExercises[index]
  }));
  const setTrackingRows = rows.filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "set_tracking");
  const completionOnlyRows = rows.filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "completion_only");
  const completedSets = setTrackingRows.reduce((total, row) => total + resolveSessionSetNumbers(row.performed?.setDetails).filter((entry) => isRecordedSet(entry.detail)).length, 0);
  const plannedSets = setTrackingRows.reduce((total, row) => total + getPlannedSetCount(row.planned ?? row.performed), 0);
  const completedExercises = completionOnlyRows.filter((row) => row.performed?.completion?.completed === true).length;
  const plannedCompletionExercises = completionOnlyRows.length;
  const blocks = comparisonBlocks.map((block) => {
    const blockRows = rows.filter((row) => getExerciseBlock(row.planned ?? row.performed) === block.key);
    const blockSetRows = blockRows.filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "set_tracking");
    const blockCompletionRows = blockRows.filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "completion_only");
    return {
      ...block,
      completedExercises: blockCompletionRows.filter((row) => row.performed?.completion?.completed === true).length,
      completedSets: blockSetRows.reduce((total, row) => total + resolveSessionSetNumbers(row.performed?.setDetails).filter((entry) => isRecordedSet(entry.detail)).length, 0),
      exerciseCount: blockRows.length,
      plannedExercises: blockCompletionRows.length,
      plannedSets: blockSetRows.reduce((total, row) => total + getPlannedSetCount(row.planned ?? row.performed), 0)
    };
  }).filter((block) => block.exerciseCount > 0);

  return { blocks, completedExercises, completedSets, plannedCompletionExercises, plannedSets, rows };
}

const comparisonBlocks: Array<{ key: SessionComparisonBlock; label: string }> = [
  { key: "activation", label: "Activación" },
  { key: "main", label: "Bloque principal" },
  { key: "complementary", label: "Bloque complementario" }
];

function hasValue(value: unknown) {
  return value !== undefined && value !== null && `${value}`.trim() !== "";
}

function hasPositiveLoad(value: unknown) {
  if (!hasValue(value)) return false;
  const parsed = Number(`${value}`.trim().replace(/\s*kg$/i, "").replace(",", "."));
  return !Number.isFinite(parsed) || parsed > 0;
}

function formatValue(value: unknown) {
  if (!hasValue(value)) return "";
  if (typeof value === "number") return new Intl.NumberFormat("es-ES", { maximumFractionDigits: 2 }).format(value);
  return `${value}`.trim();
}

function getExerciseBlock(exercise?: SessionComparisonExercise): SessionComparisonBlock {
  if (exercise?.sessionBlock) return exercise.sessionBlock;
  const legacy = `${exercise?.block ?? exercise?.section ?? ""}`.toLowerCase();
  if (legacy === "activation") return "activation";
  if (["auxiliary", "accessory", "complementary"].includes(legacy)) return "complementary";
  return "main";
}

function getExerciseName(exercise?: SessionComparisonExercise) {
  if (!exercise) return "Ejercicio sin especificar";
  return exercise.exerciseName || exercise.name || getExerciseById(exercise.exerciseId || "")?.name || "Ejercicio sin especificar";
}

const isRecordedSet = isCompletedSet;
const getPlannedSetCount = getPrescribedSetCount;

function getPlannedReps(exercise: SessionComparisonExercise | undefined, setIndex: number) {
  if (exercise?.setMethod === "cluster") {
    const cluster = exercise.clusterConfig?.repsPerMiniSet?.filter(hasValue) ?? [];
    if (cluster.length > 0) return cluster.map(formatValue).join("+");
  }
  return formatValue(getSetTargets(exercise, setIndex + 1).reps);
}

function getSetIntensityLabel(exercise: SessionComparisonExercise | undefined, detail?: SessionSetDetail) {
  if (exercise?.intensityMethod === "velocity" || hasValue(exercise?.targetVelocity)) {
    const value = detail ? detail.velocity : exercise?.targetVelocity;
    return hasValue(value) ? `${formatValue(value)} m/s` : "";
  }
  if (exercise?.intensityMethod === "rir" || hasValue(exercise?.plannedRir ?? exercise?.targetRir)) {
    const value = detail ? detail.rir : exercise?.plannedRir ?? exercise?.targetRir;
    return hasValue(value) ? `RIR ${formatValue(value)}` : "";
  }
  if (!detail && (exercise?.intensityMethod === "rpe" || hasValue(exercise?.plannedRpe ?? exercise?.targetRpe))) {
    const value = exercise?.plannedRpe ?? exercise?.targetRpe;
    return hasValue(value) ? `RPE ${formatValue(value)}` : "";
  }
  return "";
}

function formatPlannedSet(exercise: SessionComparisonExercise | undefined, setIndex: number) {
  if (!exercise) return "—";
  const dropSet = getDropSetPlan(exercise, setIndex + 1);
  if (dropSet) return `Drop set · ${formatDropSetCount(dropSet.segments)} · ${formatDropSetPlanList(dropSet.segments).join(" / ")}`;
  const { load } = getSetTargets(exercise, setIndex + 1);
  const reps = getPlannedReps(exercise, setIndex);
  const effort = getSetIntensityLabel(exercise);
  return [hasPositiveLoad(load) ? `${formatValue(load)} kg` : "", reps ? `${reps} reps` : "", effort].filter(Boolean).join(" × ").replace(" × R", " · R") || "—";
}

function formatActualSet(exercise: SessionComparisonExercise | undefined, detail?: SessionSetDetail) {
  if (detail?.segments?.length) return formatDropSetResult(detail);
  if (!isRecordedSet(detail)) return "—";
  const load = detail?.load;
  const reps = formatValue(detail?.reps);
  const effort = getSetIntensityLabel(exercise, detail);
  return [hasPositiveLoad(load) ? `${formatValue(load)} kg` : "", reps ? `${reps} reps` : "", effort].filter(Boolean).join(" × ").replace(" × R", " · R") || "—";
}

function formatCompletionPlan(exercise?: SessionComparisonExercise) {
  if (!exercise) return "Sin prescripción detallada";
  const volume = hasValue(exercise.plannedSets) && hasValue(exercise.plannedReps)
    ? `${formatValue(exercise.plannedSets)} × ${formatValue(exercise.plannedReps)}`
    : [hasValue(exercise.plannedSets) ? `${formatValue(exercise.plannedSets)} series` : "", hasValue(exercise.plannedReps) ? `${formatValue(exercise.plannedReps)} reps` : ""].filter(Boolean).join(" · ");
  const rest = hasValue(exercise.plannedRest) ? `${formatValue(exercise.plannedRest)} descanso` : "";
  const configuration = formatBalanceExerciseConfiguration(exercise.balanceConfiguration);
  return [volume, rest, getSetIntensityLabel(exercise), configuration].filter(Boolean).join(" · ") || "Sin prescripción detallada";
}

function getMethodLabel(method?: SetMethod | null) {
  if (method === "ascending") return "Ascendente";
  if (method === "descending") return "Descendente";
  if (method === "cluster") return "Cluster";
  if (method === "drop_set") return "Drop set";
  return "";
}

export function SessionPlanVsActual({
  date,
  performedExercises,
  plannedExercises,
  summary,
  type,
  showHeader = true,
  visibleBlock
}: {
  date: string;
  performedExercises: SessionComparisonExercise[];
  plannedExercises: SessionComparisonExercise[];
  summary: string;
  type: string;
  showHeader?: boolean;
  visibleBlock?: SessionComparisonBlock;
}) {
  const { completedExercises, completedSets, plannedCompletionExercises, plannedSets, rows } = getSessionPlanVsActualProgress({ performedExercises, plannedExercises });

  if (rows.length === 0) {
    return <p className="rounded-xl border border-line bg-panel/35 p-4 text-sm text-ink/60">Sin ejecución registrada.</p>;
  }

  return (
    <section className="rounded-xl border border-line bg-white p-4 shadow-soft sm:p-5">
      {showHeader ? <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.12em] text-ink/45">Planificado vs realizado</p>
          <h3 className="mt-1 text-lg font-bold text-ink">{summary}</h3>
          <p className="mt-1 text-sm text-ink/55">{date} · {type}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {plannedCompletionExercises > 0 ? <span className="w-fit rounded-full border border-line bg-panel/45 px-3 py-1 text-xs font-semibold text-ink/65">{completedExercises}/{plannedCompletionExercises} ejercicios completados</span> : null}
          {plannedSets > 0 ? <span className="w-fit rounded-full border border-line bg-panel/45 px-3 py-1 text-xs font-semibold text-ink/65">{completedSets}/{plannedSets} series realizadas</span> : null}
        </div>
      </div> : null}

      <div className={`${showHeader ? "mt-5" : ""} grid gap-4`}>
        {comparisonBlocks.filter((block) => !visibleBlock || block.key === visibleBlock).map((block) => {
          const blockRows = rows.filter((row) => getExerciseBlock(row.planned ?? row.performed) === block.key);
          if (blockRows.length === 0) return null;
          const blockSetRows = blockRows.filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "set_tracking");
          const blockCompletionRows = blockRows.filter((row) => getSessionExerciseExecutionMode(row.planned ?? row.performed) === "completion_only");
          const blockCompleted = blockSetRows.reduce((total, row) => total + resolveSessionSetNumbers(row.performed?.setDetails).filter((entry) => isRecordedSet(entry.detail)).length, 0);
          const blockPlanned = blockSetRows.reduce((total, row) => total + getPlannedSetCount(row.planned ?? row.performed), 0);
          const blockCompletedExercises = blockCompletionRows.filter((row) => row.performed?.completion?.completed === true).length;
          return (
            <section className="rounded-xl border border-line bg-panel/25 p-3 sm:p-4" key={block.key}>
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-ink/55">{block.label}</h4>
                <div className="flex flex-wrap gap-x-3 gap-y-1 text-xs font-semibold text-ink/50">
                  {blockCompletionRows.length > 0 ? <span>{blockCompletedExercises}/{blockCompletionRows.length} ejercicios completados</span> : null}
                  {blockPlanned > 0 ? <span>{blockCompleted}/{blockPlanned} series realizadas</span> : null}
                </div>
              </div>
              <div className="mt-3 grid gap-3">
                {blockRows.map((row, exerciseIndex) => {
                  const reference = row.planned ?? row.performed;
                  const completionOnly = getSessionExerciseExecutionMode(reference) === "completion_only";
                  const actualSets = resolveSessionSetNumbers(row.performed?.setDetails);
                  const plannedSetCount = getPlannedSetCount(reference);
                  const highestActualSetNumber = actualSets.reduce((highest, entry) => Math.max(highest, entry.setNumber), 0);
                  const totalSets = Math.max(plannedSetCount, highestActualSetNumber);
                  const plannedCompletedCount = actualSets.filter((entry) => entry.setNumber <= plannedSetCount && isRecordedSet(entry.detail)).length;
                  const omittedNumbers = new Set(row.performed?.omittedSetNumbers ?? []);
                  actualSets.forEach(({ detail, setNumber }) => { if (isOmittedDropSet(detail)) omittedNumbers.add(setNumber); });
                  const omittedCount = [...omittedNumbers].filter((setNumber) => setNumber <= plannedSetCount).length;
                  const additionalCount = actualSets.filter((entry) => entry.setNumber > plannedSetCount && isRecordedSet(entry.detail)).length;
                  const method = getMethodLabel(reference?.setMethod);
                  const tempo = formatExerciseTempo(reference?.tempo);
                  const volume = row.performed ? formatExternalVolume(getExternalVolume(row.performed)) : "";
                  const equipment = row.performed?.materialSubstituted
                    ? getExerciseSelectionDisplay(getExerciseById(row.performed.exerciseId ?? ""), row.performed)
                    : null;
                  const equipmentLabel = equipment?.equipment
                    ? [getExecutionMaterialLabel(row.performed), equipment.equipment, equipment.variant].filter(Boolean).join(" · ")
                    : "";
                  if (completionOnly) {
                    const completed = row.performed?.completion?.completed === true;
                    return (
                      <details className="group min-w-0 rounded-xl border border-line bg-white" key={reference?.id || `${getExerciseName(reference)}-${exerciseIndex}`} name={`session-comparison-${block.key}`}>
                        <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 sm:px-4">
                          <span className="min-w-0"><span className="block break-words text-sm font-bold text-ink sm:text-base">{getExerciseName(reference)}</span><span className="mt-0.5 block text-xs font-semibold text-ink/50">{completed ? "✓ Completado" : "No completado"}</span></span>
                          <span className="shrink-0 text-lg text-ink/35 transition group-open:rotate-90">›</span>
                        </summary>
                      <div className="grid gap-2 border-t border-line p-3 sm:grid-cols-2 sm:p-4">
                          <div className="rounded-lg border border-line bg-panel/20 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-ink/40">Plan</p><p className="mt-1 text-sm text-ink/65">{formatCompletionPlan(row.planned ?? reference)}</p></div>
                          <div className="rounded-lg border border-line bg-panel/20 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-ink/40">Real</p><p className="mt-1 text-sm font-semibold text-ink">{completed ? "✓ Completado" : "No completado"}</p>{equipmentLabel ? <p className="mt-1 text-xs text-ink/65">{equipmentLabel}</p> : null}</div>
                        </div>
                      </details>
                    );
                  }
                  return (
                    <details className="group min-w-0 rounded-xl border border-line bg-white" key={reference?.id || `${getExerciseName(reference)}-${exerciseIndex}`} name={`session-comparison-${block.key}`}>
                      <summary className="flex min-h-14 cursor-pointer list-none items-center justify-between gap-3 px-3 py-2.5 sm:px-4">
                        <div className="min-w-0">
                          <h5 className="break-words text-sm font-bold text-ink sm:text-base">{getExerciseName(reference)}</h5>
                          <p className="mt-0.5 text-xs font-semibold text-ink/50">{plannedCompletedCount}/{plannedSetCount} planificadas{omittedCount > 0 ? ` · ${omittedCount} ${omittedCount === 1 ? "omitida" : "omitidas"}` : ""}{additionalCount > 0 ? ` · +${additionalCount} ${additionalCount === 1 ? "adicional" : "adicionales"}` : ""} · {row.performed?.exerciseEffort ? `${row.performed.exerciseEffort.type.toUpperCase()} ${row.performed.exerciseEffort.value}` : "RPE —"}</p>
                        </div>
                        <span className="shrink-0 text-lg text-ink/35 transition group-open:rotate-90">›</span>
                      </summary>
                      <div className="border-t border-line p-3 sm:p-4">
                      {equipmentLabel ? <p className="mb-2 text-xs font-semibold text-ink/65">{equipmentLabel}</p> : null}
                      {(method || tempo) ? <div className="mb-3 flex flex-wrap gap-x-3 gap-y-1 text-xs text-ink/50">{method ? <span>{method}</span> : null}{tempo ? <span>Tempo {tempo}</span> : null}</div> : null}
                      <div className="mt-3 hidden grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)] gap-3 border-b border-line px-2 pb-2 text-[10px] font-bold uppercase tracking-wide text-ink/40 sm:grid">
                        <span>Serie</span><span>Plan</span><span>Real</span>
                      </div>
                      <div className="mt-2 grid gap-2">
                        {Array.from({ length: totalSets }, (_, setIndex) => {
                          const setNumber = setIndex + 1;
                          const detail = getSessionSetByNumber(row.performed?.setDetails, setNumber);
                          const extra = setNumber > plannedSetCount;
                          const omitted = !extra && (row.performed?.omittedSetNumbers ?? []).includes(setNumber);
                          return (
                            <div className="rounded-lg border border-line bg-panel/20 p-3 sm:grid sm:grid-cols-[4rem_minmax(0,1fr)_minmax(0,1fr)] sm:items-center sm:gap-3 sm:border-0 sm:bg-transparent sm:px-2 sm:py-2" key={setIndex}>
                              <p className="text-xs font-bold text-ink/55">{extra ? `Adicional ${setNumber - plannedSetCount}` : `Serie ${setNumber}`}</p>
                              <p className="mt-2 break-words text-sm text-ink/65 sm:mt-0"><span className="font-semibold text-ink sm:hidden">Plan · </span>{extra ? "—" : formatPlannedSet(reference, setIndex)}</p>
                              <p className="mt-1 break-words text-sm font-semibold text-ink sm:mt-0"><span className="text-ink sm:hidden">Real · </span>{omitted ? "No realizada" : formatActualSet(reference, detail)}</p>
                            </div>
                          );
                        })}
                      </div>
                      {volume ? <p className="mt-2 text-xs font-semibold text-ink/60">{volume}</p> : null}
                      {row.performed?.exerciseEffort ? <p className="mt-3 text-sm font-semibold text-ink">{row.performed.exerciseEffort.type.toUpperCase()} del ejercicio: {row.performed.exerciseEffort.value}</p> : null}
                      {reference?.setMethod === "cluster" ? <p className="mt-3 text-xs text-ink/45">La ejecución corresponde a la serie externa; los mini-bloques no se registran por separado.</p> : null}
                      </div>
                    </details>
                  );
                })}
              </div>
            </section>
          );
        })}
      </div>
    </section>
  );
}
