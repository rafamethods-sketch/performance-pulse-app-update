import type { ExerciseGroup, ExerciseGroupMethod } from "./session-exercise-groups";

export type SessionRestSource = "default" | "custom" | "legacy";

type ResolveSessionRestInput = {
  customRest?: string;
  defaultRest?: string;
  existingRest?: string;
};

type GroupRestDefaults = {
  restBetweenExercises?: string;
  restBetweenRounds?: string;
};

export function hasConfiguredRest(value: string | null | undefined): value is string {
  return value !== undefined && value !== null && value.trim() !== "";
}

export function resolveSessionRest({ customRest, defaultRest, existingRest }: ResolveSessionRestInput) {
  if (hasConfiguredRest(customRest)) return customRest;
  if (hasConfiguredRest(defaultRest)) return defaultRest;
  return existingRest ?? "";
}

export function getExerciseGroupRestDefaults(memberRests: readonly (string | null | undefined)[], method?: ExerciseGroupMethod): GroupRestDefaults {
  if (memberRests.length < 2) return {};

  const restBetweenExercises = memberRests
    .slice(0, -1)
    .find(hasConfiguredRest);
  const finalExerciseRest = memberRests.at(-1);

  return {
    restBetweenExercises: method === "superset" ? "00:00" : hasConfiguredRest(restBetweenExercises) ? restBetweenExercises : undefined,
    restBetweenRounds: hasConfiguredRest(finalExerciseRest) ? finalExerciseRest : undefined
  };
}

export function getExerciseGroupRest(group: ExerciseGroup, betweenRounds: boolean, fallback?: string | number | null) {
  const rest = betweenRounds ? group.restBetweenRounds : group.restBetweenExercises;
  if (hasConfiguredRest(rest)) return rest;
  return !betweenRounds && group.method === "superset" ? "00:00" : fallback;
}

export function getContextualExerciseRest(rest: string, source: SessionRestSource | undefined, recommendation: string) {
  if (!recommendation || source === "custom" || source === "legacy" || rest === "00:00") return {};
  return { rest: resolveSessionRest({ existingRest: rest, defaultRest: recommendation }), restSource: "default" as const };
}

export function refreshAutomaticGroupRests<T extends {
  method?: ExerciseGroupMethod;
  restBetweenExercises?: string;
  restBetweenExercisesSource?: "default" | "custom";
  restBetweenRounds?: string;
  restBetweenRoundsSource?: "default" | "custom";
}>(group: T, memberRests: readonly (string | null | undefined)[]) {
  const defaults = getExerciseGroupRestDefaults(memberRests, group.method);
  const usesDefault = (value: string | undefined, source: "default" | "custom" | undefined) =>
    source === "default" || (source === undefined && !hasConfiguredRest(value));
  return {
    ...group,
    ...(usesDefault(group.restBetweenExercises, group.restBetweenExercisesSource) ? {
      restBetweenExercises: defaults.restBetweenExercises,
      restBetweenExercisesSource: defaults.restBetweenExercises === undefined ? undefined : "default" as const
    } : {}),
    ...(usesDefault(group.restBetweenRounds, group.restBetweenRoundsSource) ? {
      restBetweenRounds: defaults.restBetweenRounds,
      restBetweenRoundsSource: defaults.restBetweenRounds === undefined ? undefined : "default" as const
    } : {})
  };
}
