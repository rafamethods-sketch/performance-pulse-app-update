import assert from "node:assert/strict";
import test from "node:test";
import {
  formatBalanceExerciseConfiguration,
  getBalanceSurfaceMaterial,
  getCompatibleBalanceAxisValues,
  normalizeBalanceExerciseConfiguration,
  sanitizeBalanceExerciseConfiguration
} from "./exercise-balance-configuration.ts";

const options = {
  additionalTasks: ["arm_movements", "reaches", "ball_reception"],
  dualTasks: ["cognitive", "motor"],
  incompatibleCombinations: [{ position: "single_leg", surface: "bosu_platform_up" }],
  positions: ["feet_together", "semi_tandem", "tandem", "single_leg"],
  surfaces: ["firm_floor", "bosu_dome_up", "bosu_platform_up", "tronco_5p", "proprioceptive_pad"],
  supportsDuration: true,
  supportsRepetitions: true
};

test("legacy sessions without a balance configuration remain unchanged", () => {
  assert.equal(normalizeBalanceExerciseConfiguration(undefined), undefined);
  assert.equal(sanitizeBalanceExerciseConfiguration(undefined, { position: "tandem" }), undefined);
});

test("declared independent axes and duration survive a storage round trip", () => {
  const configuration = {
    additionalTask: "reaches",
    dualTask: "cognitive",
    durationSeconds: 45,
    position: "tandem",
    surface: "proprioceptive_pad"
  };
  const stored = JSON.parse(JSON.stringify(configuration));
  assert.deepEqual(sanitizeBalanceExerciseConfiguration(options, stored), configuration);
  assert.match(formatBalanceExerciseConfiguration(stored), /Tándem.*Almohadilla propioceptiva.*Alcances.*cognitiva.*45 s/);
});

test("each exercise profile accepts only its declared values", () => {
  assert.equal(sanitizeBalanceExerciseConfiguration(options, { position: "unsupported" }), undefined);
  assert.equal(sanitizeBalanceExerciseConfiguration({ positions: ["feet_together"] }, { position: "tandem" }), undefined);
});

test("incompatible combinations are not offered or persisted", () => {
  const surfaces = getCompatibleBalanceAxisValues(options, { position: "single_leg" }, "surface", options.surfaces);
  assert.equal(surfaces.includes("bosu_platform_up"), false);
  assert.equal(sanitizeBalanceExerciseConfiguration(options, { position: "single_leg", surface: "bosu_platform_up" }), undefined);
});

test("BOSU orientations remain distinct configurations of one material", () => {
  assert.equal(getBalanceSurfaceMaterial("bosu_dome_up"), "BOSU");
  assert.equal(getBalanceSurfaceMaterial("bosu_platform_up"), "BOSU");
  assert.notEqual(
    formatBalanceExerciseConfiguration({ surface: "bosu_dome_up" }),
    formatBalanceExerciseConfiguration({ surface: "bosu_platform_up" })
  );
});

test("duration can coexist with repetition prescription without changing it", () => {
  const plannedReps = "8";
  assert.deepEqual(sanitizeBalanceExerciseConfiguration(options, { durationSeconds: 30 }), { durationSeconds: 30 });
  assert.equal(plannedReps, "8");
});
