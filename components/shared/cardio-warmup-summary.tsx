import { cardioActivityTitles, getCardioActivityPartDetails, type CardioActivityPart } from "@/lib/cardio-prescription";

export function CardioPhaseSummary({ parts, className = "", phase = "warmup", hideHeading = false }: {
  phase?: keyof typeof cardioActivityTitles;
  parts?: readonly CardioActivityPart[];
  className?: string;
  hideHeading?: boolean;
}) {
  const namedParts = parts?.filter((part) => part.activity.trim()) ?? [];
  if (!namedParts.length) return null;
  const title = cardioActivityTitles[phase];
  return (
    <section aria-label={title} className={className}>
      {hideHeading ? null : <h4 className="text-sm font-semibold text-ink">{title}</h4>}
      <ol className="mt-1 grid gap-1">
        {namedParts.map((part) => {
          const details = getCardioActivityPartDetails(part);
          return (
            <li className="rounded-md border border-line bg-panel/25 px-2.5 py-1.5 text-xs text-ink/70" key={part.id}>
              <span className="font-semibold text-ink">{part.activity}</span>
              {details ? <span> · {details}</span> : null}
              {part.notes ? <p className="whitespace-pre-wrap break-words">{part.notes}</p> : null}
            </li>
          );
        })}
      </ol>
    </section>
  );
}
