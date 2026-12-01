import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const EXPECTED_EXERCISE_COUNT = 267;
const EXPECTED_VARIANT_COUNT = 270;
const EXPECTED_IDENTITY_SHA256 = "d05c0383fbfde9ff75ba13dbb74d80da5cf083695e41192c83e7b94e33271ce5";
const PRE_TAXONOMY_CATALOG_SHA256 = "dce858efb6cd82582ce30fee89cac971b2cea9960a75702aa8dfd03b9572cdf7";
const EXPECTED_CATALOG_SHA256 = "58c4494ef2acf738209535649742665bbd5b05dde5d4a893e8dce25001cd8209";

const source = readFileSync("lib/exercises.ts", "utf8");

async function loadExerciseCatalog() {
  const runtimeSource = source.replace(
    /^import .*exercise-catalog-validation.*;$/m,
    "const assertValidExerciseCatalog = () => {};"
  );
  const javascript = ts.transpileModule(runtimeSource, {
    compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 }
  }).outputText;
  return import(`data:text/javascript;base64,${Buffer.from(javascript).toString("base64")}`);
}

function getExerciseSeedObjects() {
  const sourceFile = ts.createSourceFile(
    "lib/exercises.ts",
    source,
    ts.ScriptTarget.Latest,
    true,
    ts.ScriptKind.TS
  );
  let groups;

  function visit(node) {
    if (
      ts.isVariableDeclaration(node) &&
      node.name.getText(sourceFile) === "exerciseGroups" &&
      node.initializer &&
      ts.isArrayLiteralExpression(node.initializer)
    ) {
      groups = node.initializer;
    }
    ts.forEachChild(node, visit);
  }

  visit(sourceFile);
  assert.ok(groups, "exerciseGroups must remain a literal array so its ID contract can be audited");

  return groups.elements.flatMap((group) => {
    assert.ok(ts.isObjectLiteralExpression(group), "Every exercise group must be an object literal");
    const exercisesProperty = group.properties.find(
      (property) =>
        ts.isPropertyAssignment(property) && property.name.getText(sourceFile) === "exercises"
    );
    assert.ok(
      exercisesProperty && ts.isPropertyAssignment(exercisesProperty),
      "Every exercise group must declare exercises"
    );
    assert.ok(
      ts.isArrayLiteralExpression(exercisesProperty.initializer),
      "Every exercise list must remain statically auditable"
    );

    return exercisesProperty.initializer.elements.map((element) => {
      const object = ts.isObjectLiteralExpression(element)
        ? element
        : ts.isCallExpression(element) &&
            element.arguments.length > 0 &&
            ts.isObjectLiteralExpression(element.arguments[0])
          ? element.arguments[0]
          : null;
      assert.ok(object, "Every exercise seed must be an object literal or a typed object wrapper");
      return object;
    });
  });
}

function sha256(value) {
  return createHash("sha256").update(JSON.stringify(value)).digest("hex");
}

function canonicalize(value, omittedKeys = new Set(["rank"])) {
  if (Array.isArray(value)) return value.map((item) => canonicalize(item, omittedKeys));
  if (!value || typeof value !== "object") return value;

  return Object.fromEntries(
    Object.keys(value)
      .sort()
      .filter((key) => !omittedKeys.has(key))
      .map((key) => [key, canonicalize(value[key], omittedKeys)])
  );
}

test("every exercise seed has an explicit stable ID", () => {
  const seeds = getExerciseSeedObjects();
  assert.equal(seeds.length, EXPECTED_EXERCISE_COUNT);

  for (const seed of seeds) {
    const idProperty = seed.properties.find(
      (property) => ts.isPropertyAssignment(property) && property.name.getText() === "id"
    );
    assert.ok(idProperty, `Missing explicit ID in: ${seed.getText().slice(0, 100)}`);
    assert.ok(
      ts.isStringLiteral(idProperty.initializer) && idProperty.initializer.text.length > 0,
      "Exercise IDs must be non-empty string literals"
    );
  }

  assert.doesNotMatch(source, /id:\s*exercise\.id\s*\?\?/);
  assert.doesNotMatch(source, /\$\{group\.slug\}-\$\{index \+ 1\}/);
});

test("effective exercise and variant IDs remain unique", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const exerciseIds = exerciseLibrary.map((exercise) => exercise.id);
  const variantIds = exerciseLibrary.flatMap((exercise) =>
    (exercise.variants ?? []).map((variant) => variant.id)
  );

  assert.equal(exerciseIds.length, EXPECTED_EXERCISE_COUNT);
  assert.equal(new Set(exerciseIds).size, exerciseIds.length);
  assert.equal(variantIds.length, EXPECTED_VARIANT_COUNT);
  assert.equal(new Set(variantIds).size, variantIds.length);
});

test("stable IDs and pre-taxonomy catalog semantics remain unchanged", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const identity = exerciseLibrary
    .map((exercise) => [exercise.id, exercise.name])
    .sort(([leftId], [rightId]) => leftId.localeCompare(rightId));
  const orderIndependentCatalog = [...exerciseLibrary].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(sha256(identity), EXPECTED_IDENTITY_SHA256);
  assert.equal(
    sha256(canonicalize(orderIndependentCatalog, new Set(["libraryTaxonomyKey", "rank"]))),
    PRE_TAXONOMY_CATALOG_SHA256
  );
  assert.equal(sha256(canonicalize(orderIndependentCatalog)), EXPECTED_CATALOG_SHA256);
});
