import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const HIP_CARS_ID = "mobility-movement-prep-lower-body-2";
const HIP_90_90_ID = "mobility-movement-prep-lower-body-3";
const SEATED_BLOCK_ID =
  "mobility-movement-prep-hip-mobility-activation-seated-hip-rotation-block";
const B_STANCE_ID =
  "mobility-movement-prep-hip-mobility-activation-b-stance-internal-rotation";
const ADDUCTOR_ROCKBACK_ID =
  "mobility-movement-prep-hip-mobility-activation-adductor-rockback";
const AMBIGUOUS_IDS = [
  "mobility-movement-prep-hip-mobility-activation-1",
  "mobility-movement-prep-hip-mobility-activation-hip-internal-rotation",
  "mobility-movement-prep-hip-mobility-activation-supported-hip-internal-rotation"
];
const HISTORICAL_INTERNAL_ROTATION_ID = AMBIGUOUS_IDS[1];
const SUPPORTED_INTERNAL_ROTATION_ID = AMBIGUOUS_IDS[2];

function transpile(source) {
  return ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
}

function evaluateCommonJs(source, requireModule = () => {
  throw new Error("Unexpected runtime import");
}) {
  const moduleRecord = { exports: {} };
  new Function("exports", "module", "require", transpile(source))(
    moduleRecord.exports,
    moduleRecord,
    requireModule
  );
  return moduleRecord.exports;
}

function loadExerciseCatalog() {
  const source = readFileSync("lib/exercises.ts", "utf8")
    .replace(/^import .*exercise-catalog-validation.*;$/m, "const assertValidExerciseCatalog = () => {};");
  return evaluateCommonJs(source);
}

async function loadNavigation() {
  const taxonomy = await import("./exercise-library-taxonomy.ts");
  return evaluateCommonJs(
    readFileSync("lib/exercise-library-navigation.ts", "utf8"),
    (specifier) => {
      if (specifier === "@/lib/exercise-library-taxonomy") return taxonomy;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
}

test("approved hip mobility tasks remain independent catalog entries", () => {
  const catalog = loadExerciseCatalog();
  const ids = [HIP_CARS_ID, HIP_90_90_ID, SEATED_BLOCK_ID, B_STANCE_ID, ADDUCTOR_ROCKBACK_ID];
  const exercises = ids.map((id) => catalog.getExerciseById(id));

  assert.equal(exercises.every(Boolean), true);
  assert.equal(new Set(exercises.map((exercise) => exercise.id)).size, ids.length);
  assert.equal(exercises.every((exercise) => exercise.libraryTaxonomyKey === "mobility_active"), true);
  assert.equal(catalog.getExerciseById(HIP_CARS_ID).name, "Hip CARs");
  assert.equal(catalog.getExerciseById(HIP_90_90_ID).name, "Rotaciones de cadera en 90-90");
  assert.equal(
    catalog.getExerciseById(SEATED_BLOCK_ID).name,
    "Rotaciones de cadera en sedestación"
  );
});

test("supine abduction-adduction stays independent from the supine Hip CAR variant", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const historicalSupine = catalog.getExerciseById(AMBIGUOUS_IDS[0]);
  const hipCars = catalog.getExerciseById(HIP_CARS_ID);

  assert.equal(historicalSupine.name, "Abducción-aducción de cadera en decúbito supino");
  assert.deepEqual(historicalSupine.searchAliases, ["Movilidad de cadera en decúbito supino"]);
  assert.deepEqual(historicalSupine.equipment, ["Peso corporal", "Miniband"]);
  assert.match(historicalSupine.technicalDescription, /decúbito supino.*abducción y aducción activa/is);
  assert.doesNotMatch(historicalSupine.technicalDescription, /circunducción/i);
  assert.deepEqual(hipCars.equipment, ["Peso corporal", "Silla"]);
  assert.deepEqual(hipCars.searchAliases, ["Circunducción de cadera sentado en silla"]);
  assert.match(hipCars.technicalDescription, /circunducción activa.*posición sentada/is);
  const supineVariant = hipCars.variants.find((variant) => variant.id === "hip-cars-variant-supine");
  assert.ok(supineVariant);
  assert.match(supineVariant.description, /decúbito supino.*circunducción completa/is);
  assert.deepEqual(supineVariant.equipment, ["Peso corporal"]);
  assert.equal(catalog.searchExercises("Circunducción de cadera sentado en silla")[0]?.id, HIP_CARS_ID);
  assert.ok(navigation.scoreExerciseLibrarySearch(hipCars, "Hip CARs") >= 0);
});

test("90-90 exposes only its documented hand-support options", () => {
  const exercise = loadExerciseCatalog().getExerciseById(HIP_90_90_ID);

  assert.deepEqual(
    exercise.variants.map((variant) => variant.id),
    [
      "hip-rotation-90-90-variant-hands-supported",
      "hip-rotation-90-90-variant-no-hand-support"
    ]
  );
  assert.equal(exercise.variants.every((variant) => variant.type === "support"), true);
  assert.match(exercise.variants[0].description, /rotación interna y externa.*apoyo/is);
  assert.match(exercise.variants[1].description, /rotación interna y externa.*sin apoyo/is);
});

test("seated rotation uses one task with optional block and two technical directions", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const variantOptions = evaluateCommonJs(
    readFileSync("lib/exercise-variant-options.ts", "utf8")
  );
  const exercise = catalog.getExerciseById(SEATED_BLOCK_ID);

  assert.deepEqual(exercise.equipment, ["Peso corporal", "Bloque de yoga"]);
  assert.deepEqual(
    exercise.variants.map((variant) => variant.id),
    [
      "seated-hip-rotation-block-variant-internal",
      "seated-hip-rotation-block-variant-external"
    ]
  );
  assert.equal(exercise.variants.every((variant) => variant.type === "direction"), true);
  assert.equal(
    exercise.variants.every((variant) =>
      ["Peso corporal", "Bloque de yoga"].every((material) => variant.equipment.includes(material))
    ),
    true
  );
  assert.match(exercise.technicalDescription, /sentado.*sin material.*bloque de yoga.*opcional/is);
  for (const variant of exercise.variants) {
    assert.deepEqual(
      variantOptions.getExerciseVariantOptions(exercise, { selectedVariantId: variant.id }).equipmentOptions,
      ["Peso corporal", "Bloque de yoga"]
    );
  }
  for (const query of [
    "Rotación interna de cadera sentado con bloque",
    "Rotación externa de cadera sentado con bloque"
  ]) {
    assert.equal(catalog.searchExercises(query)[0]?.id, SEATED_BLOCK_ID, query);
    assert.ok(navigation.scoreExerciseLibrarySearch(exercise, query) >= 0, query);
  }
  assert.equal(catalog.searchExercises("Rotación interna de cadera")[0]?.id, SEATED_BLOCK_ID);
});

test("historical internal rotation ID remains compatible with the seated canonical task", () => {
  const catalog = loadExerciseCatalog();
  const historical = catalog.getExerciseById(HISTORICAL_INTERNAL_ROTATION_ID);
  const canonical = catalog.getExerciseById(SEATED_BLOCK_ID);

  assert.ok(historical);
  assert.equal(historical.name, "Rotación interna de cadera en sedestación");
  assert.deepEqual(historical.searchAliases, ["Rotación interna de cadera"]);
  assert.deepEqual(historical.equipment, ["Peso corporal"]);
  assert.match(historical.technicalDescription, /sentado.*pie hacia fuera.*rotación interna.*sin material/is);
  const canonicalInternal = canonical.variants.find((variant) => variant.name === "Rotación interna");
  assert.ok(canonicalInternal);
  assert.match(canonicalInternal.description, /pie hacia fuera.*rotación interna/is);
});

test("standing supported internal rotation remains distinct from B-stance", () => {
  const catalog = loadExerciseCatalog();
  const supported = catalog.getExerciseById(SUPPORTED_INTERNAL_ROTATION_ID);
  const bStance = catalog.getExerciseById(B_STANCE_ID);

  assert.equal(supported.name, "Rotación interna de cadera de pie con apoyo");
  assert.deepEqual(supported.searchAliases, ["Rotación interna apoyo de cadera"]);
  assert.deepEqual(supported.equipment, ["Peso corporal", "Soporte"]);
  assert.match(supported.technicalDescription, /de pie.*pies paralelos.*soporte estable/is);
  assert.match(supported.technicalDescription, /no adoptar una posición escalonada.*B-stance/is);
  assert.match(bStance.technicalDescription, /posición B-stance.*pierna adelantada.*pierna trasera/is);
  assert.notEqual(supported.id, bStance.id);
});

test("hip cleanup preserves completion-only execution and valid related references", () => {
  const catalog = loadExerciseCatalog();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  const ids = [HIP_CARS_ID, HIP_90_90_ID, SEATED_BLOCK_ID, B_STANCE_ID, ADDUCTOR_ROCKBACK_ID];

  for (const id of ids) {
    assert.equal(execution.getDefaultSessionExerciseExecutionMode(id), "completion_only", id);
    for (const related of [catalog.getExerciseRegression(id), catalog.getExerciseProgression(id)]) {
      if (!related) continue;
      assert.equal(catalog.getExerciseById(related.id)?.id, related.id);
    }
  }
});
