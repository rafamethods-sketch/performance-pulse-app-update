import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import {
  getEquipmentAfterVariantChange,
  getExerciseSelectionDisplay,
  getExerciseVariantOptions,
  isUnambiguousMaterialVariant,
  materialsMatch
} from "./exercise-variant-options.ts";

const exercise = {
  equipment: ["Barra", "Mancuernas"],
  variants: [
    { id: "barbell", name: "Con barra", type: "material", equipment: ["Barra"] },
    { id: "dumbbells", name: "Con mancuernas", type: "material", equipment: ["Mancuernas"] },
    { id: "paused", name: "Con pausa", type: "tempo", equipment: ["Barra", "Mancuernas"] },
    { id: "unilateral", name: "Unilateral", type: "stance", equipment: ["Mancuerna", "Kettlebell"] },
    { id: "rope", name: "Con cuerda", type: "material", equipment: ["Polea", "Cuerda"] }
  ]
};

async function loadExerciseCatalog() {
  const source = readFileSync("lib/exercises.ts", "utf8")
    .replace(/^import .*exercise-catalog-validation.*;$/m, "const assertValidExerciseCatalog = () => {};");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
}

test("single-material variants move to Material without duplicating Variante", () => {
  const options = getExerciseVariantOptions(exercise);
  assert.deepEqual(options.technicalVariants.map((variant) => variant.id), ["paused", "unilateral", "rope"]);
  assert.deepEqual(options.availableMaterials, ["Barra", "Mancuernas"]);
  assert.deepEqual(options.displayTechnicalVariants.map((variant) => variant.id), ["paused", "unilateral"]);
  assert.deepEqual(options.specialConfigurations.map((variant) => variant.id), ["rope"]);
  assert.equal(isUnambiguousMaterialVariant(exercise.variants[0]), true);
  assert.equal(isUnambiguousMaterialVariant(exercise.variants[4]), false);
});

test("technical variants restrict compatible materials and preserve a compatible selection", () => {
  const paused = getExerciseVariantOptions(exercise, { selectedEquipment: "Mancuernas", selectedVariantId: "paused" });
  assert.deepEqual(paused.equipmentOptions, ["Barra", "Mancuernas"]);
  assert.equal(getEquipmentAfterVariantChange(exercise.variants[2], "Mancuernas"), "Mancuernas");
  assert.equal(getEquipmentAfterVariantChange(exercise.variants[3], "Barra"), "");
});

test("a unique compatible material is selected automatically", () => {
  assert.equal(getEquipmentAfterVariantChange({ id: "band", name: "Con banda", type: "material", equipment: ["Banda elástica"] }, ""), "Banda elástica");
});

test("historical material variants remain readable without duplicate labels", () => {
  const display = getExerciseSelectionDisplay(exercise, {
    selectedEquipment: "",
    selectedVariantId: "dumbbells",
    selectedVariantName: "Con mancuernas"
  });
  assert.deepEqual(display, { equipment: "Mancuernas", variant: "" });
});

test("compound material variants retain their previous selectable behavior", () => {
  const options = getExerciseVariantOptions(exercise, { selectedVariantId: "rope", selectedVariantName: "Con cuerda" });
  assert.equal(options.selectedTechnicalVariant?.id, "rope");
  assert.deepEqual(options.equipmentOptions, ["Polea", "Cuerda"]);
});

test("case and accents compare safely without conflating singular and plural", () => {
  assert.equal(materialsMatch("Cajón", "cajon"), true);
  assert.equal(materialsMatch("Mancuerna", "Mancuernas"), false);
  assert.equal(getEquipmentAfterVariantChange({ id: "dumbbell", name: "Mancuerna", type: "material", equipment: ["Mancuerna"] }, "Mancuernas"), "Mancuerna");
});

test("catalog examples resolve material and technical choices without ID exceptions", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  for (const exerciseId of [
    "hinge-horizontal-force-strength-2",
    "push-upper-body-press-strength-3",
    "push-upper-body-press-strength-6",
    "olympic-derivatives-power-push-press",
    "upper-body-accessories-shoulders-4"
  ]) {
    const catalogExercise = exerciseLibrary.find((item) => item.id === exerciseId);
    assert.ok(catalogExercise, exerciseId);
    const options = getExerciseVariantOptions(catalogExercise);
    assert.equal(options.technicalVariants.some((variant) => variant.type === "material" && variant.equipment?.length === 1), false, exerciseId);
  }
});

test("all 18 compound material variants remain selectable and unchanged", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const compoundMaterialVariants = exerciseLibrary.flatMap((catalogExercise) =>
    (catalogExercise.variants ?? [])
      .filter((variant) => variant.type === "material" && variant.equipment?.length !== 1)
      .map((variant) => ({ catalogExercise, variant }))
  );
  assert.equal(compoundMaterialVariants.length, 18);
  for (const { catalogExercise, variant } of compoundMaterialVariants) {
    const options = getExerciseVariantOptions(catalogExercise, {
      selectedVariantId: variant.id,
      selectedVariantName: variant.name
    });
    assert.equal(options.selectedTechnicalVariant?.id, variant.id, variant.id);
    assert.equal(options.technicalVariants.some((item) => item.id === variant.id), true, variant.id);
  }
});

test("library presentation partitions every catalog variant without losing metadata", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  for (const catalogExercise of exerciseLibrary) {
    const sourceVariants = catalogExercise.variants ?? [];
    const options = getExerciseVariantOptions(catalogExercise);
    const displayedIds = [
      ...options.materialVariants,
      ...options.displayTechnicalVariants,
      ...options.specialConfigurations
    ].map((variant) => variant.id);
    assert.deepEqual(new Set(displayedIds), new Set(sourceVariants.map((variant) => variant.id)), catalogExercise.id);
    assert.equal(displayedIds.length, sourceVariants.length, catalogExercise.id);
  }
});

test("exercises without variants keep their original material list", () => {
  const options = getExerciseVariantOptions({ equipment: ["Peso corporal"], variants: [] });
  assert.deepEqual(options.availableMaterials, ["Peso corporal"]);
  assert.deepEqual(options.displayTechnicalVariants, []);
  assert.deepEqual(options.specialConfigurations, []);
});
