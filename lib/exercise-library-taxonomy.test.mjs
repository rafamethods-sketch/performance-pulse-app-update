import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

import {
  exerciseLibraryTaxonomies,
  exerciseMatchesLibraryTaxonomy,
  getExerciseLibrarySections,
  getExerciseLibrarySubfamilies,
  getExerciseLibraryTaxonomyPath,
  getExerciseLibraryTaxonomyPaths
} from "./exercise-library-taxonomy.ts";

const HISTORICAL_MOBILITY_COUNT = 35;
const ADDED_MYOFASCIAL_IDS = [
  "mobility-foam-roller-myofascial-quadriceps",
  "mobility-foam-roller-myofascial-hamstrings",
  "mobility-foam-roller-myofascial-calves-soleus",
  "mobility-foam-roller-myofascial-glutes",
  "mobility-foam-roller-myofascial-adductors",
  "mobility-foam-roller-myofascial-latissimus-dorsi",
  "mobility-foam-roller-myofascial-upper-back",
  "mobility-foam-roller-myofascial-lateral-hip"
];
const ADDED_FOAM_ROLLER_MOBILITY_IDS = [
  "mobility-foam-roller-pectoral-opening-longitudinal",
  "mobility-foam-roller-thoracic-extension-transverse",
  "mobility-foam-roller-shoulder-angels-longitudinal"
];
const ADDED_PASSIVE_STRETCH_IDS = [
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
const ADDED_NEURODYNAMIC_IDS = [
  "mobility-neurodynamic-sciatic-nerve-slider",
  "mobility-neurodynamic-median-nerve-slider",
  "mobility-neurodynamic-ulnar-nerve-slider",
  "mobility-neurodynamic-radial-nerve-slider"
];
const WALL_SLIDE_ID = "mobility-movement-prep-upper-body-3";
const ADDED_HIP_MOBILITY_IDS = [
  "mobility-movement-prep-hip-mobility-activation-seated-hip-rotation-block"
];
const ADDED_SHOULDER_MOBILITY_IDS = [
  "mobility-movement-prep-shoulder-mobility-activation-wall-angels",
  "mobility-movement-prep-shoulder-mobility-activation-flexion-lift-off"
];
const ADDED_HAND_FOOT_ACTIVE_MOBILITY_IDS = [
  "mobility-movement-prep-wrist-hand-wrist-cars",
  "mobility-movement-prep-wrist-hand-forearm-pronation-supination",
  "mobility-movement-prep-wrist-hand-finger-tendon-glides",
  "mobility-movement-prep-wrist-hand-thumb-active-mobility",
  "mobility-movement-prep-wrist-hand-finger-abduction-adduction",
  "mobility-movement-prep-ankle-active-unloaded"
];
const ADDED_DOWNWARD_DOG_IDS = [
  "mobility-movement-prep-integrated-downward-dog"
];
const RECLASSIFIED_ACTIVE_MOBILITY_IDS = [
  "mobility-movement-prep-shoulder-mobility-activation-scapular-retraction-band"
];
const REMOVED_ACTIVE_MOBILITY_IDS = [
  "mobility-movement-prep-ankle-mobility-2",
  "mobility-movement-prep-ankle-mobility-3",
  "mobility-movement-prep-neck-spine-4",
  "mobility-movement-prep-thoracic-trunk-mobility-3",
  "mobility-movement-prep-neck-spine-5"
];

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

test("historical mobility exercises remain single catalog entries and stay accessible", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const mobilityExercises = exerciseLibrary.filter(
    (exercise) => exercise.pattern === "Mobility / Movement Prep"
  );
  const addedIds = new Set([
    ...ADDED_MYOFASCIAL_IDS,
    ...ADDED_FOAM_ROLLER_MOBILITY_IDS,
    ...ADDED_PASSIVE_STRETCH_IDS,
    ...ADDED_NEURODYNAMIC_IDS,
    ...ADDED_HAND_FOOT_ACTIVE_MOBILITY_IDS,
    ...ADDED_DOWNWARD_DOG_IDS
  ]);
  const historicalMobilityExercises = mobilityExercises.filter(
    (exercise) =>
      !addedIds.has(exercise.id) &&
      !ADDED_HIP_MOBILITY_IDS.includes(exercise.id) &&
      !ADDED_SHOULDER_MOBILITY_IDS.includes(exercise.id)
  );

  assert.equal(exerciseLibrary.length, 307);
  assert.equal(new Set(exerciseLibrary.map((exercise) => exercise.id)).size, 307);
  assert.equal(
    mobilityExercises.length,
    HISTORICAL_MOBILITY_COUNT + 24 + ADDED_HIP_MOBILITY_IDS.length + ADDED_SHOULDER_MOBILITY_IDS.length + ADDED_HAND_FOOT_ACTIVE_MOBILITY_IDS.length + ADDED_DOWNWARD_DOG_IDS.length - REMOVED_ACTIVE_MOBILITY_IDS.length - RECLASSIFIED_ACTIVE_MOBILITY_IDS.length
  );
  assert.equal(
    historicalMobilityExercises.length,
    HISTORICAL_MOBILITY_COUNT - REMOVED_ACTIVE_MOBILITY_IDS.length - RECLASSIFIED_ACTIVE_MOBILITY_IDS.length
  );
  assert.equal(
    historicalMobilityExercises.every((exercise) => exercise.libraryTaxonomyKey === "mobility_active"),
    true
  );
  assert.equal(
    historicalMobilityExercises.every((exercise) =>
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

test("neurodynamics contains only the four approved sliders and stays searchable", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const navigation = await loadLibraryNavigation();
  const neurodynamicExercises = exerciseLibrary.filter((exercise) =>
    navigation.exerciseMatchesExerciseLibraryGroup(exercise, "mobility", "neurodynamics")
  );

  assert.deepEqual(
    neurodynamicExercises.map((exercise) => exercise.id).sort(),
    [...ADDED_NEURODYNAMIC_IDS].sort()
  );
  assert.equal(
    neurodynamicExercises.every((exercise) => exercise.libraryTaxonomyKey === "neurodynamics"),
    true
  );
  assert.equal(
    neurodynamicExercises.every((exercise) => navigation.scoreExerciseLibrarySearch(exercise, "deslizamiento neural") >= 0),
    true
  );
  assert.equal(
    neurodynamicExercises.every((exercise) => !exercise.name.toLocaleLowerCase("es").includes("tensionamiento")),
    true
  );
});

test("passive stretching contains only the nine approved tasks and stays searchable", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const navigation = await loadLibraryNavigation();
  const passiveStretches = exerciseLibrary.filter((exercise) =>
    navigation.exerciseMatchesExerciseLibraryGroup(exercise, "mobility", "passive_stretching")
  );

  assert.deepEqual(
    passiveStretches.map((exercise) => exercise.id).sort(),
    [...ADDED_PASSIVE_STRETCH_IDS].sort()
  );
  assert.equal(
    passiveStretches.every((exercise) => exercise.libraryTaxonomyKey === "passive_stretching"),
    true
  );
  assert.equal(
    passiveStretches.every((exercise) => navigation.scoreExerciseLibrarySearch(exercise, "estiramiento") >= 0),
    true
  );
  assert.equal(
    exerciseLibrary.filter((exercise) => exercise.name === "Apertura pectoral sobre foam roller longitudinal").length,
    1
  );
  assert.equal(
    passiveStretches.some((exercise) => exercise.name.toLocaleLowerCase("es").includes("foam roller")),
    false
  );
});

test("Foam Roller sections contain the approved exercises without duplicating Wall Slide", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const navigation = await loadLibraryNavigation();
  const wallSlides = exerciseLibrary.filter((exercise) => exercise.id === WALL_SLIDE_ID);
  const wallSlide = wallSlides[0];

  assert.equal(wallSlides.length, 1);
  assert.equal(wallSlide.libraryTaxonomyKey, "mobility_active");
  assert.deepEqual(wallSlide.libraryTaxonomyReferences, ["foam_roller_mobility"]);
  assert.equal(
    wallSlide.variants.some((variant) => variant.id === "wall-slide-variant-foam-roller"),
    true
  );
  assert.deepEqual(
    getExerciseLibraryTaxonomyPaths(wallSlide, "mobility").map((path) => path.at(-1)?.key),
    ["mobility_active", "foam_roller_mobility"]
  );

  for (const id of ADDED_MYOFASCIAL_IDS) {
    const exercise = exerciseLibrary.find((candidate) => candidate.id === id);
    assert.ok(exercise, id);
    assert.equal(exercise.libraryTaxonomyKey, "foam_roller_myofascial_release");
  }
  for (const id of ADDED_FOAM_ROLLER_MOBILITY_IDS) {
    const exercise = exerciseLibrary.find((candidate) => candidate.id === id);
    assert.ok(exercise, id);
    assert.equal(exercise.libraryTaxonomyKey, "foam_roller_mobility");
  }

  const foamRollerExercises = exerciseLibrary.filter((exercise) =>
    navigation.exerciseMatchesExerciseLibraryGroup(exercise, "mobility", "foam_roller")
  );
  assert.equal(foamRollerExercises.length, 12);
  assert.equal(
    foamRollerExercises.filter((exercise) =>
      navigation.exerciseMatchesExerciseLibrarySection(exercise, "mobility", "foam_roller_myofascial_release")
    ).length,
    8
  );
  assert.equal(
    foamRollerExercises.filter((exercise) =>
      navigation.exerciseMatchesExerciseLibrarySection(exercise, "mobility", "foam_roller_mobility")
    ).length,
    4
  );
  assert.equal(
    [wallSlide, ...ADDED_MYOFASCIAL_IDS.map((id) => exerciseLibrary.find((exercise) => exercise.id === id)), ...ADDED_FOAM_ROLLER_MOBILITY_IDS.map((id) => exerciseLibrary.find((exercise) => exercise.id === id))]
      .every((exercise) => exercise && navigation.scoreExerciseLibrarySearch(exercise, "foam roller") >= 0),
    true
  );
});

test("mobility family totals count unique exercises despite taxonomy references", async () => {
  const { exerciseLibrary } = await loadExerciseCatalog();
  const navigation = await loadLibraryNavigation();
  const mobilityExercises = exerciseLibrary.filter(
    (exercise) => navigation.resolveExerciseLibraryFamily(exercise) === "mobility"
  );
  const groupMemberships = navigation.exerciseLibraryGroups.mobility.reduce(
    (total, group) => total + mobilityExercises.filter((exercise) =>
      navigation.exerciseMatchesExerciseLibraryGroup(exercise, "mobility", group.key)
    ).length,
    0
  );

  assert.equal(mobilityExercises.length, 63);
  assert.equal(navigation.countExerciseLibraryFamilyMembers(exerciseLibrary, "mobility"), 63);
  assert.equal(groupMemberships, 64);
  assert.equal(new Set(mobilityExercises.map((exercise) => exercise.id)).size, 63);
  assert.equal(
    mobilityExercises.filter((exercise) =>
      (exercise.libraryTaxonomyReferences ?? []).length > 0
    ).map((exercise) => exercise.id).includes(WALL_SLIDE_ID),
    true
  );
});

test("library search scope labels distinguish global and family searches", async () => {
  const navigation = await loadLibraryNavigation();

  assert.equal(navigation.getExerciseLibrarySearchScopeLabel("all"), "Buscar en toda la Biblioteca");
  assert.equal(navigation.getExerciseLibrarySearchScopeLabel("mobility"), "Buscar en Movilidad");
  assert.equal(
    navigation.getExerciseLibrarySearchScopeLabel("balance_coordination"),
    "Buscar en Equilibrio y coordinación"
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
    mobilityExercises.every((exercise) => navigation.resolveExerciseLibraryFamily(exercise) === "mobility"),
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
  assert.equal(variantIds.length, 345);
  assert.equal(new Set(variantIds).size, 345);
});
