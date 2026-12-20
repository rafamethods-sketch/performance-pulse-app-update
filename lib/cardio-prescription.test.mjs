import assert from "node:assert/strict";
import test from "node:test";
import {
  changeMethodZone, getCardioEditorSteps, getCardioMethodKind, getCardioPrescriptionLines,
  getMethodTemplate, getMethodWorkZones, getTemplateUpdates, isCardioIntensityValid, suggestResistanceMethod,
  buildCardioPlanFromDraft, restoreCardioDraft
} from "./cardio-prescription.ts";
import { analyzeCardioDeviation } from "./cardio-deviation.ts";
import { getResistanceMethodById, getCompleteResistanceMethods } from "./resistance-methods.ts";
import { getWeeklyGuideRows, getWeeklyGuidance, planningWeekdayInitials, findLinkedPlanningSession } from "./planning-session-guide.ts";

const method = getResistanceMethodById;

test("la fila semanal tiene siete botones y conserva las dos sesiones del lunes", () => {
  assert.deepEqual(planningWeekdayInitials, ["L", "M", "X", "J", "V", "S", "D"]);
  const row = { dayIndex: 0, sessionName: "A", sessionType: "Fuerza", emphasis: "Rodilla", notes: "Evitar saltos" };
  const rows = getWeeklyGuideRows([{ ...row, id: "a" }, { ...row, id: "b" }]);
  assert.deepEqual(rows.map(({ id }) => id), ["a", "b"]);
  assert.equal(getWeeklyGuidance(rows[0]), "Rodilla\n\nEvitar saltos");
  const amended = { ...row, guidance: "Tronco" };
  assert.equal(getWeeklyGuidance(amended), "Tronco");
  assert.equal(amended.notes, "Evitar saltos");
  assert.equal(amended.emphasis, "Rodilla");
});

test("cardio omite los pasos de fuerza y mantiene su guía al cambiar la fecha", () => {
  assert.deepEqual(getCardioEditorSteps("Cardio"), [0, 1, 2, 4]);
  assert.deepEqual(getCardioEditorSteps("Fuerza"), [0, 1, 2, 3, 4]);
  assert.deepEqual(getCardioEditorSteps("Mixta"), [0, 1, 2, 4]);
  const origin = { blockId: "base", weekNumber: 1, templateDayIndex: 0, templateSessionId: "z", guide: { sessionGoalId: "aerobic_base", sessionTypeId: "endurance" } };
  const moved = { id: "session", date: "2026-12-17", planningOrigin: origin };
  assert.equal(findLinkedPlanningSession([moved], origin), moved);
  assert.equal(suggestResistanceMethod(moved.planningOrigin.guide.sessionGoalId, getCompleteResistanceMethods()).id, "ce");
  assert.equal(suggestResistanceMethod("unknown", getCompleteResistanceMethods()), undefined);
});

test("un método admite varias zonas catalogadas, pero cada periodo selecciona una", () => {
  assert.deepEqual(getMethodWorkZones(method("ci")), ["R1_PLUS", "R2"]);
  assert.deepEqual(getMethodWorkZones(method("iem")), ["R3", "R3_PLUS"]);
  assert.deepEqual(getMethodWorkZones(method("sr")), []);
  assert.deepEqual(changeMethodZone(method("ci"), "R2"), { zone: "R2", requiresZone: false });
  assert.deepEqual(changeMethodZone(method("ce"), "R2"), { zone: "", requiresZone: true });
  assert.equal(getMethodTemplate(method("ci"), "").zone, "");
  assert.equal(getMethodTemplate(method("ce"), "").zone, "R1");
});

test("una plantilla rellena solo datos exactos y detecta si debe confirmar un reemplazo", () => {
  assert.equal(getCardioMethodKind(method("ce")), "continuous");
  assert.equal(getCardioMethodKind(method("iel")), "intervals");
  const template = getMethodTemplate(method("iel"), "R3");
  assert.equal(template.prescription.sets, 1);
  assert.equal(template.prescription.repetitions, undefined);
  assert.equal(template.prescription.recoverySeconds, undefined);
  assert.equal(template.durationMinutes, undefined);
  const recent = { kind: "intervals", sets: 2, workMeters: 500, recoveryType: "active", recoveryZone: "R0" };
  const update = getTemplateUpdates(recent, template.prescription);
  assert.equal(update.wouldReplace, true);
  assert.equal(update.prescription.workMeters, 500);
  assert.equal(update.prescription.recoveryZone, "R0");
  assert.equal(getTemplateUpdates(undefined, template.prescription).wouldReplace, false);
  assert.equal(getMethodTemplate({ ...method("iel"), repetitionDuration: "45 s", recoveryBetweenRepetitions: "1 min", sessionDuration: "30 min" }, "").prescription.recoverySeconds, 60);
  assert.equal(getTemplateUpdates(recent, { kind: "intervals", workSeconds: 45 }).prescription.workMeters, undefined);
});

test("edición y persistencia de intervalos mantienen intensidad y recuperación independientes", () => {
  const prior = { sport: "run", notes: "Histórico", targetZone: "z2", targetRpeMin: 3, targetRpeMax: 4, targetDurationMinutes: 45 };
  const draft = restoreCardioDraft(prior, "running");
  const edited = { ...draft, prescription: { kind: "intervals", workSeconds: 120, repetitions: 4, recoverySeconds: 60, recoveryType: "active", recoveryZone: "R0", intensity: { metric: "borg", value: "14" } } };
  const saved = JSON.parse(JSON.stringify(buildCardioPlanFromDraft(edited, method("iel"))));
  assert.deepEqual(restoreCardioDraft(saved, "running"), edited);
  assert.equal(saved.notes, "Histórico");
  assert.equal(saved.targetZone, "z2");
  assert.match(getCardioPrescriptionLines(saved.prescription).join(" "), /activa · R0.*Borg/);
  const continuous = buildCardioPlanFromDraft(edited, method("ce"));
  assert.equal(continuous.prescription.recoverySeconds, undefined);
  assert.deepEqual(buildCardioPlanFromDraft(draft), prior);
});

test("Borg y CR10 validan escalas distintas y el historial evita comparaciones incompatibles", () => {
  assert.equal(isCardioIntensityValid({ metric: "borg", value: "14" }), true);
  assert.equal(isCardioIntensityValid({ metric: "cr10", value: "14" }), false);
  assert.equal(isCardioIntensityValid({ metric: "cr10", value: "0" }), true);
  assert.equal(isCardioIntensityValid({ metric: "borg", value: "5" }), false);
  assert.equal(analyzeCardioDeviation({ targetRpeMin: 10, targetRpeMax: 11 }, { perceivedRpe: 7 }).rpeStatus, "unknown");
});
