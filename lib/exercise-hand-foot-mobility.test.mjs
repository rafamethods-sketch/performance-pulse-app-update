import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const MOBILITY_IDS = [
  "mobility-movement-prep-wrist-hand-wrist-cars",
  "mobility-movement-prep-wrist-hand-forearm-pronation-supination",
  "mobility-movement-prep-wrist-hand-finger-tendon-glides",
  "mobility-movement-prep-wrist-hand-thumb-active-mobility",
  "mobility-movement-prep-wrist-hand-finger-abduction-adduction",
  "mobility-movement-prep-ankle-active-unloaded"
];
const HAND_CONTROL_IDS = [
  "upper-body-accessories-hand-control-finger-extension-band",
  "upper-body-accessories-hand-control-finger-pinch",
  "upper-body-accessories-hand-control-global-grip"
];
const FOOT_CONTROL_IDS = [
  "lower-body-accessories-foot-control-toe-yoga",
  "lower-body-accessories-foot-control-short-foot"
];
const ALL_IDS = [...MOBILITY_IDS, ...HAND_CONTROL_IDS, ...FOOT_CONTROL_IDS];
const VARIANT_IDS = [
  "finger-extension-band-variant-seated-supported",
  "finger-pinch-variant-tip-to-tip",
  "finger-pinch-variant-tripod",
  "finger-pinch-variant-lateral",
  "global-grip-variant-soft-ball",
  "global-grip-variant-therapy-putty",
  "toe-yoga-variant-seated",
  "toe-yoga-variant-standing",
  "short-foot-variant-seated",
  "short-foot-variant-standing",
  "wrist-cars-variant-seated-supported",
  "forearm-pronation-supination-variant-seated-supported",
  "finger-tendon-glides-variant-seated-supported",
  "thumb-active-mobility-variant-opposition",
  "thumb-active-mobility-variant-abduction",
  "finger-abduction-adduction-variant-seated-supported",
  "ankle-active-unloaded-variant-circles",
  "ankle-active-unloaded-variant-alphabet"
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

test("the eleven approved tasks have stable unique IDs and eighteen unique variants", () => {
  const catalog = loadExerciseCatalog();
  const exercises = ALL_IDS.map((id) => catalog.getExerciseById(id));
  const variants = exercises.flatMap((exercise) => exercise?.variants ?? []);

  assert.equal(exercises.every(Boolean), true);
  assert.equal(new Set(exercises.map((exercise) => exercise.id)).size, 11);
  assert.deepEqual(variants.map((variant) => variant.id).sort(), [...VARIANT_IDS].sort());
  assert.equal(new Set(variants.map((variant) => variant.id)).size, 18);
  assert.equal(catalog.exerciseLibrary.length, 306);
});

test("mobility, motor control and resisted hand work remain semantically separate", () => {
  const catalog = loadExerciseCatalog();

  for (const id of MOBILITY_IDS) {
    const exercise = catalog.getExerciseById(id);
    assert.equal(exercise.exerciseType, "mobility", id);
    assert.equal(exercise.libraryTaxonomyKey, "mobility_active", id);
    assert.deepEqual(exercise.allowedSessionSections, ["activation"], id);
  }
  for (const id of [...HAND_CONTROL_IDS, ...FOOT_CONTROL_IDS]) {
    assert.equal(catalog.getExerciseById(id).exerciseType, "control", id);
  }
  assert.match(
    catalog.getExerciseById("mobility-movement-prep-wrist-hand-finger-tendon-glides").technicalDescription,
    /no un deslizamiento neural/i
  );
});

test("materials configure resistance without merging pinch and global grip", () => {
  const catalog = loadExerciseCatalog();
  const extension = catalog.getExerciseById(HAND_CONTROL_IDS[0]);
  const pinch = catalog.getExerciseById(HAND_CONTROL_IDS[1]);
  const grip = catalog.getExerciseById(HAND_CONTROL_IDS[2]);

  assert.deepEqual(extension.equipment, ["Goma de dedos"]);
  assert.deepEqual(pinch.equipment, ["Pelota blanda", "Masilla terapéutica"]);
  assert.deepEqual(grip.equipment, ["Pelota blanda", "Masilla terapéutica"]);
  assert.deepEqual(pinch.variants.map((variant) => variant.name), ["Pinza punta a punta", "Pinza trípode", "Pinza lateral"]);
  assert.deepEqual(grip.variants.map((variant) => variant.type), ["material", "material"]);
  assert.notEqual(pinch.id, grip.id);
});

test("seated options are explicit and unloaded ankle mobility stays independent", () => {
  const catalog = loadExerciseCatalog();
  const ankle = catalog.getExerciseById("mobility-movement-prep-ankle-active-unloaded");
  const loadedAnkleIds = [
    "mobility-movement-prep-lower-body-1",
    "mobility-movement-prep-ankle-mobility-4"
  ];

  assert.deepEqual(ankle.variants.map((variant) => variant.id), [
    "ankle-active-unloaded-variant-circles",
    "ankle-active-unloaded-variant-alphabet"
  ]);
  assert.match(ankle.technicalDescription, /sentado.*pie separado del suelo/is);
  assert.equal(loadedAnkleIds.every((id) => catalog.getExerciseById(id)), true);
  assert.equal(new Set([ankle.id, ...loadedAnkleIds]).size, 3);
  for (const id of [
    "mobility-movement-prep-wrist-hand-wrist-cars",
    "mobility-movement-prep-wrist-hand-forearm-pronation-supination",
    "mobility-movement-prep-wrist-hand-finger-tendon-glides",
    "mobility-movement-prep-wrist-hand-finger-abduction-adduction",
    ...FOOT_CONTROL_IDS
  ]) {
    assert.equal(
      catalog.getExerciseById(id).variants.some((variant) => variant.name.toLocaleLowerCase("es").includes("sentado")),
      true,
      id
    );
  }
});

test("library search, planning sections and execution modes resolve the new entries", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );

  for (const id of ALL_IDS) {
    const exercise = catalog.getExerciseById(id);
    assert.ok(catalog.searchExercises(exercise.name).some((candidate) => candidate.id === id), id);
    assert.ok(navigation.scoreExerciseLibrarySearch(exercise, exercise.name) >= 0, id);
    assert.equal(
      execution.getDefaultSessionExerciseExecutionMode(id),
      MOBILITY_IDS.includes(id) ? "completion_only" : "set_tracking",
      id
    );
  }
  assert.equal(catalog.searchExercises("Toe Yoga", { section: "activation" })[0]?.id, FOOT_CONTROL_IDS[0]);
  assert.equal(catalog.searchExercises("Short Foot", { section: "activation" })[0]?.id, FOOT_CONTROL_IDS[1]);
});
