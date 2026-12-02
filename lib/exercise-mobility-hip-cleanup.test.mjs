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
    "Rotaciones de cadera en sedestación con bloque"
  );
});

test("Hip CARs keeps its seated evidence and historical search name", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const exercise = catalog.getExerciseById(HIP_CARS_ID);

  assert.deepEqual(exercise.equipment, ["Peso corporal", "Silla"]);
  assert.deepEqual(exercise.searchAliases, ["Circunducción de cadera sentado en silla"]);
  assert.match(exercise.technicalDescription, /circunducción activa.*posición sentada/is);
  assert.equal(exercise.variants, undefined);
  assert.equal(catalog.searchExercises("Circunducción de cadera sentado en silla")[0]?.id, HIP_CARS_ID);
  assert.ok(navigation.scoreExerciseLibrarySearch(exercise, "Hip CARs") >= 0);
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

test("seated block rotation uses one task with two technical directions", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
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
  assert.match(exercise.technicalDescription, /sentado.*bloque de yoga.*pelvis.*tronco/is);
  for (const query of [
    "Rotación interna de cadera sentado con bloque",
    "Rotación externa de cadera sentado con bloque"
  ]) {
    assert.equal(catalog.searchExercises(query)[0]?.id, SEATED_BLOCK_ID, query);
    assert.ok(navigation.scoreExerciseLibrarySearch(exercise, query) >= 0, query);
  }
});

test("ambiguous hip entries remain unchanged and separate", () => {
  const catalog = loadExerciseCatalog();
  const [supine, internal, supported] = AMBIGUOUS_IDS.map((id) => catalog.getExerciseById(id));

  assert.deepEqual(
    [supine.name, internal.name, supported.name],
    [
      "Movilidad de cadera en decúbito supino",
      "Rotación interna de cadera",
      "Rotación interna apoyo de cadera"
    ]
  );
  assert.deepEqual(supine.equipment, ["Peso corporal", "Miniband"]);
  assert.deepEqual(internal.equipment, ["Peso corporal"]);
  assert.deepEqual(supported.equipment, ["Peso corporal", "Soporte"]);
  assert.match(supine.technicalDescription, /abducción-aducción y circunducción/is);
  assert.match(internal.technicalDescription, /rotación interna.*pelvis estable/is);
  assert.match(supported.technicalDescription, /con apoyo.*alineación de rodilla y pie/is);
  assert.equal(new Set([...AMBIGUOUS_IDS, HIP_CARS_ID, HIP_90_90_ID, SEATED_BLOCK_ID]).size, 6);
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
