import type { ExerciseDefinition, ExerciseVariant, ExerciseVariantMaterialSelection } from "@/lib/exercises";

export type ExerciseSelection = {
  selectedEquipment?: string | null;
  selectedVariantId?: string | null;
  selectedVariantName?: string | null;
};

function normalizeComparableMaterial(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

export function getExerciseMaterialLabel(material: string) {
  switch (normalizeComparableMaterial(material)) {
    case "banda":
    case "banda elastica":
    case "goma":
    case "goma elastica":
      return "Goma elástica";
    case "superband":
    case "super band":
      return "Superband";
    case "miniband":
    case "mini band":
      return "Miniband";
    default:
      return material.trim();
  }
}

export function isElasticExerciseMaterial(material?: string | null) {
  if (!material) return false;
  return ["Goma elástica", "Superband", "Miniband", "Goma de dedos"].includes(getExerciseMaterialLabel(material));
}

export function formatExerciseElasticResistance(exercise?: { bandColor?: string | null; bandResistance?: string | null }) {
  const color = exercise?.bandColor?.trim();
  const level = exercise?.bandResistance?.trim();
  return [color ? `Color: ${color}` : "", level && (!color || normalizeComparableMaterial(color) !== normalizeComparableMaterial(level)) ? `Resistencia elástica: ${level}` : ""]
    .filter(Boolean).join(" · ");
}

function findSelectedVariant(variants: readonly ExerciseVariant[], selection: ExerciseSelection) {
  if (selection.selectedVariantId) return variants.find(({ id }) => id === selection.selectedVariantId) ?? null;
  const matches = variants.filter(({ name }) => name === selection.selectedVariantName);
  return matches.length === 1 ? matches[0] : null;
}

function uniqueMaterials(materials: readonly string[]) {
  const seen = new Set<string>();
  return materials.map(getExerciseMaterialLabel).filter((material) => {
    const key = normalizeComparableMaterial(material);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function materialsMatch(left: string, right: string) {
  return normalizeComparableMaterial(getExerciseMaterialLabel(left)) === normalizeComparableMaterial(getExerciseMaterialLabel(right));
}

export function getExerciseVariantMaterialSelection(variant: ExerciseVariant): ExerciseVariantMaterialSelection {
  if (variant.materialSelection) return variant.materialSelection;
  if (variant.type === "material" && variant.equipment?.length === 1) {
    return { kind: "equipment", material: variant.equipment[0] };
  }
  if (["material", "complex", "progression", "regression"].includes(variant.type)) return { kind: "explicit" };
  return { kind: "technique" };
}

function getSessionMaterialOptions(exercise: ExerciseDefinition) {
  const equivalents: Array<{ material: string; variant: ExerciseVariant }> = [];
  const primaryMaterials: string[] = [];
  const accessories: string[] = [];
  const variants = exercise.variants ?? [];
  const classifications = new Map(variants.map((variant) => [variant, getExerciseVariantMaterialSelection(variant)]));

  for (const [variant, selection] of classifications) {
    if (!("material" in selection)) continue;
    primaryMaterials.push(selection.material);
    if (selection.kind === "equipment") equivalents.push({ material: selection.material, variant });
    accessories.push(...(variant.equipment ?? []).filter((item) => !materialsMatch(item, selection.material)));
  }
  const isPrimary = (material: string) => !accessories.some((accessory) => materialsMatch(accessory, material)) ||
    primaryMaterials.some((primary) => materialsMatch(primary, material));
  const materialsForVariant = (variant: ExerciseVariant) => {
    const selection = classifications.get(variant);
    if (selection && "material" in selection) return [getExerciseMaterialLabel(selection.material)];
    const equipment = variant.equipment ?? [];
    const primary = equipment.filter(isPrimary);
    return uniqueMaterials(primary.length ? primary : equipment);
  };
  const allMaterials = uniqueMaterials([
    ...[...exercise.equipment, ...(exercise.compatibleEquipment ?? [])].filter(isPrimary),
    ...variants.flatMap(materialsForVariant)
  ]);
  return { allMaterials, classes: classifications, equivalents, materialsForVariant };
}

function supportsMaterial(allowed: readonly string[], material: string) {
  return !material || allowed.length === 0 || allowed.some((item) => materialsMatch(item, material));
}

function selectionFor(material: string, variant?: ExerciseVariant | null) {
  return { selectedEquipment: getExerciseMaterialLabel(material), selectedVariantId: variant?.id ?? "", selectedVariantName: variant?.name ?? "" };
}

function getUniqueMaterialVariant(equivalents: ReturnType<typeof getSessionMaterialOptions>["equivalents"], material: string) {
  const matches = equivalents.filter((item) => materialsMatch(item.material, material));
  return matches.length === 1 ? matches[0].variant : null;
}

export function getExerciseSelectionAfterMaterialChange(exercise: ExerciseDefinition, current: ExerciseSelection, material: string) {
  const sessionMaterials = getSessionMaterialOptions(exercise);
  const options = resolveExerciseVariantOptions(exercise, current, sessionMaterials);
  if (options.hasUnknownVariant || (material && !options.compatibleMaterials.some((item) => materialsMatch(item, material)))) return null;
  if (options.selectedTechnicalVariant) return selectionFor(material, options.selectedTechnicalVariant);
  return selectionFor(material, getUniqueMaterialVariant(sessionMaterials.equivalents, material));
}

export function getExerciseSelectionAfterTechnicalVariantChange(exercise: ExerciseDefinition, current: ExerciseSelection, variant: ExerciseVariant | null) {
  const sessionMaterials = getSessionMaterialOptions(exercise);
  const options = resolveExerciseVariantOptions(exercise, current, sessionMaterials);
  if (!variant) {
    return selectionFor(options.selectedEquipment, getUniqueMaterialVariant(sessionMaterials.equivalents, options.selectedEquipment));
  }
  if (!options.selectableTechnicalVariants.includes(variant)) return null;
  const materials = sessionMaterials.materialsForVariant(variant);
  if (!supportsMaterial(materials, options.selectedEquipment)) return null;
  return selectionFor(options.selectedEquipment || (materials.length === 1 ? materials[0] : ""), variant);
}

function resolveExerciseVariantOptions(
  exercise: ExerciseDefinition, selection: ExerciseSelection, sessionMaterials: ReturnType<typeof getSessionMaterialOptions>
) {
  const variants = exercise.variants ?? [];
  const { allMaterials, classes, materialsForVariant } = sessionMaterials;
  const materialVariants = variants.filter((variant) => classes.get(variant)?.kind === "equipment");
  const displayTechnicalVariants = variants.filter((variant) => classes.get(variant)?.kind === "technique");
  const specialConfigurations = variants.filter((variant) => ["combined", "explicit"].includes(classes.get(variant)?.kind ?? ""));
  const technicalVariants = variants.filter((variant) => classes.get(variant)?.kind !== "equipment");
  const selectedVariant = findSelectedVariant(variants, selection);
  const selectedClassification = selectedVariant && classes.get(selectedVariant);
  const selectedMaterial = selectedClassification?.kind === "equipment" && "material" in selectedClassification
    ? selectedClassification.material : null;
  const selectedMaterialVariant = selectedMaterial ? selectedVariant : null;
  const selectedTechnicalVariant = selectedVariant && !selectedMaterialVariant ? selectedVariant : null;
  const hasUnknownVariant = !selectedVariant && Boolean(selection.selectedVariantId || selection.selectedVariantName);
  const savedEquipment = getExerciseMaterialLabel(selection.selectedEquipment?.trim() || selectedMaterial || "");
  const conflictingMaterial = Boolean(
    selectedVariant && !supportsMaterial(materialsForVariant(selectedVariant), savedEquipment)
  );
  const technicalMaterials = selectedTechnicalVariant ? materialsForVariant(selectedTechnicalVariant) : [];
  const compatibleMaterials = hasUnknownVariant ? [] : technicalMaterials.length ? technicalMaterials : allMaterials;
  const selectedEquipment = compatibleMaterials.find((material) => materialsMatch(material, savedEquipment)) ?? savedEquipment;
  const selectableTechnicalVariants = technicalVariants.filter((variant) =>
    variant === selectedTechnicalVariant || supportsMaterial(materialsForVariant(variant), selectedEquipment)
  );

  return {
    availableMaterials: uniqueMaterials([...exercise.equipment, ...(exercise.compatibleEquipment ?? []), ...sessionMaterials.equivalents.map(({ material }) => material)]),
    compatibleMaterials,
    conflictingMaterial,
    displayTechnicalVariants,
    hasUnknownVariant,
    materialVariants,
    selectableTechnicalVariants,
    selectedEquipment,
    selectedMaterialVariant,
    selectedTechnicalVariant,
    specialConfigurations,
    technicalVariants
  };
}

export function getExerciseVariantOptions(exercise: ExerciseDefinition, selection: ExerciseSelection = {}) {
  const options = resolveExerciseVariantOptions(exercise, selection, getSessionMaterialOptions(exercise));
  const { selectedEquipment, compatibleMaterials } = options;
  return {
    ...options,
    equipmentOptions: selectedEquipment && !compatibleMaterials.some((material) => materialsMatch(material, selectedEquipment))
      ? [...compatibleMaterials, selectedEquipment]
      : compatibleMaterials
  };
}

export type ExecutionMaterialChoice = ReturnType<typeof selectionFor>;
export type ExecutionMaterialOption = {
  material: string;
  direct?: ExecutionMaterialChoice;
  choices: ExecutionMaterialChoice[];
};

function isAttachment(material: string) {
  return /^(agarre|cuerda|tobillera|arnes|cinturon|disco|chaleco lastrado|barra larga)( |$)/.test(normalizeComparableMaterial(material));
}

function isSupport(material: string) {
  return /^(banco|cajon|cajones|step|escalon|soporte|soportes|plataforma|plataformas|pared|silla|mesa|apoyo|bloques|barandilla)( |$)/.test(normalizeComparableMaterial(material));
}

export function getExecutionMaterialOptions(exercise: ExerciseDefinition, current: ExerciseSelection): ExecutionMaterialOption[] {
  const materials = getSessionMaterialOptions(exercise);
  const resolved = resolveExerciseVariantOptions(exercise, current, materials);
  const variant = resolved.selectedTechnicalVariant;
  if (resolved.hasUnknownVariant || resolved.conflictingMaterial) return [];

  const baseHasSupport = exercise.equipment.some(isSupport);
  const baseHasResistance = exercise.equipment.some((item) => !isSupport(item) && !isAttachment(item));
  const options = materials.allMaterials.flatMap((material): ExecutionMaterialOption[] => {
    if (materialsMatch(resolved.selectedEquipment, material)) return [];
    const matches = (items: readonly string[]) => items.some((item) => materialsMatch(item, material));
    const equivalents = materials.equivalents.filter((item) => materialsMatch(item.material, material));
    const additional = matches(exercise.compatibleEquipment ?? []);
    const supportOnly = isSupport(material) && baseHasResistance;
    const bodyweightNeedsSupport = materialsMatch(material, "Peso corporal") && baseHasSupport &&
      exercise.equipment.every((item) => materialsMatch(item, "Peso corporal") || isSupport(item));
    const hasBase = additional || (matches(exercise.equipment) && !supportOnly && !bodyweightNeedsSupport);
    const explicit = resolved.technicalVariants.filter((item) => {
      const equipment = materials.materialsForVariant(item);
      const classification = materials.classes.get(item);
      return matches(equipment) && (!isSupport(material) || !supportOnly || classification?.kind === "combined" || equipment.length === 1);
    });
    // An attachment alone is not an implement unless the catalog defines it as a complete setup.
    if (isAttachment(material) && !additional && !equivalents.length && !explicit.some((item) =>
      materials.materialsForVariant(item).length === 1)) return [];
    const automatic = getExerciseSelectionAfterMaterialChange(exercise, {}, material);
    if (!automatic || (!hasBase && !equivalents.length && !explicit.length)) return [];

    if (variant && supportsMaterial(materials.materialsForVariant(variant), material)) {
      const direct = getExerciseSelectionAfterMaterialChange(exercise, current, material);
      if (direct) return [{ material, direct, choices: [] }];
    }
    const combined = explicit.some((item) => materials.classes.get(item)?.kind === "combined");
    const base = automatic.selectedVariantId || (hasBase && (!combined || additional)) ? automatic : undefined;
    if (!variant && base && equivalents.length <= 1) return [{ material, direct: base, choices: [] }];

    const choices = [
      ...(base ? [base] : []),
      ...equivalents.map(({ variant: item }) => selectionFor(material, item)),
      ...explicit.flatMap((item) => getExerciseSelectionAfterTechnicalVariantChange(exercise, automatic, item) ?? [])
    ].filter((item, index, list) => list.findIndex((entry) => entry.selectedVariantId === item.selectedVariantId) === index);
    return choices.length ? [{ material, choices }] : [];
  });
  return !resolved.selectedEquipment && options.length < 2 ? [] : options;
}


export function getExerciseSelectionDisplay(exercise: ExerciseDefinition | null, selection: ExerciseSelection) {
  if (!exercise) {
    return {
      equipment: getExerciseMaterialLabel(selection.selectedEquipment ?? ""),
      variant: selection.selectedVariantName ?? ""
    };
  }
  const options = getExerciseVariantOptions(exercise, selection);
  return {
    equipment: options.selectedEquipment,
    variant: options.selectedMaterialVariant && !options.conflictingMaterial
      ? ""
      : selection.selectedVariantName || options.selectedTechnicalVariant?.name || options.selectedMaterialVariant?.name || ""
  };
}
