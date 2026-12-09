import type { ExerciseDefinition, ExercisePattern } from "@/lib/exercises";
import {
  exerciseMatchesLibraryTaxonomy,
  getExerciseLibrarySections as getTaxonomySections,
  getExerciseLibrarySubfamilies,
  getExerciseLibraryTaxonomyPath,
  getExerciseLibraryTaxonomyPaths
} from "@/lib/exercise-library-taxonomy";

export const exerciseLibraryFamilyOrder = [
  "strength",
  "power_olympic",
  "plyometric",
  "core",
  "mobility",
  "balance_coordination",
  "speed_agility",
  "conditioning_movement"
] as const;

export type ExerciseLibraryFamily = (typeof exerciseLibraryFamilyOrder)[number];
export type ExerciseLibraryFamilyResolution = ExerciseLibraryFamily | "unclassified";
export type StrengthLibraryRegion = "lower" | "upper";
export type ExerciseLibraryGroup = {
  family: ExerciseLibraryFamily;
  key: string;
  label: string;
  strengthRegion?: StrengthLibraryRegion;
};

export const exerciseLibraryFamilyLabels: Record<ExerciseLibraryFamily, string> = {
  balance_coordination: "Equilibrio y coordinación",
  conditioning_movement: "Acondicionamiento y desplazamientos",
  core: "Core",
  mobility: "Movilidad",
  plyometric: "Pliometría",
  power_olympic: "Potencia y olímpicos",
  speed_agility: "Velocidad y agilidad",
  strength: "Fuerza"
};

export const strengthLibraryRegionLabels: Record<StrengthLibraryRegion, string> = {
  lower: "Tren inferior",
  upper: "Tren superior"
};

export function getExerciseLibrarySearchScopeLabel(
  family: "all" | ExerciseLibraryFamilyResolution
) {
  if (family === "all") return "Buscar en toda la Biblioteca";
  return `Buscar en ${family === "unclassified" ? "Otros" : exerciseLibraryFamilyLabels[family]}`;
}

export function countExerciseLibraryFamilyMembers(
  exercises: readonly ExerciseDefinition[],
  family: ExerciseLibraryFamilyResolution,
  strengthRegion?: StrengthLibraryRegion
) {
  return exercises.filter((exercise) =>
    resolveExerciseLibraryFamily(exercise) === family &&
    (family !== "strength" || !strengthRegion || getStrengthLibraryRegion(exercise) === strengthRegion)
  ).length;
}

export const exerciseLibraryGroups: Record<ExerciseLibraryFamily, readonly ExerciseLibraryGroup[]> = {
  balance_coordination: [
    { family: "balance_coordination", key: "static_balance", label: "Equilibrio estático" },
    { family: "balance_coordination", key: "weight_transfer", label: "Transferencias de peso" },
    { family: "balance_coordination", key: "dynamic_gait", label: "Marcha dinámica" },
    { family: "balance_coordination", key: "adjustment_steps", label: "Pasos de ajuste" },
    { family: "balance_coordination", key: "coordination_games", label: "Coordinación y juegos" }
  ],
  conditioning_movement: [
    { family: "conditioning_movement", key: "gait", label: "Marcha" },
    { family: "conditioning_movement", key: "conditioning", label: "Acondicionamiento" },
    { family: "conditioning_movement", key: "carries_holds", label: "Carries y holds" }
  ],
  core: [
    { family: "core", key: "rotation", label: "Rotación" },
    { family: "core", key: "anti_rotation", label: "Antirotación" },
    { family: "core", key: "flexion_extension", label: "Flexión / Extensión" },
    { family: "core", key: "anti_extension", label: "Antiextensión" },
    { family: "core", key: "lateral_flexion", label: "Lateralización" },
    { family: "core", key: "anti_lateral_flexion", label: "Antilateralización" },
    { family: "core", key: "ground_support", label: "Apoyos y transiciones" }
  ],
  mobility: getExerciseLibrarySubfamilies("mobility").map(({ key, label }) => ({
    family: "mobility",
    key,
    label
  })),
  plyometric: [
    { family: "plyometric", key: "jump", label: "Saltos" },
    { family: "plyometric", key: "reactive", label: "Reactivos" },
    { family: "plyometric", key: "landing", label: "Aterrizajes" },
    { family: "plyometric", key: "other", label: "Otros pliométricos" }
  ],
  power_olympic: [
    { family: "power_olympic", key: "olympic", label: "Olímpicos" },
    { family: "power_olympic", key: "other_power", label: "Otros ejercicios de potencia" }
  ],
  speed_agility: [
    { family: "speed_agility", key: "acceleration", label: "Aceleración" },
    { family: "speed_agility", key: "deceleration_change_direction", label: "Cambio de dirección / desaceleración" },
    { family: "speed_agility", key: "coordination", label: "Coordinación" },
    { family: "speed_agility", key: "reactive_agility", label: "Agilidad reactiva" }
  ],
  strength: [
    { family: "strength", key: "lower_squat", label: "Squat", strengthRegion: "lower" },
    { family: "strength", key: "lower_hinge", label: "Hinge", strengthRegion: "lower" },
    { family: "strength", key: "lower_lunge", label: "Lunge / unilateral", strengthRegion: "lower" },
    { family: "strength", key: "lower_accessory", label: "Accesorios", strengthRegion: "lower" },
    { family: "strength", key: "upper_push", label: "Push", strengthRegion: "upper" },
    { family: "strength", key: "upper_pull", label: "Pull", strengthRegion: "upper" },
    { family: "strength", key: "upper_accessory", label: "Accesorios", strengthRegion: "upper" }
  ]
};

const strengthPatterns = new Set<ExercisePattern>([
  "Squat / Vertical Force",
  "Hinge / Horizontal Force",
  "Lunge / Unilateral Force",
  "Push / Upper Body Press",
  "Pull / Upper Body Pull",
  "Lower Body Accessories",
  "Upper Body Accessories"
]);

export function resolveExerciseLibraryFamily(
  exercise: ExerciseDefinition
): ExerciseLibraryFamilyResolution {
  if (exercise.balanceCategory) return "balance_coordination";
  if (exercise.exerciseType === "plyometric") return "plyometric";
  if (exercise.exerciseType === "core" || exercise.pattern === "Core / Trunk Control") return "core";
  if (exercise.exerciseType === "mobility" || exercise.pattern === "Mobility / Movement Prep") return "mobility";
  if (exercise.pattern === "Olympic derivatives") return "power_olympic";
  if (exercise.pattern === "Speed & Agility Skills") return "speed_agility";
  if (exercise.pattern === "Gait & Carry") return "conditioning_movement";
  if (exercise.exerciseType === "power") return "power_olympic";
  if (strengthPatterns.has(exercise.pattern)) return "strength";
  return "unclassified";
}

export function resolveExerciseLibraryGroup(exercise: ExerciseDefinition): string | "unclassified" {
  const family = resolveExerciseLibraryFamily(exercise);

  if (family === "balance_coordination") return exercise.balanceCategory ?? "unclassified";

  if (family === "strength") {
    const groupsByPattern: Partial<Record<ExercisePattern, string>> = {
      "Hinge / Horizontal Force": "lower_hinge",
      "Lower Body Accessories": "lower_accessory",
      "Lunge / Unilateral Force": "lower_lunge",
      "Pull / Upper Body Pull": "upper_pull",
      "Push / Upper Body Press": "upper_push",
      "Squat / Vertical Force": "lower_squat",
      "Upper Body Accessories": "upper_accessory"
    };
    return groupsByPattern[exercise.pattern] ?? "unclassified";
  }

  if (family === "core") {
    const groupsByBlock: Record<string, string> = {
      "Anti-flexion-extension": "anti_extension",
      "Anti-lateral flexion": "anti_lateral_flexion",
      "Anti-rotation": "anti_rotation",
      "Flexion-extension": "flexion_extension",
      "Ground support & transitions": "ground_support",
      "Lateral flexion": "lateral_flexion",
      "Rotation": "rotation"
    };
    return groupsByBlock[exercise.block] ?? "unclassified";
  }

  if (family === "plyometric") {
    const hasCompleteLowerBodyProfile = exercise.bodyRegion === "lower_body" &&
      exercise.plyometricType &&
      exercise.plyometricSupport &&
      exercise.plyometricDirection &&
      exercise.plyometricDemand;
    return hasCompleteLowerBodyProfile ? exercise.plyometricType! : "other";
  }

  if (family === "mobility") {
    const path = exercise.libraryTaxonomyKey
      ? getExerciseLibraryTaxonomyPath("mobility", exercise.libraryTaxonomyKey)
      : null;
    return path?.[1]?.key ?? "unclassified";
  }

  if (family === "power_olympic") {
    return exercise.pattern === "Olympic derivatives" ? "olympic" : "other_power";
  }

  if (family === "speed_agility") {
    const groupsByBlock: Record<string, string> = {
      "Acceleration / Linear Speed": "acceleration",
      "Deceleration / Change of Direction": "deceleration_change_direction",
      "Footwork / Coordination": "coordination",
      "Reactive Agility": "reactive_agility"
    };
    return groupsByBlock[exercise.block] ?? "unclassified";
  }

  if (family === "conditioning_movement") {
    if (exercise.block === "Reeducación de la marcha") return "gait";
    if (exercise.block === "Conditioning") return "conditioning";
    return "carries_holds";
  }

  return "unclassified";
}

export function resolveExerciseLibrarySection(exercise: ExerciseDefinition): string | null {
  if (resolveExerciseLibraryFamily(exercise) !== "mobility" || !exercise.libraryTaxonomyKey) {
    return null;
  }

  return getExerciseLibraryTaxonomyPath("mobility", exercise.libraryTaxonomyKey)?.[2]?.key ?? null;
}

export function exerciseMatchesExerciseLibraryGroup(
  exercise: ExerciseDefinition,
  family: ExerciseLibraryFamilyResolution,
  groupKey: string
) {
  return family === "mobility"
    ? exerciseMatchesLibraryTaxonomy(exercise, "mobility", groupKey)
    : resolveExerciseLibraryFamily(exercise) === family && resolveExerciseLibraryGroup(exercise) === groupKey;
}

export function exerciseMatchesExerciseLibrarySection(
  exercise: ExerciseDefinition,
  family: ExerciseLibraryFamilyResolution,
  sectionKey: string
) {
  return family === "mobility" && exerciseMatchesLibraryTaxonomy(exercise, "mobility", sectionKey);
}

export function getExerciseLibraryGroups(
  family: ExerciseLibraryFamily,
  strengthRegion?: StrengthLibraryRegion
) {
  const groups = exerciseLibraryGroups[family];
  return family === "strength" && strengthRegion
    ? groups.filter((group) => group.strengthRegion === strengthRegion)
    : groups;
}

export function getExerciseLibrarySections(family: ExerciseLibraryFamily, groupKey: string) {
  return family === "mobility" ? getTaxonomySections("mobility", groupKey) : [];
}

export function getExerciseLibraryGroupLabel(exercise: ExerciseDefinition) {
  const family = resolveExerciseLibraryFamily(exercise);
  if (family === "unclassified") return "Sin clasificar";
  const groupKey = resolveExerciseLibraryGroup(exercise);
  return exerciseLibraryGroups[family].find((group) => group.key === groupKey)?.label ?? "Sin clasificar";
}

export function getExerciseLibrarySectionLabel(exercise: ExerciseDefinition) {
  if (resolveExerciseLibraryFamily(exercise) !== "mobility" || !exercise.libraryTaxonomyKey) {
    return null;
  }

  return getExerciseLibraryTaxonomyPath("mobility", exercise.libraryTaxonomyKey)?.[2]?.label ?? null;
}

export function getExerciseLibraryTaxonomySearchLabels(exercise: ExerciseDefinition) {
  if (resolveExerciseLibraryFamily(exercise) !== "mobility") return [];

  return Array.from(new Set(
    getExerciseLibraryTaxonomyPaths(exercise, "mobility")
      .flatMap((path) => path.map((node) => node.label))
  ));
}

export function getStrengthLibraryRegion(exercise: ExerciseDefinition): StrengthLibraryRegion | null {
  if (resolveExerciseLibraryFamily(exercise) !== "strength") return null;
  const groupKey = resolveExerciseLibraryGroup(exercise);
  return exerciseLibraryGroups.strength.find((group) => group.key === groupKey)?.strengthRegion ?? null;
}

export function getExerciseLibraryFamilyLabel(exercise: ExerciseDefinition) {
  const family = resolveExerciseLibraryFamily(exercise);
  return family === "unclassified" ? "Otros" : exerciseLibraryFamilyLabels[family];
}

export function getExerciseLibraryCompactAttribute(exercise: ExerciseDefinition) {
  const groupLabel = getExerciseLibraryGroupLabel(exercise);
  const sectionLabel = getExerciseLibrarySectionLabel(exercise);
  const strengthRegion = getStrengthLibraryRegion(exercise);
  return strengthRegion
    ? `${strengthLibraryRegionLabels[strengthRegion]} · ${groupLabel}`
    : sectionLabel
      ? `${groupLabel} · ${sectionLabel}`
      : groupLabel;
}

const equipmentAliases: Record<string, string> = {
  "banda": "Bandas",
  "banda elastica": "Bandas",
  "banda suave": "Bandas",
  "cajon": "Cajón",
  "cajon bajo": "Cajón",
  "cajones": "Cajón",
  "kettlebell": "Kettlebells",
  "kettlebells": "Kettlebells",
  "mancuerna": "Mancuernas",
  "mancuernas": "Mancuernas",
  "plataforma": "Plataformas",
  "plataformas": "Plataformas",
  "soporte": "Soportes",
  "soportes": "Soportes"
};

const searchAliases: Record<string, string> = {
  "dorsal ancho": "dorsal lats",
  "espalda alta": "upper back",
  "flexores de cadera": "flexores cadera hip flexors",
  "flexores cadera": "flexores de cadera",
  "hamstrings": "isquios isquiosurales",
  "isquios": "isquiosurales hamstrings",
  "isquiosurales": "isquios hamstrings",
  "upper back": "espalda alta"
};

export function getNormalizedEquipmentLabel(equipment: string) {
  return equipmentAliases[normalizeSearchValue(equipment)] ?? equipment;
}

export function getExerciseLibraryEquipmentOptions(exercises: readonly ExerciseDefinition[]) {
  return Array.from(new Set(exercises.flatMap((exercise) => exercise.equipment.map(getNormalizedEquipmentLabel))))
    .sort((a, b) => a.localeCompare(b));
}

export function exerciseMatchesNormalizedEquipment(exercise: ExerciseDefinition, equipment: string) {
  return equipment === "all" || exercise.equipment.some((item) => getNormalizedEquipmentLabel(item) === equipment);
}

export function scoreExerciseLibrarySearch(exercise: ExerciseDefinition, query: string) {
  const normalizedQuery = normalizeSearchValue(query);
  if (!normalizedQuery) return 0;

  const name = normalizeSearchValue(exercise.name);
  if (name === normalizedQuery) return 1000;
  if (name.startsWith(normalizedQuery)) return 850;
  if (name.includes(normalizedQuery)) return 700;

  const variantNames = (exercise.variants ?? []).map((variant) => normalizeSearchValue(variant.name));
  if (variantNames.some((variant) => variant === normalizedQuery)) return 650;
  if (variantNames.some((variant) => variant.includes(normalizedQuery))) return 550;

  const exerciseAliases = (exercise.searchAliases ?? []).map(normalizeSearchValue);
  if (exerciseAliases.some((alias) => alias === normalizedQuery)) return 650;
  if (exerciseAliases.some((alias) => alias.includes(normalizedQuery))) return 550;

  const navigationText = normalizeSearchValue([
    getExerciseLibraryFamilyLabel(exercise),
    getExerciseLibraryGroupLabel(exercise),
    getExerciseLibrarySectionLabel(exercise) ?? "",
    ...getExerciseLibraryTaxonomySearchLabels(exercise),
    exercise.pattern,
    exercise.block
  ].join(" "));
  if (navigationText.includes(normalizedQuery)) return 400;

  const equipmentText = normalizeSearchValue(exercise.equipment.map(getNormalizedEquipmentLabel).join(" "));
  if (equipmentText.includes(normalizedQuery)) return 300;

  const muscles = [...exercise.primaryMuscles, ...exercise.secondaryMuscles];
  const muscleText = normalizeSearchValue(muscles.flatMap((muscle) => [muscle, searchAliases[normalizeSearchValue(muscle)] ?? ""]).join(" "));
  if (muscleText.includes(normalizedQuery)) return 200;

  return -1;
}

export function matchesExerciseLibrarySearch(exercise: ExerciseDefinition, query: string) {
  return scoreExerciseLibrarySearch(exercise, query) >= 0;
}

function normalizeSearchValue(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}
