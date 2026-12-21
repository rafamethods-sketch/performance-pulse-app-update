import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import {
  getExerciseSelectionAfterMaterialChange,
  getExerciseSelectionAfterTechnicalVariantChange,
  getExerciseSelectionDisplay,
  getExerciseVariantOptions,
  getExerciseVariantMaterialSelection,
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
  assert.equal(getExerciseVariantMaterialSelection(exercise.variants[0]).kind, "equipment");
  assert.equal(getExerciseVariantMaterialSelection(exercise.variants[4]).kind, "explicit");
});

test("technical variants restrict compatible materials and preserve a compatible selection", () => {
  const paused = getExerciseVariantOptions(exercise, { selectedEquipment: "Mancuernas", selectedVariantId: "paused" });
  assert.deepEqual(paused.equipmentOptions, ["Barra", "Mancuernas"]);
  assert.equal(getExerciseSelectionAfterTechnicalVariantChange(exercise, { selectedEquipment: "Mancuernas" }, exercise.variants[2]).selectedEquipment, "Mancuernas");
  assert.equal(getExerciseSelectionAfterTechnicalVariantChange(exercise, { selectedEquipment: "Barra" }, exercise.variants[3]), null);
});

test("a unique compatible material is selected automatically", () => {
  const variant = { id: "band", name: "Con banda y pausa", type: "tempo", equipment: ["Banda elástica"] };
  assert.equal(getExerciseSelectionAfterTechnicalVariantChange({ equipment: [], variants: [variant] }, {}, variant).selectedEquipment, "Banda elástica");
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
  assert.equal(getExerciseSelectionAfterMaterialChange(exercise, {}, "Mancuerna").selectedVariantId, "");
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
    assert.equal(options.technicalVariants.some((variant) => getExerciseVariantMaterialSelection(variant).kind === "equipment"), false, exerciseId);
  }
});

test("all 18 compound material variants retain their Library IDs and resolve without losing context", async () => {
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
    assert.ok(variant.materialSelection, variant.id);
    assert.equal((options.selectedTechnicalVariant ?? options.selectedMaterialVariant)?.id, variant.id, variant.id);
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


test("la búlgara resuelve mancuernas y multipower, y deja barra sin variante implícita", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const bulgarian = exerciseLibrary.find(({ id }) => id === "lunge-unilateral-force-hypertrophy-4");
  const prefix = "bulgarian-split-squat-variant-";
  const dumbbells = getExerciseSelectionAfterMaterialChange(bulgarian, {}, "Mancuernas");
  assert.equal(dumbbells.selectedVariantId, prefix + "dumbbells");
  assert.deepEqual(getExerciseSelectionDisplay(bulgarian, dumbbells), { equipment: "Mancuernas", variant: "" });
  const smith = getExerciseSelectionAfterMaterialChange(bulgarian, dumbbells, "Multipower");
  assert.equal(smith.selectedVariantId, prefix + "smith-machine");
  const bar = getExerciseSelectionAfterMaterialChange(bulgarian, smith, "Barra");
  assert.deepEqual(bar, { selectedEquipment: "Barra", selectedVariantId: "", selectedVariantName: "" });
  assert.equal(getExerciseVariantOptions(bulgarian).equipmentOptions.includes("Banco"), false);
  assert.deepEqual(getExerciseSelectionDisplay(bulgarian, { selectedVariantId: prefix + "smith-machine" }), { equipment: "Multipower", variant: "" });
  assert.deepEqual(getExerciseSelectionDisplay(bulgarian, { selectedVariantName: "Búlgara con mancuernas" }), { equipment: "Mancuernas", variant: "" });
});

test("front rack conserva la técnica al cambiar a un material compatible y exige quitarla antes de usar multipower", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const bulgarian = exerciseLibrary.find(({ id }) => id === "lunge-unilateral-force-hypertrophy-4");
  const rack = bulgarian.variants.find(({ id }) => id === "bulgarian-split-squat-variant-front-rack");
  const selection = getExerciseSelectionAfterTechnicalVariantChange(bulgarian, { selectedEquipment: "Mancuernas" }, rack);
  const reopened = JSON.parse(JSON.stringify({ exerciseId: bulgarian.id, ...selection, tempo: "X", athleteObservation: "Control" }));
  const withBar = getExerciseSelectionAfterMaterialChange(bulgarian, reopened, "Barra");
  assert.equal(withBar.selectedVariantId, rack.id);
  assert.equal(getExerciseSelectionAfterMaterialChange(bulgarian, withBar, "Multipower"), null);
  const cleared = getExerciseSelectionAfterTechnicalVariantChange(bulgarian, withBar, null);
  assert.equal(getExerciseSelectionAfterMaterialChange(bulgarian, cleared, "Multipower").selectedVariantId, "bulgarian-split-squat-variant-smith-machine");
  assert.deepEqual(getExerciseSelectionDisplay(bulgarian, reopened), { equipment: "Mancuernas", variant: rack.name });
  assert.equal(reopened.tempo, "X");
  assert.equal(reopened.athleteObservation, "Control");
});

test("una elección ambigua no inventa un ID y una variante histórica desconocida exige quitarla explícitamente", () => {
  const ambiguous = { ...exercise, variants: [...exercise.variants, { ...exercise.variants[1], id: "another" }] };
  assert.equal(getExerciseSelectionAfterMaterialChange(ambiguous, {}, "Mancuernas").selectedVariantId, "");
  const old = { selectedEquipment: "Barra", selectedVariantId: "obsolete", selectedVariantName: "Técnica antigua" };
  assert.deepEqual(getExerciseSelectionDisplay(exercise, old), { equipment: "Barra", variant: "Técnica antigua" });
  assert.equal(getExerciseSelectionAfterMaterialChange(exercise, old, "Mancuernas"), null);
  const cleared = getExerciseSelectionAfterTechnicalVariantChange(exercise, old, null);
  assert.equal(getExerciseSelectionAfterMaterialChange(exercise, cleared, "Mancuernas").selectedVariantId, "dumbbells");
});

test("la técnica unilateral etiquetada como material sigue siendo una elección opcional", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const id = "hang-power-clean-variant-kettlebell-unilateral";
  const item = exerciseLibrary.find(({ variants }) => variants?.some((variant) => variant.id === id));
  const material = getExerciseSelectionAfterMaterialChange(item, {}, "Kettlebell");
  assert.equal(material.selectedVariantId, "");
  assert.equal(getExerciseVariantOptions(item, material).selectableTechnicalVariants.some((variant) => variant.id === id), true);
});

test("Fuerza y Mixta comparten el editor, Cardio conserva su panel y las vistas usan el mismo resumen", () => {
  const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
  const page = read("../app/page.tsx");
  assert.match(page, /sessionPanel === "strength"[\s\S]*?renderStrengthBlock\("main"/);
  assert.match(page, /sessionPanel === "mixed"[\s\S]*?renderStrengthBlock\("main"/);
  assert.match(page, /sessionPanel === "cardio-prescription"[\s\S]*?\{cardioPrescriptionEditor\}/);
  assert.match(page, /Más opciones[\s\S]*?Variante técnica o configuración/);
  assert.equal((page.match(/selectedVariantId: exercise\.selectedVariantId \|\| undefined/g) ?? []).length, 2);
  for (const file of ["../components/shared/athlete-session-plan.tsx", "../components/athlete/athlete-today-view.tsx", "../components/athlete/athlete-history-view.tsx"]) {
    assert.match(read(file), /getExerciseSelectionDisplay\(/);
  }
});

test("auditoría de 307 ejercicios y 345 variantes: equivalencias únicas, incompatibilidades y restauración", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const exerciseIds = new Set();
  const variantIds = new Set();
  let exercisesWithVariants = 0;
  let automatic = 0;
  let incompatible = 0;
  for (const item of exerciseLibrary) {
    exerciseIds.add(item.id);
    const variants = item.variants ?? [];
    if (variants.length) exercisesWithVariants++;
    const options = getExerciseVariantOptions(item);
    for (const material of options.equipmentOptions) {
      const expected = variants.filter((variant) => {
        const rule = getExerciseVariantMaterialSelection(variant);
        return rule.kind === "equipment" && materialsMatch(rule.material, material);
      });
      const selected = getExerciseSelectionAfterMaterialChange(item, {}, material);
      assert.equal(selected.selectedVariantId, expected.length === 1 ? expected[0].id : "", item.id + " / " + material);
      if (selected.selectedVariantId) {
        automatic++;
        const restored = JSON.parse(JSON.stringify({ exerciseId: item.id, ...selected, plannedReps: "8", athleteObservation: "Control" }));
        assert.deepEqual(getExerciseSelectionDisplay(item, restored), { equipment: material, variant: "" });
        assert.equal(restored.plannedReps, "8");
        assert.equal(restored.athleteObservation, "Control");
      }
    }

    for (const variant of variants) {
      variantIds.add(variant.id);
      const rule = getExerciseVariantMaterialSelection(variant);
      if ("material" in rule) {
        assert.ok(variant.equipment?.some((material) => materialsMatch(material, rule.material)), variant.id);
      }
      const historical = { selectedVariantId: variant.id, selectedVariantName: variant.name };
      const opened = getExerciseVariantOptions(item, historical);
      assert.equal((opened.selectedMaterialVariant ?? opened.selectedTechnicalVariant)?.id, variant.id);
      if (rule.kind === "equipment") continue;
      assert.ok(options.selectableTechnicalVariants.includes(variant));
      for (const material of options.equipmentOptions) {
        if (opened.compatibleMaterials.some((allowed) => materialsMatch(allowed, material))) {
          assert.equal(getExerciseSelectionAfterTechnicalVariantChange(item, { selectedEquipment: material }, variant)?.selectedVariantId, variant.id);
        } else {
          incompatible++;
          assert.equal(getExerciseSelectionAfterMaterialChange(item, historical, material), null);
          assert.equal(getExerciseSelectionAfterTechnicalVariantChange(item, { selectedEquipment: material }, variant), null);
        }
      }
    }
  }
  assert.equal(exerciseIds.size, 307);
  assert.equal(variantIds.size, 345);
  assert.equal(exercisesWithVariants, 124);
  assert.equal(automatic, 54);
  assert.equal(incompatible, 305);
});

test("solo el equipamiento resuelve automáticamente las máquinas y la técnica se conserva en landmine y unilateral", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  for (const [id, material] of [
    ["standing-calf-raise-variant-machine", "Máquina"],
    ["seated-calf-raise-variant-machine", "Máquina"],
    ["tibialis-raise-variant-machine", "Máquina"],
    ["preacher-curl-variant-machine", "Máquina predicador"]
  ]) {
    const item = exerciseLibrary.find(({ variants }) => variants?.some((variant) => variant.id === id));
    assert.equal(getExerciseSelectionAfterMaterialChange(item, {}, material).selectedVariantId, id);
  }
  for (const [id, material] of [
    ["preacher-curl-variant-dumbbell", "Mancuerna"],
    ["reverse-lunge-variant-landmine", "Landmine"],
    ["push-press-variant-landmine", "Landmine"]
  ]) {
    const item = exerciseLibrary.find(({ variants }) => variants?.some((variant) => variant.id === id));
    assert.equal(getExerciseSelectionAfterMaterialChange(item, {}, material).selectedVariantId, "");
    assert.ok(getExerciseVariantOptions(item, { selectedEquipment: material }).selectableTechnicalVariants.some((variant) => variant.id === id));
  }
});

test("polea con cuerda o barra corta exige una configuración explícita", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const item = exerciseLibrary.find(({ variants }) => variants?.some(({ id }) => id === "triceps-extension-variant-cable-rope"));
  const selection = getExerciseSelectionAfterMaterialChange(item, {}, "Polea");
  assert.equal(selection.selectedVariantId, "");
  const options = getExerciseVariantOptions(item, selection);
  for (const id of ["triceps-extension-variant-cable-rope", "triceps-extension-variant-cable-bar"]) {
    const variant = options.selectableTechnicalVariants.find((entry) => entry.id === id);
    assert.deepEqual(getExerciseVariantMaterialSelection(variant), { kind: "combined", material: "Polea" });
    assert.equal(getExerciseSelectionAfterTechnicalVariantChange(item, selection, variant).selectedVariantId, id);
  }
  assert.equal(options.equipmentOptions.includes("Cuerda"), false);
  assert.equal(options.equipmentOptions.includes("Barra corta"), false);
});

test("una incompatibilidad histórica se muestra y se corrige solo al elegir otra opción", () => {
  const historical = Object.freeze({ selectedEquipment: "Mancuerna", selectedVariantId: "paused", selectedVariantName: "Con pausa" });
  const options = getExerciseVariantOptions(exercise, historical);
  assert.equal(options.conflictingMaterial, true);
  assert.deepEqual(getExerciseSelectionDisplay(exercise, historical), { equipment: "Mancuerna", variant: "Con pausa" });
  assert.equal(getExerciseSelectionAfterMaterialChange(exercise, historical, historical.selectedEquipment), null);
  const corrected = getExerciseSelectionAfterMaterialChange(exercise, historical, "Barra");
  assert.equal(corrected.selectedVariantId, "paused");
  assert.equal(getExerciseVariantOptions(exercise, corrected).conflictingMaterial, false);
  assert.equal(historical.selectedEquipment, "Mancuerna");
  const incompatibleEquipmentVariant = { selectedEquipment: "Barra", selectedVariantId: "dumbbells" };
  assert.deepEqual(getExerciseSelectionDisplay(exercise, incompatibleEquipmentVariant), { equipment: "Barra", variant: "Con mancuernas" });
  const noVariant = Object.freeze({ selectedEquipment: "Barra" });
  assert.equal(getExerciseVariantOptions(exercise, noVariant).selectedMaterialVariant, null);
  assert.deepEqual(noVariant, { selectedEquipment: "Barra" });
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  assert.match(page, /conflictingMaterial \? \([\s\S]*?El material guardado no es compatible/);
});
