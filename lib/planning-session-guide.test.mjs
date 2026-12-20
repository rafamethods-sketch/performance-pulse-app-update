import { getContextualStrengthPreset, getDefinedBlockGoal, getEnduranceSessionGuidance, getMissingSessionFields, getSessionGoalChoice, getSessionPrescriptionKind, getSessionTypeId } from "./planning-config.ts";
import assert from "node:assert/strict";
import test from "node:test";
import {
  buildPlanningRoadmap,
  findLinkedPlanningSession,
  getPlanningGuideDate,
  getPlanningOccurrenceStatus,
  getPlanningDisplayWeek,
  getWeeklyGuideRows,
  preparePlanningGuideSave,
  preserveLegacyPlanningOrigins,
  resolvePlanningWeek
} from "./planning-session-guide.ts";

const day = (dayIndex, sessionName, id) => ({ dayIndex, sessionName, id, sessionType: "", notes: "" });
const occurrence = (templateSessionId, weekNumber = 3, weekInBlock = 1) => ({
  blockId: "strength",
  templateDayIndex: 0,
  templateSessionId,
  weekNumber,
  weekInBlock
});

test("orders the weekly overview by day and keeps two independent sessions on Monday", () => {
  const rows = getWeeklyGuideRows([day(5, "Carrera", "run"), day(0, "Fuerza A", "a"), day(0, "Fuerza B", "b")]);
  assert.deepEqual(rows.map((row) => row.id), ["a", "b", "run"]);
  assert.deepEqual(getWeeklyGuideRows(), []);
});

test("legacy rows get deterministic IDs and editing the name or adding a row preserves them", () => {
  const [monday, saturday] = getWeeklyGuideRows([day(5, "Carrera"), day(0, "Fuerza")]);
  const edited = { ...monday, sessionName: "Hipertrofia", emphasis: "Dominante de rodilla" };
  const rows = getWeeklyGuideRows([edited, day(0, "Fuerza PM", "pm"), saturday]);
  assert.equal(rows[0].id, monday.id);
  assert.equal(rows[0].emphasis, "Dominante de rodilla");
  assert.equal(rows[2].id, saturday.id);
  assert.deepEqual(getWeeklyGuideRows([day(0, "Fuerza")]).map((row) => row.id), [monday.id]);
});

test("a legacy day-only link occupies the original guide and leaves a second Monday available", () => {
  const [legacy, extra] = getWeeklyGuideRows([day(0, "Fuerza"), day(0, "Movilidad", "extra")]);
  const historical = { id: "session-legacy", planningOrigin: { blockId: "strength", templateDayIndex: 0, weekNumber: 3 } };
  assert.equal(findLinkedPlanningSession([historical], occurrence(legacy.id)), historical);
  assert.equal(findLinkedPlanningSession([historical], occurrence(extra.id)), undefined);
});

test("the selected date resolves the mesocycle and week through a calendar change of hour", () => {
  const blocks = buildPlanningRoadmap([{ id: "base", durationWeeks: 2 }, { id: "strength", durationWeeks: 3 }]);
  assert.deepEqual(blocks.map(({ startWeek, endWeek }) => [startWeek, endWeek]), [[1, 2], [3, 5]]);
  const week = resolvePlanningWeek("2026-03-30", "2026-03-18", 1);
  assert.equal(week, 3);
  assert.equal(blocks.find((block) => week >= block.startWeek && week <= block.endWeek)?.id, "strength");
  assert.equal(resolvePlanningWeek("2026-03-17", "2026-03-18", 2), null);
  assert.equal(resolvePlanningWeek("2026-02-31", "2026-02-18", 2), null);
});

test("plans without dates use their recorded week and free sessions need no guide", () => {
  assert.equal(resolvePlanningWeek("2026-12-14", undefined, 4), 4);
  assert.equal(resolvePlanningWeek("2026-12-14", undefined, 0), null);
  assert.deepEqual(buildPlanningRoadmap([]), []);
  assert.equal(findLinkedPlanningSession([{ id: "free", date: "2026-12-14" }], occurrence("a")), undefined);
});

test("the suggested date respects the weekday and avoids dates before the plan starts", () => {
  assert.equal(getPlanningGuideDate("2026-12-16", 1, 0), "");
  assert.equal(getPlanningGuideDate("2026-12-16", 1, 5), "2026-12-19");
  assert.equal(getPlanningGuideDate("2026-12-16", 2, 0), "2026-12-21");
  assert.equal(getPlanningGuideDate(undefined, 2, 0), "");
});

test("rescheduling does not allow creating the same guide again or block another occurrence", () => {
  const rescheduled = { id: "moved", date: "2026-12-31", planningOrigin: occurrence("a") };
  assert.equal(findLinkedPlanningSession([rescheduled], occurrence("a")), rescheduled);
  assert.equal(findLinkedPlanningSession([rescheduled], occurrence("b")), undefined);
  assert.equal(findLinkedPlanningSession([rescheduled], occurrence("a", 4, 2)), undefined);
  assert.equal(findLinkedPlanningSession([rescheduled], { ...occurrence("a"), blockId: "other" }), undefined);
});

test("editing excludes only that record and leaves the saved guide unchanged", () => {
  const snapshot = { blockName: "Fuerza", sessionName: "A", sessionType: "Fuerza", sessionGoal: "Hipertrofia", emphasis: "Tren inferior" };
  const record = { id: "saved", planningOrigin: { ...occurrence("a"), guide: snapshot } };
  assert.equal(findLinkedPlanningSession([record], occurrence("a"), record.id), undefined);
  const duplicate = { ...record, id: "already-duplicated" };
  assert.equal(findLinkedPlanningSession([record, duplicate], occurrence("a"), record.id), duplicate);
  assert.deepEqual(findLinkedPlanningSession([record], occurrence("a", 4, 1))?.planningOrigin?.guide, snapshot);
});

test("retains a legacy occurrence when an earlier mesocycle changes duration", () => {
  const original = { id: "legacy", date: "2026-12-14", planningOrigin: { blockId: "strength", templateDayIndex: 0, weekNumber: 3 } };
  const blocks = [{ id: "base", durationWeeks: 2 }, { id: "strength", durationWeeks: 3 }];
  const resized = [{ id: "base", durationWeeks: 3 }, blocks[1]];
  const rows = preserveLegacyPlanningOrigins([original], blocks, resized);
  const [legacy] = getWeeklyGuideRows([day(0, "Fuerza")]);
  assert.deepEqual(rows[0], { ...original, planningOrigin: { ...original.planningOrigin, weekInBlock: 1 } });
  assert.equal(findLinkedPlanningSession(rows, occurrence(legacy.id, 4, 1)), rows[0]);
  assert.equal(findLinkedPlanningSession(rows, occurrence(legacy.id, 5, 2)), undefined);
  assert.equal(preserveLegacyPlanningOrigins(rows, resized, blocks)[0], rows[0]);
});

test("distinguishes actual execution from the plan and never interprets guidance notes as execution", () => {
  assert.equal(getPlanningOccurrenceStatus(), "Pendiente");
  assert.equal(getPlanningOccurrenceStatus({ status: "Planificada", notes: "Rodilla y tronco", cardioPlan: {} }), "Planificada");
  assert.equal(getPlanningOccurrenceStatus({}), "Pendiente");
  assert.equal(getPlanningOccurrenceStatus({ status: "Completada" }), "Realizada");
  assert.equal(getPlanningOccurrenceStatus({ status: "Planificada", actualDurationMinutes: 45 }), "Realizada");
  assert.equal(getPlanningOccurrenceStatus({ status: "Planificada", performedExercises: [{ reps: 6 }] }), "Planificada");
  assert.equal(getPlanningOccurrenceStatus({ status: "Planificada", cardioResult: {} }), "Planificada");
  assert.equal(getPlanningOccurrenceStatus({ cardioResult: { durationMinutes: 45 } }), "Realizada");
});

test("requires a mesocycle goal and name, type and goal in each weekly session", () => {
  assert.equal(getDefinedBlockGoal({ primaryObjective: "   " }), undefined);
  assert.equal(getDefinedBlockGoal({ primaryGoalId: "other", primaryObjective: "Otro" }), undefined);
  assert.equal(getDefinedBlockGoal({ primaryGoalId: "other", primaryGoalOther: "Tolerancia técnica" }), "Tolerancia técnica");
  assert.deepEqual(getMissingSessionFields(day(0, ""), {}), ["nombre", "tipo", "objetivo"]);
  assert.deepEqual(getMissingSessionFields({ ...day(0, "Fuerza"), sessionTypeId: "strength" }, {}), ["objetivo"]);
  assert.deepEqual(getMissingSessionFields({ ...day(0, "Técnica"), sessionTypeId: "other", sessionType: "Otro", sessionGoalId: "other", sessionGoal: "Otro" }, {}), ["tipo", "objetivo"]);
});

test("inherits a compatible objective and allows a different objective for the session", () => {
  const block = { primaryGoalId: "functional_hypertrophy" };
  const strength = { ...day(0, "Fuerza"), sessionTypeId: "strength" };
  assert.deepEqual(getSessionGoalChoice(strength, block), { id: "functional_hypertrophy", label: "Hipertrofia funcional", inherited: true });
  assert.deepEqual(getMissingSessionFields(strength, block), []);
  assert.equal(getSessionGoalChoice({ ...strength, sessionTypeId: "endurance" }, block), undefined);
  assert.deepEqual(getSessionGoalChoice({ ...strength, sessionGoalId: "max_strength" }, block), { id: "max_strength", label: "Fuerza máxima", inherited: false });
  assert.equal(getSessionGoalChoice({ ...strength, sessionGoalId: "other", sessionGoalOther: "Control excéntrico" }, block)?.label, "Control excéntrico");
  assert.equal(getSessionGoalChoice({ ...strength, sessionTypeId: "technique_motor_control" }, { primaryGoalId: "motor_control_technique" })?.id, "motor_control");
});

test("recognizes legacy goal text and endurance objectives without strength prescription", () => {
  assert.equal(getDefinedBlockGoal({ primaryObjective: "Objetivo anterior de la temporada" }), "Objetivo anterior de la temporada");
  const historic = { ...day(5, "Tirada"), sessionType: "Carrera", sessionGoal: "Resistencia específica" };
  assert.deepEqual(getMissingSessionFields(historic, {}), []);
  assert.equal(getSessionGoalChoice(historic)?.label, "Resistencia específica");
  assert.equal(getSessionTypeId(historic), "endurance");
  const endurance = { ...day(5, "Carrera fácil"), sessionTypeId: "endurance" };
  assert.equal(getSessionGoalChoice(endurance, { primaryObjective: "Base aeróbica" })?.id, "aerobic_base");
  assert.equal(getSessionPrescriptionKind("Cardio", "endurance"), "endurance");
  assert.equal(getSessionPrescriptionKind("Fuerza", "endurance"), undefined);
  assert.match(getEnduranceSessionGuidance("aerobic_base"), /duración.*modalidad/);
  assert.match(getEnduranceSessionGuidance("threshold"), /tramos.*recuperación/);
  assert.equal(getContextualStrengthPreset("aerobic_base", "accumulation"), undefined);
});

test("strength and hypertrophy reuse volume, effort and rest presets without assuming a phase", () => {
  assert.equal(getSessionPrescriptionKind("Fuerza", "strength"), "strength");
  const hypertrophy = getContextualStrengthPreset("hypertrophy");
  assert.equal(hypertrophy.roles.principal.seriesReferenceMin, "3");
  assert.equal(hypertrophy.roles.principal.effortScale, "rir");
  assert.equal(hypertrophy.roles.principal.restMinSeconds, "120");
  const strength = getContextualStrengthPreset("max_strength", "accumulation");
  assert.equal(strength.roles.principal.repsMax, "5");
  assert.equal(strength.roles.principal.restMinSeconds, "180");
  assert.equal(getContextualStrengthPreset("max_strength", "deload"), undefined);
});

test("saving the simplified plan preserves slots, prescriptions, guide IDs and existing sessions", () => {
  const defaults = { principal: { restMinSeconds: "90" } };
  const oldGuide = { ...day(0, "Guía anterior", "old"), notes: "Orientación histórica" };
  const oldBlock = { id: "strength", durationWeeks: 2, prescriptionDefaults: defaults, weeklyTemplate: [oldGuide] };
  const slots = [{ id: "archived-slot", dayIndex: 5, exerciseByBlock: { strength: "squat" } }];
  const sessions = [{
    id: "existing", date: "2026-12-17", planningOrigin: { ...occurrence("old", 1, 1) },
    plannedExercises: [{ id: "chosen", exerciseId: "squat", prescriptionSource: "default" }]
  }];
  const editableBlock = { ...oldBlock, weeklyTemplate: [{ ...oldGuide, emphasis: "Rodilla" }] };
  const result = preparePlanningGuideSave({ blocks: [oldBlock], exerciseSlots: slots, historicalNote: "record" }, [editableBlock], sessions);
  assert.equal(result.planning.blocks[0].weeklyTemplate[0].id, "old");
  assert.equal(result.planning.blocks[0].prescriptionDefaults, defaults);
  assert.equal(result.planning.exerciseSlots, slots);
  assert.equal(result.planning.historicalNote, "record");
  assert.equal(result.sessionRecords, sessions);
  assert.equal(findLinkedPlanningSession(result.sessionRecords, occurrence("old", 1, 1)), sessions[0]);
});

test("la revisión usa la semana vigente del bloque o su primera semana como referencia", () => {
  const block = { startWeek: 3, endWeek: 6 };
  assert.equal(getPlanningDisplayWeek(block, 5), 5);
  assert.equal(getPlanningDisplayWeek(block, 8), 3);
  assert.equal(getPlanningDisplayWeek(block, null), 3);
  const occurrence = { blockId: "base", weekNumber: 5, weekInBlock: 3, templateDayIndex: 0, templateSessionId: "lunes-a" };
  const moved = { id: "real", date: "2026-12-17", status: "Planificada", planningOrigin: occurrence };
  assert.equal(getPlanningOccurrenceStatus(findLinkedPlanningSession([moved], occurrence)), "Planificada");
  assert.equal(getPlanningOccurrenceStatus(findLinkedPlanningSession([moved], { ...occurrence, weekNumber: 6, weekInBlock: 4 })), "Pendiente");
  assert.equal(occurrence.templateDayIndex, 0);
});
