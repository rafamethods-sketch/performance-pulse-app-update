import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildCardioPlanFromDraft, getCardioActivityError, getCardioActivityPartDetails, getCardioEditorSteps,
  getSessionEditorPanel, hasSeparateCardioPhases, moveCardioActivityPart, restoreCardioDraft
} from "./cardio-prescription.ts";
import { analyzeCardioDeviation } from "./cardio-deviation.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("Cardio anterior y una vuelta a la calma vacía conservan el plan original", () => {
  const plan = { sport: "run", targetDurationMinutes: 30 };
  const draft = restoreCardioDraft(plan);
  assert.deepEqual(buildCardioPlanFromDraft(draft), plan);
  assert.deepEqual(buildCardioPlanFromDraft({ ...draft, cooldown: [{ id: "blank", activity: " " }] }), plan);
  assert.equal(getCardioActivityError(draft.cooldown, "cooldown"), "");
  assert.equal(hasSeparateCardioPhases(plan), false);
  assert.equal(hasSeparateCardioPhases({ cooldown: [{ id: "blank", activity: " " }] }), false);
  assert.deepEqual(getCardioEditorSteps("Cardio"), [0, 1, 2, 4]);
  assert.equal(getSessionEditorPanel("Cardio", 1), "cardio-warmup");
  assert.equal(getSessionEditorPanel("Fuerza", 1), "strength");
  assert.equal(getSessionEditorPanel("Mixta", 2), "mixed");
});

test("varias actividades mantienen su orden, IDs, asociación de Biblioteca y observaciones al editar", () => {
  const walk = { id: "walk", activity: " Caminata suave ", durationMinutes: 5, distanceMeters: 400 };
  const breathing = { id: "breathing", activity: "Respiración", exerciseId: "library-exercise", notes: " Sin forzar " };
  const draft = { ...restoreCardioDraft(), cooldown: [walk, breathing] };
  assert.equal(getCardioActivityError(draft.cooldown, "cooldown"), "");
  const saved = JSON.parse(JSON.stringify(buildCardioPlanFromDraft(draft)));
  const reopened = restoreCardioDraft(saved);
  const updated = reopened.cooldown.map((part) => part.id === "walk" ? { ...part, durationMinutes: 6 } : part);
  const reordered = moveCardioActivityPart(updated, 1, -1);
  const secondSave = buildCardioPlanFromDraft({ ...reopened, cooldown: reordered });
  assert.deepEqual(secondSave.cooldown.map(({ id }) => id), ["breathing", "walk"]);
  assert.equal(secondSave.cooldown[0].exerciseId, "library-exercise");
  assert.equal(secondSave.cooldown[0].notes, "Sin forzar");
  assert.equal(secondSave.cooldown[1].activity, "Caminata suave");
  assert.equal(secondSave.cooldown[1].durationMinutes, 6);
  assert.equal(saved.cooldown[0].durationMinutes, 5);
  assert.equal(buildCardioPlanFromDraft({ ...reopened, cooldown: [] }), undefined);
});

test("una isometría admite tiempo de mantenimiento sin exigir duración total ni intensidad", () => {
  const part = { id: "iso", activity: "Isométrico", sets: 2, holdSeconds: 20 };
  assert.equal(getCardioActivityError([part], "cooldown"), "");
  assert.equal(getCardioActivityPartDetails(part), "2 series · Mantener 20 s");
  const saved = JSON.parse(JSON.stringify(buildCardioPlanFromDraft({ ...restoreCardioDraft(), cooldown: [part] })));
  assert.deepEqual(restoreCardioDraft(saved).cooldown, [part]);
  for (const holdSeconds of [0, -1, Infinity]) {
    assert.match(getCardioActivityError([{ ...part, holdSeconds }], "cooldown"), /Vuelta a la calma.*mantenimiento/);
  }
  assert.match(getCardioActivityError([{ id: "iso", activity: "", holdSeconds: 20 }], "cooldown"), /actividad/);
});

test("calentamiento y vuelta a la calma se guardan aparte del volumen del bloque principal", () => {
  const warmup = [{ id: "warm", activity: "Carrera suave", durationMinutes: 8, distanceMeters: 800 }];
  const cooldown = [{ id: "cool", activity: "Caminata", durationMinutes: 5, distanceMeters: 400 }];
  const saved = buildCardioPlanFromDraft({ ...restoreCardioDraft(), targetDurationMinutes: "30", targetDistanceMeters: "5000", warmup, cooldown });
  const result = analyzeCardioDeviation(saved, { durationMinutes: 30, distanceMeters: 5000 });
  assert.equal(result.durationCompletionPct, 100);
  assert.equal(saved.targetDurationMinutes, 30);
  assert.equal(saved.targetDistanceMeters, 5000);
  assert.deepEqual(restoreCardioDraft(saved).warmup, saved.warmup);
  assert.deepEqual(restoreCardioDraft(saved).cooldown, saved.cooldown);
  assert.equal(hasSeparateCardioPhases({ cooldown }), true);
  assert.equal(hasSeparateCardioPhases({ warmup }), true);
});

test("el desplegable pertenece al bloque principal y el resumen muestra las notas en el flujo del deportista", () => {
  const coach = source("../app/page.tsx");
  const today = source("../components/athlete/athlete-today-view.tsx");
  const history = source("../components/athlete/athlete-history-view.tsx");
  const summary = source("../components/shared/cardio-warmup-summary.tsx");
  assert.match(coach, /\[showCardioCooldown, setShowCardioCooldown\] = useState\(false\)/);
  assert.match(coach, /sessionPanel === "cardio-prescription"[\s\S]*?\{cardioPrescriptionEditor\}[\s\S]*?\{cardioCooldownEditor\}/);
  assert.match(coach, /const cardioCooldownEditor[\s\S]*?<details[^>]*open=\{showCardioCooldown\}[\s\S]*?<CardioActivityEditor[\s\S]*?phase="cooldown"/);
  assert.match(coach, /getCardioActivityError\(cardioPlanDraft\.cooldown, "cooldown"\)[\s\S]*?setShowCardioCooldown\(true\)[\s\S]*?setSessionWizardStep\(2\)/);
  assert.match(coach, /sessionPanel === "cardio-review"[\s\S]*?Bloque principal[\s\S]*?<CardioPhaseSummary[^>]*phase="cooldown" parts=\{cardioPlanDraft\.cooldown\}/);
  assert.match(coach, /athlete-session-preview-title[\s\S]*?<CardioPhaseSummary[^>]*phase="cooldown" parts=\{cardioPlanDraft\.cooldown\}/);
  assert.match(today, /timeInZonesMinutes\[zone.key\][\s\S]*?<CardioPhaseSummary[^>]*phase="cooldown" parts=\{session\.cardioPlan\?\.cooldown\}[\s\S]*?Finalizar sesión/);
  assert.match(today, /function AthleteSessionPreviewModal[\s\S]*?<CardioPhaseSummary[^>]*phase="cooldown" parts=\{session\.cardioPlan\?\.cooldown\}/);
  assert.match(today, /getCardioResultMeasurements\(cardioResultDraft,[\s\S]*?isMixedSession, hasCardioPhases\)/);
  assert.match(history, /isMixed \|\| hasCardioPhases \? undefined : session\.actualDurationMinutes/);
  assert.match(history, /Bloque principal realizado[\s\S]*?<CardioPhaseSummary[^>]*phase="cooldown" parts=\{session\.cardioPlan\?\.cooldown\}/);
  assert.match(summary, /if \(!namedParts\.length\) return null/);
  assert.match(summary, /\{part\.notes \? <p[^>]*>\{part\.notes\}<\/p>/);
});
