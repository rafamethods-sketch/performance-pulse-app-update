import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const HISTORICAL_EXERCISE_COUNT = 267;
const HISTORICAL_VARIANT_COUNT = 270;
const HISTORICAL_IDENTITY_SHA256 = "d05c0383fbfde9ff75ba13dbb74d80da5cf083695e41192c83e7b94e33271ce5";
const PRE_TAXONOMY_CATALOG_SHA256 = "dce858efb6cd82582ce30fee89cac971b2cea9960a75702aa8dfd03b9572cdf7";
const FOAM_ROLLER_CATALOG_SHA256 = "f2320bc20946802fd37726b254237cba991cfa3fc73d26913bb396a7549b04e8";
const PASSIVE_STRETCHING_CATALOG_SHA256 = "98b7f6b55b922cc70611d14b0ca5e6f9fa72717e564383add098deb53b7e9b3c";
const EXPECTED_CATALOG_SHA256 = "d33db438bdf427708f45eac749ee647cab413f0fc78a6fe5b523068fa499c640";

const FOAM_ROLLER_EXERCISE_IDS = [
  "mobility-foam-roller-myofascial-quadriceps",
  "mobility-foam-roller-myofascial-hamstrings",
  "mobility-foam-roller-myofascial-calves-soleus",
  "mobility-foam-roller-myofascial-glutes",
  "mobility-foam-roller-myofascial-adductors",
  "mobility-foam-roller-myofascial-latissimus-dorsi",
  "mobility-foam-roller-myofascial-upper-back",
  "mobility-foam-roller-myofascial-lateral-hip",
  "mobility-foam-roller-pectoral-opening-longitudinal",
  "mobility-foam-roller-thoracic-extension-transverse",
  "mobility-foam-roller-shoulder-angels-longitudinal"
];
const FOAM_ROLLER_VARIANT_IDS = [
  "foam-roller-quadriceps-variant-single-side",
  "foam-roller-hamstrings-variant-single-side",
  "foam-roller-calves-variant-cross-leg",
  "foam-roller-glutes-variant-figure-four",
  "foam-roller-adductors-variant-bent-knee",
  "foam-roller-lateral-hip-variant-trunk-angle",
  "foam-roller-latissimus-variant-arm-position",
  "foam-roller-upper-back-variant-arm-position",
  "foam-roller-pectoral-opening-variant-t",
  "foam-roller-pectoral-opening-variant-w",
  "foam-roller-pectoral-opening-variant-cactus",
  "foam-roller-pectoral-opening-variant-static",
  "foam-roller-shoulder-angels-variant-partial-range",
  "foam-roller-thoracic-extension-variant-arms-crossed",
  "wall-slide-variant-foam-roller"
];
const PASSIVE_STRETCH_EXERCISE_IDS = [
  "mobility-passive-stretch-hip-flexors",
  "mobility-passive-stretch-hamstrings",
  "mobility-passive-stretch-adductors",
  "mobility-passive-stretch-calves-soleus",
  "mobility-passive-stretch-glutes",
  "mobility-passive-stretch-pectoral",
  "mobility-passive-stretch-quadriceps",
  "mobility-passive-stretch-triceps",
  "mobility-passive-stretch-posterior-shoulder"
];
const PASSIVE_STRETCH_VARIANT_IDS = [
  "passive-stretch-hip-flexors-variant-couch",
  "passive-stretch-hamstrings-variant-seated",
  "passive-stretch-hamstrings-variant-standing",
  "passive-stretch-hamstrings-variant-elevated",
  "passive-stretch-adductors-variant-frog",
  "passive-stretch-adductors-variant-standing-lateral",
  "passive-stretch-calves-soleus-variant-bent-knee",
  "passive-stretch-calves-soleus-variant-step",
  "passive-stretch-glutes-variant-seated",
  "passive-stretch-pectoral-variant-low-arm",
  "passive-stretch-pectoral-variant-high-arm",
  "passive-stretch-quadriceps-variant-wall-support",
  "passive-stretch-quadriceps-variant-chair-support",
  "passive-stretch-triceps-variant-seated",
  "passive-stretch-posterior-shoulder-variant-seated"
];
const NEURODYNAMIC_EXERCISE_IDS = [
  "mobility-neurodynamic-sciatic-nerve-slider",
  "mobility-neurodynamic-median-nerve-slider",
  "mobility-neurodynamic-ulnar-nerve-slider",
  "mobility-neurodynamic-radial-nerve-slider"
];
const NEURODYNAMIC_VARIANT_IDS = [
  "neurodynamic-sciatic-slider-variant-supine",
  "neurodynamic-median-slider-variant-supported",
  "neurodynamic-ulnar-slider-variant-seated",
  "neurodynamic-radial-slider-variant-seated"
];
const ADDED_EXERCISE_IDS = [
  ...FOAM_ROLLER_EXERCISE_IDS,
  ...PASSIVE_STRETCH_EXERCISE_IDS,
  ...NEURODYNAMIC_EXERCISE_IDS
];
const ADDED_VARIANT_IDS = [
  ...FOAM_ROLLER_VARIANT_IDS,
  ...PASSIVE_STRETCH_VARIANT_IDS,
  ...NEURODYNAMIC_VARIANT_IDS
];
const EXPECTED_EXERCISE_COUNT = HISTORICAL_EXERCISE_COUNT + ADDED_EXERCISE_IDS.length;
const EXPECTED_VARIANT_COUNT = HISTORICAL_VARIANT_COUNT + ADDED_VARIANT_IDS.length;
const WALL_SLIDE_ID = "mobility-movement-prep-upper-body-3";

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
  assert.deepEqual(
    ADDED_EXERCISE_IDS.filter((id) => !exerciseIds.includes(id)),
    []
  );
  assert.deepEqual(
    ADDED_VARIANT_IDS.filter((id) => !variantIds.includes(id)),
    []
  );
});

test("the historical catalog remains unchanged apart from the authorized Wall Slide extension", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const addedExerciseIds = new Set(ADDED_EXERCISE_IDS);
  const historicalCatalog = exerciseLibrary
    .filter((exercise) => !addedExerciseIds.has(exercise.id))
    .map((exercise) => {
      if (exercise.id !== WALL_SLIDE_ID) return exercise;
      const historicalWallSlide = Object.fromEntries(
        Object.entries(exercise).filter(([key]) => key !== "libraryTaxonomyReferences" && key !== "variants")
      );
      const historicalVariants = exercise.variants?.filter(
        (variant) => variant.id !== "wall-slide-variant-foam-roller"
      );
      return {
        ...historicalWallSlide,
        ...(historicalVariants?.length
          ? { variants: historicalVariants }
          : {})
      };
    });
  const historicalIdentity = historicalCatalog
    .map((exercise) => [exercise.id, exercise.name])
    .sort(([leftId], [rightId]) => leftId.localeCompare(rightId));
  const historicalOrderIndependentCatalog = [...historicalCatalog].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(historicalCatalog.length, HISTORICAL_EXERCISE_COUNT);
  assert.equal(sha256(historicalIdentity), HISTORICAL_IDENTITY_SHA256);
  assert.equal(
    sha256(canonicalize(historicalOrderIndependentCatalog, new Set(["libraryTaxonomyKey", "rank"]))),
    PRE_TAXONOMY_CATALOG_SHA256
  );
});

test("the complete Foam Roller catalog remains unchanged", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const postFoamRollerIds = new Set([
    ...PASSIVE_STRETCH_EXERCISE_IDS,
    ...NEURODYNAMIC_EXERCISE_IDS
  ]);
  const foamRollerCatalog = exerciseLibrary.filter((exercise) => !postFoamRollerIds.has(exercise.id));
  const orderIndependentCatalog = [...foamRollerCatalog].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(sha256(canonicalize(orderIndependentCatalog)), FOAM_ROLLER_CATALOG_SHA256);
});

test("the complete passive stretching catalog remains unchanged", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const neurodynamicIds = new Set(NEURODYNAMIC_EXERCISE_IDS);
  const passiveStretchingCatalog = exerciseLibrary.filter((exercise) => !neurodynamicIds.has(exercise.id));
  const orderIndependentCatalog = [...passiveStretchingCatalog].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(sha256(canonicalize(orderIndependentCatalog)), PASSIVE_STRETCHING_CATALOG_SHA256);
});

test("the complete neurodynamic catalog remains stable", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const orderIndependentCatalog = [...exerciseLibrary].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(sha256(canonicalize(orderIndependentCatalog)), EXPECTED_CATALOG_SHA256);
});
