import type { PlanningGoalId } from "./planning-config";

export const planningProgressionLabels = {
  load: "Carga",
  repetitions: "Repeticiones",
  volume: "Volumen",
  duration_distance: "Duración o distancia",
  intensity: "Intensidad",
  density: "Densidad",
  technique: "Calidad técnica",
  range: "Rango de movimiento",
  specificity: "Especificidad",
  autoregulation: "Autorregulación",
  maintenance: "Mantener dosis"
} as const;

export type PlanningProgressionId = keyof typeof planningProgressionLabels;
export const maxPlanningProgressionStrategies = 2;

const optionsByGoal = {
  motor_control_technique: ["technique", "range", "repetitions", "specificity", "autoregulation"],
  structural_balance: ["technique", "volume", "range", "repetitions", "load", "autoregulation"],
  hypertrophy: ["volume", "repetitions", "load", "density", "autoregulation"],
  functional_hypertrophy: ["load", "volume", "repetitions", "technique", "autoregulation"],
  max_strength: ["load", "autoregulation", "volume", "repetitions", "technique", "specificity"],
  eccentric_strength: ["load", "technique", "volume", "repetitions", "range", "autoregulation"],
  strength_velocity: ["intensity", "technique", "load", "volume", "specificity", "autoregulation"],
  power: ["intensity", "technique", "volume", "load", "specificity", "autoregulation"],
  work_capacity: ["volume", "density", "duration_distance", "intensity", "autoregulation"],
  aerobic_base: ["duration_distance", "volume", "density", "technique", "autoregulation"],
  aerobic_capacity: ["duration_distance", "volume", "intensity", "density", "autoregulation"],
  aerobic_power_vam: ["intensity", "density", "duration_distance", "volume", "specificity", "autoregulation"],
  threshold: ["duration_distance", "intensity", "volume", "density", "autoregulation"],
  anaerobic_capacity: ["volume", "duration_distance", "density", "intensity", "autoregulation"],
  anaerobic_power: ["intensity", "technique", "volume", "density", "specificity", "autoregulation"],
  repeated_sprint_ability: ["density", "volume", "intensity", "technique", "specificity", "autoregulation"],
  mobility_rom: ["range", "technique", "duration_distance", "repetitions", "autoregulation"],
  return_to_activity: ["technique", "autoregulation", "volume", "duration_distance", "range", "load"],
  specific_preparation: ["specificity", "intensity", "technique", "volume", "duration_distance", "load", "autoregulation"],
  maintenance: ["maintenance", "autoregulation", "intensity", "load", "volume", "duration_distance"],
  other: []
} as const satisfies Record<PlanningGoalId, readonly PlanningProgressionId[]>;

const allStrategies = Object.keys(planningProgressionLabels) as PlanningProgressionId[];

export function getPlanningProgressionOptions(goal?: PlanningGoalId) {
  const ordered: readonly PlanningProgressionId[] = goal && optionsByGoal[goal]?.length ? optionsByGoal[goal] : allStrategies;
  return ordered.map((id, index) => ({ id, suggested: Boolean(goal && goal !== "other" && optionsByGoal[goal]?.length && index < maxPlanningProgressionStrategies) }));
}

export function getPlanningProgressionIds(ids: readonly unknown[] = []) {
  const validIds = ids.filter((id): id is PlanningProgressionId => typeof id === "string" && Object.hasOwn(planningProgressionLabels, id));
  return [...new Set(validIds)].slice(0, maxPlanningProgressionStrategies);
}

export function togglePlanningProgressionStrategy(ids: readonly PlanningProgressionId[], id: PlanningProgressionId, goal?: PlanningGoalId) {
  const selected = getPlanningProgressionIds(ids);
  if (selected.includes(id)) return selected.filter((item) => item !== id);
  if (selected.length >= maxPlanningProgressionStrategies || !getPlanningProgressionOptions(goal).some((option) => option.id === id)) return selected;
  return [...selected, id];
}
