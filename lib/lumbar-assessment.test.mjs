import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getAssessmentCatalogTest } from "./assessment-catalog.ts";
import { isAssessmentReassessmentDue } from "./assessment-reassessment.ts";
import {
  getFunctionalAssessmentGroupKey, getFunctionalAssessmentHistory, getFunctionalAssessmentRegion,
  getFunctionalAssessmentSeries
} from "./functional-assessment-history.ts";
import { canSaveLumbarAssessment, describeLumbarAssessment, hasLumbarAssessmentResult, isLumbarOnlySchedule, updateLumbarPainLocations } from "./lumbar-assessment.ts";
import {
  getCompletedScheduledAssessmentIds, getScheduledAssessmentAlerts, getScheduledAssessmentItems, linkScheduledAssessmentResult,
  removeDeletedScheduledAssessmentLinks
} from "./scheduled-assessments.ts";

const record = (id, date, movements = {}, tasks = {}) => ({ id, date, movements, tasks });
const movement = (value, changes = {}) => ({
  performed: true,
  tolerance: "comfortable",
  measurement: { value, instrument: "inclinometer", unit: "°", position: "standing", setup: "Marcas A y B", ...changes }
});

test("el registro lumbar conserva movilidad, tareas personalizadas, condiciones y observaciones al reabrir", () => {
  const draft = record("lumbar-first", "2026-03-10", {
    flexion: { ...movement(32), limitations: "Movimiento más lento al final", discomfort: "Molestia leve al flexionar" },
    extension: { performed: false, tolerance: "stopped" }
  }, {
    sitToStand: { tolerance: "comfortable", repetitions: 4, heightCm: 45, loadKg: 0, setup: "Sin apoyo de brazos" },
    other: { name: "Subir escalón", tolerance: "discomfort", modifications: "Reducir altura", response: "Tolera la altura reducida" }
  });
  assert.equal(canSaveLumbarAssessment(draft), true);
  const reopened = JSON.parse(JSON.stringify(draft));
  assert.deepEqual(reopened, draft);
  const [entry] = getFunctionalAssessmentHistory("lumbar", [reopened]);
  assert.equal(entry.id, "lumbar-first");
  assert.deepEqual(describeLumbarAssessment(entry.assessment), [
    { id: "flexion", label: "Flexión de tronco", details: "Realizado · Sin molestias · 32 ° · Movimiento más lento al final · Molestia leve al flexionar" },
    { id: "extension", label: "Extensión", details: "No realizado · Interrumpida" },
    { id: "sitToStand", label: "Sentarse y levantarse de una silla", details: "Sin molestias · 0 kg de carga externa · 4 rep · 45 cm de altura · Sin apoyo de brazos" },
    { id: "other", label: "Subir escalón", details: "Con molestias · Reducir altura · Tolera la altura reducida" }
  ]);
  assert.equal(canSaveLumbarAssessment(record("blank", draft.date, { flexion: {} })), false);
  assert.equal(canSaveLumbarAssessment({ ...draft, tasks: { other: { name: " ", response: "Respuesta" } } }), false);
  assert.equal(canSaveLumbarAssessment(record("task", draft.date, {}, { hinge: { tolerance: "comfortable" } })), true);
});

test("el historial y la gráfica saltan configuraciones incompatibles y separan los lados", () => {
  const older = record("older", "2026-01-01", { rotationRight: movement(28), rotationLeft: movement(32) });
  const changedSetup = record("setup", "2026-02-02", { rotationRight: movement(45, { setup: "Otras marcas" }) });
  const changedInstrument = record("instrument", "2026-02-04", { rotationRight: movement(47, { instrument: "goniometer" }) });
  const distance = record("distance", "2026-02-06", { rotationRight: movement(6, { instrument: "tape", unit: "cm" }) });
  const changedProtocol = record("seated", "2026-02-08", { rotationRight: movement(40, { position: "seated" }) });
  const newest = record("newest", "2026-03-01", {
    rotationRight: movement(30, { setup: "  marcas  A y B " }), rotationLeft: movement(26)
  });
  const history = getFunctionalAssessmentHistory("lumbar", [newest, changedInstrument, changedSetup, changedProtocol, distance, older]);
  assert.deepEqual(history[0].changes.map(({ side, previousDate, delta }) => [side, previousDate, delta]), [
    ["right", older.date, 2], ["left", older.date, -6]
  ]);
  const series = getFunctionalAssessmentSeries(history);
  assert.equal(series.length, 6);
  assert.deepEqual(series.filter(({ entries }) => entries.length === 2).map(({ measure, entries }) =>
    [measure.side, entries.map(({ parsedValue }) => parsedValue)]), [["right", [28, 30]], ["left", [32, 26]]]);
  assert.ok(series.every(({ measure }) => !measure.preferHigher));
});

test("la gráfica excluye tareas, mediciones incompletas e intentos interrumpidos y conserva su registro", () => {
  const newest = record("newest", "2026-03-01", {
    flexion: movement(0),
    extension: movement(12, { setup: "" }),
    sideBendRight: { ...movement(19), performed: false },
    sideBendLeft: { ...movement(20), tolerance: "stopped" },
    rotationRight: movement(11, { unit: "cm" }),
    rotationLeft: movement(9, { instrument: undefined })
  }, { squat: { loadKg: 12, repetitions: 5, tolerance: "discomfort", modifications: "Reducir recorrido" } });
  const old = record("old", "2026-02-01", { flexion: movement(10) });
  const history = getFunctionalAssessmentHistory("lumbar", [old, newest]);
  const [series, ...other] = getFunctionalAssessmentSeries(history);
  assert.equal(other.length, 0);
  assert.equal(series.measure.label, "Flexión de tronco");
  assert.equal(series.measure.side, undefined);
  assert.deepEqual(series.entries.map(({ parsedValue }) => parsedValue), [10, 0]);
  assert.equal(history[0].changes[0].delta, -10);
  assert.equal(history[0].assessment.movements.sideBendLeft.measurement.value, 20);
  assert.equal(history[0].assessment.tasks.squat.loadKg, 12);
  assert.deepEqual(getFunctionalAssessmentSeries(getFunctionalAssessmentHistory("lumbar", [
    record("task", newest.date, {}, newest.tasks)
  ])), []);
});

test("Lumbar se reconoce en catálogo, planificación, reevaluaciones y avisos", () => {
  const scheduled = { id: "s1", date: "2026-03-10", type: "reassessment", testIds: ["lumbar"] };
  const key = getFunctionalAssessmentGroupKey("lumbar");
  assert.equal(getAssessmentCatalogTest("lumbar").mode, "lumbar");
  assert.equal(getFunctionalAssessmentRegion(key), "lumbar");
  assert.equal(getFunctionalAssessmentRegion("functional-assessment|hip"), "hip");
  assert.equal(isLumbarOnlySchedule(scheduled), true);
  assert.equal(isLumbarOnlySchedule({ ...scheduled, testIds: [], region: " Lumbar ", categoryId: "functionality" }), true);
  assert.equal(isLumbarOnlySchedule({ ...scheduled, testIds: ["lumbar", "ankle"] }), false);
  assert.equal(isLumbarOnlySchedule({ ...scheduled, testIds: ["ankle"], region: "Lumbar" }), false);
  assert.equal(isAssessmentReassessmentDue(scheduled.date, undefined, new Date(2026, 2, 8)), true);
  const client = { id: "client", name: "Prueba", planning: { scheduledAssessments: [scheduled] } };
  const functional = record("l1", scheduled.date, { flexion: { performed: true, tolerance: "discomfort" } });
  const outcome = linkScheduledAssessmentResult(functional, scheduled.id, [scheduled], hasLumbarAssessmentResult(functional));
  const reopened = JSON.parse(JSON.stringify(outcome));
  const next = { ...client, lumbarAssessments: [reopened] };
  assert.deepEqual([...getCompletedScheduledAssessmentIds(next)], [scheduled.id]);
  assert.equal(getScheduledAssessmentItems([next])[0].completed, true);
  assert.deepEqual(getScheduledAssessmentAlerts(getScheduledAssessmentItems([next]), scheduled.date), []);
  const [unlinked] = removeDeletedScheduledAssessmentLinks([reopened], new Set([scheduled.id]));
  assert.equal(unlinked.scheduledAssessmentId, undefined);
  assert.equal(unlinked.id, reopened.id);
  assert.deepEqual(unlinked.movements, reopened.movements);
});

test("los registros parciales y solo de alarma dejan la cita pendiente y se conservan los clientes antiguos", () => {
  const scheduled = { id: "s1", date: "2026-03-10", type: "initial", region: "Lumbar" };
  const alarm = { ...record("a1", scheduled.date), alarmReported: true, alarmNotes: "Se interrumpió la sesión" };
  assert.equal(canSaveLumbarAssessment(alarm), true);
  const partialRecords = [
    alarm,
    record("skipped", scheduled.date, { flexion: { performed: false, limitations: "Sin espacio" } }),
    record("performed-only", scheduled.date, { flexion: { performed: true } }),
    record("measurement-without-setup", scheduled.date, { flexion: { performed: true, measurement: movement(15, { setup: "" }).measurement } }),
    record("stopped-movement", scheduled.date, { flexion: { performed: true, tolerance: "stopped" } }),
    record("modification-only", scheduled.date, {}, { squat: { modifications: "Reducir altura" } }),
    record("stopped-task", scheduled.date, {}, { squat: { tolerance: "stopped", response: "No pudo completar" } })
  ];
  for (const partial of partialRecords) {
    assert.equal(canSaveLumbarAssessment(partial), true, partial.id);
    assert.equal(hasLumbarAssessmentResult(partial), false, partial.id);
    const saved = linkScheduledAssessmentResult(partial, scheduled.id, [scheduled], hasLumbarAssessmentResult(partial));
    assert.deepEqual(saved, partial, partial.id);
  }
  assert.equal(hasLumbarAssessmentResult(record("measured", scheduled.date, { flexion: { performed: true, measurement: movement(15).measurement } })), true);
  assert.equal(hasLumbarAssessmentResult(record("observed-task", scheduled.date, {}, { squat: { response: "Completa con apoyo" } })), true);
  const legacy = { id: "legacy", name: "Prueba", planning: { scheduledAssessments: [scheduled] }, hipAssessments: [{ scheduledAssessmentId: "hip-old" }] };
  assert.deepEqual([...getCompletedScheduledAssessmentIds(legacy)], ["hip-old"]);
  assert.equal(getScheduledAssessmentItems([legacy])[0].completed, false);
  assert.deepEqual(getFunctionalAssessmentHistory("lumbar", legacy.lumbarAssessments ?? []), []);
});

test("las vistas usan el historial y la gráfica regionales y conservan la navegación de reevaluación", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const modal = readFileSync(new URL("../components/coach/coach-lumbar-assessment.tsx", import.meta.url), "utf8");
  assert.match(page, /getFunctionalAssessmentHistory\("lumbar", client\?\.lumbarAssessments \?\? \[\]\)/);
  assert.match(page, /isLumbarOnlySchedule\(schedule\)/);
  assert.match(page, /lumbarAssessments: \[linked, /);
  assert.match(page, /updateLumbarPainLocations\(record, assessment\.painLocations/);
  assert.match(page, /<FunctionalAssessmentEvolution history=\{lumbarHistory\}/);
  assert.match(page, /Próxima reevaluación · \{formatAssessmentReassessmentPeriod/);
  assert.match(modal, /readOnly \? evolution : null/);
  assert.match(modal, /solicita valoración sanitaria/);
});

test("la localización lumbar admite selección múltiple y se muestra al reabrir el historial", () => {
  const draft = record("zones", "2026-03-10");
  const selected = updateLumbarPainLocations(draft, ["right", "center", "left", "right"]);
  assert.deepEqual(selected.painLocations, ["left", "center", "right"]);
  assert.equal(canSaveLumbarAssessment(selected), true);
  assert.equal(hasLumbarAssessmentResult(selected), false);
  const planned = { id: "p1", date: draft.date, type: "followUp", region: "Lumbar" };
  const saved = linkScheduledAssessmentResult(selected, planned.id, [planned], hasLumbarAssessmentResult(selected));
  const [history] = getFunctionalAssessmentHistory("lumbar", [JSON.parse(JSON.stringify(saved))]);
  assert.equal(history.assessment.scheduledAssessmentId, undefined);
  assert.deepEqual(history.assessment.painLocations, selected.painLocations);
  assert.deepEqual(history.measures, []);
  assert.deepEqual(describeLumbarAssessment(history.assessment), [{
    id: "pain-locations", label: "Localización",
    details: "Zona lumbar izquierda · Zona lumbar central · Zona lumbar derecha"
  }]);
  assert.equal("painLocations" in draft, false);
  assert.deepEqual(describeLumbarAssessment(draft), []);
});

test("editar y borrar localizaciones conserva el resultado y el vínculo de una cita anterior", () => {
  const legacy = { ...record("legacy", "2026-03-10", { flexion: movement(24) }), scheduledAssessmentId: "p1" };
  const edited = updateLumbarPainLocations(legacy, ["left", "center"]);
  assert.deepEqual(edited, { ...legacy, painLocations: ["left", "center"] });
  const corrected = updateLumbarPainLocations(JSON.parse(JSON.stringify(edited)), ["right"]);
  assert.deepEqual(corrected, { ...legacy, painLocations: ["right"] });
  const cleared = updateLumbarPainLocations(corrected, []);
  assert.deepEqual(JSON.parse(JSON.stringify(cleared)), legacy);
  assert.equal(hasLumbarAssessmentResult(cleared), true);
  assert.deepEqual([...getCompletedScheduledAssessmentIds({
    id: "client", name: "Prueba", planning: {}, lumbarAssessments: [cleared]
  })], ["p1"]);
});
