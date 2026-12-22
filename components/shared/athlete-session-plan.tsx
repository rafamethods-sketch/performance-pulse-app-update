"use client";

import { AthleteExerciseOptions, AthleteObservation } from "@/components/shared/athlete-exercise-options";
import { getAthleteExerciseOptions } from "@/lib/athlete-exercise-options";
import type { ExerciseTempo } from "@/lib/exercise-tempo";
import { getExerciseById } from "@/lib/exercises";
import { formatExerciseElasticResistance, getExerciseSelectionDisplay } from "@/lib/exercise-variant-options";
import { formatBalanceExerciseConfiguration, normalizeBalanceExerciseConfiguration, type BalanceExerciseConfiguration } from "@/lib/exercise-balance-configuration";
import type { ClusterConfig, SetMethod } from "@/lib/training-prescription";
import { getExerciseGroupRest } from "@/lib/session-rest-defaults";
import { formatDropSetCount, formatDropSetPlanList, formatSetTargets, getDropSetCompanionTargets, getGeneralSetFieldVisibility, getPrescribedSetCount, getSetTargets, isProgressiveMethod, type SetStructure } from "@/lib/session-set-methods";
import {
  getExerciseGroupMethodLabel,
  getExerciseGroupPosition,
  getExercisesForGroup,
  getExplicitGroupsForSection,
  getGroupLabel,
  type ExerciseGroup
} from "@/lib/session-exercise-groups";

export type AthleteSessionPlanExercise = SetStructure & {
  balanceConfiguration?: BalanceExerciseConfiguration | null;
  bandColor?: string | null;
  bandResistance?: string | null;
  block?: string | null;
  clusterConfig?: ClusterConfig | null;
  exerciseId?: string | null;
  exerciseGroupId?: string | null;
  exerciseName?: string | null;
  id?: string | null;
  intensityMethod?: string | null;
  load?: number | string | null;
  name?: string | null;
  athleteObservation?: string | null;
  percent1RM?: number | string | null;
  plannedLoad?: number | string | null;
  plannedReps?: number | string | null;
  plannedRest?: number | string | null;
  plannedRir?: number | string | null;
  plannedRpe?: number | string | null;
  plannedSets?: number | string | null;
  reps?: number | string | null;
  rest?: number | string | null;
  section?: string | null;
  selectedEquipment?: string | null;
  selectedVariantId?: string | null;
  selectedVariantName?: string | null;
  sessionBlock?: "activation" | "main" | "complementary" | null;
  setMethod?: SetMethod | null;
  sets?: number | string | null;
  targetRir?: number | string | null;
  targetRpe?: number | string | null;
  targetVelocity?: number | string | null;
  tempo?: ExerciseTempo | null;
  videoUrl?: string | null;
};

type BlockKey = "activation" | "main" | "complementary";

const blocks: Array<{ key: BlockKey; label: string }> = [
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

function formatRest(value: unknown) {
  if (!hasValue(value)) return "";
  const raw = `${value}`.trim();
  const range = raw.match(/^(\d+(?:[.,]\d+)?)\s*-\s*(\d+(?:[.,]\d+)?)$/);
  if (range) {
    const start = Number(range[1].replace(",", "."));
    const end = Number(range[2].replace(",", "."));
    if (start >= 60 && end >= 60 && start % 60 === 0 && end % 60 === 0) return `${start / 60}-${end / 60} min`;
    return `${range[1]}-${range[2]} s`;
  }
  const seconds = raw.match(/^(\d+(?:[.,]\d+)?)\s*(?:s|seg|sec)?$/i);
  if (seconds) {
    const total = Number(seconds[1].replace(",", "."));
    if (total >= 60 && total % 60 === 0) return `${total / 60} min`;
    return `${seconds[1]} s`;
  }
  return raw;
}

function getBlockKey(exercise: AthleteSessionPlanExercise): BlockKey {
  if (exercise.sessionBlock) return exercise.sessionBlock;
  const legacy = `${exercise.block ?? exercise.section ?? ""}`.toLowerCase();
  if (legacy === "activation") return "activation";
  if (["auxiliary", "accessory", "complementary"].includes(legacy)) return "complementary";
  return "main";
}

function getExerciseName(exercise: AthleteSessionPlanExercise) {
  return exercise.exerciseName || exercise.name || getExerciseById(exercise.exerciseId || "")?.name || "Ejercicio sin especificar";
}

function getIntensity(exercise: AthleteSessionPlanExercise) {
  const rir = exercise.plannedRir ?? exercise.targetRir;
  const rpe = exercise.plannedRpe ?? exercise.targetRpe;
  if (exercise.intensityMethod === "rpe" && hasValue(rpe)) return `RPE ${rpe}`;
  if (exercise.intensityMethod === "rir" && hasValue(rir)) return `RIR ${rir}`;
  if (exercise.intensityMethod === "velocity" && hasValue(exercise.targetVelocity)) return `${exercise.targetVelocity} m/s`;
  if (exercise.intensityMethod === "percent_1rm" && hasValue(exercise.percent1RM)) return `${exercise.percent1RM}% 1RM`;
  if (hasValue(rir)) return `RIR ${rir}`;
  if (hasValue(rpe)) return `RPE ${rpe}`;
  if (hasValue(exercise.targetVelocity)) return `${exercise.targetVelocity} m/s`;
  if (hasValue(exercise.percent1RM)) return `${exercise.percent1RM}% 1RM`;
  return "";
}

function getVolume(exercise: AthleteSessionPlanExercise) {
  const sets = exercise.plannedSets ?? exercise.sets;
  if (isProgressiveMethod(exercise.setMethod) || exercise.setMethod === "drop_set") return `${getPrescribedSetCount(exercise)} series`;
  const reps = exercise.plannedReps ?? exercise.reps;
  const method = exercise.setMethod ?? "straight";
  const cluster = (exercise.clusterConfig?.repsPerMiniSet ?? []).filter((value) => hasValue(value));
  const duration = normalizeBalanceExerciseConfiguration(exercise.balanceConfiguration)?.durationSeconds;
  const standard = method === "cluster" && hasValue(sets) && cluster.length > 0
    ? `${sets} × (${cluster.join(" + ")})`
    : hasValue(sets) && hasValue(reps)
      ? `${sets} × ${reps}`
      : hasValue(sets)
        ? `${sets} series`
        : hasValue(reps)
          ? `${reps} reps`
          : "";
  return [standard, duration ? `${duration} s` : ""].filter(Boolean).join(" · ") || "Prescripción por definir";
}

export function AthleteSessionPlan({ exerciseGroups = [], exercises }: { exerciseGroups?: ExerciseGroup[]; exercises: AthleteSessionPlanExercise[] }) {
  if (exercises.length === 0) {
    return <p className="rounded-md border border-line bg-panel/35 p-4 text-sm text-ink/60">Esta sesión todavía no tiene ejercicios detallados.</p>;
  }

  return (
    <div className="grid gap-4">
      {blocks.map((block) => {
        const blockExercises = exercises.filter((exercise) => getBlockKey(exercise) === block.key);
        const blockGroups = getExplicitGroupsForSection(exerciseGroups, block.key, blockExercises);
        if (blockExercises.length === 0) return null;
        return (
          <section className="rounded-xl border border-line bg-panel/30 p-3 sm:p-4" key={block.key}>
            <h4 className="text-xs font-bold uppercase tracking-[0.12em] text-ink/55">
              {block.label} · {blockExercises.length} {blockExercises.length === 1 ? "ejercicio" : "ejercicios"}
            </h4>
            <div className="mt-3 grid gap-2">
              {blockExercises.map((exercise, index) => {
                const method = exercise.setMethod ?? "straight";
                const sequence = isProgressiveMethod(method) ? Array.from({ length: getPrescribedSetCount(exercise) }, (_, index) => formatSetTargets(getSetTargets(exercise, index + 1))) : [];
                const exerciseRest = exercise.plannedRest ?? exercise.rest;
                const load = exercise.plannedLoad ?? exercise.load;
                const intensity = getIntensity(exercise);
                const athleteOptions = getAthleteExerciseOptions(exercise);
                const libraryExercise = getExerciseById(exercise.exerciseId || "");
                const selectionDisplay = getExerciseSelectionDisplay(libraryExercise, exercise);
                const equipment = selectionDisplay.equipment;
                const variant = selectionDisplay.variant;
                const balanceSummary = formatBalanceExerciseConfiguration(exercise.balanceConfiguration);
                const material = [equipment, formatExerciseElasticResistance(exercise)].filter(hasValue).join(" · ");
                const hasDetail = method !== "straight" || sequence.length > 0 || Boolean(athleteOptions.tempo || athleteOptions.videoUrl) || Boolean(variant) || Boolean(balanceSummary);
                const group = exercise.exerciseGroupId ? blockGroups.find((candidate) => candidate.id === exercise.exerciseGroupId) : undefined;
                const groupMembers = group ? getExercisesForGroup(blockExercises, group.id) : [];
                const groupLabel = group ? getGroupLabel(exerciseGroups, group.id, group.sessionBlock, blockExercises) : "";
                const groupPosition = group ? getExerciseGroupPosition(blockExercises, exercise) : null;
                const effectiveRest = group
                  ? getExerciseGroupRest(group, groupPosition === groupMembers.length, exerciseRest)
                  : exerciseRest;
                const rest = formatRest(effectiveRest);
                const isFirstGroupMember = groupMembers[0] === exercise;
                const groupRests = group && isFirstGroupMember ? [
                  ["Entre ejercicios", getExerciseGroupRest(group, false)],
                  ["Entre rondas", getExerciseGroupRest(group, true)]
                ].filter(([, value]) => hasValue(value)).map(([label, value]) => `${label} · ${value === "00:00" ? "Sin pausa" : formatRest(value)}`).join(" · ") : "";
                return (
                  <div className={group ? "rounded-xl border border-moss/20 bg-mint/20 p-2" : ""} key={exercise.id || `${getExerciseName(exercise)}-${index}`}>
                  {group && isFirstGroupMember ? <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold">
                    <span className="uppercase tracking-wide text-moss">{groupLabel} · {getExerciseGroupMethodLabel(group.method, groupMembers.length)}</span>
                    {groupRests ? <span className="text-ink/50">{groupRests}</span> : null}
                  </div> : null}
                  <details className="group min-w-0 rounded-xl border border-line bg-white p-3 shadow-sm">
                    <summary className="cursor-pointer list-none pr-1 marker:hidden">
                      <div className="grid min-w-0 gap-3 sm:grid-cols-[minmax(0,1fr)_minmax(16rem,auto)] sm:items-center">
                        <div className="min-w-0">
                          <p className="truncate text-sm font-bold text-ink sm:text-base">{group && groupPosition ? <span className="mr-2 text-moss">{groupLabel}{groupPosition}</span> : null}{getExerciseName(exercise)}</p>
                          <p className="mt-1 text-xl font-bold tracking-tight text-ink">{getVolume(exercise)}</p>
                        </div>
                        <div className="flex min-w-0 flex-wrap items-center gap-2 text-xs font-semibold text-ink/65 sm:justify-end">
                          {getGeneralSetFieldVisibility(method).load && hasPositiveLoad(load) ? <span className="rounded-md bg-panel/55 px-2.5 py-1.5 text-ink">{load} kg</span> : null}
                          {intensity ? <span className="rounded-md bg-panel/55 px-2.5 py-1.5">{intensity}</span> : null}
                          {rest ? <span className="rounded-md bg-panel/55 px-2.5 py-1.5">Descanso {rest}</span> : null}
                          {material ? <span className="rounded-md bg-panel/55 px-2.5 py-1.5">{material}</span> : null}
                          {hasDetail ? <span className="ml-auto text-lg text-ink/35 transition group-open:rotate-180 sm:ml-1">⌄</span> : null}
                          </div>
                      </div>
                      <AthleteObservation observation={athleteOptions.athleteObservation} />
                    </summary>
                    {hasDetail ? (
                      <div className="mt-4 grid gap-3 border-t border-line pt-3 text-sm text-ink/65">
                        {(method === "ascending" || method === "descending") && sequence.length > 0 ? (
                          <div>
                            <p className="font-semibold text-ink">{method === "ascending" ? "Secuencia ascendente" : "Secuencia descendente"}</p>
                            <div className="mt-2 grid gap-1 sm:grid-cols-2">
                              {sequence.map((target, setIndex) => <p key={`${exercise.id}-set-${setIndex}`}>Serie {setIndex + 1} · {target || "Sin objetivo específico"}</p>)}
                            </div>
                          </div>
                        ) : null}
                        {method === "drop_set" ? getDropSetCompanionTargets(exercise).map(({ setNumber, target }) => (
                          <p key={`normal-${setNumber}`}>Serie {setNumber} · {target}</p>
                        )) : null}
                        {method === "drop_set" ? exercise.dropSets?.filter(({ setNumber }) => setNumber <= getPrescribedSetCount(exercise)).map((set) => (
                          <div key={set.setNumber}>
                            <p className="font-semibold text-ink">Serie {set.setNumber} · Drop set · {formatDropSetCount(set.segments)}</p>
                            {formatDropSetPlanList(set.segments).map((label, index) => <p className="text-xs" key={set.segments[index].id}>{label}</p>)}
                          </div>
                        )) : null}
                        {method === "cluster" && exercise.clusterConfig?.intraClusterRestSeconds ? <p><span className="font-semibold text-ink">Pausa entre mini-bloques:</span> {formatRest(exercise.clusterConfig.intraClusterRestSeconds)}</p> : null}
                        {variant ? <p><span className="font-semibold text-ink">Variante:</span> {variant}</p> : null}
                        {balanceSummary ? <p><span className="font-semibold text-ink">Configuración:</span> {balanceSummary}</p> : null}
                        <AthleteExerciseOptions exercise={exercise} />
                      </div>
                    ) : null}
                  </details></div>
                );
              })}
            </div>
          </section>
        );
      })}
    </div>
  );
}
