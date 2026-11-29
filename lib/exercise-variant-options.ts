import type { ExerciseDefinition, ExerciseVariant } from "@/lib/exercises";

export type ExerciseSelection = {
  selectedEquipment?: string | null;
  selectedVariantId?: string | null;
  selectedVariantName?: string | null;
};

function normalizeComparableMaterial(value: string) {
  return value.normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim().toLowerCase();
}

function findSelectedVariant(variants: readonly ExerciseVariant[], selection: ExerciseSelection) {
  return variants.find((variant) =>
    variant.id === selection.selectedVariantId ||
    (!selection.selectedVariantId && variant.name === selection.selectedVariantName)
  ) ?? null;
}

function uniqueMaterials(materials: readonly string[]) {
  const seen = new Set<string>();
  return materials.filter((material) => {
    const key = normalizeComparableMaterial(material);
    if (!key || seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}

export function materialsMatch(left: string, right: string) {
  return normalizeComparableMaterial(left) === normalizeComparableMaterial(right);
}

export function isUnambiguousMaterialVariant(variant: ExerciseVariant) {
  return variant.type === "material" && variant.equipment?.length === 1;
}

export function getExerciseVariantOptions(exercise: ExerciseDefinition, selection: ExerciseSelection = {}) {
  const variants = exercise.variants ?? [];
  const materialVariants = variants.filter(isUnambiguousMaterialVariant);
  const specialConfigurations = variants.filter((variant) => variant.type === "material" && !isUnambiguousMaterialVariant(variant));
  const displayTechnicalVariants = variants.filter((variant) => variant.type !== "material");
  const selectedVariant = findSelectedVariant(variants, selection);
  const selectedMaterialVariant = selectedVariant && isUnambiguousMaterialVariant(selectedVariant)
    ? selectedVariant
    : null;
  const selectedTechnicalVariant = selectedVariant && !selectedMaterialVariant ? selectedVariant : null;
  const technicalVariants = variants.filter((variant) => !isUnambiguousMaterialVariant(variant));
  const availableMaterials = uniqueMaterials([
    ...exercise.equipment,
    ...materialVariants.flatMap((variant) => variant.equipment ?? [])
  ]);
  const allMaterials = uniqueMaterials([
    ...exercise.equipment,
    ...variants.flatMap((variant) => variant.equipment ?? [])
  ]);
  const compatibleMaterials = selectedTechnicalVariant?.equipment?.length
    ? uniqueMaterials(selectedTechnicalVariant.equipment)
    : allMaterials;
  const historicalMaterial = selection.selectedEquipment?.trim() ?? "";
  const selectedEquipment = selectedMaterialVariant?.equipment?.[0] ?? historicalMaterial;
  const equipmentOptions = selectedEquipment && !compatibleMaterials.some((material) => materialsMatch(material, selectedEquipment))
    ? [...compatibleMaterials, selectedEquipment]
    : compatibleMaterials;

  return {
    availableMaterials,
    displayTechnicalVariants,
    equipmentOptions,
    materialVariants,
    selectedEquipment,
    selectedMaterialVariant,
    selectedTechnicalVariant,
    specialConfigurations,
    technicalVariants
  };
}

export function getEquipmentAfterVariantChange(variant: ExerciseVariant | null, currentEquipment: string) {
  if (!variant?.equipment?.length) return currentEquipment;
  if (variant.equipment.length === 1) return variant.equipment[0];
  return variant.equipment.some((material) => materialsMatch(material, currentEquipment)) ? currentEquipment : "";
}

export function getExerciseSelectionDisplay(exercise: ExerciseDefinition | null, selection: ExerciseSelection) {
  if (!exercise) {
    return {
      equipment: selection.selectedEquipment ?? "",
      variant: selection.selectedVariantName ?? ""
    };
  }

  const options = getExerciseVariantOptions(exercise, selection);
  return {
    equipment: options.selectedEquipment,
    variant: options.selectedMaterialVariant ? "" : selection.selectedVariantName ?? ""
  };
}
