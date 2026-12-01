import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import {
  exerciseLibraryTaxonomies,
  exerciseMatchesLibraryTaxonomy,
  getExerciseLibrarySections,
  getExerciseLibrarySubfamilies,
  getExerciseLibraryTaxonomyPath
} from "./exercise-library-taxonomy.ts";

async function loadExerciseCatalog() {
  const source = readFileSync("lib/exercises.ts", "utf8")
    .replace(/^import .*exercise-catalog-validation.*;$/m, "const assertValidExerciseCatalog = () => {};");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
}

async function loadLibraryNavigation() {
  const taxonomy = await import("./exercise-library-taxonomy.ts");
  const source = readFileSync("lib/exercise-library-navigation.ts", "utf8");
  const javascript = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  const moduleRecord = { exports: {} };

  new Function("exports", "module", "require", javascript)(
    moduleRecord.exports,
    moduleRecord,
    (specifier) => {
      if (specifier === "@/lib/exercise-library-taxonomy") return taxonomy;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  return moduleRecord.exports;
}

test("mobility taxonomy preserves the approved hierarchy and order", () => {
  assert.deepEqual(
    getExerciseLibrarySubfamilies("mobility").map(({ key, label }) => [key, label]),
    [
      ["mobility_active", "Movilidad activa"],
      ["passive_stretching", "Estiramientos pasivos"],
      ["foam_roller", "Foam Roller"],
      ["neurodynamics", "Neurodinamia"]
    ]
  );
  assert.deepEqual(
    getExerciseLibrarySections("mobility", "foam_roller").map(({ key, label }) => [key, label]),
    [
      ["foam_roller_myofascial_release", "Liberación miofascial / Automasaje"],
      ["foam_roller_mobility", "Movilidad"]
    ]
  );
});

test("taxonomy keys are unique and every section has one parent", () => {
  const taxonomy = exerciseLibraryTaxonomies.mobility;
  const keys = [
    taxonomy.key,
    ...taxonomy.children.flatMap((subfamily) => [
      subfamily.key,
      ...(subfamily.children?.map((section) => section.key) ?? [])
    ])
  ];

  assert.equal(new Set(keys).size, keys.length);
  assert.deepEqual(
    getExerciseLibraryTaxonomyPath("mobility", "foam_roller_mobility")?.map((node) => node.key),
    ["mobility", "foam_roller", "foam_roller_mobility"]
  );
});

test("all existing mobility exercises remain single catalog entries and stay accessible", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const mobilityExercises = exerciseLibrary.filter(
    (exercise) => exercise.pattern === "Mobility / Movement Prep"
  );

  assert.equal(exerciseLibrary.length, 267);
  assert.equal(new Set(exerciseLibrary.map((exercise) => exercise.id)).size, 267);
  assert.equal(mobilityExercises.length, 35);
  assert.equal(
    mobilityExercises.every((exercise) => exercise.libraryTaxonomyKey === "mobility_active"),
    true
  );
  assert.equal(
    mobilityExercises.every((exercise) =>
      exerciseMatchesLibraryTaxonomy(exercise, "mobility", "mobility_active")
    ),
    true
  );
  assert.equal(
    exerciseLibrary
      .filter((exercise) => exercise.pattern !== "Mobility / Movement Prep")
      .every((exercise) => exercise.libraryTaxonomyKey === undefined),
    true
  );
});

test("legacy family, block and search behavior remains compatible", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const navigation = await loadLibraryNavigation();
  const mobilityExercises = exerciseLibrary.filter(
    (exercise) => exercise.pattern === "Mobility / Movement Prep"
  );
  const previousBlockQueries = new Set(mobilityExercises.map((exercise) => exercise.block));

  assert.equal(
    mobilityExercises.every((exercise) => navigation.resolveExerciseLibraryFamily(exercise) === "mobility"),
    true
  );
  assert.equal(
    mobilityExercises.every((exercise) => navigation.resolveExerciseLibraryGroup(exercise) === "mobility_active"),
    true
  );
  for (const block of previousBlockQueries) {
    assert.equal(
      mobilityExercises.some((exercise) => navigation.scoreExerciseLibrarySearch(exercise, block) >= 0),
      true,
      block
    );
  }

  const variantIds = exerciseLibrary.flatMap((exercise) =>
    (exercise.variants ?? []).map((variant) => variant.id)
  );
  assert.equal(variantIds.length, 270);
  assert.equal(new Set(variantIds).size, 270);
});
