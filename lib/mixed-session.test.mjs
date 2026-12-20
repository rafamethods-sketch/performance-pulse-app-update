import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  buildSessionCardioPrescription, getCardioResultMeasurements, getMixedBlockOrder,
  isLegacyActivation, restoreCardioDraft
} from "./cardio-prescription.ts";
import { analyzeCardioDeviation } from "./cardio-deviation.ts";
import { calculateSessionLoad } from "./client-metrics.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");

test("guardar, reabrir y editar Mixta conserva método, deporte, zonas y parámetros de la plantilla", () => {
  const template = {
    resistanceMethodId: "IEM",
    resistanceSport: "cycling",
    targetResistanceZoneId: "R3",
    mixedBlockOrder: "cardio-first",
    cardioPlanDraft: {
      ...restoreCardioDraft(undefined, "cycling"),
      targetDurationMinutes: "25",
      targetDistanceMeters: "6000",
      targetZone: "z3",
      prescription: {
        kind: "intervals", sets: 2, repetitions: 4, workSeconds: 30,
        recoveryType: "active", recoverySeconds: 60, recoveryZone: "R1"
      }
    }
  };
  const selection = {
    methodId: template.resistanceMethodId, sport: template.resistanceSport, zone: template.targetResistanceZoneId
  };
  const saved = JSON.parse(JSON.stringify({
    ...buildSessionCardioPrescription("Mixta", template.cardioPlanDraft, selection),
    mixedBlockOrder: template.mixedBlockOrder
  }));
  assert.equal(saved.resistanceMethodId, "IEM");
  assert.equal(saved.resistanceSport, "cycling");
  assert.equal(saved.targetResistanceZoneId, "R3");
  assert.equal(saved.cardioPlan.sport, "ride");
  assert.equal(saved.cardioPlan.targetZone, "z3");
  const reopened = restoreCardioDraft(saved.cardioPlan, saved.resistanceSport);
  const updated = buildSessionCardioPrescription("Mixta", { ...reopened, notes: "Empieza suave" }, selection, saved.cardioPlan);
  assert.deepEqual(updated.cardioPlan.prescription, template.cardioPlanDraft.prescription);
  assert.equal(updated.cardioPlan.targetDurationMinutes, 25);
  assert.equal(updated.cardioPlan.targetDistanceMeters, 6000);
  assert.equal(updated.cardioPlan.notes, "Empieza suave");
  assert.equal(getMixedBlockOrder(saved.mixedBlockOrder)[0], "cardio");
  const coach = source("../app/page.tsx");
  assert.match(coach, /cardioPlanDraft: sessionType !== "Fuerza" \? cardioPlanDraft : undefined/);
  assert.match(coach, /setMixedBlockOrder\(template\.mixedBlockOrder \?\? "strength-first"\)/);
  assert.match(coach, /setCardioPlanDraft\(template\.cardioPlanDraft \?\? restoreCardioDraft\(undefined, template\.resistanceSport\)\)/);
  assert.match(coach, /setCardioPlanDraft\(restoreCardioDraft\(existingSession\.cardioPlan, existingSession\.resistanceSport\)\)/);
});

test("ambos órdenes usan los mismos bloques y respetan el valor histórico por defecto", () => {
  assert.deepEqual(getMixedBlockOrder("cardio-first"), ["cardio", "strength"]);
  assert.deepEqual(getMixedBlockOrder("strength-first"), ["strength", "cardio"]);
  assert.deepEqual(getMixedBlockOrder(), ["strength", "cardio"]);
  const blocks = source("../components/shared/mixed-session-blocks.tsx");
  assert.match(blocks, /getMixedBlockOrder\(order\)\.map/);
  const today = source("../components/athlete/athlete-today-view.tsx");
  assert.match(today, /renderExerciseRegister\(true\)[\s\S]*?<MixedSessionBlocks order=\{session\.mixedBlockOrder\}[\s\S]*?phase="cooldown"/);
  const history = source("../components/athlete/athlete-history-view.tsx");
  assert.match(history, /group\.key === "activation"\)\)\}[\s\S]*?<MixedSessionBlocks[\s\S]*?order=\{session\.mixedBlockOrder\}[\s\S]*?phase="cooldown"/);
  const plan = source("../components/shared/mixed-session-plan.tsx");
  assert.match(plan, /parts=\{cardioPlan\?\.warmup\}[\s\S]*?<MixedSessionBlocks[\s\S]*?order=\{order\}[\s\S]*?phase="cooldown"/);
});

test("las fases son opcionales, conservan sus IDs y no duplican el volumen de los bloques", () => {
  const selection = { sport: "running" };
  const old = { sport: "run", targetDurationMinutes: 20, targetDistanceMeters: 3000 };
  const historical = buildSessionCardioPrescription("Mixta", restoreCardioDraft(old), selection);
  assert.deepEqual(historical.cardioPlan, old);
  assert.deepEqual(
    buildSessionCardioPrescription("Mixta", restoreCardioDraft({ sport: "walk" }), { sport: "generic" }).cardioPlan,
    { sport: "walk" }
  );
  const legacyExercises = [{ id: "activation", block: "activation", plannedSets: 2 }, { id: "strength", sessionBlock: "main", plannedSets: 3 }];
  const draft = {
    ...restoreCardioDraft(old),
    warmup: [{ id: "w", activity: "Caminata", durationMinutes: 5 }],
    cooldown: [{ id: "c", activity: "Isométrico", sets: 2, holdSeconds: 20 }]
  };
  const saved = { ...buildSessionCardioPrescription("Mixta", draft, selection), plannedExercises: legacyExercises };
  const restored = restoreCardioDraft(saved.cardioPlan);
  assert.deepEqual(restored.warmup, saved.cardioPlan.warmup);
  assert.deepEqual(restored.cooldown, saved.cardioPlan.cooldown);
  assert.deepEqual(saved.plannedExercises.filter(isLegacyActivation).map(({ id }) => id), ["activation"]);
  assert.deepEqual(saved.plannedExercises.filter((part) => !isLegacyActivation(part)).map(({ id }) => id), ["strength"]);
  assert.equal(saved.cardioPlan.targetDurationMinutes, 20);
  assert.equal(saved.cardioPlan.targetDistanceMeters, 3000);
  assert.equal(analyzeCardioDeviation(saved.cardioPlan, { durationMinutes: 20 }).durationCompletionPct, 100);
  assert.deepEqual(buildSessionCardioPrescription("Mixta", { ...restored, warmup: [], cooldown: [] }, selection).cardioPlan, old);
});

test("duración y RPE de Cardio son independientes y las mediciones vacías no se infieren", () => {
  const total = { durationMinutes: 60, perceivedRpe: 7 };
  assert.deepEqual(getCardioResultMeasurements({ durationMinutes: "20", perceivedRpe: "4" }, total, true, false), {
    durationMinutes: "20", perceivedRpe: "4"
  });
  assert.deepEqual(getCardioResultMeasurements({ durationMinutes: "", perceivedRpe: "" }, total, true, true), {
    durationMinutes: "", perceivedRpe: ""
  });
  assert.deepEqual(getCardioResultMeasurements({ durationMinutes: "", perceivedRpe: "4" }, total, true, false), {
    durationMinutes: "", perceivedRpe: "4"
  });
  assert.equal(calculateSessionLoad(total.perceivedRpe, total.durationMinutes), 420);
  assert.deepEqual(getCardioResultMeasurements({ durationMinutes: "20", perceivedRpe: "" }, total, false, true), {
    durationMinutes: "20", perceivedRpe: "7"
  });
  assert.deepEqual(getCardioResultMeasurements({ durationMinutes: "", perceivedRpe: "" }, total, false, false), {
    durationMinutes: "60", perceivedRpe: "7"
  });
});
