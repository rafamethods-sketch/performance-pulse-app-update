import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import ts from "typescript";

const IDS = {
  activeRotation: "mobility-movement-prep-shoulder-mobility-activation-7",
  externalRotationControl: "pull-upper-body-pull-control-3",
  historicalExternalRotation: "mobility-movement-prep-shoulder-mobility-activation-external-rotation-band",
  liftOff: "mobility-movement-prep-shoulder-mobility-activation-flexion-lift-off",
  pikePassThrough: "mobility-movement-prep-upper-body-4",
  scapularMobility: "mobility-movement-prep-upper-body-2",
  scapularRetractionBand: "mobility-movement-prep-shoulder-mobility-activation-scapular-retraction-band",
  shoulderCars: "mobility-movement-prep-upper-body-1",
  superband: "mobility-movement-prep-shoulder-mobility-activation-shoulder-band-mobility",
  wallAngels: "mobility-movement-prep-shoulder-mobility-activation-wall-angels",
  wallSlide: "mobility-movement-prep-upper-body-3",
  foamRollerAngels: "mobility-foam-roller-shoulder-angels-longitudinal"
};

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

test("Shoulder CARs keeps its ID and treats thumb orientation as a cue", () => {
  const exercise = loadExerciseCatalog().getExerciseById(IDS.shoulderCars);

  assert.ok(exercise);
  assert.equal(exercise.name, "Shoulder CARs");
  assert.match(exercise.technicalDescription, /orienta progresivamente el pulgar/i);
  assert.match(exercise.technicalDescription, /sin convertirlo en una variante/i);
  assert.equal(exercise.variants, undefined);
});

test("active shoulder rotations expose four compatible direction-position variants", () => {
  const exercise = loadExerciseCatalog().getExerciseById(IDS.activeRotation);

  assert.deepEqual(exercise.equipment, ["Peso corporal", "Pared", "Banco"]);
  assert.deepEqual(
    exercise.variants.map((variant) => variant.id),
    [
      "active-shoulder-rotation-variant-external-arm-at-side",
      "active-shoulder-rotation-variant-internal-arm-at-side",
      "active-shoulder-rotation-variant-external-abducted-90",
      "active-shoulder-rotation-variant-internal-abducted-90"
    ]
  );
  assert.match(exercise.technicalDescription, /sin resistencia.*brazo junto al cuerpo.*abducido a 90°/is);
  assert.equal(exercise.variants.filter((variant) => /90°/.test(variant.name)).length, 2);
  assert.equal(exercise.variants.filter((variant) => /brazo junto al cuerpo/.test(variant.name)).length, 2);
});

test("resisted external rotation is canonical in control while the historical ID resolves", () => {
  const catalog = loadExerciseCatalog();
  const control = catalog.getExerciseById(IDS.externalRotationControl);
  const historical = catalog.getExerciseById(IDS.historicalExternalRotation);

  assert.equal(control.exerciseType, "control");
  assert.equal(control.block, "Control / tolerancia");
  assert.deepEqual(
    control.variants.map((variant) => variant.id),
    [
      "external-shoulder-rotation-control-variant-arm-at-side",
      "external-shoulder-rotation-control-variant-abducted-90"
    ]
  );
  assert.ok(historical);
  assert.equal(historical.name, "Rotación externa con goma · brazo junto al cuerpo");
  assert.deepEqual(historical.searchAliases, ["Rotación externa con goma", "External shoulder rotation manual/banded"]);
  assert.match(historical.technicalDescription, /brazo junto al cuerpo.*banda elástica/is);
});

test("scapular mobility stays unloaded and resisted retraction is reclassified safely", async () => {
  const catalog = loadExerciseCatalog();
  const navigation = await loadNavigation();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  const mobility = catalog.getExerciseById(IDS.scapularMobility);
  const resisted = catalog.getExerciseById(IDS.scapularRetractionBand);

  assert.deepEqual(mobility.equipment, ["Peso corporal"]);
  assert.match(mobility.technicalDescription, /sin resistencia externa/i);
  assert.equal(resisted.exerciseType, "control");
  assert.equal(resisted.pattern, "Pull / Upper Body Pull");
  assert.equal(resisted.block, "Control / tolerancia");
  assert.equal(resisted.defaultExecutionMode, "completion_only");
  assert.equal(execution.getDefaultSessionExerciseExecutionMode(IDS.scapularRetractionBand), "completion_only");
  assert.equal(navigation.exerciseMatchesExerciseLibraryGroup(resisted, "mobility", "mobility_active"), false);
});

test("pike mobility is a pass-through task and not a Shoulder CAR", () => {
  const catalog = loadExerciseCatalog();
  const exercise = catalog.getExerciseById(IDS.pikePassThrough);

  assert.equal(exercise.name, "Pasadas de hombro con pica");
  assert.deepEqual(exercise.searchAliases, ["Movilidad de hombro con pica"]);
  assert.match(exercise.technicalDescription, /desde delante.*detrás.*regresar/is);
  assert.match(exercise.technicalDescription, /sin convertir la tarea en Shoulder CARs/i);
  assert.equal(catalog.searchExercises("Movilidad de hombro con pica")[0]?.id, IDS.pikePassThrough);
});

test("superband mobility declares three anchored directions without inventing separate exercises", () => {
  const exercise = loadExerciseCatalog().getExerciseById(IDS.superband);

  assert.match(exercise.technicalDescription, /de pie.*anclada.*estructura estable/is);
  assert.deepEqual(
    exercise.variants.map((variant) => variant.id),
    [
      "shoulder-superband-mobility-variant-flexion",
      "shoulder-superband-mobility-variant-extension",
      "shoulder-superband-mobility-variant-extension-rotation"
    ]
  );
  assert.equal(exercise.variants.every((variant) => variant.equipment.length === 1 && variant.equipment[0] === "Superband"), true);
  assert.match(exercise.variants[0].description, /espaldas.*anclaje bajo.*detrás/is);
  assert.match(exercise.variants[1].description, /mirando.*anclaje.*delante/is);
});

test("Wall Slide, Wall Angels and foam-roller angels remain distinct tasks", () => {
  const catalog = loadExerciseCatalog();
  const wallSlide = catalog.getExerciseById(IDS.wallSlide);
  const wallAngels = catalog.getExerciseById(IDS.wallAngels);
  const foamRollerAngels = catalog.getExerciseById(IDS.foamRollerAngels);

  assert.match(wallSlide.technicalDescription, /mirando hacia la pared/i);
  assert.match(wallAngels.technicalDescription, /espalda contra la pared/i);
  assert.match(foamRollerAngels.technicalDescription, /foam roller longitudinal.*cabeza y tronco apoyados/is);
  assert.equal(new Set([wallSlide.id, wallAngels.id, foamRollerAngels.id]).size, 3);
  assert.equal(wallSlide.libraryTaxonomyKey, "mobility_active");
  assert.equal(wallAngels.libraryTaxonomyKey, "mobility_active");
  assert.equal(foamRollerAngels.libraryTaxonomyKey, "foam_roller_mobility");
});

test("Shoulder Flexion Lift-Off is a seated active end-range task", () => {
  const exercise = loadExerciseCatalog().getExerciseById(IDS.liftOff);

  assert.ok(exercise);
  assert.deepEqual(exercise.equipment, ["Banco"]);
  assert.match(exercise.technicalDescription, /sentado.*banco.*brazos extendidos.*despegar activamente/is);
  assert.equal(exercise.variants, undefined);
});

test("historical system-template references and execution modes remain valid", () => {
  const catalog = loadExerciseCatalog();
  const execution = evaluateCommonJs(
    readFileSync("lib/session-execution.ts", "utf8"),
    (specifier) => {
      if (specifier === "./exercises") return catalog;
      throw new Error(`Unexpected runtime import: ${specifier}`);
    }
  );
  const pageSource = readFileSync("app/page.tsx", "utf8");

  assert.match(pageSource, new RegExp(IDS.shoulderCars));
  assert.match(pageSource, new RegExp(IDS.wallSlide));
  for (const id of [
    IDS.shoulderCars,
    IDS.wallSlide,
    IDS.activeRotation,
    IDS.historicalExternalRotation,
    IDS.scapularRetractionBand,
    IDS.wallAngels,
    IDS.liftOff
  ]) {
    assert.ok(catalog.getExerciseById(id), id);
    assert.equal(execution.getDefaultSessionExerciseExecutionMode(id), "completion_only", id);
  }
  assert.equal(execution.getDefaultSessionExerciseExecutionMode(IDS.externalRotationControl), "set_tracking");
});
