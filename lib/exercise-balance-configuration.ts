export type BalanceSupportPosition = "feet_together" | "semi_tandem" | "tandem" | "single_leg" | "standing" | "seated";
export type BalanceSurface = "firm_floor" | "bosu_dome_up" | "bosu_platform_up" | "tronco_5p" | "proprioceptive_pad";
export type BalanceAdditionalTask = "maintain_position" | "arm_movements" | "reaches" | "ball_reception";
export type BalanceDualTask = "cognitive" | "motor";
export type BalanceDirection = "lateral" | "anteroposterior" | "diagonal";

export type BalanceExerciseConfiguration = {
  additionalTask?: BalanceAdditionalTask;
  direction?: BalanceDirection;
  dualTask?: BalanceDualTask;
  durationSeconds?: number;
  position?: BalanceSupportPosition;
  surface?: BalanceSurface;
};

export type BalanceExerciseConfigurationOptions = {
  additionalTasks?: readonly BalanceAdditionalTask[];
  defaultConfiguration?: BalanceExerciseConfiguration;
  directions?: readonly BalanceDirection[];
  dualTasks?: readonly BalanceDualTask[];
  incompatibleCombinations?: ReadonlyArray<Partial<Omit<BalanceExerciseConfiguration, "durationSeconds">>>;
  positions?: readonly BalanceSupportPosition[];
  surfaces?: readonly BalanceSurface[];
  supportsDuration?: boolean;
  supportsRepetitions?: boolean;
  supervisionRequiredCombinations?: ReadonlyArray<Partial<Omit<BalanceExerciseConfiguration, "durationSeconds">>>;
};

export const balancePositionLabels: Record<BalanceSupportPosition, string> = {
  feet_together: "Pies juntos",
  semi_tandem: "Semitándem",
  tandem: "Tándem",
  single_leg: "Unipodal",
  standing: "De pie",
  seated: "Sentado"
};

export const balanceSurfaceLabels: Record<BalanceSurface, string> = {
  firm_floor: "Suelo firme",
  bosu_dome_up: "BOSU blando · cúpula arriba",
  bosu_platform_up: "BOSU duro · plataforma arriba",
  tronco_5p: "Tronco propioceptivo 5P",
  proprioceptive_pad: "Almohadilla propioceptiva"
};

export const balanceAdditionalTaskLabels: Record<BalanceAdditionalTask, string> = {
  maintain_position: "Mantener la posición",
  arm_movements: "Movimientos de brazos",
  reaches: "Alcances",
  ball_reception: "Recepción de pelota"
};

export const balanceDirectionLabels: Record<BalanceDirection, string> = {
  lateral: "Lateral",
  anteroposterior: "Anteroposterior",
  diagonal: "Diagonal"
};

export const balanceDualTaskLabels: Record<BalanceDualTask, string> = {
  cognitive: "Doble tarea cognitiva",
  motor: "Doble tarea motora"
};

const positionValues = Object.keys(balancePositionLabels) as BalanceSupportPosition[];
const surfaceValues = Object.keys(balanceSurfaceLabels) as BalanceSurface[];
const additionalTaskValues = Object.keys(balanceAdditionalTaskLabels) as BalanceAdditionalTask[];
const dualTaskValues = Object.keys(balanceDualTaskLabels) as BalanceDualTask[];
const directionValues = Object.keys(balanceDirectionLabels) as BalanceDirection[];

function includesValue<T extends string>(values: readonly T[], value: unknown): value is T {
  return typeof value === "string" && values.includes(value as T);
}

export function normalizeBalanceExerciseConfiguration(value: unknown): BalanceExerciseConfiguration | undefined {
  if (!value || typeof value !== "object") return undefined;
  const source = value as Record<string, unknown>;
  const duration = Number(source.durationSeconds);
  const normalized: BalanceExerciseConfiguration = {};
  if (includesValue(additionalTaskValues, source.additionalTask)) normalized.additionalTask = source.additionalTask;
  if (includesValue(directionValues, source.direction)) normalized.direction = source.direction;
  if (includesValue(dualTaskValues, source.dualTask)) normalized.dualTask = source.dualTask;
  if (Number.isFinite(duration) && duration > 0) normalized.durationSeconds = duration;
  if (includesValue(positionValues, source.position)) normalized.position = source.position;
  if (includesValue(surfaceValues, source.surface)) normalized.surface = source.surface;
  return Object.values(normalized).some((entry) => entry !== undefined) ? normalized : undefined;
}

function matchesCombination(configuration: BalanceExerciseConfiguration, combination: Partial<BalanceExerciseConfiguration>) {
  const entries = Object.entries(combination) as Array<[keyof BalanceExerciseConfiguration, unknown]>;
  return entries.length > 0 && entries.every(([key, value]) => configuration[key] === value);
}

export function isBalanceExerciseConfigurationAllowed(
  options: BalanceExerciseConfigurationOptions,
  configuration: BalanceExerciseConfiguration
) {
  if (configuration.position && !options.positions?.includes(configuration.position)) return false;
  if (configuration.surface && !options.surfaces?.includes(configuration.surface)) return false;
  if (configuration.additionalTask && !options.additionalTasks?.includes(configuration.additionalTask)) return false;
  if (configuration.direction && !options.directions?.includes(configuration.direction)) return false;
  if (configuration.dualTask && !options.dualTasks?.includes(configuration.dualTask)) return false;
  if (configuration.durationSeconds !== undefined && (!options.supportsDuration || configuration.durationSeconds <= 0)) return false;
  return !(options.incompatibleCombinations ?? []).some((combination) => matchesCombination(configuration, combination));
}

export function sanitizeBalanceExerciseConfiguration(
  options: BalanceExerciseConfigurationOptions | undefined,
  value: unknown
) {
  const normalized = normalizeBalanceExerciseConfiguration(value);
  return options && normalized && isBalanceExerciseConfigurationAllowed(options, normalized) ? normalized : undefined;
}

export function getDefaultBalanceExerciseConfiguration(options?: BalanceExerciseConfigurationOptions) {
  return options ? sanitizeBalanceExerciseConfiguration(options, options.defaultConfiguration) : undefined;
}

export function balanceConfigurationRequiresSupervision(
  options: BalanceExerciseConfigurationOptions | undefined,
  configuration: BalanceExerciseConfiguration
) {
  return Boolean(options?.supervisionRequiredCombinations?.some((combination) => matchesCombination(configuration, combination)));
}

export function getCompatibleBalanceAxisValues<T extends string>(
  options: BalanceExerciseConfigurationOptions,
  configuration: BalanceExerciseConfiguration,
  axis: keyof Omit<BalanceExerciseConfiguration, "durationSeconds">,
  values: readonly T[]
) {
  return values.filter((value) => isBalanceExerciseConfigurationAllowed(options, { ...configuration, [axis]: value }));
}

export function formatBalanceExerciseConfiguration(value: unknown) {
  const configuration = normalizeBalanceExerciseConfiguration(value);
  if (!configuration) return "";
  return [
    configuration.position ? balancePositionLabels[configuration.position] : "",
    configuration.surface ? balanceSurfaceLabels[configuration.surface] : "",
    configuration.additionalTask ? balanceAdditionalTaskLabels[configuration.additionalTask] : "",
    configuration.direction ? balanceDirectionLabels[configuration.direction] : "",
    configuration.dualTask ? balanceDualTaskLabels[configuration.dualTask] : "",
    configuration.durationSeconds ? `${configuration.durationSeconds} s` : ""
  ].filter(Boolean).join(" · ");
}

export function getBalanceSurfaceMaterial(surface?: BalanceSurface) {
  if (surface === "bosu_dome_up" || surface === "bosu_platform_up") return "BOSU";
  if (surface === "tronco_5p") return "Tronco propioceptivo 5P";
  if (surface === "proprioceptive_pad") return "Almohadilla propioceptiva";
  return surface === "firm_floor" ? "Suelo firme" : undefined;
}
