import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { resolve, dirname } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import ts from "typescript";
import {
  formatDropSetResult,
  formatExternalVolume,
  getDropSegmentError,
  getDropSetPlan,
  getDropSetCompanionTargets,
  getGeneralSetFieldVisibility,
  getDropSetState,
  getExternalVolume,
  getPrescribedRepsBounds,
  getPrescribedSetCount,
  getRecordedSetReps,
  getSetStructureError,
  getSetTargets,
  isCompletedSet,
  readDropSegments,
  sumExternalVolume,
  updateSeriesTarget
} from "./session-set-methods.ts";
import { getPlannedRepetitionTotal } from "./training-prescription.ts";
import { isContextualPrescriptionComplete } from "./session-prescription.ts";
import { getExerciseGroupMethodHelp, getNextGroupSet } from "./session-exercise-groups.ts";
import { getExerciseGroupRest, getExerciseGroupRestDefaults, refreshAutomaticGroupRests } from "./session-rest-defaults.ts";

test("structured methods show general fields only when they still govern the set", () => {
  assert.deepEqual(getGeneralSetFieldVisibility("straight"), { reps: true, load: true });
  assert.deepEqual(getGeneralSetFieldVisibility("cluster"), { reps: false, load: true });
  for (const method of ["ascending", "descending", "drop_set"]) {
    assert.deepEqual(getGeneralSetFieldVisibility(method), { reps: false, load: false });
  }
  assert.equal(isContextualPrescriptionComplete({ exerciseSearch: "Press", setMethod: "cluster", sets: "2", rest: "01:00" }), true);
});

test("series-specific blank values and inherited historical targets survive save and reopen", () => {
  const historical = { setMethod: "ascending", sets: "3", reps: "8", load: "40", plannedSetLoads: [40, 50, 60] };
  const draft = { ...historical, ...updateSeriesTarget(historical, 2, "reps", "") };
  const reopened = JSON.parse(JSON.stringify(draft));
  assert.deepEqual([1, 2, 3].map((number) => getSetTargets(reopened, number)), [
    { load: 40, reps: "8" }, { load: 50, reps: "" }, { load: 60, reps: "8" }
  ]);
  assert.equal(reopened.reps, "8");
  assert.equal(reopened.load, "40");
  assert.equal(getSetTargets({ ...reopened, setMethod: "straight" }, 2).reps, "8");
  assert.equal(getSetTargets({ ...reopened, setMethod: "cluster" }, 2).load, "40");
  assert.match(source("app/page.tsx"), /seriesTargetsExplicit: exercise\.seriesTargetsExplicit/);
});

test("normal drop-set companion rows use their own targets and retain old exercise values", () => {
  const draft = { ...prescription, plannedSetLoads: [25, 30, 35] };
  const reopened = JSON.parse(JSON.stringify({ ...draft, ...updateSeriesTarget(draft, 2, "load", "52.5") }));
  assert.deepEqual(getDropSetCompanionTargets(reopened).map(({ setNumber, target }) => [setNumber, target]), [
    [1, "60 kg × 8 reps"], [2, "52.5 kg × 8 reps"]
  ]);
  assert.equal(getSetTargets(reopened, 2).load, "52.5");
  assert.equal(reopened.plannedLoad, 60);
  assert.deepEqual(reopened.plannedSetLoads, [25, 30, 35]);
  assert.deepEqual(getDropSetPlan(reopened, 3), plan);
});

test("Biserie defaults to zero between exercises while configured rests are preserved", () => {
  const rests = ["00:30", "02:00"];
  const defaults = getExerciseGroupRestDefaults(rests, "superset");
  assert.deepEqual(defaults, { restBetweenExercises: "00:00", restBetweenRounds: "02:00" });
  const group = { method: "superset", ...defaults };
  assert.equal(getExerciseGroupRest(group, false, "00:30"), "00:00");
  assert.equal(getExerciseGroupRest(group, true), "02:00");
  const edited = { ...group, restBetweenExercises: "00:10", restBetweenExercisesSource: "custom" };
  assert.equal(refreshAutomaticGroupRests(edited, rests).restBetweenExercises, "00:10");
  assert.match(getExerciseGroupMethodHelp("superset"), /pausa mínima o nula/);
});

test("Alternado and Contraste follow ordered rounds with the entered rests", () => {
  for (const method of ["alternating", "contrast"]) {
    const group = { method, restBetweenExercises: "00:35", restBetweenRounds: "02:10" };
    const next = getNextGroupSet([[2], [1, 2]], 0, 1);
    assert.deepEqual(next, { memberIndex: 1, setNumber: 1, betweenRounds: false });
    assert.equal(getExerciseGroupRest(group, next.betweenRounds), "00:35");
    const round = getNextGroupSet([[2], [2]], 1, 1);
    assert.deepEqual(round, { memberIndex: 0, setNumber: 2, betweenRounds: true });
    assert.equal(getExerciseGroupRest(group, round.betweenRounds), "02:10");
    assert.equal(getNextGroupSet([[], []], 1, 2), undefined);
  }
  assert.match(getExerciseGroupMethodHelp("contrast"), /fuerza.*explosivo/);
  assert.match(source("components/athlete/athlete-today-view.tsx"), /isCompletedSet\(actual\) \|\| isOmittedDropSet\(actual\)/);
});

test("Fuerza and Mixta review display normal drop-set companions with their prescribed targets", () => {
  const { AthleteSessionPlan } = loadModule("components/shared/athlete-session-plan.tsx");
  const { MixedSessionPlan } = loadModule("components/shared/mixed-session-plan.tsx");
  const exercise = { ...prescription, ...updateSeriesTarget(prescription, 2, "load", "52.5") };
  for (const [component, props] of [[AthleteSessionPlan, {}], [MixedSessionPlan, { order: "cardio-first" }]]) {
    const html = renderToStaticMarkup(createElement(component, { exercises: [exercise], ...props }));
    assert.match(html, /Serie 2 · 52.5 kg × 8 reps/);
    assert.match(html, /Drop set/);
  }
});

const root = fileURLToPath(new URL("../", import.meta.url));
const require = createRequire(import.meta.url);
const source = (path) => readFileSync(resolve(root, path), "utf8");
const modules = new Map();

function loadModule(path) {
  const fullPath = resolve(root, path);
  if (modules.has(fullPath)) return modules.get(fullPath).exports;
  const compiled = { exports: {} };
  modules.set(fullPath, compiled);
  const { outputText } = ts.transpileModule(readFileSync(fullPath, "utf8"), {
    fileName: fullPath,
    compilerOptions: { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 }
  });
  const load = (specifier) => {
    if (!specifier.startsWith("@/") && !specifier.startsWith(".")) return require(specifier);
    const base = specifier.startsWith("@/") ? resolve(root, specifier.slice(2)) : resolve(dirname(fullPath), specifier);
    for (const extension of [".ts", ".tsx"]) {
      let exists = true;
      try { readFileSync(base + extension); } catch { exists = false; }
      if (exists) return loadModule(base + extension);
    }
    throw new Error(`Module not found: ${specifier}`);
  };
  new Function("require", "module", "exports", outputText)(load, compiled, compiled.exports);
  return compiled.exports;
}

const plan = {
  setNumber: 3,
  segments: [{ id: "initial", load: 60 }, { id: "drop-1", load: 45 }, { id: "drop-2", load: 35 }]
};
const prescription = {
  id: "bench", exerciseName: "Press de banca", exerciseGroupId: "group",
  setMethod: "drop_set", sessionBlock: "main", plannedSets: 3, plannedReps: 8, plannedLoad: 60, dropSets: [plan]
};
const actual = [
  { id: "initial", status: "performed", load: 60, reps: 8, rir: 1 },
  { id: "drop-1", status: "performed", load: 45, reps: 6 },
  { id: "drop-2", status: "performed", load: 35, reps: 5, rpe: 9 }
];
const performed = { ...prescription, sets: 1, setDetails: [{ setNumber: 3, segments: actual }] };

for (const [setMethod, progressionVariable, values, field] of [
  ["ascending", "load", [40, 50, 60], "plannedSetLoads"],
  ["ascending", "reps", [8, 10, 12], "plannedSetReps"],
  ["descending", "load", [60, 50, 40], "plannedSetLoads"],
  ["descending", "reps", [12, 10, 8], "plannedSetReps"]
]) {
  test(`${setMethod} by ${progressionVariable} validates that variable only`, () => {
    const other = field === "plannedSetLoads" ? "plannedSetReps" : "plannedSetLoads";
    const draft = { sets: 3, setMethod, progressionVariable, [field]: values, [other]: [8, 3, 10] };
    assert.equal(getSetStructureError(draft), "");
    assert.match(getSetStructureError({ ...draft, [field]: values.toReversed() }), /variable elegida/);
    const targets = getSetTargets(draft, 2);
    assert.equal(targets[progressionVariable], values[1]);
  });
}

test("blank rows retain their series position on save and reopen", () => {
  const reopened = JSON.parse(JSON.stringify({
    setMethod: "ascending", sets: 3, progressionVariable: "load", plannedSetLoads: [40, null, 60], plannedSetReps: ["8", "", "8"]
  }));
  assert.equal(getSetStructureError(reopened), "");
  assert.equal(getPrescribedSetCount(reopened), 3);
  assert.deepEqual(getSetTargets(reopened, 2), { load: null, reps: "" });
  assert.equal(getSetTargets(reopened, 3).load, 60);
  assert.equal(getPrescribedRepsBounds(reopened), null);
});

test("drop sets need neither reps nor load and need no default effort", () => {
  const draft = { ...prescription, sets: "3", reps: "", rest: "01:30", intensityMethod: "rir", exerciseSearch: "Press" };
  assert.equal(getSetStructureError(draft), "");
  assert.equal(isContextualPrescriptionComplete(draft), true);
  assert.equal(getPrescribedRepsBounds(prescription), null);
  const noLoad = { ...plan, segments: plan.segments.map(({ id }) => ({ id })) };
  assert.equal(getSetStructureError({ ...draft, dropSets: [noLoad] }), "");
});

test("prescribed ranges are optional, are kept as entered, and do not turn into actual reps", () => {
  const ranges = ["8–10", "6-8", "4"];
  const withRanges = { ...plan, segments: plan.segments.map((s, i) => ({ ...s, reps: ranges[i] })) };
  const draft = { ...prescription, dropSets: [withRanges] };
  assert.equal(getSetStructureError(draft), "");
  assert.deepEqual(getPrescribedRepsBounds(draft), { minimum: 34, maximum: 38 });
  assert.deepEqual(readDropSegments(withRanges).map(({ reps }) => reps), [undefined, undefined, undefined]);
});

test("one or several reductions and only on selected series", () => {
  assert.equal(getDropSetPlan(prescription, 1), undefined);
  assert.equal(getDropSetPlan(prescription, 2), undefined);
  assert.equal(getDropSetPlan(prescription, 3).segments.length, 3);
  assert.equal(getSetStructureError({ ...prescription, dropSets: [{ ...plan, segments: plan.segments.slice(0, 2) }] }), "");
  assert.match(getSetStructureError({ ...prescription, dropSets: [{ ...plan, segments: plan.segments.slice(0, 1) }] }), /reducción/);
  assert.match(getSetStructureError({ ...prescription, dropSets: [{ ...plan, segments: plan.segments.toReversed() }] }), /disminuir/);
});

test("actual segment reps and external load yield one completed series and 925 kg", () => {
  const [detail] = performed.setDetails;
  assert.equal(getRecordedSetReps(detail), 19);
  assert.equal(isCompletedSet(detail), true);
  assert.deepEqual(getExternalVolume(performed), { total: 925, complete: true, measured: true });
  assert.match(formatDropSetResult(detail), /3 segmentos · 2 reducciones/);
  assert.match(formatDropSetResult(detail), /RIR 1.*RPE 9/);
  assert.match(getDropSegmentError({ id: "initial", status: "performed", load: 60 }), /repeticiones/);
});

test("partial and omitted segments are distinct and only closed series count", () => {
  const open = readDropSegments(plan, [actual[0]]);
  assert.equal(getDropSetState(open), "partial");
  assert.equal(isCompletedSet({ segments: open }), false);
  assert.equal(getRecordedSetReps({ segments: open }), 8);
  const [first, ...others] = open;
  const omitted = others.map(({ id }) => ({ id, status: "omitted" }));
  assert.equal(getDropSetState([first, ...omitted]), "completed");
  assert.equal(getDropSetState(open.map(({ id }) => ({ id, status: "omitted" }))), "omitted");
});

test("editing and reopening preserve segment order, IDs, loads and effort", () => {
  const reopened = JSON.parse(JSON.stringify({ plan, performed }));
  const detail = reopened.performed.setDetails[0];
  const [first, second, third] = readDropSegments(reopened.plan, detail.segments);
  const corrected = [first, { ...second, reps: 7 }, third];
  assert.deepEqual(readDropSegments(reopened.plan, corrected.toReversed()).map(({ id }) => id), ["initial", "drop-1", "drop-2"]);
  assert.equal(getRecordedSetReps({ segments: corrected }), 20);
  assert.equal(getExternalVolume({ setDetails: [{ ...detail, segments: corrected }] }).total, 970);
  assert.equal(first.rir, 1);
  assert.equal(third.rpe, 9);
  const page = source("app/page.tsx");
  assert.match(page, /plannedSetLoads: exercise\.plannedSetLoads,[\s\S]*?dropSets: exercise\.dropSets/);
  const execution = source("components/athlete/athlete-today-view.tsx");
  assert.match(execution, /segments: detail\.segments/);
  assert.match(execution, /nextDetail\.segments = detail\.segments/);
});

test("biseries, triseries and circuits retain one series per exercise and their rest settings", () => {
  const { getExerciseGroupMethodLabel, validateExerciseGroups } = loadModule("lib/session-exercise-groups.ts");
  const { getSessionPlanVsActualProgress } = loadModule("components/shared/session-plan-vs-actual.tsx");
  for (const [total, label] of [[2, "Biserie"], [3, "Triserie"], [4, "Circuito"]]) {
    const group = { id: "group", method: "series", sessionBlock: "main", restBetweenExercises: "00:20", restBetweenRounds: "02:00" };
    const companions = Array.from({ length: total - 1 }, (_, index) => ({ id: `exercise-${index}`, exerciseGroupId: "group", sessionBlock: "main", plannedSets: 3 }));
    const plannedExercises = [prescription, ...companions];
    assert.equal(validateExerciseGroups(plannedExercises, [group]), true);
    assert.equal(getExerciseGroupMethodLabel(group.method, total), label);
    assert.equal(getSessionPlanVsActualProgress({ plannedExercises, performedExercises: [performed] }).completedSets, 1);
  }
  assert.match(source("components/athlete/athlete-today-view.tsx"), /if \(!seriesResolved\) return;/);
});

test("comparison displays planned and performed drop segments, volume and partial status", () => {
  const { SessionPlanVsActual, getSessionPlanVsActualProgress } = loadModule("components/shared/session-plan-vs-actual.tsx");
  const props = { date: "2026-01-15", summary: "Fuerza", type: "Fuerza", plannedExercises: [prescription] };
  const html = renderToStaticMarkup(createElement(SessionPlanVsActual, { ...props, performedExercises: [performed] }));
  for (const fragment of ["3 segmentos · 2 reducciones", "925 kg", "45 kg × 6 reps"]) assert.ok(html.includes(fragment), fragment);
  const partial = { ...performed, setDetails: [{ setNumber: 3, segments: readDropSegments(plan, actual.slice(0, 1)) }] };
  assert.equal(getSessionPlanVsActualProgress({ ...props, performedExercises: [partial] }).completedSets, 0);
  assert.match(renderToStaticMarkup(createElement(SessionPlanVsActual, { ...props, performedExercises: [partial] })), /Parcial/);
});

test("missing actual load is incomplete even if planned; the UI never displays the subtotal as a total", () => {
  const result = getExternalVolume({ ...performed, setDetails: [{ setNumber: 3, segments: [
    actual[0], { ...actual[1], load: "" }, actual[2]
  ] }] });
  assert.equal(result.complete, false);
  assert.equal(formatExternalVolume(result), "Volumen-carga incompleto");
});

test("history comparison shows material used while keeping prescribed and actual loads separate", () => {
  const { SessionPlanVsActual } = loadModule("components/shared/session-plan-vs-actual.tsx");
  const plan = { id: "exercise", exerciseId: "upper-body-accessories-arms-2", exerciseName: "Biceps curl", selectedEquipment: "Barra", plannedLoad: "35", plannedReps: "8", plannedSets: "1" };
  const actual = { ...plan, materialSubstituted: true, selectedEquipment: "Mancuernas", selectedVariantId: "biceps-curl-variant-dumbbells", plannedLoad: "", setDetails: [{ setNumber: 1, load: 12, reps: 8 }] };
  const html = renderToStaticMarkup(createElement(SessionPlanVsActual, { date: "2026-01-15", summary: "Fuerza", type: "Fuerza", plannedExercises: [plan], performedExercises: [actual] }));
  for (const line of ["Material real · Mancuernas", "35 kg × 8 reps", "12 kg × 8 reps", "96 kg de volumen-carga"]) assert.ok(html.includes(line), line);
  for (const file of ["app/page.tsx", "components/athlete/athlete-history-view.tsx"]) assert.match(source(file), /getExecutionMaterialLabel\(entry\)/);
});

test("completion-only history marks the material used when the exercise is checked off", () => {
  const { SessionPlanVsActual } = loadModule("components/shared/session-plan-vs-actual.tsx");
  const exercise = { id: "simple", exerciseName: "Ejercicio simple", selectedEquipment: "Polea", executionMode: "completion_only" };
  const actual = { ...exercise, materialSubstituted: true, selectedEquipment: "Goma elástica", completion: { completed: true } };
  const html = renderToStaticMarkup(createElement(SessionPlanVsActual, { date: "2026-01-15", summary: "Fuerza", type: "Fuerza", plannedExercises: [exercise], performedExercises: [actual] }));
  assert.match(html, /Material real · Goma elástica/);
});

test("history and weekly load use the same volume calculations as comparison", () => {
  assert.match(source("components/athlete/athlete-history-view.tsx"), /formatDropSetResult\(detail\)/);
  assert.match(source("components/athlete/athlete-history-view.tsx"), /formatExternalVolume\(getExternalVolume\(performed\)\)/);
  assert.match(source("components/athlete/athlete-weekly-load-view.tsx"), /sumExternalVolume\(weeklySessions\.flatMap\(\(session\) => session\.performedExercises/);
  assert.match(source("components/athlete/athlete-weekly-load-view.tsx"), /formatExternalVolume\(totalTonnage\)/);
  const ascending = { setDetails: [{ load: 40, reps: 8 }, { load: 60, reps: 6 }] };
  assert.equal(getExternalVolume(ascending).total, 680);
  assert.equal(sumExternalVolume([ascending, performed]).total, 1605);
  assert.match(formatExternalVolume(sumExternalVolume([performed, { setDetails: [{ reps: 8 }] }])), /incompleto/);
});

test("planned descending reps are not flagged as fatigue and drop-set guides do not grade reps", () => {
  const { calculateSessionDeviation } = loadModule("lib/session-deviation.ts");
  const planned = { setMethod: "descending", plannedSets: 3, plannedSetReps: [12, 10, 8] };
  const logged = { setDetails: [12, 10, 8].map((reps, index) => ({ reps, setNumber: index + 1 })) };
  const [summary] = calculateSessionDeviation({ plannedExercises: [planned], performedExercises: [logged] }).exerciseSummaries;
  assert.equal(summary.dropPct, null);
  assert.equal(summary.completionPct, 100);
  const [dropSummary] = calculateSessionDeviation({ plannedExercises: [prescription], performedExercises: [performed] }).exerciseSummaries;
  assert.equal(dropSummary.completionPct, null);
  assert.equal(dropSummary.performedRepsTotal, 19);
});

test("legacy linear, reps-only and Cluster keep their data and external series count", () => {
  assert.deepEqual(getSetTargets({ plannedLoad: 40, plannedReps: "8–10" }, 1), { load: 40, reps: "8–10" });
  assert.deepEqual(getSetTargets({ setMethod: "descending", plannedSetReps: [12, 10, 8], plannedLoad: 50 }, 2), { load: 50, reps: 10 });
  assert.equal(getPlannedRepetitionTotal({ setMethod: "cluster", plannedSets: 3, clusterConfig: { repsPerMiniSet: [2, 2, 2] } }).maximum, 18);
  assert.equal(isCompletedSet({ setNumber: 1, reps: 6 }), true);
  assert.equal(getExternalVolume({ sets: "3", reps: "8", load: "40" }).total, 960);
});

test("Mixta reuses the same strength plan in both orders and keeps Cardio separate", () => {
  const { MixedSessionPlan } = loadModule("components/shared/mixed-session-plan.tsx");
  for (const order of ["strength-first", "cardio-first"]) {
    const html = renderToStaticMarkup(createElement(MixedSessionPlan, { order, exercises: [prescription], cardioMethod: "Continuo" }));
    assert.match(html, /Drop set/);
    assert.match(html, /45 kg/);
    assert.match(html, /Continuo/);
    assert.equal(html.indexOf("Drop set") < html.indexOf("Continuo"), order === "strength-first");
  }
});

test("elastic levels and bodyweight never become kilograms; explicit external loads still count", () => {
  for (const selectedEquipment of ["Goma elástica", "Superband", "Miniband", "Peso corporal"]) {
    const raw = { selectedEquipment, bandResistance: "25 kg", setDetails: [{ reps: 8 }] };
    assert.equal(formatExternalVolume(getExternalVolume(raw)), "");
    assert.equal(getExternalVolume({ ...raw, setDetails: [{ reps: 8, load: 5 }] }).total, 40);
  }
});
