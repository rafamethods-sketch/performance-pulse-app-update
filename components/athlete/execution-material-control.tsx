import { useState } from "react";
import type { ExerciseDefinition } from "@/lib/exercises";
import { getExecutionMaterialOptions, getExerciseSelectionDisplay, materialsMatch, type ExecutionMaterialChoice } from "@/lib/exercise-variant-options";
import { canChangeExecutionMaterial, getExecutionMaterialChange } from "@/lib/session-execution-material";

type Exercise = Parameters<typeof canChangeExecutionMaterial>[0];
type MaterialPatch = NonNullable<ReturnType<typeof getExecutionMaterialChange>>;

const initialCount = 3;

export function ExecutionMaterialControl({ exercise, plan, definition, onChange }: {
  exercise: Exercise;
  plan: Exercise;
  definition: ExerciseDefinition;
  onChange: (patch: MaterialPatch) => void;
}) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [material, setMaterial] = useState<string>();
  if (!canChangeExecutionMaterial(exercise, plan, definition)) return null;

  const options = getExecutionMaterialOptions(definition, exercise);
  if (!options.length && !exercise.materialSubstituted) return null;
  const prescribedMaterial = getExerciseSelectionDisplay(definition, plan).equipment;
  const alternatives = options.map((option) => ({
    ...option,
    original: exercise.materialSubstituted && materialsMatch(option.material, prescribedMaterial)
  }));
  function apply(target: "original" | ExecutionMaterialChoice) {
    const patch = getExecutionMaterialChange(exercise, plan, definition, target);
    if (!patch) return;
    onChange(patch);
    setOpen(false);
    setMaterial(undefined);
    setExpanded(false);
  }

  return (
    <div className="mt-1 grid gap-1">
      <button type="button" className="min-h-8 w-fit text-left text-xs font-semibold text-moss" aria-expanded={open} onClick={() => {
        setOpen(!open);
        setMaterial(undefined);
        setExpanded(false);
      }}>Cambiar material</button>
      {open ? (
        <div className="grid gap-1.5 text-xs">
          <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-3">
            {alternatives.slice(0, expanded ? alternatives.length : initialCount).map((option) => (
              <button type="button" className="rounded-md border border-line bg-panel/25 px-2 py-1.5 text-left font-semibold text-ink hover:bg-panel" key={option.material} onClick={() => {
                if (option.original) apply("original");
                else if (option.direct) apply(option.direct);
                else setMaterial(option.material === material ? undefined : option.material);
              }}>
                {option.material}{option.original ? " · Prescrito" : ""}
              </button>
            ))}
          </div>
          {alternatives.length > initialCount ? <button type="button" aria-expanded={expanded} className="w-fit py-1 font-semibold text-moss" onClick={() => {
            setExpanded(!expanded);
            if (expanded) setMaterial(undefined);
          }}>{expanded ? "Ver menos materiales" : `Más materiales (${alternatives.length - initialCount})`}</button> : null}
          {exercise.materialSubstituted && !alternatives.some((option) => option.original) ? (
            <button type="button" className="w-fit py-1 font-semibold text-moss" onClick={() => apply("original")}>Volver al material prescrito</button>
          ) : null}
          {material ? (
            <div className="grid gap-1 rounded-md border border-line px-2 py-1.5">
              <p className="font-semibold text-ink/70">Configuración · {material}</p>
              {alternatives.find((option) => option.material === material)?.choices.map((choice) => (
                <button type="button" className="rounded px-2 py-1 text-left text-ink hover:bg-panel" key={choice.selectedVariantId} onClick={() => apply(choice)}>
                  {choice.selectedVariantName || "Configuración base"}
                </button>
              ))}
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
