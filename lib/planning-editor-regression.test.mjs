import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { canLoadSessionTemplate, getCardioEditorSteps, getSessionEditorPanel } from "./cardio-prescription.ts";
import { getCoachDraftSessionType } from "./planning-config.ts";
import { findLinkedPlanningSession, getWeeklyGuideDays, getWeeklyGuideRows, getWeeklyGuidance, planningWizardSteps, updateWeeklyGuideSession } from "./planning-session-guide.ts";

const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");

test("cardio keeps its own panels across all editor steps, including warmup and review", () => {
  const cardioPanels = [null, "cardio-warmup", "cardio-prescription", null, "cardio-review"];
  assert.deepEqual([0, 1, 2, 3, 4].map((step) => getSessionEditorPanel("Cardio", step)), cardioPanels);
  assert.deepEqual(getCardioEditorSteps("Cardio"), [0, 1, 2, 4]);
  assert.equal(getSessionEditorPanel("Cardio", 1), "cardio-warmup");
  assert.equal(getSessionEditorPanel("Cardio", 4), "cardio-review");
  assert.match(page, /sessionPanel === "cardio-review" \? \([\s\S]*?Resumen de cardio[\s\S]*?getCardioPrescriptionLines/);
});

test("only explicit mixed sessions can open the mixed prescription panel", () => {
  assert.deepEqual([0, 1, 2, 3, 4].map((step) => getSessionEditorPanel("Mixta", step)), [null, "cardio-warmup", "mixed", null, "mixed-review"]);
  assert.equal(getSessionEditorPanel("Fuerza", 2), "strength");
  assert.match(page, /sessionPanel === "mixed" \? \([\s\S]*?<MixedSessionBlocks/);
  assert.doesNotMatch(page, /Rounds, esfuerzos, tiempos, pausas, distancia/);
});

test("typed guides take precedence and templates do not turn cardio into mixed", () => {
  assert.equal(getCoachDraftSessionType("Mixta", "endurance"), "Cardio");
  assert.equal(getCoachDraftSessionType("Resistencia / Cardio"), "Cardio");
  assert.equal(getCoachDraftSessionType("Mixta"), "Mixta");
  assert.equal(getCoachDraftSessionType("Sesión combinada", "hybrid"), "Mixta");
  assert.equal(canLoadSessionTemplate("Cardio", "Mixta"), false);
  assert.equal(canLoadSessionTemplate("Cardio", "Fuerza"), false);
  assert.equal(canLoadSessionTemplate("Cardio", "Cardio"), true);
  assert.equal(canLoadSessionTemplate("Fuerza", "Fuerza"), true);
  assert.equal(canLoadSessionTemplate("Fuerza", "Mixta"), false);
  assert.equal(canLoadSessionTemplate("Mixta", "Mixta"), true);
  assert.match(page, /setSessionType\(getCoachDraftSessionType\(type, origin\?\.guide\?\.sessionTypeId\)\)/);
  assert.match(page, /const loadSessionTemplate = .*?=> \{\s*if \(!canLoadSessionTemplate\(sessionType, template.sessionType\)\) return;/);
  assert.match(page, /setSessionType\(event.target.value as CoachSessionType\);\s*setSessionWizardStep\(0\)/);
});

test("the four-step wizard uses a single seven-column weekday row and renders the selected day", () => {
  assert.deepEqual(planningWizardSteps, ["Contexto", "Mesociclos", "Semana tipo", "Revisión"]);
  assert.equal(page.match(/<PlanningWizard\b/g)?.length, 1);
  assert.match(page, /grid-cols-7 gap-1" role="group"[\s\S]*?days\.map\([\s\S]*?setSelectedDays[\s\S]*?day\.sessions\.map/);
  const started = getWeeklyGuideRows([{ dayIndex: 2, id: "w1", sessionName: "Cardio", sessionType: "Cardio", notes: "" }]);
  const days = getWeeklyGuideDays(started);
  assert.deepEqual(days.map(({ initial }) => initial), ["L", "M", "X", "J", "V", "S", "D"]);
  assert.deepEqual(days[0].sessions, []);
  assert.equal(days[2].sessions[0].id, "w1");
});

test("editing one of several sessions on the same day preserves its link and both historical fields", () => {
  const old = { id: "a", dayIndex: 2, sessionName: "Cardio", sessionType: "Cardio", notes: "Nota antigua", emphasis: "Énfasis antiguo" };
  const sibling = { ...old, id: "b" };
  const rows = updateWeeklyGuideSession([old, sibling], "b", { sessionName: "Repeticiones", guidance: "Orientación nueva" });
  const selected = getWeeklyGuideDays(rows)[2].sessions;
  assert.equal(selected.length, 2);
  assert.equal(selected[0].sessionName, old.sessionName);
  assert.equal(selected[1].sessionName, "Repeticiones");
  assert.equal(selected[1].notes, old.notes);
  assert.equal(selected[1].emphasis, old.emphasis);
  assert.equal(getWeeklyGuidance(selected[1]), "Orientación nueva");
  const origin = { blockId: "base", weekNumber: 1, templateDayIndex: 2, templateSessionId: selected[1].id };
  const saved = { id: "real", planningOrigin: origin };
  assert.equal(findLinkedPlanningSession([saved], origin), saved);
});
