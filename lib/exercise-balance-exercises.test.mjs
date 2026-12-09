import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";
import {
  balanceConfigurationRequiresSupervision,
  getDefaultBalanceExerciseConfiguration,
  normalizeBalanceExerciseConfiguration,
  sanitizeBalanceExerciseConfiguration
} from "./exercise-balance-configuration.ts";

const BALANCE_IDS = [
  "balance-coordination-static-balance",
  "balance-coordination-weight-transfer",
  "balance-coordination-dynamic-gait",
  "balance-coordination-adjustment-steps"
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
  new Function("exports", "module", "require", transpile(source))(moduleRecord.exports, moduleRecord, requireModule);
  return moduleRecord.exports;
}

function loadExerciseCatalog() {
  const source = readFileSync("lib/exercises.ts", "utf8")
    .replace(/^import .*exercise-catalog-validation.*;$/m, "const assertValidExerciseCatalog = () => {};");
  return evaluateCommonJs(source);
}

async function loadNavigation() {
  const taxonomy = await import("./exercise-library-taxonomy.ts");
  return evaluateCommonJs(readFileSync("lib/exercise-library-navigation.ts", "utf8"), (specifier) => {
    if (specifier === "@/lib/exercise-library-taxonomy") return taxonomy;
    throw new Error(`Unexpected runtime import: ${specifier}`);
  });
}

test("the four approved balance and gait exercises use stable unique IDs", () => {
  const catalog = loadExerciseCatalog();
  const exercises = BALANCE_IDS.map((id) => catalog.getExerciseById(id));

  assert.equal(catalog.exerciseLibrary.length, 304);
  assert.equal(exercises.every(Boolean), true);
  assert.equal(new Set(exercises.map((exercise) => exercise.id)).size, 4);
  assert.deepEqual(exercises.map((exercise) => exercise.balanceCategory), ["static_balance", "weight_transfer", "dynamic_gait", "adjustment_steps"]);
  assert.equal(exercises.every((exercise) => (exercise.variants ?? []).length === 0), true);
});

test("static balance has a safe default and explicit high-risk restrictions", () => {
  const catalog = loadExerciseCatalog();
  const exercise = catalog.getExerciseById(BALANCE_IDS[0]);
  const options = exercise.balanceConfigurationOptions;

  assert.deepEqual(getDefaultBalanceExerciseConfiguration(options), {
    additionalTask: "maintain_position",
    surface: "firm_floor"
  });
  assert.equal(sanitizeBalanceExerciseConfiguration(options, {
    position: "single_leg",
    surface: "bosu_platform_up"
  }), undefined);
  assert.equal(sanitizeBalanceExerciseConfiguration(options, {
    additionalTask: "ball_reception",
    surface: "tronco_5p"
  }), undefined);
  assert.equal(balanceConfigurationRequiresSupervision(options, { surface: "bosu_dome_up" }), true);
  assert.equal(balanceConfigurationRequiresSupervision(options, { surface: "firm_floor" }), false);
});

test("weight transfers distinguish stance and direction without surface combinations", () => {
  const catalog = loadExerciseCatalog();
  const exercise = catalog.getExerciseById(BALANCE_IDS[1]);
  const options = exercise.balanceConfigurationOptions;

  assert.deepEqual(options.positions, ["standing", "seated"]);
  assert.deepEqual(options.directions, ["lateral", "anteroposterior", "diagonal"]);
  assert.deepEqual(options.additionalTasks, ["reaches"]);
  assert.equal(options.surfaces, undefined);
  assert.equal(options.dualTasks, undefined);
  assert.match(exercise.technicalDescription, /sin interpretar la tarea como equivalente al equilibrio en bipedestación/i);
});

test("configuration survives JSON storage and legacy sessions remain optional", () => {
  const catalog = loadExerciseCatalog();
  const options = catalog.getExerciseById(BALANCE_IDS[1]).balanceConfigurationOptions;
  const configuration = { position: "seated", direction: "diagonal", additionalTask: "reaches", durationSeconds: 40 };
  const stored = JSON.parse(JSON.stringify(configuration));

  assert.deepEqual(sanitizeBalanceExerciseConfiguration(options, stored), configuration);
  assert.deepEqual(normalizeBalanceExerciseConfiguration(stored), configuration);
  assert.equal(normalizeBalanceExerciseConfiguration(undefined), undefined);
});

test("dynamic gait supports compatible patterns, tasks and distance without becoming sport agility", () => {
  const catalog = loadExerciseCatalog();
  const exercise = catalog.getExerciseById(BALANCE_IDS[2]);
  const options = exercise.balanceConfigurationOptions;

  assert.deepEqual(options.movementPatterns, ["forward_walk", "lateral_walk", "backward_walk", "in_place_walk", "tandem_walk"]);
  assert.deepEqual(getDefaultBalanceExerciseConfiguration(options), {
    movementPattern: "forward_walk",
    position: "standing",
    surface: "firm_floor"
  });
  assert.equal(options.supportsDistance, true);
  assert.equal(sanitizeBalanceExerciseConfiguration(options, {
    movementPattern: "backward_walk",
    additionalTask: "low_obstacles"
  }), undefined);
  assert.equal(balanceConfigurationRequiresSupervision(options, { movementOptions: ["turn_180"] }), true);
  assert.match(exercise.technicalDescription, /no son sprints, saltos ni cambios de dirección deportivos/i);
});

test("adjustment steps remain voluntary and distinct from real perturbations", () => {
  const catalog = loadExerciseCatalog();
  const exercise = catalog.getExerciseById(BALANCE_IDS[3]);
  const options = exercise.balanceConfigurationOptions;
  const configuration = { direction: "multidirectional", distanceMeters: 8, durationSeconds: 30, position: "standing", surface: "firm_floor" };

  assert.deepEqual(options.directions, ["forward", "lateral", "posterior", "multidirectional"]);
  assert.deepEqual(sanitizeBalanceExerciseConfiguration(options, JSON.parse(JSON.stringify(configuration))), configuration);
  assert.equal(balanceConfigurationRequiresSupervision(options, configuration), true);
  assert.match(exercise.technicalDescription, /no incluye empujes inesperados, pérdida inducida de equilibrio ni perturbaciones reactivas reales/i);
});

test("library navigation exposes a dedicated balance and coordination family", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();

  for (const id of BALANCE_IDS) {
    const exercise = catalog.getExerciseById(id);
    assert.equal(navigation.resolveExerciseLibraryFamily(exercise), "balance_coordination");
    assert.equal(navigation.resolveExerciseLibraryGroup(exercise), exercise.balanceCategory);
  }
  assert.ok(navigation.scoreExerciseLibrarySearch(catalog.getExerciseById(BALANCE_IDS[2]), "marcha dinámica") > 0);
  assert.ok(navigation.scoreExerciseLibrarySearch(catalog.getExerciseById(BALANCE_IDS[3]), "pasos ajuste") > 0);
  assert.equal(navigation.exerciseLibraryFamilyLabels.balance_coordination, "Equilibrio y coordinación");
});

test("the four historical gait IDs remain intact", () => {
  const catalog = loadExerciseCatalog();
  const gaitIds = [1, 2, 3, 4].map((index) => `gait-carry-gait-reeducation-${index}`);
  assert.deepEqual(gaitIds.map((id) => catalog.getExerciseById(id)?.id), gaitIds);
});
