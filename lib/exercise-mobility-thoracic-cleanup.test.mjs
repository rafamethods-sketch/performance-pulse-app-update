import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const CANONICAL_ID = "mobility-movement-prep-neck-spine-3";
const REMOVED_IDS = [
  "mobility-movement-prep-neck-spine-4",
  "mobility-movement-prep-thoracic-trunk-mobility-3",
  "mobility-movement-prep-neck-spine-5"
];
const HISTORICAL_NAMES = [
  "Rotación torácica sentado con brazos en pecho",
  "Rotación torácica tumbado lateral (Open book)",
  "Rotación torácica semiarrodillado en pared",
  "Rotación torácica en cuadrupedia"
];
const VARIANT_IDS = [
  "thoracic-rotation-variant-open-book",
  "thoracic-rotation-variant-quadruped",
  "thoracic-rotation-variant-half-kneeling"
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

test("thoracic rotation has one canonical entry with four available positions", () => {
  const catalog = loadExerciseCatalog();
  const canonical = catalog.getExerciseById(CANONICAL_ID);

  assert.ok(canonical);
  assert.equal(canonical.name, "Rotación torácica");
  assert.equal(canonical.libraryTaxonomyKey, "mobility_active");
  assert.deepEqual(canonical.equipment, ["Peso corporal", "Silla", "Pared"]);
  assert.deepEqual(canonical.searchAliases, HISTORICAL_NAMES);
  assert.deepEqual(canonical.variants.map((variant) => variant.id), VARIANT_IDS);
  assert.equal(new Set(canonical.variants.map((variant) => variant.id)).size, 3);
  assert.deepEqual(REMOVED_IDS.map((id) => catalog.getExerciseById(id)), [null, null, null]);
});

test("each transferred position preserves its specific technical constraints", () => {
  const canonical = loadExerciseCatalog().getExerciseById(CANONICAL_ID);
  const [openBook, quadruped, halfKneeling] = canonical.variants;

  assert.match(canonical.technicalDescription, /Sentado.*pelvis fija.*brazos sobre el pecho/is);
  assert.match(openBook.description, /decúbito lateral.*rodillas flexionadas.*abrir el brazo/is);
  assert.match(openBook.coachingNotes, /rodillas.*pelvis.*zona lumbar/is);
  assert.match(quadruped.description, /manos y rodillas.*codo o la mano.*pelvis.*lumbar/is);
  assert.match(halfKneeling.description, /semiarrodillada.*pared.*sin pared/is);
  assert.match(halfKneeling.coachingNotes, /pelvis.*equilibrio.*tronco/is);
});

test("all four historical names resolve to the canonical exercise", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const canonical = catalog.getExerciseById(CANONICAL_ID);

  for (const historicalName of HISTORICAL_NAMES) {
    assert.equal(catalog.searchExercises(historicalName)[0]?.id, CANONICAL_ID, historicalName);
    assert.ok(navigation.scoreExerciseLibrarySearch(canonical, historicalName) >= 0, historicalName);
  }
  assert.ok(navigation.scoreExerciseLibrarySearch(canonical, "Open Book") >= 0);
  assert.equal(
    navigation.exerciseMatchesExerciseLibraryGroup(canonical, "mobility", "mobility_active"),
    true
  );
});

test("mobility execution remains completion-only and progression helpers return no removed IDs", () => {
  const catalog = loadExerciseCatalog();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );

  assert.equal(execution.getDefaultSessionExerciseExecutionMode(CANONICAL_ID), "completion_only");
  for (const related of [
    catalog.getExerciseRegression(CANONICAL_ID),
    catalog.getExerciseProgression(CANONICAL_ID)
  ]) {
    if (!related) continue;
    assert.equal(REMOVED_IDS.includes(related.id), false);
    assert.equal(catalog.getExerciseById(related.id)?.id, related.id);
  }
});
