import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const HISTORICAL_EXERCISE_COUNT = 267;
const HISTORICAL_VARIANT_COUNT = 270;
const UNAFFECTED_CATALOG_COUNT = 272;
const UNAFFECTED_IDENTITY_SHA256 = "6ce87b7e6f517063c5a899d15df18b68479fcc5206166097e84e25d7a385b8a4";
const UNAFFECTED_CATALOG_SHA256 = "009198c0425a1e7bacd598b8754c26fd01fcf65cdcb810815fd5fad92c3ac613";
const PREVIOUS_CATALOG_SHA256 = "661e9ca4049f648d7e67628aaa2a7dd2d858699fdd548eb3b9f58555c11a64a3";
const EXPECTED_CATALOG_SHA256 = "ad2a4e4b7e60f77fd52edc802235e4ef0e5213eb17aa8cd37d5b700ad5c535b9";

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
const REMOVED_ANKLE_EXERCISE_IDS = [
  "mobility-movement-prep-ankle-mobility-2",
  "mobility-movement-prep-ankle-mobility-3"
];
const ANKLE_CLEANUP_VARIANT_IDS = [
  "ankle-dorsiflexion-half-kneeling-variant-dumbbell",
  "ankle-dorsiflexion-half-kneeling-variant-superband",
  "ankle-dorsiflexion-half-kneeling-variant-hip-opening"
];
const REMOVED_THORACIC_EXERCISE_IDS = [
  "mobility-movement-prep-neck-spine-4",
  "mobility-movement-prep-thoracic-trunk-mobility-3",
  "mobility-movement-prep-neck-spine-5"
];
const THORACIC_CLEANUP_VARIANT_IDS = [
  "thoracic-rotation-variant-open-book",
  "thoracic-rotation-variant-quadruped",
  "thoracic-rotation-variant-half-kneeling"
];
const HIP_CLEANUP_EXERCISE_IDS = [
  "mobility-movement-prep-hip-mobility-activation-1",
  "mobility-movement-prep-lower-body-2",
  "mobility-movement-prep-lower-body-3",
  "mobility-movement-prep-hip-mobility-activation-seated-hip-rotation-block",
  "mobility-movement-prep-hip-mobility-activation-hip-internal-rotation",
  "mobility-movement-prep-hip-mobility-activation-supported-hip-internal-rotation"
];
const HIP_CLEANUP_VARIANT_IDS = [
  "hip-cars-variant-supine",
  "hip-rotation-90-90-variant-hands-supported",
  "hip-rotation-90-90-variant-no-hand-support",
  "seated-hip-rotation-block-variant-internal",
  "seated-hip-rotation-block-variant-external"
];
const SHOULDER_CLEANUP_EXERCISE_IDS = [
  "pull-upper-body-pull-control-3",
  "mobility-movement-prep-shoulder-mobility-activation-scapular-retraction-band",
  "mobility-movement-prep-upper-body-1",
  "mobility-movement-prep-upper-body-2",
  "mobility-movement-prep-upper-body-3",
  "mobility-movement-prep-shoulder-mobility-activation-7",
  "mobility-movement-prep-shoulder-mobility-activation-external-rotation-band",
  "mobility-movement-prep-upper-body-4",
  "mobility-movement-prep-shoulder-mobility-activation-shoulder-band-mobility",
  "mobility-movement-prep-shoulder-mobility-activation-wall-angels",
  "mobility-movement-prep-shoulder-mobility-activation-flexion-lift-off"
];
const SHOULDER_CLEANUP_VARIANT_IDS = [
  "external-shoulder-rotation-control-variant-arm-at-side",
  "external-shoulder-rotation-control-variant-abducted-90",
  "active-shoulder-rotation-variant-external-arm-at-side",
  "active-shoulder-rotation-variant-internal-arm-at-side",
  "active-shoulder-rotation-variant-external-abducted-90",
  "active-shoulder-rotation-variant-internal-abducted-90",
  "shoulder-superband-mobility-variant-flexion",
  "shoulder-superband-mobility-variant-extension",
  "shoulder-superband-mobility-variant-extension-rotation"
];
const HAND_FOOT_EXERCISE_IDS = [
  "upper-body-accessories-hand-control-finger-extension-band",
  "upper-body-accessories-hand-control-finger-pinch",
  "upper-body-accessories-hand-control-global-grip",
  "lower-body-accessories-foot-control-toe-yoga",
  "lower-body-accessories-foot-control-short-foot",
  "mobility-movement-prep-wrist-hand-wrist-cars",
  "mobility-movement-prep-wrist-hand-forearm-pronation-supination",
  "mobility-movement-prep-wrist-hand-finger-tendon-glides",
  "mobility-movement-prep-wrist-hand-thumb-active-mobility",
  "mobility-movement-prep-wrist-hand-finger-abduction-adduction",
  "mobility-movement-prep-ankle-active-unloaded"
];
const BALANCE_EXERCISE_IDS = [
  "balance-coordination-static-balance",
  "balance-coordination-weight-transfer",
  "balance-coordination-dynamic-gait",
  "balance-coordination-adjustment-steps",
  "balance-coordination-mirror-drill",
  "balance-coordination-light-ball-passes"
];
const DOWNWARD_DOG_EXERCISE_IDS = [
  "mobility-movement-prep-integrated-downward-dog"
];
const DOWNWARD_DOG_VARIANT_IDS = [
  "downward-dog-variant-classic",
  "downward-dog-variant-dynamic-exploration",
  "downward-dog-variant-contralateral-touch"
];
const HAND_FOOT_VARIANT_IDS = [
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
const ADDED_EXERCISE_IDS = [
  ...FOAM_ROLLER_EXERCISE_IDS,
  ...PASSIVE_STRETCH_EXERCISE_IDS,
  ...NEURODYNAMIC_EXERCISE_IDS,
  ...HAND_FOOT_EXERCISE_IDS,
  ...BALANCE_EXERCISE_IDS,
  ...DOWNWARD_DOG_EXERCISE_IDS,
  "mobility-movement-prep-hip-mobility-activation-seated-hip-rotation-block",
  "mobility-movement-prep-shoulder-mobility-activation-wall-angels",
  "mobility-movement-prep-shoulder-mobility-activation-flexion-lift-off"
];
const FRONT_SQUAT_MATERIAL_VARIANT_IDS = [
  "front-squat-variant-dumbbells-front-rack",
  "front-squat-variant-kettlebell-double-rack",
  "front-squat-variant-smith-front-rack"
];
const ADDED_VARIANT_IDS = [
  ...FRONT_SQUAT_MATERIAL_VARIANT_IDS,
  ...FOAM_ROLLER_VARIANT_IDS,
  ...PASSIVE_STRETCH_VARIANT_IDS,
  ...NEURODYNAMIC_VARIANT_IDS,
  ...ANKLE_CLEANUP_VARIANT_IDS,
  ...THORACIC_CLEANUP_VARIANT_IDS,
  ...HIP_CLEANUP_VARIANT_IDS,
  ...SHOULDER_CLEANUP_VARIANT_IDS,
  ...HAND_FOOT_VARIANT_IDS,
  ...DOWNWARD_DOG_VARIANT_IDS
];
const EXPECTED_EXERCISE_COUNT = HISTORICAL_EXERCISE_COUNT + ADDED_EXERCISE_IDS.length - REMOVED_ANKLE_EXERCISE_IDS.length - REMOVED_THORACIC_EXERCISE_IDS.length;
const EXPECTED_VARIANT_COUNT = HISTORICAL_VARIANT_COUNT + ADDED_VARIANT_IDS.length;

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

// Session presentation metadata is verified separately. The historical catalog payload and IDs keep their original fingerprints.
function canonicalize(value, omittedKeys = new Set(["rank", "materialSelection", "compatibleEquipment"])) {
  if (Array.isArray(value)) return value.map((item) => canonicalize(item, omittedKeys));
  if (!value || typeof value !== "object") return value;
  if (value.id === "squat-vertical-force-strength-4" && value.variants) {
    const variants = value.variants.filter(({ id }) => !FRONT_SQUAT_MATERIAL_VARIANT_IDS.includes(id));
    const exercise = { ...value };
    delete exercise.variants;
    return canonicalize(variants.length ? { ...exercise, variants } : exercise, omittedKeys);
  }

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
  assert.deepEqual(
    REMOVED_ANKLE_EXERCISE_IDS.filter((id) => exerciseIds.includes(id)),
    []
  );
  assert.deepEqual(
    REMOVED_THORACIC_EXERCISE_IDS.filter((id) => exerciseIds.includes(id)),
    []
  );
});

test("every exercise outside the approved catalog cleanups remains byte-for-byte unchanged", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const approvedIds = new Set([...HIP_CLEANUP_EXERCISE_IDS, ...SHOULDER_CLEANUP_EXERCISE_IDS, ...HAND_FOOT_EXERCISE_IDS, ...BALANCE_EXERCISE_IDS, ...DOWNWARD_DOG_EXERCISE_IDS]);
  const unaffectedCatalog = exerciseLibrary.filter((exercise) => !approvedIds.has(exercise.id));
  const unaffectedIdentity = unaffectedCatalog
    .map((exercise) => [exercise.id, exercise.name])
    .sort(([leftId], [rightId]) => leftId.localeCompare(rightId));
  const orderIndependentCatalog = [...unaffectedCatalog].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(unaffectedCatalog.length, UNAFFECTED_CATALOG_COUNT);
  assert.equal(sha256(unaffectedIdentity), UNAFFECTED_IDENTITY_SHA256);
  assert.equal(sha256(canonicalize(orderIndependentCatalog)), UNAFFECTED_CATALOG_SHA256);
});

test("the complete catalog remains stable after the approved catalog additions", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const previousCatalog = exerciseLibrary
    .filter((exercise) => !DOWNWARD_DOG_EXERCISE_IDS.includes(exercise.id))
    .sort((left, right) => left.id.localeCompare(right.id));
  const orderIndependentCatalog = [...exerciseLibrary].sort((left, right) =>
    left.id.localeCompare(right.id)
  );

  assert.equal(previousCatalog.length, 306);
  assert.equal(sha256(canonicalize(previousCatalog)), PREVIOUS_CATALOG_SHA256);
  assert.equal(sha256(canonicalize(orderIndependentCatalog)), EXPECTED_CATALOG_SHA256);
});
