import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const EXERCISE_ID = "mobility-movement-prep-integrated-downward-dog";
const VARIANT_IDS = [
  "downward-dog-variant-classic",
  "downward-dog-variant-dynamic-exploration",
  "downward-dog-variant-contralateral-touch"
];

function evaluateCommonJs(source, requireModule = () => {
  throw new Error("Unexpected runtime import");
}) {
  const moduleRecord = { exports: {} };
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  new Function("exports", "module", "require", javascript)(moduleRecord.exports, moduleRecord, requireModule);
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

test("downward dog is one stable active-mobility entry with three technical variants", () => {
  const catalog = loadExerciseCatalog();
  const exercise = catalog.getExerciseById(EXERCISE_ID);

  assert.ok(exercise);
  assert.equal(exercise.name, "Perro boca abajo (Downward Dog)");
  assert.equal(exercise.exerciseType, "mobility");
  assert.equal(exercise.libraryTaxonomyKey, "mobility_active");
  assert.equal(exercise.block, "Integrated mobility");
  assert.deepEqual(exercise.allowedSessionSections, ["activation"]);
  assert.deepEqual(exercise.variants.map((variant) => variant.id), VARIANT_IDS);
  assert.equal(new Set(exercise.variants.map((variant) => variant.id)).size, 3);
  assert.equal(catalog.exerciseLibrary.filter((candidate) => candidate.id === EXERCISE_ID).length, 1);
  assert.equal(catalog.exerciseLibrary.length, 307);
});

test("the three variants preserve their distinct task and safety criteria", () => {
  const exercise = loadExerciseCatalog().getExerciseById(EXERCISE_ID);
  const [classic, dynamic, contralateral] = exercise.variants;

  assert.match(classic.description, /flexionar las rodillas.*elevar los talones/is);
  assert.match(classic.coachingNotes, /no exigir.*talones/is);
  assert.match(dynamic.description, /alternar.*flexión de rodillas.*elevación de talones/is);
  assert.match(dynamic.coachingNotes, /evitar rebotes/i);
  assert.equal(contralateral.difficulty, "advanced");
  assert.match(contralateral.description, /mano.*pie contrario/is);
  assert.match(contralateral.coachingNotes, /no usarla como progresión automática/i);
});

test("library search and historical execution defaults resolve the single base exercise", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  const aliases = ["Perro boca abajo", "Downward Dog", "Adho Mukha Svanasana"];

  for (const query of aliases) {
    assert.ok(catalog.searchExercises(query).some((exercise) => exercise.id === EXERCISE_ID), query);
    assert.ok(navigation.scoreExerciseLibrarySearch(catalog.getExerciseById(EXERCISE_ID), query) >= 0, query);
  }
  assert.equal(execution.getDefaultSessionExerciseExecutionMode(EXERCISE_ID), "completion_only");
});
