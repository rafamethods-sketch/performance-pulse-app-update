import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getAssessmentCatalogTest } from "./assessment-catalog.ts";
import { formatAssessmentReassessmentPeriod, isAssessmentReassessmentDue } from "./assessment-reassessment.ts";
import {
  getFunctionalAssessmentGroupKey, getFunctionalAssessmentHistory, getFunctionalAssessmentRegion,
  getFunctionalAssessmentSeries
} from "./functional-assessment-history.ts";
import {
  canSaveShoulderAssessment, describeShoulderAssessment, hasShoulderAssessmentResult,
  isScapularAssessmentComplete, isShoulderOnlySchedule, saveShoulderAssessment
} from "./shoulder-assessment.ts";
import {
  getCompletedScheduledAssessmentIds, getScheduledAssessmentAlerts, getScheduledAssessmentItems,
  linkScheduledAssessmentResult, removeDeletedScheduledAssessmentLinks
} from "./scheduled-assessments.ts";

const record = (id, date, mobility = {}, scapular) => ({ id, date, mobility, scapular });
const measured = (degrees, context = {}) => ({
  tolerance: "comfortable",
  measurement: { degrees, method: "free", instrument: "goniometer", position: "seated", protocol: "Codo a 90°", ...context }
});
const observed = (protocol, loadLbPerHand) => ({
  protocol,
  loadLbPerHand,
  movements: {
    flexion: { repetitions: 5, sides: { right: { outcome: "none" }, left: { outcome: "visible", findings: ["medialBorder"] } } },
    abduction: { repetitions: 5, sides: { right: { outcome: "inconclusive" }, left: { outcome: "none", notes: "Descenso regular" } } }
  }
});

test("Hombro conserva movilidad por lado y Escápula conserva protocolo, carga y observaciones al reabrir", () => {
  const draft = record("shoulder-1", "2026-03-15", {
    flexion: { right: { ...measured(130), limitations: "Compensa al final" }, left: { tolerance: "discomfort" } },
    extension: { right: { tolerance: "stopped" } }
  }, observed("sdt-loaded-v1", 5));
  assert.equal(canSaveShoulderAssessment(draft), true);
  assert.equal(hasShoulderAssessmentResult(draft), true);
  const reopened = JSON.parse(JSON.stringify(draft));
  assert.deepEqual(reopened, draft);
  const [entry] = getFunctionalAssessmentHistory("shoulder", [reopened]);
  assert.equal(entry.id, draft.id);
  assert.deepEqual(entry.measures.map(({ key, value }) => [key, value]), [["flexion:right", 130]]);
  const rows = describeShoulderAssessment(entry.assessment);
  assert.match(rows.find(({ id }) => id === "flexion:right").details, /130°.*Compensa al final/);
  assert.match(rows.find(({ id }) => id === "scapular:flexion").details, /Protocolo con carga.*5 lb por mano.*5\/5 rep.*Derecha: Sin alteración visible.*Izquierda: Alteración visible.*borde medial/);
  assert.match(rows.find(({ id }) => id === "scapular:abduction").details, /No concluyente.*Descenso regular/);
});

test("la gráfica de movilidad separa movimiento, lado, método, instrumento, posición y montaje", () => {
  const earlier = record("earlier", "2026-01-01", { internalRotation: { right: measured(40), left: measured(32) } });
  const between = [
    record("method", "2026-02-01", { internalRotation: { right: measured(15, { method: "stabilized" }) } }),
    record("instrument", "2026-02-02", { internalRotation: { right: measured(16, { instrument: "inclinometer" }) } }),
    record("position", "2026-02-03", { internalRotation: { right: measured(17, { position: "supine" }) } }),
    record("protocol", "2026-02-04", { internalRotation: { right: measured(18, { protocol: "Codo al costado" }) } }),
    record("other-movement", "2026-02-05", { externalRotation: { right: measured(19) } }),
    record("incomplete", "2026-02-06", { internalRotation: { right: measured(20, { protocol: " " }) } })
  ];
  const newest = record("newest", "2026-03-01", {
    internalRotation: { right: measured(46, { protocol: "  codo   a 90° " }), left: measured(27) }
  });
  const history = getFunctionalAssessmentHistory("shoulder", [newest, ...between, earlier]);
  assert.deepEqual(history[0].changes.map(({ side, previousDate, unit, delta }) => [side, previousDate, unit, delta]), [
    ["right", earlier.date, "°", 6], ["left", earlier.date, "°", -5]
  ]);
  const series = getFunctionalAssessmentSeries(history);
  assert.equal(series.length, 7);
  assert.deepEqual(series.filter(({ entries }) => entries.length === 2).map(({ measure, entries }) =>
    [measure.side, entries.map(({ parsedValue }) => parsedValue)]), [["right", [40, 46]], ["left", [32, 27]]]);
  assert.ok(series.every(({ measure }) => !measure.preferHigher));
});

test("el registro escapular diferencia protocolos sin convertir observaciones en medidas ni cambios", () => {
  const loaded = record("loaded", "2026-01-01", {}, observed("sdt-loaded-v1", 3));
  const unloaded = record("unloaded", "2026-02-01", {}, observed("sdt-unloaded-v1", 0));
  const history = getFunctionalAssessmentHistory("shoulder", [loaded, unloaded]);
  assert.deepEqual(history.map(({ id }) => id), ["unloaded", "loaded"]);
  assert.ok(history.every(({ changes, measures }) => !changes.length && !measures.length));
  assert.deepEqual(getFunctionalAssessmentSeries(history), []);
  assert.match(describeShoulderAssessment(history[0].assessment)[0].details, /Variante sin carga/);
  assert.match(describeShoulderAssessment(history[1].assessment)[0].details, /Protocolo con carga.*3 lb por mano/);
});

test("la observación escapular requiere ambas elevaciones completas, ambos lados y la carga del protocolo", () => {
  const full = observed("sdt-loaded-v1", 3);
  assert.equal(isScapularAssessmentComplete(full), true);
  assert.equal(isScapularAssessmentComplete(observed("sdt-loaded-v1", 5)), true);
  assert.equal(isScapularAssessmentComplete(observed("sdt-unloaded-v1", 0)), true);
  assert.equal(isScapularAssessmentComplete(observed("sdt-unloaded-v1", 3)), false);
  assert.equal(isScapularAssessmentComplete(observed("sdt-loaded-v1", 0)), false);
  assert.equal(isScapularAssessmentComplete(observed("sdt-loaded-v1", undefined)), false);
  const partial = { ...full, movements: { ...full.movements, flexion: { ...full.movements.flexion, repetitions: 3 } } };
  const missingSide = { ...full, movements: { ...full.movements, flexion: { repetitions: 5, sides: { right: { outcome: "visible" } } } } };
  for (const scapular of [partial, missingSide]) {
    const saved = record("partial", "2026-03-01", {}, scapular);
    assert.equal(canSaveShoulderAssessment(saved), true);
    assert.equal(hasShoulderAssessmentResult(saved), false);
  }
  const stopped = record("stopped", "2026-03-01", { abduction: { right: { ...measured(17), tolerance: "stopped" } } });
  assert.equal(canSaveShoulderAssessment(stopped), true);
  assert.equal(hasShoulderAssessmentResult(stopped), false);
  assert.deepEqual(getFunctionalAssessmentSeries(getFunctionalAssessmentHistory("shoulder", [stopped])), []);
});

test("las citas y reevaluaciones conservan resultados antiguos y solo se completan con un resultado de Hombro", () => {
  const planned = { id: "p1", date: "2026-03-05", type: "reassessment", testIds: ["shoulder"] };
  const groupKey = getFunctionalAssessmentGroupKey("shoulder");
  assert.equal(getFunctionalAssessmentRegion(groupKey), "shoulder");
  assert.equal(getAssessmentCatalogTest("shoulder").mode, "shoulder");
  assert.equal(isShoulderOnlySchedule(planned), true);
  assert.equal(isShoulderOnlySchedule({ ...planned, testIds: [], region: " Escápula " }), true);
  assert.equal(isShoulderOnlySchedule({ ...planned, testIds: ["shoulder", "lumbar"] }), false);
  assert.equal(isShoulderOnlySchedule({ ...planned, testIds: ["lumbar"], region: "Hombro" }), false);
  assert.equal(isAssessmentReassessmentDue(planned.date, undefined, new Date(2026, 2, 4)), true);
  assert.equal(formatAssessmentReassessmentPeriod(planned.date), planned.date);
  const client = {
    id: "client", name: "Prueba", planning: { scheduledAssessments: [planned] },
    ankleAssessments: [{ scheduledAssessmentId: "old-ankle" }],
    kneeAssessments: [{ scheduledAssessmentId: "old-knee" }],
    hipAssessments: [{ scheduledAssessmentId: "old-hip" }],
    lumbarAssessments: [{ scheduledAssessmentId: "old-lumbar" }]
  };
  const partial = { ...record("partial", planned.date), notes: "Prueba pendiente" };
  const pending = linkScheduledAssessmentResult(partial, planned.id, [planned], hasShoulderAssessmentResult(partial));
  assert.equal(pending.scheduledAssessmentId, undefined);
  assert.equal(getScheduledAssessmentItems([{ ...client, shoulderAssessments: [pending] }])[0].completed, false);
  const result = record("result", planned.date, { flexion: { left: { tolerance: "discomfort" } } });
  const linked = linkScheduledAssessmentResult(result, planned.id, [planned], hasShoulderAssessmentResult(result));
  const completeClient = { ...client, shoulderAssessments: [JSON.parse(JSON.stringify(linked))] };
  assert.deepEqual([...getCompletedScheduledAssessmentIds(completeClient)], ["old-ankle", "old-knee", "old-hip", "old-lumbar", planned.id]);
  assert.deepEqual(getScheduledAssessmentAlerts(getScheduledAssessmentItems([completeClient]), planned.date), []);
  const [unlinked] = removeDeletedScheduledAssessmentLinks(completeClient.shoulderAssessments, new Set([planned.id]));
  assert.equal(unlinked.id, result.id);
  assert.deepEqual(unlinked.mobility, result.mobility);
  assert.equal(unlinked.scheduledAssessmentId, undefined);
});

test("Hombro y Escápula usan el mismo diálogo y gráfico regional que Lumbar", () => {
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const modal = readFileSync(new URL("../components/coach/coach-shoulder-assessment.tsx", import.meta.url), "utf8");
  const lumbar = readFileSync(new URL("../components/coach/coach-lumbar-assessment.tsx", import.meta.url), "utf8");
  assert.match(page, /isShoulderOnlySchedule\(schedule\)/);
  assert.match(page, /shoulderAssessments: saved/);
  assert.match(page, /assessment: linkedShoulderAssessment/);
  assert.match(modal, /Editar valoración/);
  assert.match(page, /<FunctionalAssessmentEvolution history=\{shoulderHistory\}/);
  assert.match(modal, /<FunctionalAssessmentDialog/);
  assert.match(lumbar, /<FunctionalAssessmentDialog/);
});

test("la valoración vinculada se edita sin duplicados al rehidratar el cliente y conserva su cita", () => {
  const planned = { id: "p1", date: "2026-03-05", type: "followUp", testIds: ["shoulder"] };
  const draft = record("edit-1", planned.date, { flexion: { right: measured(120) } }, observed("sdt-loaded-v1", 3));
  const created = saveShoulderAssessment([], draft, planned.id, [planned]);
  const client = {
    id: "client", name: "Prueba", planning: { scheduledAssessments: [planned] },
    shoulderAssessments: created,
    assessmentPreferences: { reassessmentDates: { [getFunctionalAssessmentGroupKey("shoulder")]: "2026-04-04" } }
  };
  const reload = JSON.parse(JSON.stringify(client));
  const [reopened] = reload.shoulderAssessments;
  assert.equal(reopened.scheduledAssessmentId, planned.id);
  const changed = { ...reopened, date: "2026-04-01", notes: "Ajuste de registro", mobility: { flexion: { right: measured(125) } } };
  const saved = saveShoulderAssessment(reload.shoulderAssessments, changed, null, [planned]);
  assert.equal(saved.length, 1);
  assert.deepEqual(saved[0], { ...changed, date: planned.date, scheduledAssessmentId: planned.id });
  assert.equal(reopened.mobility.flexion.right.measurement.degrees, 120);
  const restored = JSON.parse(JSON.stringify({ ...reload, shoulderAssessments: saved }));
  assert.equal(getScheduledAssessmentItems([restored])[0].completed, true);
  assert.equal(getFunctionalAssessmentHistory("shoulder", restored.shoulderAssessments)[0].measures[0].value, 125);
  assert.deepEqual(restored.assessmentPreferences, client.assessmentPreferences);
  const incompleteEdit = { ...reopened, notes: "Pendiente", mobility: {}, scapular: undefined };
  assert.equal(saveShoulderAssessment(saved, incompleteEdit, null, [planned]), undefined);
});
