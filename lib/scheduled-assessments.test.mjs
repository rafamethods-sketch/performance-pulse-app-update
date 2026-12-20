import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import test from "node:test";
import {
  formatScheduledAssessmentDate, getScheduledAssessmentAlerts, getScheduledAssessmentItemKey,
  getScheduledAssessmentItems, getScheduledAssessmentStatus, getScheduledAssessmentsForDates,
  isScheduledAssessmentDate, linkScheduledAssessmentResult, removeDeletedScheduledAssessmentLinks,
  saveScheduledAssessmentDraft
} from "./scheduled-assessments.ts";
import { planningWizardSteps, preparePlanningGuideSave } from "./planning-session-guide.ts";

const source = (path) => readFileSync(new URL(path, import.meta.url), "utf8");
const first = { id: "first", date: "2026-12-17", type: "initial", mesocycleId: "m1", testIds: ["handgrip"] };
const second = { id: "second", date: "2026-12-17", type: "reassessment", mesocycleId: "m1", testIds: ["ankle", "knee"] };
const block = { id: "m1", name: "Base" };
const athlete = (scheduledAssessments, overrides = {}) => ({
  id: "client-1",
  name: "Ana",
  planning: { blocks: [block], scheduledAssessments },
  assessments: [],
  ...overrides
});
const calendar = (client, ...dates) => getScheduledAssessmentsForDates(getScheduledAssessmentItems([client]), new Set(dates));
const alerts = (client, today = "2026-12-16") => getScheduledAssessmentAlerts(getScheduledAssessmentItems([client]), today);

test("el plan conserva varias valoraciones del mismo mesociclo y día con IDs distintos", () => {
  const planned = saveScheduledAssessmentDraft([first, second], new Set(["m1"]));
  assert.deepEqual(planned.map(({ id, mesocycleId }) => [id, mesocycleId]), [["first", "m1"], ["second", "m1"]]);
  assert.deepEqual(calendar(athlete(planned), "2026-12-17").map(({ clientName, mesocycle, assessment }) =>
    [clientName, mesocycle, assessment.type]), [["Ana", "Base", "initial"], ["Ana", "Base", "reassessment"]]);
});

test("reprogramar mueve el mismo evento y conserva la fecha de las sesiones", () => {
  const sessionRecords = [{ id: "training-1", date: "2026-12-17" }];
  const moved = { ...first, date: "2026-12-18", region: " Hombro ", notes: " Traer registro " };
  const draft = saveScheduledAssessmentDraft([moved, second], new Set(["m1"]));
  const saved = preparePlanningGuideSave({ scheduledAssessments: draft }, [block], sessionRecords);
  const client = athlete(saved.planning.scheduledAssessments);
  assert.deepEqual(saved.sessionRecords, sessionRecords);
  assert.equal(calendar(client, "2026-12-17")[0].assessment.id, "second");
  const [event] = calendar(client, "2026-12-18");
  assert.equal(event.assessment.id, "first");
  assert.equal(event.assessment.region, "Hombro");
  assert.equal(event.assessment.notes, "Traer registro");
  assert.equal(getScheduledAssessmentItemKey(event), "client-1:first");
});

test("borrar programación quita el evento y el aviso y conserva el resultado sin enlace huérfano", () => {
  const measured = { id: "measurement", result: "35 kg", scheduledAssessmentId: "first" };
  const results = removeDeletedScheduledAssessmentLinks([measured], new Set(["first"]));
  const client = athlete([second], { assessments: results });
  assert.equal(results[0].result, "35 kg");
  assert.equal(results[0].scheduledAssessmentId, undefined);
  assert.deepEqual(calendar(client, "2026-12-17").map(({ assessment }) => assessment.id), ["second"]);
  assert.deepEqual(alerts(client).map(({ assessment }) => assessment.id), ["second"]);
});

test("guardar y restaurar el plan no crea resultados ni duplica eventos", () => {
  const saved = preparePlanningGuideSave({ scheduledAssessments: [first, second] }, [block], []);
  const restored = JSON.parse(JSON.stringify(athlete(saved.planning.scheduledAssessments)));
  assert.deepEqual(restored.planning.scheduledAssessments, [first, second]);
  assert.deepEqual(restored.assessments, []);
  assert.equal(calendar(restored, "2026-12-17").length, 2);
  assert.equal(calendar(athlete([first, first, second]), "2026-12-17").length, 2);
  assert.notEqual(
    getScheduledAssessmentItemKey(getScheduledAssessmentItems([restored])[0]),
    getScheduledAssessmentItemKey(getScheduledAssessmentItems([athlete([first], { id: "other" })])[0])
  );
});

test("sin mesociclo vigente el vínculo de la valoración al plan se conserva", () => {
  const [item] = saveScheduledAssessmentDraft([{ ...first, testIds: ["a", "a", "b"] }], new Set());
  assert.equal(item.id, first.id);
  assert.equal(item.mesocycleId, undefined);
  assert.deepEqual(item.testIds, ["a", "b"]);
});

test("avisos: siete días inclusive, hoy y vencimiento sin caducidad", () => {
  const client = athlete([
    { ...first, id: "far", date: "2026-12-24" },
    { ...first, id: "week", date: "2026-12-23" },
    first,
    { ...first, id: "today", date: "2026-12-16" },
    { ...first, id: "overdue", date: "2025-01-01" }
  ]);
  assert.deepEqual(alerts(client).map(({ assessment, status }) => [assessment.id, status]), [
    ["overdue", "Atrasada"], ["today", "Hoy"], ["first", "Próxima"], ["week", "Próxima"]
  ]);
  assert.equal(getScheduledAssessmentStatus("2026-12-24", "2026-12-16", false), "Planificada");
});

test("solo un resultado real vinculado explícitamente retira el aviso; al borrarlo vuelve", () => {
  const recent = { id: "result", date: first.date, result: "35 kg" };
  assert.deepEqual(linkScheduledAssessmentResult(recent, null, [first], true), recent);
  assert.deepEqual(linkScheduledAssessmentResult(recent, "other", [first], true), recent);
  assert.deepEqual(linkScheduledAssessmentResult(recent, first.id, [first], false), recent);
  assert.equal(alerts(athlete([first], { assessments: [recent] })).length, 1);
  const linked = linkScheduledAssessmentResult(recent, first.id, [first], true);
  const realized = athlete([first, second], { assessments: [linked] });
  assert.deepEqual(alerts(realized).map(({ assessment }) => assessment.id), ["second"]);
  assert.deepEqual(calendar(realized, first.date).map(({ completed }) => completed), [true, false]);
  assert.equal(alerts(athlete([first, second])).length, 2);
  const functional = athlete([second], { kneeAssessments: [{ id: "knee", scheduledAssessmentId: second.id }] });
  assert.equal(alerts(functional).length, 0);
});

test("fechas civiles: validación, cambio de año y horario de verano", () => {
  assert.equal(isScheduledAssessmentDate("2026-02-29"), false);
  assert.equal(isScheduledAssessmentDate("2028-02-29"), true);
  assert.equal(isScheduledAssessmentDate("2026-04-31"), false);
  assert.equal(formatScheduledAssessmentDate("2026-12-17"), "17/12/2026");
  assert.equal(getScheduledAssessmentStatus("2027-01-02", "2026-12-31", false), "Próxima");
  assert.equal(getScheduledAssessmentStatus("2026-04-04", "2026-03-28", false), "Próxima");
});

test("la misma hora UTC produce el día local correspondiente en zonas distintas", () => {
  const moduleUrl = JSON.stringify(new URL("./scheduled-assessments.ts", import.meta.url).href);
  const script = 'import { getLocalAssessmentDate } from ' + moduleUrl + '; console.log(getLocalAssessmentDate(new Date("2026-12-16T00:30:00Z")));';
  const dateIn = (TZ) => execFileSync(process.execPath, ["--disable-warning=MODULE_TYPELESS_PACKAGE_JSON", "--input-type=module", "-e", script],
    { env: { ...process.env, TZ }, encoding: "utf8" }).trim();
  assert.equal(dateIn("Europe/Madrid"), "2026-12-16");
  assert.equal(dateIn("America/Los_Angeles"), "2026-12-15");
});

test("Calendario y Centro de control entregan el mismo contexto al registro sin eventos paralelos", () => {
  const page = source("../app/page.tsx");
  const calendarView = source("../components/coach/coach-calendar-view.tsx");
  const attention = source("../components/coach/coach-attention-center.tsx");
  assert.match(page, /getScheduledAssessmentItems\(clients\)/);
  assert.equal((page.match(/onOpenScheduledAssessment=\{openScheduledAssessment\}/g) ?? []).length, 2);
  assert.match(page, /openClientSheet\(clientId, "assessments", \[\], assessmentId\)/);
  assert.match(calendarView, /getScheduledAssessmentsForDates\(scheduledAssessments, weekDateKeys\)/);
  assert.match(calendarView, /onOpenScheduledAssessment\(liveAssessment\.clientId, liveAssessment\.assessment\.id\)/);
  assert.match(calendarView, /onEditScheduledAssessment\(liveAssessment\.clientId, liveAssessment\.assessment\.id\)/);
  assert.match(attention, /getScheduledAssessmentAlerts\(scheduledAssessments, assessmentToday\)/);
  assert.match(attention, /onOpenScheduledAssessment\(item\.clientId, item\.assessment\.id\)/);
  assert.match(page, /openNewAssessmentForm\(scheduledContext\)\}>Registrar valoración/);
  assert.match(page, /linkScheduledAssessmentResult\(result, recordingScheduledId, plannedAssessments \?\? \[\], hasResult\)/);
});

test("compatibilidad con planes y resultados anteriores y el asistente de cuatro pasos", () => {
  const legacy = athlete(undefined, { assessments: [{ id: "legacy", date: "2026-12-17", result: "28 kg" }] });
  assert.deepEqual(getScheduledAssessmentItems([legacy]), []);
  assert.deepEqual(alerts(legacy), []);
  assert.equal(planningWizardSteps.length, 4);
  const page = source("../app/page.tsx");
  assert.match(page, /step === 1 \? \([\s\S]*?<ScheduledAssessmentFields/);
  assert.match(page, /step === 3 \? \([\s\S]*?<ScheduledAssessmentSummary/);
  assert.match(page, /\.\.\.previous, \.\.\.result,\s+protocolId: result\.protocolId \?\? previous\.protocolId/);
});
