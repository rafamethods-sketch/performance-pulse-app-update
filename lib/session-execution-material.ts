import type { ExerciseDefinition } from "./exercises";
import { getExecutionMaterialOptions, materialsMatch, type ExerciseSelection } from "./exercise-variant-options";
import type { SetRecord, SetStructure } from "./session-set-methods";

type ExecutionMaterialExercise = ExerciseSelection & SetStructure & {
  exerciseId?: string | null;
  id?: string | null;
  materialSubstituted?: boolean;
  bandColor?: string | null;
  bandResistance?: string | null;
  intensityMethod?: string | null;
  load?: string | number | null;
  plannedLoad?: string | number | null;
  percent1RM?: string | number | null;
  targetVelocity?: string | number | null;
  sets?: string | number | null;
  reps?: string | number | null;
  setDetails?: readonly SetRecord[] | null;
  omittedSetNumbers?: readonly number[] | null;
  exerciseEffort?: unknown;
  exerciseRpe?: string | number | null;
  completion?: { completed: boolean } | null;
};

export function getExecutionMaterialLabel(exercise?: Pick<ExecutionMaterialExercise, "materialSubstituted" | "setDetails" | "completion">) {
  if (!exercise?.materialSubstituted) return "Material";
  const used = exercise.completion?.completed || exercise.setDetails?.some(({ segments, reps, load }) => segments?.length
    ? segments.some(({ status }) => status === "performed")
    : [reps, load].some((value) => value != null && String(value).trim() !== ""));
  return used ? "Material real" : "Material elegido";
}

export function canChangeExecutionMaterial(exercise: ExecutionMaterialExercise, plan: ExecutionMaterialExercise, definition: ExerciseDefinition) {
  return Boolean(exercise.id && exercise.id === plan.id && exercise.exerciseId === definition.id && plan.exerciseId === definition.id)
    && !exercise.setDetails?.length
    && !exercise.omittedSetNumbers?.length
    && !exercise.exerciseEffort
    && !exercise.completion?.completed
    && [exercise.sets, exercise.reps, exercise.load, exercise.exerciseRpe].every((value) => value == null || String(value).trim() === "");
}

export function getExecutionMaterialChange(
  exercise: ExecutionMaterialExercise,
  plan: ExecutionMaterialExercise,
  definition: ExerciseDefinition,
  target: "original" | { selectedEquipment: string; selectedVariantId: string }
) {
  if (!canChangeExecutionMaterial(exercise, plan, definition)) return null;
  if (target === "original") {
    if (!exercise.materialSubstituted) return null;
    return {
      materialSubstituted: undefined,
      selectedEquipment: plan.selectedEquipment,
      selectedVariantId: plan.selectedVariantId,
      selectedVariantName: plan.selectedVariantName,
      bandColor: plan.bandColor,
      bandResistance: plan.bandResistance,
      plannedLoad: plan.plannedLoad ?? plan.load ?? "",
      plannedSetLoads: plan.plannedSetLoads,
      dropSetOrdinaryTargets: plan.dropSetOrdinaryTargets,
      dropSets: plan.dropSets,
      percent1RM: plan.percent1RM,
      targetVelocity: plan.targetVelocity,
      intensityMethod: plan.intensityMethod
    };
  }
  const candidate = getExecutionMaterialOptions(definition, exercise).find(({ material }) =>
    materialsMatch(target.selectedEquipment, material)
  );
  const option = (candidate?.direct ? [candidate.direct] : candidate?.choices ?? [])
    .find(({ selectedVariantId }) => target.selectedVariantId === selectedVariantId);
  if (!option) return null;
  return {
    materialSubstituted: true,
    selectedEquipment: option.selectedEquipment,
    selectedVariantId: option.selectedVariantId,
    selectedVariantName: option.selectedVariantName,
    bandColor: undefined,
    bandResistance: undefined,
    plannedLoad: "",
    plannedSetLoads: undefined,
    dropSetOrdinaryTargets: plan.dropSetOrdinaryTargets?.map((row) => row ? { reps: row.reps } : null),
    dropSets: plan.dropSets?.map(({ setNumber, segments }) => ({
      setNumber,
      segments: segments.map((segment) => ({ ...segment, load: undefined }))
    })),
    percent1RM: undefined,
    targetVelocity: undefined,
    intensityMethod: plan.intensityMethod === "percent_1rm" || plan.intensityMethod === "velocity" ? undefined : plan.intensityMethod
  };
}
