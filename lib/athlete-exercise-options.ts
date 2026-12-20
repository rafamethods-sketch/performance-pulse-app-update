import type { ExerciseTempo } from "@/lib/exercise-tempo";

export type AthleteExerciseOptionsData = {
  athleteObservation?: string | null;
  tempo?: ExerciseTempo | null;
  videoUrl?: string | null;
};

export function getAthleteExerciseOptions(exercise?: AthleteExerciseOptionsData | null) {
  const url = exercise?.videoUrl?.trim();
  return {
    athleteObservation: exercise?.athleteObservation?.trim() || undefined,
    tempo: exercise?.tempo ?? undefined,
    videoUrl: url && /^https?:\/\/[^\s]+$/i.test(url) ? url : undefined
  };
}
