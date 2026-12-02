import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const CANONICAL_ID = "mobility-movement-prep-lower-body-1";
const DEEP_SQUAT_ID = "mobility-movement-prep-ankle-mobility-4";
const REMOVED_IDS = [
  "mobility-movement-prep-ankle-mobility-2",
  "mobility-movement-prep-ankle-mobility-3"
];
const HISTORICAL_NAMES = [
  "Dorsiflexión de tobillo asistida semiarrodillado",
  "Dorsiflexión resistida con superband",
  "Dorsiflexión de tobillo con abducción de cadera semiarrodillado"
];
const VARIANT_IDS = [
  "ankle-dorsiflexion-half-kneeling-variant-dumbbell",
  "ankle-dorsiflexion-half-kneeling-variant-superband",
  "ankle-dorsiflexion-half-kneeling-variant-hip-opening"
];

function transpile(source, module = ts.ModuleKind.CommonJS) {
  return ts.transpileModule(source, {
    compilerOptions: { module, target: ts.ScriptTarget.ES2022 }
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

test("semi-kneeling ankle dorsiflexion has one canonical entry with three compatible variants", () => {
  const catalog = loadExerciseCatalog();
  const canonical = catalog.getExerciseById(CANONICAL_ID);

  assert.ok(canonical);
  assert.equal(canonical.name, "Dorsiflexión de tobillo semiarrodillado");
  assert.equal(canonical.libraryTaxonomyKey, "mobility_active");
  assert.deepEqual(canonical.equipment, ["Peso corporal", "Mancuerna", "Superband"]);
  assert.deepEqual(canonical.searchAliases, HISTORICAL_NAMES);
  assert.deepEqual(canonical.variants.map((variant) => variant.id), VARIANT_IDS);
  assert.deepEqual(
    canonical.variants.map((variant) => variant.equipment),
    [["Mancuerna"], ["Superband"], ["Peso corporal"]]
  );
  assert.deepEqual(REMOVED_IDS.map((id) => catalog.getExerciseById(id)), [null, null]);
});

test("historical names resolve to the canonical exercise in both search paths", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();

  for (const historicalName of HISTORICAL_NAMES) {
    assert.equal(catalog.searchExercises(historicalName)[0]?.id, CANONICAL_ID, historicalName);
    assert.ok(
      navigation.scoreExerciseLibrarySearch(catalog.getExerciseById(CANONICAL_ID), historicalName) >= 0,
      historicalName
    );
  }
});

test("variant selections do not invent incompatible material combinations", () => {
  const catalog = loadExerciseCatalog();
  const variantOptions = evaluateCommonJs(
    readFileSync("lib/exercise-variant-options.ts", "utf8"),
    (specifier) => {
      if (specifier === "@/lib/exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  const canonical = catalog.getExerciseById(CANONICAL_ID);

  for (const [variantId, equipment] of [
    [VARIANT_IDS[0], "Mancuerna"],
    [VARIANT_IDS[1], "Superband"],
    [VARIANT_IDS[2], "Peso corporal"]
  ]) {
    assert.deepEqual(
      variantOptions.getExerciseVariantOptions(canonical, { selectedVariantId: variantId }).equipmentOptions,
      [equipment]
    );
  }
});

test("deep-squat dorsiflexion stays independent and mobility execution remains unchanged", () => {
  const catalog = loadExerciseCatalog();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  const deepSquat = catalog.getExerciseById(DEEP_SQUAT_ID);

  assert.ok(deepSquat);
  assert.equal(deepSquat.name, "Dorsiflexión alterna en sentadilla profunda");
  assert.equal(deepSquat.variants, undefined);
  assert.equal(execution.getDefaultSessionExerciseExecutionMode(CANONICAL_ID), "completion_only");
  assert.equal(execution.getDefaultSessionExerciseExecutionMode(DEEP_SQUAT_ID), "completion_only");
  assert.equal(catalog.getExerciseRegression(CANONICAL_ID), null);
  assert.equal(catalog.getExerciseProgression(DEEP_SQUAT_ID), null);
  for (const related of [
    catalog.getExerciseProgression(CANONICAL_ID),
    catalog.getExerciseRegression(DEEP_SQUAT_ID)
  ]) {
    assert.ok(related);
    assert.equal(REMOVED_IDS.includes(related.id), false);
    assert.equal(catalog.getExerciseById(related.id)?.id, related.id);
  }
});
