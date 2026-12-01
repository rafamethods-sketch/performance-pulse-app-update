export const mobilityLibraryTaxonomy = {
  key: "mobility",
  label: "Movilidad",
  children: [
    { key: "mobility_active", label: "Movilidad activa" },
    { key: "passive_stretching", label: "Estiramientos pasivos" },
    {
      key: "foam_roller",
      label: "Foam Roller",
      children: [
        { key: "foam_roller_myofascial_release", label: "Liberación miofascial / Automasaje" },
        { key: "foam_roller_mobility", label: "Movilidad" }
      ]
    },
    { key: "neurodynamics", label: "Neurodinamia" }
  ]
} as const;

export const exerciseLibraryTaxonomies = {
  mobility: mobilityLibraryTaxonomy
} as const;

export type ExerciseLibraryTaxonomyFamilyKey = keyof typeof exerciseLibraryTaxonomies;
export type MobilityLibrarySubfamilyKey = (typeof mobilityLibraryTaxonomy.children)[number]["key"];
export type MobilityLibrarySectionKey =
  (typeof mobilityLibraryTaxonomy.children)[number] extends infer Subfamily
    ? Subfamily extends { children: readonly { key: infer Key }[] }
      ? Key
      : never
    : never;
export type ExerciseLibraryTaxonomyKey = MobilityLibrarySubfamilyKey | MobilityLibrarySectionKey;

export type ExerciseLibraryTaxonomyNode = {
  key: string;
  label: string;
  children?: readonly ExerciseLibraryTaxonomyNode[];
};

export function getExerciseLibraryTaxonomyPath(
  family: ExerciseLibraryTaxonomyFamilyKey,
  taxonomyKey: ExerciseLibraryTaxonomyKey
) {
  const taxonomy = exerciseLibraryTaxonomies[family] as ExerciseLibraryTaxonomyNode;

  for (const subfamily of taxonomy.children ?? []) {
    if (subfamily.key === taxonomyKey) return [taxonomy, subfamily] as const;
    const section = subfamily.children?.find((candidate) => candidate.key === taxonomyKey);
    if (section) return [taxonomy, subfamily, section] as const;
  }

  return null;
}

export function getExerciseLibrarySubfamilies(family: ExerciseLibraryTaxonomyFamilyKey) {
  return exerciseLibraryTaxonomies[family].children;
}

export function getExerciseLibrarySections(
  family: ExerciseLibraryTaxonomyFamilyKey,
  subfamilyKey: string
) {
  const taxonomy = exerciseLibraryTaxonomies[family] as ExerciseLibraryTaxonomyNode;
  return taxonomy.children?.find((node) => node.key === subfamilyKey)?.children ?? [];
}

export function exerciseMatchesLibraryTaxonomy(
  exercise: { libraryTaxonomyKey?: ExerciseLibraryTaxonomyKey },
  family: ExerciseLibraryTaxonomyFamilyKey,
  taxonomyKey: string
) {
  if (!exercise.libraryTaxonomyKey) return false;
  const path = getExerciseLibraryTaxonomyPath(family, exercise.libraryTaxonomyKey);
  return path?.some((node) => node.key === taxonomyKey) ?? false;
}
