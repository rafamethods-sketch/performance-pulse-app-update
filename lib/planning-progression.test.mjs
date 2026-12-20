import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getPlanningGoal, getContextualStrengthPreset, planningGoalOptions } from "./planning-config.ts";
import {
  getPlanningProgressionIds, getPlanningProgressionOptions, togglePlanningProgressionStrategy
} from "./planning-progression.ts";
import { buildPlanningRoadmap, preparePlanningGuideSave } from "./planning-session-guide.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("las sugerencias se ordenan según el objetivo principal y admiten objetivos históricos", () => {
  const suggested = (goal) => getPlanningProgressionOptions(goal).filter((option) => option.suggested).map(({ id }) => id);
  assert.deepEqual(suggested(getPlanningGoal("Fuerza máxima").id), ["load", "autoregulation"]);
  assert.deepEqual(suggested("hypertrophy"), ["volume", "repetitions"]);
  assert.deepEqual(suggested("aerobic_base"), ["duration_distance", "volume"]);
  assert.deepEqual(suggested("mobility_rom"), ["range", "technique"]);
  assert.deepEqual(suggested("maintenance"), ["maintenance", "autoregulation"]);
  assert.deepEqual(suggested("other"), []);
  assert.deepEqual(suggested(), []);
  for (const { id } of planningGoalOptions) {
    const options = getPlanningProgressionOptions(id);
    assert.ok(options.length > 2);
    assert.equal(new Set(options.map((option) => option.id)).size, options.length);
    assert.ok(options.slice(2).every((option) => !option.suggested));
  }
});

test("seleccionar es opcional, permite alternativas compatibles y limita a dos", () => {
  assert.deepEqual(getPlanningProgressionIds(), []);
  let selected = togglePlanningProgressionStrategy([], "technique", "max_strength");
  selected = togglePlanningProgressionStrategy(selected, "volume", "max_strength");
  assert.deepEqual(selected, ["technique", "volume"]);
  assert.deepEqual(togglePlanningProgressionStrategy(selected, "load", "max_strength"), selected);
  selected = togglePlanningProgressionStrategy(selected, "technique", "max_strength");
  assert.deepEqual(togglePlanningProgressionStrategy(selected, "duration_distance", "max_strength"), ["volume"]);
  assert.deepEqual(togglePlanningProgressionStrategy(selected, "volume", "max_strength"), []);
});

test("un cambio de objetivo permite retirar una estrategia anterior sin borrarla automáticamente", () => {
  const previous = ["load", "repetitions"];
  assert.ok(getPlanningProgressionOptions("aerobic_base").every(({ id }) => id !== "load"));
  assert.deepEqual(getPlanningProgressionIds(previous), previous);
  assert.deepEqual(togglePlanningProgressionStrategy(previous, "load", "aerobic_base"), ["repetitions"]);
  assert.deepEqual(getPlanningProgressionIds(["load", "load", "unknown", "volume", "range"]), ["load", "volume"]);
});

test("guardar y restaurar el mesociclo deja intactas las valoraciones y las prescripciones", () => {
  const old = { id: "block", name: "Base", durationWeeks: 4, primaryGoalId: "hypertrophy", phaseId: "accumulation", prescriptionDefaults: { principal: { sets: "3" } } };
  const draft = { ...old, progressionStrategyIds: ["volume", "repetitions"] };
  const scheduledAssessments = [{ id: "assessment", date: "2026-12-19", mesocycleId: "block" }];
  const sessions = [{ id: "session", plannedExercises: [{ plannedSets: "3", plannedReps: "8" }] }];
  const saved = preparePlanningGuideSave({ blocks: [old], scheduledAssessments }, [draft], sessions);
  const reopened = JSON.parse(JSON.stringify(saved));
  assert.deepEqual(buildPlanningRoadmap(reopened.planning.blocks)[0].progressionStrategyIds, ["volume", "repetitions"]);
  assert.deepEqual(reopened.planning.blocks[0].prescriptionDefaults, old.prescriptionDefaults);
  assert.deepEqual(reopened.planning.scheduledAssessments, scheduledAssessments);
  assert.deepEqual(reopened.sessionRecords, sessions);
  assert.deepEqual(getPlanningProgressionIds(old.progressionStrategyIds), []);
  const restored = reopened.planning.blocks[0];
  assert.deepEqual(getContextualStrengthPreset(restored.primaryGoalId, restored.phaseId), getContextualStrengthPreset(old.primaryGoalId, old.phaseId));
});

test("Ver guía muestra las elecciones y el selector actualiza solo su campo", () => {
  const page = source("../app/page.tsx");
  const fields = source("../components/coach/planning-progression-fields.tsx");
  assert.match(page, /<PlanningProgressionFields goal=\{getBlockPrimaryGoalId\(block\)\}/);
  assert.match(page, /onChange=\{\(progressionStrategyIds\) => onUpdateBlock\(block\.id, \{ progressionStrategyIds \}\)\}/);
  assert.match(page, /function createPlanningOrigin[\s\S]*?progressionStrategyIds: getPlanningProgressionIds\(block\.progressionStrategyIds\)/);
  assert.match(page, /getPlanningProgressionIds\(editorGuide\?\.progressionStrategyIds \?\? selectedSessionPlanningBlock\?\.progressionStrategyIds\)/);
  assert.match(page, /Ver guía[\s\S]*?<PlanningGuideFields guide=\{editorGuide\} progressionStrategyIds=\{editorProgressionStrategyIds\}/);
  assert.match(page, /<PlanningProgressionChips ids=\{progressionStrategyIds\}/);
  assert.match(fields, /aria-pressed=\{active\} disabled=\{!active && limitReached\}/);
});
