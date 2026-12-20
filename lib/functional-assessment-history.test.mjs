import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { getScheduledAssessmentAlerts, getScheduledAssessmentItems, linkScheduledAssessmentResult } from "./scheduled-assessments.ts";
import test from "node:test";
import {
  getFunctionalAssessmentGroupKey,
  getFunctionalAssessmentRegion,
  getFunctionalAssessmentHistory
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
