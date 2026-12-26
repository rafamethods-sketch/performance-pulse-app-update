import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getScheduledAssessmentAlerts, getScheduledAssessmentItems, linkScheduledAssessmentResult } from "./scheduled-assessments.ts";
import test from "node:test";
import { captureHipHopReference, getHipDomainStatuses } from "./hip-assessment.ts";
import {
  getFunctionalAssessmentGroupKey,
  getFunctionalAssessmentRegion,
  getFunctionalAssessmentHistory,
  getFunctionalAssessmentSeries
} from "./functional-assessment-history.ts";

function ankle(id, date, right, left) {
  return {
    anchorTask: "Sentadilla",
    control: { anteriorLeft: null, anteriorRight: null, posterolateralLeft: null, posterolateralRight: null, posteromedialLeft: null, posteromedialRight: null },
    date,
    id,
    performance: { left: null, right: null },
    rom: { left, right },
    strength: { left: null, right: null }
  };
}

function knee(id, date, method, unit, right, left) {
  return {
    control: {},
    date,
    id,
    performance: { left: null, right: null },
    rom: { extensionLeft: null, extensionRight: null, flexionLeft: null, flexionRight: null },
    strength: { left, method, right, unit }
  };
}

test("regional V1 history preserves IDs, records and source order", () => {
  const records = [ankle("ankle-new", "2026-02-01", 11, 10), ankle("ankle-old", "2026-01-01", 9, 8)];
  const snapshot = structuredClone(records);
  const history = getFunctionalAssessmentHistory("ankle", records);

  assert.deepEqual(records, snapshot);
  assert.deepEqual(history.map((item) => item.id), ["ankle-new", "ankle-old"]);
  assert.equal(history[0].assessment, records[0]);
  assert.equal(getFunctionalAssessmentGroupKey("ankle"), "functional-assessment|ankle");
});

test("comparable measurements retain side, protocol and unit", () => {
  const history = getFunctionalAssessmentHistory("ankle", [
    ankle("new", "2026-02-01", 11, 7),
    ankle("old", "2026-01-01", 9, 8)
  ]);

  assert.deepEqual(history[0].changes.map(({ key, previousValue, value, delta, unit }) => ({ key, previousValue, value, delta, unit })), [
    { key: "knee-to-wall:right", previousValue: 9, value: 11, delta: 2, unit: "cm" },
    { key: "knee-to-wall:left", previousValue: 8, value: 7, delta: -1, unit: "cm" }
  ]);
});

test("different methods or units never produce a longitudinal change", () => {
  const differentMethod = getFunctionalAssessmentHistory("knee", [
    knee("new", "2026-02-01", "machine", "kg", 40, 38),
    knee("old", "2026-01-01", "dynamometer", "kg", 35, 34)
  ]);
  const differentUnit = getFunctionalAssessmentHistory("knee", [
    knee("new", "2026-02-01", "machine", "N", 400, 380),
    knee("old", "2026-01-01", "machine", "kg", 40, 38)
  ]);

  assert.equal(differentMethod[0].changes.length, 0);
  assert.equal(differentUnit[0].changes.length, 0);
});

test("missing and unitless V1 values remain stored but are not compared", () => {
  const current = ankle("new", "2026-02-01", null, 8);
  current.performance = { right: 140, left: 130 };
  const previous = ankle("old", "2026-01-01", 9, 7);
  previous.performance = { right: 130, left: 120 };
  const history = getFunctionalAssessmentHistory("ankle", [current, previous]);

  assert.deepEqual(history[0].changes.map((change) => change.key), ["knee-to-wall:left"]);
  assert.equal(history[0].assessment.performance.right, 140);
});

test("una reevaluación regional abre su ficha y conserva el vínculo del resultado programado", () => {
  const planned = { id: "planned", date: "2026-12-17", type: "reassessment" };
  const result = linkScheduledAssessmentResult(ankle("result", planned.date, 10, 11), planned.id, [planned], true);
  const [history] = getFunctionalAssessmentHistory("ankle", [JSON.parse(JSON.stringify(result))]);
  const key = getFunctionalAssessmentGroupKey("ankle");
  assert.equal(getFunctionalAssessmentRegion(key), "ankle");
  assert.equal(getFunctionalAssessmentRegion("fuerza|test|kg"), undefined);
  assert.equal(history.id, "result");
  assert.equal(history.assessment.scheduledAssessmentId, planned.id);
  const client = { id: "client", name: "Prueba", planning: { scheduledAssessments: [planned] }, ankleAssessments: [history.assessment] };
  assert.deepEqual(getScheduledAssessmentAlerts(getScheduledAssessmentItems([client]), "2026-12-18"), []);
  assert.equal(getScheduledAssessmentAlerts(getScheduledAssessmentItems([{ ...client, ankleAssessments: [] }]), "2026-12-18")[0].status, "Atrasada");
  const page = readFileSync(new URL("../app/page.tsx", import.meta.url), "utf8");
  const attention = readFileSync(new URL("../components/coach/coach-attention-center.tsx", import.meta.url), "utf8");
  assert.match(page, /id=\{\x60assessment-result-\$\{getFunctionalAssessmentGroupKey\(region\)\}\x60\}/);
  assert.match(page, /resultFocusKey = focusedFunctionalKey \?\? recentFocusKey/);
  assert.match(attention, /if \(region\) return functionalAssessmentRegionLabels\[region\]/);
});

function hip(id, date, rotation, context, strength = {}) {
  return {
    id,
    date,
    tolerance: {},
    rom: {
      flexionLeft: null, flexionRight: null,
      internalRotationLeft: rotation?.left ?? null, internalRotationRight: rotation?.right ?? null,
      externalRotationLeft: null, externalRotationRight: null,
      context: context ? { internalRotation: context } : undefined
    },
    strength,
    control: {}
  };
}

test("Cadera guarda una copia de la referencia bilateral de Rodilla que realmente utilizó", () => {
  const withHop = (id, date, right, left) => ({ ...knee(id, date), performance: { right, left } });
  const future = withHop("future", "2026-03-01", 100, 100);
  const recent = withHop("selected", "2026-02-01", 130, 100);
  const incomplete = withHop("partial", "2026-02-15", 150, null);
  const old = withHop("old", "2026-01-01", 120, 110);
  const assessment = hip("hip-one", "2026-02-20");
  const reference = captureHipHopReference([old, future, incomplete, recent], assessment.date);
  assert.deepEqual(reference, {
    assessmentId: "selected", date: recent.date, right: 130, left: 100,
    source: "knee", test: "single-leg-hop-for-distance"
  });
  const planned = { id: "planned-hip", date: assessment.date, type: "reassessment" };
  const saved = linkScheduledAssessmentResult({ ...assessment, hopReference: reference }, planned.id, [planned], true);
  recent.performance.left = 130;
  const [reopened] = getFunctionalAssessmentHistory("hip", [JSON.parse(JSON.stringify(saved))]);
  assert.equal(getHipDomainStatuses(reopened.assessment).performance, "finding");
  assert.deepEqual(reopened.assessment.hopReference, reference);
  assert.equal(reopened.assessment.scheduledAssessmentId, planned.id);
  assert.equal(reopened.id, "hip-one");
  assert.equal(captureHipHopReference([future, incomplete], assessment.date), undefined);
  const [historical] = getFunctionalAssessmentHistory("hip", [assessment]);
  assert.equal(getHipDomainStatuses(historical.assessment).performance, "incomplete");
  assert.equal("hopReference" in historical.assessment, false);
});

test("Cadera compara con la última medición compatible de cada lado y conserva los registros incompletos", () => {
  const setup = { position: "Sentado, 90°", instrument: "Goniómetro" };
  const newest = hip("new", "2026-05-01", { right: 35, left: 36 }, { position: " sentado,   90° ", instrument: "goniómetro" });
  const history = getFunctionalAssessmentHistory("hip", [
    hip("other-position", "2026-04-04", { right: 99, left: 99 }, { ...setup, position: "Decúbito" }),
    hip("oldest", "2026-01-02", { right: 20, left: 30 }, setup),
    newest,
    hip("other-instrument", "2026-04-03", { right: 90, left: 90 }, { ...setup, instrument: "Inclinómetro" }),
    hip("legacy", "2026-04-02", { right: 80, left: 80 }),
    hip("right-only", "2026-02-01", { right: 32 }, setup),
    hip("partial-setup", "2026-04-01", { left: 50 }, { position: setup.position })
  ]);
  assert.deepEqual(history[0].changes.map(({ side, previousValue, previousDate, delta }) => [side, previousValue, previousDate, delta]), [
    ["right", 32, "2026-02-01", 3],
    ["left", 30, "2026-01-02", 6]
  ]);
  assert.equal(history.find(({ id }) => id === "legacy").assessment.rom.internalRotationRight, 80);
  assert.equal(history.find(({ id }) => id === "legacy").changes.length, 0);
  assert.deepEqual(getFunctionalAssessmentSeries(history).map(({ measure, entries }) => [measure.side, entries.map(({ parsedValue }) => parsedValue)]), [
    ["right", [20, 32, 35]],
    ["left", [30, 36]],
    ["right", [90]],
    ["left", [90]],
    ["right", [99]],
    ["left", [99]]
  ]);
});

test("las series de fuerza de Cadera separan método, unidad y configuración", () => {
  const context = { position: "Sentado", instrument: "Dinamómetro A" };
  const record = (id, date, method, unit, right, setup = context) =>
    hip(id, date, undefined, undefined, { abduction: { method, unit, right, left: null, context: setup } });
  const history = getFunctionalAssessmentHistory("hip", [
    record("new", "2026-04-01", "dynamometer", "N", 120),
    record("isometric", "2026-03-01", "isometric", "N", 50),
    record("no-unit", "2026-02-15", "dynamometer", "", 80),
    record("kg", "2026-02-01", "dynamometer", "kg", 13),
    record("invalid-date", "2026-02-30", "dynamometer", "N", 45),
    record("old", "2026-01-01", "dynamometer", "N", 100)
  ]);
  assert.equal(history[0].changes[0].previousValue, 100);
  assert.equal(history[0].changes[0].delta, 20);
  assert.deepEqual(getFunctionalAssessmentSeries(history).map(({ entries }) => entries.map(({ parsedValue }) => parsedValue)), [[100, 120], [13], [50]]);
  assert.equal(history.find(({ id }) => id === "invalid-date").assessment.strength.abduction.right, 45);
});

test("Tobillo y Rodilla saltan registros incompatibles y mantienen sus protocolos actuales", () => {
  const ankleHistory = getFunctionalAssessmentHistory("ankle", [
    ankle("same-day-newest", "2026-03-01", 12, 9),
    ankle("same-day-older", "2026-03-01", 11, null),
    ankle("empty", "2026-02-01", null, null),
    ankle("old", "2026-01-01", 9, 7)
  ]);
  assert.deepEqual(ankleHistory[0].changes.map(({ previousValue }) => previousValue), [11, 7]);
  const kneeHistory = getFunctionalAssessmentHistory("knee", [
    knee("new", "2026-03-01", "machine", "kg", 30, 31),
    knee("other", "2026-02-01", "dynamometer", "kg", 15, 16),
    knee("old", "2026-01-01", "machine", "kg", 21, 22)
  ]);
  assert.deepEqual(kneeHistory[0].changes.map(({ delta }) => delta), [9, 9]);
  assert.equal(getFunctionalAssessmentSeries(kneeHistory).length, 4);
});
