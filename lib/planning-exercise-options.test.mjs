import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import { getContextualStrengthRole, getContextualStrengthPreset, getSessionPrescriptionKind } from "./planning-config.ts";
import { getContextualPrescriptionMissingFields, isContextualPrescriptionComplete } from "./session-prescription.ts";
import { getContextualExerciseRest, refreshAutomaticGroupRests } from "./session-rest-defaults.ts";
import { getExerciseGroupMethodLabel, groupExercises } from "./session-exercise-groups.ts";
import { getAthleteExerciseOptions } from "./athlete-exercise-options.ts";
import { getWeeklyGuideDays, getWeeklyGuideRows, getWeeklyGuideText, updateWeeklyGuideSession } from "./planning-session-guide.ts";

import { getCardioInputHints, buildCardioPlanFromDraft, restoreCardioDraft } from "./cardio-prescription.ts";
import { getResistanceMethodById as method } from "./resistance-methods.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const page = source("../app/page.tsx");

test("Semana tipo conserva la fila de días, adapta las fichas y edita por ID", () => {
  assert.match(page, /grid-cols-7 gap-1" role="group"/);
  assert.match(page, /grid min-w-0 items-start gap-3 xl:grid-cols-2[\s\S]*?day.sessions.map[\s\S]*?grid min-w-0 gap-2 md:grid-cols-2/);
  const a = { id: "a", dayIndex: 2, sessionName: "A", sessionType: "Fuerza", notes: "" };
  const b = { ...a, id: "b" };
  const days = getWeeklyGuideDays(getWeeklyGuideRows(updateWeeklyGuideSession([a, b], "b", { sessionName: "B" })));
  assert.equal(days.length, 7);
  assert.deepEqual(days[2].sessions.map(({ id, sessionName }) => [id, sessionName]), [["a", "A"], ["b", "B"]]);
});

test("el contexto por bloque usa el objetivo y la fase, sin reconstruir el rol histórico", () => {
  assert.equal(getContextualStrengthRole("activation"), undefined);
  assert.equal(getContextualStrengthRole(undefined), undefined);
  assert.equal(getContextualStrengthRole("main"), "principal");
  assert.equal(getContextualStrengthRole("complementary"), "accessory");
  assert.equal(getContextualStrengthRole("complementary", "secondary"), "secondary");
  const preset = getContextualStrengthPreset("hypertrophy", "accumulation");
  assert.equal(preset.roles[getContextualStrengthRole("main")].restMaxSeconds, "180");
  assert.equal(preset.roles[getContextualStrengthRole("complementary")].restMaxSeconds, "120");
  assert.equal(getContextualStrengthPreset("hypertrophy", "deload"), undefined);
  assert.equal(getSessionPrescriptionKind("Cardio", "endurance"), "endurance");
  assert.doesNotMatch(page, /Selecciona un rol|applyStrengthExerciseRole|prescriptionRules\.showRole/);
  assert.match(page, /getContextualStrengthRole\(block, historicalRole\)/);
});

test("la prescripción principal se valida sin rol y conserva el modo al guardar y editar", () => {
  const draft = { exerciseId: "stable-id", sessionBlock: "main", sets: "3", reps: "8", intensityMethod: "rir", targetRir: "2" };
  assert.equal(isContextualPrescriptionComplete(draft), true);
  assert.deepEqual(getContextualPrescriptionMissingFields({ ...draft, reps: "" }), ["reps"]);
  assert.deepEqual(getContextualPrescriptionMissingFields({ ...draft, targetRir: "" }), ["intensity"]);
  assert.match(page, /prescriptionMode: exercise\.prescriptionMode \?\?/);
  assert.equal((page.match(/prescriptionMode: exercise\.prescriptionMode,/g) ?? []).length, 2);
});

test("los descansos automáticos de grupos se actualizan con sus integrantes y conservan los personalizados", () => {
  assert.deepEqual(getContextualExerciseRest("", undefined, "01:30"), { rest: "01:30", restSource: "default" });
  assert.deepEqual(getContextualExerciseRest("01:00", "default", "01:30"), { rest: "01:30", restSource: "default" });
  assert.deepEqual(getContextualExerciseRest("00:00", "custom", "01:30"), {});
  assert.deepEqual(getContextualExerciseRest("00:00", undefined, "01:30"), {});
  assert.deepEqual(getContextualExerciseRest("01:00", "legacy", "01:30"), {});
  for (const [memberCount, label] of [[2, "Biserie"], [3, "Triserie"], [4, "Circuito"]]) {
    const exercises = Array.from({ length: memberCount }, (_, index) => ({ id: String(index), sessionBlock: "main" }));
    const group = { id: "g", method: "series", sessionBlock: "main", restBetweenExercises: "00:00", restBetweenExercisesSource: "custom", restBetweenRounds: "01:00", restBetweenRoundsSource: "default" };
    const grouped = groupExercises(exercises, [], group, exercises.map(({ id }) => id));
    assert.equal(grouped.groups[0].restBetweenExercises, "00:00");
    assert.equal(grouped.exercises.filter((exercise) => exercise.exerciseGroupId === "g").length, memberCount);
    const rest = refreshAutomaticGroupRests(grouped.groups[0], exercises.map((_, index) => index === memberCount - 1 ? "02:00" : "00:30"));
    assert.equal(rest.restBetweenExercises, "00:00");
    assert.equal(rest.restBetweenRounds, "02:00");
    assert.equal(getExerciseGroupMethodLabel(rest.method, memberCount), label);
  }
});

test("Más opciones conserva tempo y enlace y publica solo la observación explícita", () => {
  const tempo = { eccentric: "3", postEccentricPause: "0", concentric: "X", postConcentricPause: "1" };
  const old = { observation: "Privada", videoNote: "Nota anterior", tempo, videoUrl: "https://example.test/tecnica" };
  const draft = JSON.parse(JSON.stringify({ ...old, athleteObservation: " Mantén el control " }));
  assert.deepEqual(getAthleteExerciseOptions(draft), { athleteObservation: "Mantén el control", tempo, videoUrl: old.videoUrl });
  assert.equal(getAthleteExerciseOptions(old).athleteObservation, undefined);
  assert.equal(getAthleteExerciseOptions({ videoUrl: "javascript:alert(1)" }).videoUrl, undefined);
  assert.match(page, /Más opciones[\s\S]*?Tempo específico[\s\S]*?Enlace de técnica[\s\S]*?Observaciones[\s\S]*?athleteObservation/);
  assert.doesNotMatch(page, /Información para el deportista|Clave técnica para el deportista/);
  for (const file of ["../components/shared/athlete-session-plan.tsx", "../components/athlete/athlete-today-view.tsx", "../components/athlete/athlete-history-view.tsx"]) {
    assert.match(source(file), /<AthleteExerciseOptions exercise=\{/);
  }
  assert.doesNotMatch(source("../components/shared/athlete-session-plan.tsx"), /exercise\.observation|exercise\.videoNote/);
  assert.equal((page.match(/athleteObservation: exercise\.athleteObservation\?\.trim\(\) \|\| undefined/g) ?? []).length, 2);
});

test("las pistas de cardio se muestran como placeholders y no se guardan como valores", () => {
  const hints = getCardioInputHints(method("iel"));
  assert.equal(hints.work, "4–20 min");
  assert.equal(hints.recovery, "2–5 min");
  assert.equal(getCardioInputHints().distance, "200–400 m");
  assert.equal(buildCardioPlanFromDraft(restoreCardioDraft(), method("iel")).targetDurationMinutes, undefined);
  const editor = source("../components/coach/cardio-prescription-editor.tsx");
  assert.match(editor, /placeholder=\{placeholder\} value=\{value \?\? ""\}/);
  assert.doesNotMatch(editor, /Información del método|Métricas secundarias|Ejemplo del catálogo/);
});

test("separar los campos semanales conserva una orientación antigua sin duplicarla", () => {
  const legacy = { id: "a", dayIndex: 0, sessionName: "A", sessionType: "Fuerza", emphasis: "anterior", notes: "anterior", guidance: "Orientación guardada" };
  assert.deepEqual(getWeeklyGuideText(legacy), { emphasis: "", notes: "Orientación guardada" });
  const updated = updateWeeklyGuideSession([legacy], "a", { ...getWeeklyGuideText(legacy), emphasis: "Potencia", guidance: undefined })[0];
  assert.deepEqual(getWeeklyGuideText(updated), { emphasis: "Potencia", notes: "Orientación guardada" });
  assert.equal(updated.id, legacy.id);
  assert.doesNotMatch(page, /prescriptionMode: "standard",\s*prescriptionSource: "default"/);
});

test("las observaciones públicas se sitúan fuera de los paneles de opciones", () => {
  const plan = source("../components/shared/athlete-session-plan.tsx");
  const options = source("../components/shared/athlete-exercise-options.tsx");
  const today = source("../components/athlete/athlete-today-view.tsx");
  assert.match(plan, /<AthleteObservation observation=\{athleteOptions\.athleteObservation\} \/>\s*<\/summary>/);
  assert.match(today, /prescribedOptions\.athleteObservation\} \/><\/div> : null\}\s*\{isOpen/);
  const optionalDetails = options.slice(options.indexOf("export function AthleteExerciseOptions"), options.indexOf("export function AthleteObservation"));
  assert.doesNotMatch(optionalDetails, /athleteObservation|Observaciones/);
  assert.match(page, /athleteObservation: sessionObservation\.trim\(\) \|\| undefined/);
  assert.match(page, /<AthleteObservation observation=\{exercise\.athleteObservation\}/);
});
