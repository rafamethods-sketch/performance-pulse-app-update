import { AthleteSessionPlan, type AthleteSessionPlanExercise } from "@/components/shared/athlete-session-plan";
import { AthleteSessionObservations } from "@/components/shared/athlete-exercise-options";
import { CardioPhaseSummary } from "@/components/shared/cardio-warmup-summary";
import { MixedSessionBlocks } from "@/components/shared/mixed-session-blocks";
import type { ReactNode } from "react";
import type { CardioPlan, CardioResult } from "@/lib/cardio-deviation";
import { getCardioPrescriptionLines, isLegacyActivation, type MixedBlockOrder } from "@/lib/cardio-prescription";
import type { ExerciseGroup } from "@/lib/session-exercise-groups";

export function MixedSessionPlan({ exercises, groups, cardioPlan, cardioMethod, zone, observation, order, cardioResult, strengthDetail }: {
  exercises: readonly AthleteSessionPlanExercise[];
  groups?: ExerciseGroup[];
  cardioPlan?: CardioPlan;
  cardioResult?: CardioResult;
  strengthDetail?: ReactNode;
  cardioMethod?: string;
  zone?: string;
  observation?: string | null;
  order?: MixedBlockOrder;
}) {
  const activation = exercises.filter(isLegacyActivation);
  const strength = exercises.filter((exercise) => !isLegacyActivation(exercise));
  const sports = { run: "Carrera", ride: "Ciclismo", swim: "Natación", row: "Remo", walk: "Marcha", other: "" };
  const lowerRpe = cardioPlan?.targetRpeMin;
  const upperRpe = cardioPlan?.targetRpeMax;
  const rpe = lowerRpe && upperRpe ? `${lowerRpe}–${upperRpe}` : lowerRpe ? `≥ ${lowerRpe}` : upperRpe ? `≤ ${upperRpe}` : "";
  const cardioDetails = [
    cardioPlan?.sport && sports[cardioPlan.sport],
    cardioMethod,
    zone,
    cardioPlan?.targetDurationMinutes && `${cardioPlan.targetDurationMinutes} min`,
    cardioPlan?.targetDistanceMeters && `${cardioPlan.targetDistanceMeters} m`,
    rpe && `RPE objetivo ${rpe}/10`
  ].filter(Boolean);
  return (
    <div className="grid gap-3">
      <AthleteSessionObservations observation={observation} cardioNotes={cardioPlan?.notes} />
      {activation.length ? (
        <section>
          <h4 className="mb-1 text-sm font-semibold text-ink">Calentamiento</h4>
          <CardioPhaseSummary parts={cardioPlan?.warmup} hideHeading />
          <AthleteSessionPlan exerciseGroups={groups} exercises={activation} />
        </section>
      ) : <CardioPhaseSummary parts={cardioPlan?.warmup} />}
      <MixedSessionBlocks
        order={order}
        strength={
          <section aria-label="Fuerza">
            <h4 className="mb-1 text-sm font-semibold text-ink">Fuerza</h4>
            {strengthDetail ?? (strength.length ? <AthleteSessionPlan exerciseGroups={groups} exercises={strength} /> : <p className="text-xs text-ink/60">Sin ejercicios prescritos</p>)}
          </section>
        }
        cardio={
          <section aria-label="Cardio" className="rounded-md border border-line bg-panel/25 px-3 py-2 text-sm text-ink/70">
            <h4 className="font-semibold text-ink">Cardio</h4>
            <p>{cardioDetails.join(" · ") || "Sin objetivos de volumen o zona"}</p>
            {getCardioPrescriptionLines(cardioPlan?.prescription).map((line) => <p key={line}>{line}</p>)}
            {cardioResult ? (
              <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 border-t border-line pt-2 text-xs">
                <span>Duración real: {cardioResult.durationMinutes ? `${cardioResult.durationMinutes} min` : "Sin registrar"}</span>
                <span>RPE de Cardio: {cardioResult.perceivedRpe ? `${cardioResult.perceivedRpe}/10` : "Sin registrar"}</span>
                {cardioResult.distanceMeters ? <span>Distancia real: {cardioResult.distanceMeters} m</span> : null}
              </div>
            ) : null}
          </section>
        }
      />
      <CardioPhaseSummary phase="cooldown" parts={cardioPlan?.cooldown} />
    </div>
  );
}
