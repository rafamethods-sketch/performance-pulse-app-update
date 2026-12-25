import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import {
  formatExerciseElasticResistance,
  getExerciseMaterialLabel,
  getExecutionMaterialOptions,
  isElasticExerciseMaterial,
  getExerciseSelectionAfterMaterialChange,
  getExerciseSelectionAfterTechnicalVariantChange,
  getExerciseSelectionDisplay,
  getExerciseVariantOptions,
  getExerciseVariantMaterialSelection,
  materialsMatch
} from "./exercise-variant-options.ts";

import { groupExercises } from "./session-exercise-groups.ts";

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

async function loadMaterialExecution() {
  const source = readFileSync(new URL("./session-execution-material.ts", import.meta.url), "utf8")
    .replace('"./exercise-variant-options"', JSON.stringify(new URL("./exercise-variant-options.ts", import.meta.url).href));
  const { outputText } = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
  return import(`data:text/javascript;base64,${Buffer.from(outputText).toString("base64")}`);
}

test("execution alternatives across the catalog stay inside the exercise and use valid variants", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  assert.equal(exerciseLibrary.length, 307);
  assert.equal(exerciseLibrary.flatMap(({ variants }) => variants ?? []).length, 348);
  const multi = exerciseLibrary.filter((item) => getExerciseVariantOptions(item).compatibleMaterials.length > 1);
  assert.equal(multi.length, 178);
  assert.equal(multi.filter((item) => getExecutionMaterialOptions(item, {}).length > 1).length, 134);
  for (const exercise of exerciseLibrary) {
    const knownMaterials = getExerciseVariantOptions(exercise).compatibleMaterials;
    for (const source of [undefined, ...knownMaterials]) {
      const options = getExecutionMaterialOptions(exercise, { selectedEquipment: source });
      assert.equal(new Set(options.map(({ material }) => material)).size, options.length);
      for (const { material, direct, choices } of options) {
        assert.ok(!source || !materialsMatch(source, material), exercise.name);
        assert.ok(knownMaterials.includes(material), exercise.name);
        assert.ok(direct || choices.length, exercise.name);
        for (const selection of direct ? [direct] : choices) {
          const resolved = getExerciseVariantOptions(exercise, selection);
          assert.equal(resolved.selectedEquipment, material, exercise.name);
          assert.equal(resolved.conflictingMaterial || resolved.hasUnknownVariant, false, exercise.name);
        }
      }
    }
  }
});

test("Front squat asks for the specific variant of each alternate implement", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const squat = exerciseLibrary.find(({ name }) => name === "Front squat");
  const options = getExecutionMaterialOptions(squat, { selectedEquipment: "Barra" });
  assert.deepEqual(options.map((option) => option.material), ["Mancuernas", "Kettlebells", "Multipower"]);
  assert.deepEqual(options.map(({ direct, choices }) => [direct, choices.map(({ selectedVariantId }) => selectedVariantId)]), [
    [undefined, ["front-squat-variant-dumbbells-front-rack"]],
    [undefined, ["front-squat-variant-kettlebell-double-rack"]],
    [undefined, ["front-squat-variant-smith-front-rack"]]
  ]);
  const { getExecutionMaterialChange } = await loadMaterialExecution();
  const plan = { id: "squat", exerciseId: squat.id, selectedEquipment: "Barra" };
  assert.equal(getExecutionMaterialChange(plan, plan, squat, { selectedEquipment: "Mancuernas", selectedVariantId: "" }), null);
  const patch = getExecutionMaterialChange(plan, plan, squat, options[0].choices[0]);
  assert.equal(patch.selectedVariantId, "front-squat-variant-dumbbells-front-rack");
  assert.equal(patch.exerciseId, undefined);
});

test("the resolver preserves a compatible technique and makes a different setup explicit", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const biceps = exerciseLibrary.find(({ name }) => name === "Biceps curl");
  const options = getExecutionMaterialOptions(biceps, { selectedEquipment: "Mancuernas", selectedVariantId: "biceps-curl-variant-hammer" });
  assert.equal(options.find(({ material }) => material === "Polea").direct.selectedVariantId, "biceps-curl-variant-hammer");
  const bar = options.find(({ material }) => material === "Barra");
  assert.equal(bar.direct, undefined);
  assert.ok(bar.choices.some(({ selectedVariantId }) => selectedVariantId === "biceps-curl-variant-barbell"));

  const facePull = exerciseLibrary.find(({ name }) => name === "Face pull");
  const cable = getExecutionMaterialOptions(facePull, { selectedEquipment: "Goma elástica" }).find(({ material }) => material === "Polea");
  assert.equal(cable.direct, undefined);
  assert.ok(cable.choices.some(({ selectedVariantId }) => selectedVariantId === "face-pull-variant-rope"));
});

test("attachments, unsupported configurations and unknown historical variants stay out", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const from = (name, selectedEquipment, selectedVariantId) =>
    getExecutionMaterialOptions(exerciseLibrary.find((item) => item.name === name), { selectedEquipment, selectedVariantId });
  for (const [name, material] of [
    ["Cable kickback", "Polea"],
    ["Abducción de cadera unilateral de pie en polea baja", "Polea baja"],
    ["Seated cable row", "Polea"],
    ["Conventional deadlift", "Barra"]
  ]) assert.deepEqual(from(name, material), [], name);
  assert.deepEqual(from("Pallof press", "Polea", "unknown"), []);
  assert.deepEqual(from("Face pull", "Goma elástica", "face-pull-variant-rope"), []);
  assert.deepEqual(from("Standing cable rotation", "Polea").map(({ material }) => material), ["Goma elástica", "Superband"]);
});

test("execution stores the applicable variant, preserves the prescribed session and never carries over kg", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const { getExecutionMaterialChange, getExecutionMaterialLabel } = await loadMaterialExecution();
  const { getSetTargets } = await import("./session-set-methods.ts");
  const definition = exerciseLibrary.find(({ name }) => name === "Biceps curl");
  const plan = Object.freeze({
    id: "exercise-1", exerciseId: definition.id, selectedEquipment: "Barra", selectedVariantId: "biceps-curl-variant-barbell",
    plannedLoad: "35", plannedSetLoads: [25, 30, 35], plannedSetReps: [12, 10, 8], plannedReps: "8", plannedSets: "3",
    exerciseGroupId: "group", sessionBlock: "main", plannedRest: "02:00", intensityMethod: "percent_1rm", percent1RM: "70",
    targetVelocity: "0.8", dropSets: [{ setNumber: 3, segments: [{ id: "initial", load: 35, reps: 8 }, { id: "drop", load: 25, reps: 6 }] }]
  });
  const workout = { plannedExercises: [plan], performedExercises: [{ ...plan, setDetails: [] }] };
  const change = getExecutionMaterialChange(workout.performedExercises[0], plan, definition, {
    selectedEquipment: "Mancuernas", selectedVariantId: "biceps-curl-variant-dumbbells"
  });
  const reopened = JSON.parse(JSON.stringify({ ...workout, performedExercises: [{ ...workout.performedExercises[0], ...change }] }));
  const [actual] = reopened.performedExercises;
  assert.deepEqual(reopened.plannedExercises, [plan]);
  assert.equal(actual.exerciseId, definition.id);
  assert.equal(actual.exerciseGroupId, "group");
  assert.equal(actual.sessionBlock, "main");
  assert.equal(actual.selectedEquipment, "Mancuernas");
  assert.equal(actual.selectedVariantId, "biceps-curl-variant-dumbbells");
  assert.equal(actual.materialSubstituted, true);
  assert.equal(getExecutionMaterialLabel(actual), "Material elegido");
  assert.equal(getExecutionMaterialLabel({ ...actual, setDetails: [{ reps: 8, load: 12 }] }), "Material real");
  assert.equal(actual.plannedRest, "02:00");
  assert.equal(actual.plannedSets, "3");
  assert.deepEqual(actual.plannedSetReps, [12, 10, 8]);
  assert.equal(actual.plannedSetLoads, undefined);
  assert.equal(getSetTargets(actual, 1).load, "");
  assert.equal(actual.percent1RM, undefined);
  assert.equal(actual.targetVelocity, undefined);
  assert.deepEqual(actual.dropSets[0].segments, [{ id: "initial", reps: 8 }, { id: "drop", reps: 6 }]);
  const restored = { ...actual, ...getExecutionMaterialChange(actual, plan, definition, "original") };
  assert.equal(restored.selectedEquipment, "Barra");
  assert.equal(restored.selectedVariantId, "biceps-curl-variant-barbell");
  assert.deepEqual(restored.plannedSetLoads, [25, 30, 35]);
  assert.deepEqual(restored.dropSets, plan.dropSets);
  assert.equal(restored.materialSubstituted, undefined);
});

test("substitution removes kg from ordinary drop-set companions and restores them only on return", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const { getExecutionMaterialChange } = await loadMaterialExecution();
  const { getSetTargets } = await import("./session-set-methods.ts");
  const definition = exerciseLibrary.find(({ name }) => name === "Pallof press");
  const plan = {
    id: "drop", exerciseId: definition.id, selectedEquipment: "Polea", setMethod: "drop_set", plannedSets: 3,
    dropSetOrdinaryTargets: [{ load: 18, reps: 8 }, null],
    dropSets: [{ setNumber: 3, segments: [{ id: "a", load: 16, reps: 8 }, { id: "b", load: 10, reps: 6 }] }]
  };
  const target = { selectedEquipment: "Goma elástica", selectedVariantId: "" };
  const draft = { ...plan, ...getExecutionMaterialChange(plan, plan, definition, target) };
  const reopened = JSON.parse(JSON.stringify(draft));
  assert.deepEqual(getSetTargets(reopened, 1), { reps: 8 });
  assert.deepEqual(getSetTargets(reopened, 2), {});
  assert.deepEqual(reopened.dropSets[0].segments, [{ id: "a", reps: 8 }, { id: "b", reps: 6 }]);
  assert.equal(getSetTargets(plan, 1).load, 18);
  const restored = { ...reopened, ...getExecutionMaterialChange(reopened, plan, definition, "original") };
  assert.deepEqual(restored.dropSetOrdinaryTargets, plan.dropSetOrdinaryTargets);
});

test("a change requires the original exercise and is locked after partial, completed or omitted work", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const { getExecutionMaterialChange } = await loadMaterialExecution();
  const definition = exerciseLibrary.find(({ name }) => name === "Pallof press");
  const plan = { id: "match", exerciseId: definition.id, selectedEquipment: "Polea", plannedLoad: "20" };
  const target = { selectedEquipment: "Goma elástica", selectedVariantId: "" };
  for (const recorded of [
    { setDetails: [{ reps: 5 }] },
    { setDetails: [{ segments: [{ id: "start", status: "performed", reps: 4 }] }] },
    { omittedSetNumbers: [1] },
    { exerciseEffort: { type: "rpe", value: 7 } },
    { id: "wrong" },
    { exerciseId: "another" }
  ]) assert.equal(getExecutionMaterialChange({ ...plan, ...recorded }, plan, definition, target), null);
  const updated = { ...plan, ...getExecutionMaterialChange(plan, plan, definition, target) };
  assert.equal(getExecutionMaterialChange({ ...updated, setDetails: [{ reps: 5 }] }, plan, definition, "original"), null);
  assert.equal(getExecutionMaterialChange(plan, plan, definition, { selectedEquipment: "Miniband", selectedVariantId: "" }), null);
});

test("the execution picker displays three cards and can expand the remaining options", () => {
  const ui = readFileSync(new URL("../components/athlete/execution-material-control.tsx", import.meta.url), "utf8");
  assert.match(ui, /const initialCount = 3/);
  assert.match(ui, /slice\(0, expanded \? alternatives\.length : initialCount\)/);
  assert.match(ui, /Más materiales/);
});

test("changes inside a biserie, triserie or circuit leave companion exercises and rests intact", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const { getExecutionMaterialChange } = await loadMaterialExecution();
  const definition = exerciseLibrary.find(({ name }) => name === "Pallof press");
  const press = { exerciseId: definition.id, id: "press", selectedEquipment: "Polea", sessionBlock: "main", plannedRest: "01:00" };
  for (const count of [2, 3, 4]) {
    const exercises = [press, ...Array.from({ length: count - 1 }, (_, index) => ({ id: `companion-${index}`, sessionBlock: "main" }))];
    const group = { id: "group", method: "series", sessionBlock: "main", restBetweenExercises: "00:20", restBetweenRounds: "02:00" };
    const plan = groupExercises(exercises, [], group, exercises.map(({ id }) => id));
    const [first, ...others] = plan.exercises;
    const patch = getExecutionMaterialChange(first, first, definition, { selectedEquipment: "Superband", selectedVariantId: "" });
    const updated = [{ ...first, ...patch }, ...others];
    assert.equal(updated[0].selectedEquipment, "Superband");
    assert.equal(updated[0].exerciseGroupId, group.id);
    assert.deepEqual(updated.slice(1), others);
    assert.deepEqual(plan.groups, [group]);
  }
});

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
  assert.equal(getExerciseSelectionAfterTechnicalVariantChange({ equipment: [], variants: [variant] }, {}, variant).selectedEquipment, "Goma elástica");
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

test("auditoría de 307 ejercicios y 348 variantes: equivalencias únicas, incompatibilidades y restauración", async () => {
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
  assert.equal(variantIds.size, 348);
  assert.equal(exercisesWithVariants, 125);
  assert.equal(automatic, 54);
  assert.equal(incompatible, 321);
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

test("la compatibilidad auditada de polea con goma se limita a los patrones revisados", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const byId = (id) => exerciseLibrary.find((item) => item.id === id);
  for (const id of [
    "core-trunk-control-rotation-2", "core-trunk-control-anti-rotation-1",
    "upper-body-accessories-shoulders-4", "pull-upper-body-pull-hypertrophy-5",
    "upper-body-accessories-shoulders-1", "upper-body-accessories-arms-1", "upper-body-accessories-arms-2"
  ]) {
    const item = byId(id);
    const options = getExerciseVariantOptions(item).equipmentOptions;
    assert.ok(options.includes("Polea"), id);
    assert.ok(options.includes("Goma elástica"), id);
    assert.equal(options.filter((material) => materialsMatch(material, "Banda elástica")).length, 1);
  }
  for (const id of [
    "lower-body-accessories-glutes-cable-kickback", "lower-body-accessories-abductor-accessories-3",
    "pull-upper-body-pull-strength-3", "pull-upper-body-pull-hypertrophy-4", "upper-body-accessories-chest-2"
  ]) {
    assert.equal(getExerciseVariantOptions(byId(id)).equipmentOptions.some(isElasticExerciseMaterial), false, id);
  }
});

test("Front squat ofrece los cuatro materiales y las tres configuraciones siguen siendo explícitas", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const item = exerciseLibrary.find(({ name }) => name === "Front squat");
  assert.deepEqual(getExerciseVariantOptions(item).equipmentOptions, ["Barra", "Mancuernas", "Kettlebells", "Multipower"]);
  for (const material of ["Mancuernas", "Kettlebells", "Multipower"]) {
    const selected = getExerciseSelectionAfterMaterialChange(item, {}, material);
    assert.equal(selected.selectedVariantId, "");
    const [variant, ...others] = getExerciseVariantOptions(item, selected).selectableTechnicalVariants;
    assert.ok(variant, material);
    assert.deepEqual(others, []);
    assert.equal(getExerciseSelectionAfterTechnicalVariantChange(item, selected, variant).selectedVariantId, variant.id);
    assert.equal(getExerciseSelectionAfterTechnicalVariantChange(item, { selectedEquipment: "Barra" }, variant), null);
  }
});

test("tipos elásticos independientes, equivalencias históricas y persistencia sin convertir el nivel a kg", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const facePull = exerciseLibrary.find(({ name }) => name === "Face pull");
  assert.deepEqual(getExerciseVariantOptions(facePull).equipmentOptions, ["Polea", "Goma elástica", "Superband"]);
  const historical = Object.freeze({ selectedEquipment: "Banda", selectedVariantId: "face-pull-variant-band", bandColor: "Roja", bandResistance: "Media" });
  assert.equal(getExerciseVariantOptions(facePull, historical).conflictingMaterial, false);
  assert.deepEqual(getExerciseSelectionDisplay(facePull, historical), { equipment: "Goma elástica", variant: "" });
  assert.equal(historical.selectedEquipment, "Banda");
  assert.equal(getExerciseSelectionAfterMaterialChange(facePull, historical, "Superband").selectedVariantId, "");
  const minibandExercise = exerciseLibrary.find(({ equipment, variants }) =>
    equipment.includes("Miniband") || variants?.some((variant) => variant.equipment?.includes("Miniband"))
  );
  for (const [item, type] of [[facePull, "Superband"], [minibandExercise, "Miniband"]]) {
    const selection = getExerciseSelectionAfterMaterialChange(item, {}, type);
    const planned = { exerciseId: item.id, ...selection, bandResistance: "Media", plannedReps: "12" };
    const reopened = JSON.parse(JSON.stringify(planned));
    const executed = { ...reopened, setDetails: [{ reps: "12" }] };
    assert.equal(getExerciseSelectionDisplay(item, executed).equipment, type);
    assert.equal(formatExerciseElasticResistance(executed), "Resistencia elástica: Media");
    assert.equal(executed.setDetails[0].load, undefined);
  }
  assert.equal(isElasticExerciseMaterial("Goma de dedos"), true);
  assert.equal(isElasticExerciseMaterial("Suspensión / TRX"), false);
  assert.equal(getExerciseMaterialLabel("Mini band"), "Miniband");
  assert.equal(getExerciseMaterialLabel("Super band"), "Superband");
  assert.equal(materialsMatch("Superband", "Goma elástica"), false);
  assert.equal(materialsMatch("Superband", "Miniband"), false);
  assert.equal(formatExerciseElasticResistance({ bandResistance: "15–25 kg" }), "Resistencia elástica: 15–25 kg");
  const read = path => readFileSync(new URL(path, import.meta.url), "utf8");
  const page = read("../app/page.tsx");
  assert.match(page, /bandResistance: exercise\.bandResistance \|\| undefined/);
  assert.match(page, /bandResistance: exercise\.bandResistance \?\? ""/);
  assert.match(page, /Nivel elástico/);
  assert.match(page, /libraryMaterials = useMemo[\s\S]*?getExerciseVariantOptions\(exercise\)\.compatibleMaterials/);
  assert.match(page, /matchesEquipment = advancedEquipmentFilter === "all" \|\| materials\.includes\(advancedEquipmentFilter\)/);
  const today = read("../components/athlete/athlete-today-view.tsx");
  assert.match(today, /hasElasticMaterial \? "Carga adicional \(kg\)" : "Carga \(kg\)"/);
  for (const file of ["../components/shared/athlete-session-plan.tsx", "../components/athlete/athlete-history-view.tsx", "../components/athlete/athlete-today-view.tsx"]) {
    assert.match(read(file), /formatExerciseElasticResistance\(/);
  }
});
