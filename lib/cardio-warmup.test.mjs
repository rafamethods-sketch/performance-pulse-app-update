import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildCardioPlanFromDraft, getCardioEditorSteps, getSessionEditorPanel, getCardioActivityError,
  getCardioActivityPartDetails, moveCardioActivityPart, restoreCardioDraft
} from "./cardio-prescription.ts";
import { analyzeCardioDeviation } from "./cardio-deviation.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("el calentamiento es opcional y tiene pestaña propia solo en Cardio", () => {
  assert.deepEqual(getCardioEditorSteps("Cardio"), [0, 1, 2, 4]);
  assert.equal(getSessionEditorPanel("Cardio", 1), "cardio-warmup");
  assert.equal(getSessionEditorPanel("Fuerza", 1), "strength");
  assert.equal(getSessionEditorPanel("Mixta", 1), "cardio-warmup");
  assert.equal(getSessionEditorPanel("Mixta", 2), "mixed");
  assert.equal(getCardioActivityError(), "");
  const legacy = { sport: "run", targetDurationMinutes: 45 };
  const draft = restoreCardioDraft(legacy);
  assert.deepEqual(buildCardioPlanFromDraft(draft), legacy);
  assert.deepEqual(buildCardioPlanFromDraft({ ...draft, warmup: [{ id: "empty", activity: "" }] }), legacy);
});

test("el guardado y la edición conservan las partes y sus IDs sin sumarlas al volumen principal", () => {
  const partA = { id: "a", activity: " Carrera suave ", durationMinutes: 10, intensity: { kind: "cr10", value: 0 } };
  const partB = { id: "b", activity: "Progresiones", sets: 4, distanceMeters: 60, notes: " Gradual ", intensity: { kind: "zone", zone: "R1_PLUS" } };
  const ordered = moveCardioActivityPart([partA, partB], 1, -1);
  assert.equal(getCardioActivityError(ordered), "");
  assert.equal(moveCardioActivityPart(ordered, 0, -1), ordered);
  const draft = { ...restoreCardioDraft(), targetDurationMinutes: "30", targetDistanceMeters: "5000", warmup: ordered };
  const saved = JSON.parse(JSON.stringify(buildCardioPlanFromDraft(draft)));
  assert.equal(saved.targetDurationMinutes, 30);
  assert.equal(saved.targetDistanceMeters, 5000);
  assert.deepEqual(saved.warmup.map(({ id }) => id), ["b", "a"]);
  assert.equal(saved.warmup[0].notes, "Gradual");
  assert.equal(saved.warmup[1].activity, "Carrera suave");
  assert.equal(saved.warmup[1].intensity.value, 0);
  const reopened = restoreCardioDraft(saved);
  assert.deepEqual(reopened.warmup, saved.warmup);
  assert.notEqual(reopened.warmup[0], saved.warmup[0]);
  assert.equal(analyzeCardioDeviation(saved, { durationMinutes: 30, distanceMeters: 5000 }).durationCompletionPct, 100);
});

test("movilidad y técnica pueden guardarse sin parámetros irrelevantes y el RPE respeta su escala", () => {
  assert.equal(getCardioActivityError([{ id: "a", activity: "Movilidad dinámica" }]), "");
  assert.match(getCardioActivityError([{ id: "b", activity: "", distanceMeters: 60 }]), /actividad/);
  assert.match(getCardioActivityError([{ id: "b", activity: "Técnica", repetitions: 2.5 }]), /series o repeticiones/);
  assert.match(getCardioActivityError([{ id: "b", activity: "Técnica", intensity: { kind: "borg", value: 3 } }]), /RPE/);
  assert.equal(getCardioActivityPartDetails({ id: "x", activity: "Carrera", sets: 4, repetitions: 2, distanceMeters: 60, intensity: { kind: "zone", zone: "R1_PLUS" } }), "60 m · 4 × 2 · R1+");
});

test("el mismo calentamiento se muestra en revisión, sesión prescrita, ejecución e historial", () => {
  const coach = source("../app/page.tsx");
  const today = source("../components/athlete/athlete-today-view.tsx");
  const history = source("../components/athlete/athlete-history-view.tsx");
  assert.match(coach, /sessionPanel === "cardio-warmup"[\s\S]*?<CardioActivityEditor/);
  assert.match(coach, /sessionPanel === "cardio-review"[\s\S]*?<CardioPhaseSummary[\s\S]*?Bloque principal/);
  assert.match(coach, /athlete-session-preview-title[\s\S]*?<CardioPhaseSummary/);
  assert.match(today, /\{hasCardioPhases \? \([\s\S]*?<CardioPhaseSummary[^>]*parts=\{session\.cardioPlan\?\.warmup\}/);
  assert.match(today, /function AthleteSessionPreviewModal[\s\S]*?<CardioPhaseSummary[^>]*parts=\{session\.cardioPlan\?\.warmup\}/);
  assert.match(today, /getCardioResultMeasurements\(cardioResultDraft,[\s\S]*?isMixedSession, hasCardioPhases\)/);
  assert.match(history, /<CardioPhaseSummary.*session\.cardioPlan\?\.warmup/);
});
