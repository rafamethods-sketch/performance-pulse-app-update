import { getAthleteExerciseOptions, type AthleteExerciseOptionsData } from "@/lib/athlete-exercise-options";
import { formatExerciseTempo } from "@/lib/exercise-tempo";

export function AthleteExerciseOptions({ exercise }: { exercise?: AthleteExerciseOptionsData | null }) {
  const { tempo, videoUrl } = getAthleteExerciseOptions(exercise);
  const tempoLabel = formatExerciseTempo(tempo);
  if (!tempoLabel && !videoUrl) return null;

  return (
    <details className="mt-2 rounded-md border border-line bg-panel/25 p-3 text-sm text-ink/70">
      <summary className="cursor-pointer text-xs font-semibold text-ink">Más opciones</summary>
      <div className="mt-2 grid gap-2">
        {tempoLabel ? <p><span className="font-semibold">Tempo específico</span> · {tempoLabel}</p> : null}
        {videoUrl ? <a className="w-fit font-semibold text-moss underline" href={videoUrl} rel="noreferrer" target="_blank">Enlace de técnica</a> : null}
      </div>
    </details>
  );
}

export function AthleteObservation({ observation, label = "Observaciones" }: {
  observation?: string | null;
  label?: string;
}) {
  const text = observation?.trim();
  return text ? <p className="mt-1 whitespace-pre-wrap break-words text-xs"><span className="font-semibold">{label}</span> · {text}</p> : null;
}

export function AthleteSessionObservations({ observation, cardioNotes, className }: {
  observation?: string | null;
  cardioNotes?: string | null;
  className?: string;
}) {
  const general = observation?.trim();
  const cardio = cardioNotes?.trim();
  if (!general && !cardio) return null;
  return (
    <div className={className ?? "mb-2 text-ink/70"}>
      <AthleteObservation observation={general} />
      {cardio !== general ? <AthleteObservation observation={cardio} label={general ? "Observaciones de cardio" : "Observaciones"} /> : null}
    </div>
  );
}
