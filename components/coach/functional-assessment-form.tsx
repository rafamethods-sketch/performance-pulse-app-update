"use client";

import type { ReactNode } from "react";
import { X } from "lucide-react";
import { formatScheduledAssessmentDate } from "@/lib/scheduled-assessments";

export const controlClass = "h-9 w-full min-w-0 rounded-md border border-line bg-white px-2 text-sm font-normal text-ink";
export const labelClass = "grid min-w-0 gap-1 text-xs font-semibold text-ink/70";

export function readNumber(value: string) {
  const number = Number(value);
  return value.trim() && Number.isFinite(number) && number >= 0 ? number : undefined;
}

export function TextField({ label, value, onChange, readOnly }: {
  label: string;
  value?: string;
  onChange: (value: string) => void;
  readOnly: boolean;
}) {
  if (readOnly && !value?.trim()) return null;
  return (
    <label className={labelClass}>{label}
      <input className={controlClass} onChange={(event) => onChange(event.target.value)} readOnly={readOnly} value={value ?? ""} />
    </label>
  );
}

export function SelectionChip({ active, children, onClick }: { active: boolean; children: ReactNode; onClick: () => void }) {
  return (
    <button aria-pressed={active} className={`rounded-full border px-2.5 py-1 text-xs font-semibold ${active ? "border-moss/35 bg-mint text-moss" : "border-line bg-white text-ink/65"}`} onClick={onClick} type="button">
      {children}
    </button>
  );
}

export function FunctionalAssessmentDialog({ label, title, date, readOnly, canSave, pending, onClose, onSave, children }: {
  label: string;
  title: string;
  date: string;
  readOnly: boolean;
  canSave: boolean;
  pending: boolean;
  onClose: () => void;
  onSave: () => void;
  children: ReactNode;
}) {
  return (
    <div aria-label={label} aria-modal="true" className="assessment-modal-overlay" role="dialog">
      <section className="assessment-modal-panel max-h-[92vh] max-w-3xl overflow-y-auto">
        <header className="assessment-modal-header sticky top-0 z-10 flex items-start justify-between gap-3 px-4 py-3 sm:px-5">
          <div>
            <h2 className="text-lg font-semibold text-ink">{title}</h2>
            <p className="text-xs text-ink/60">{formatScheduledAssessmentDate(date)}</p>
          </div>
          <button aria-label="Cerrar valoración" className="grid size-9 shrink-0 place-items-center rounded-md border border-line bg-white" onClick={onClose} type="button"><X size={18} /></button>
        </header>
        <div className="assessment-modal-body grid gap-4 px-4 py-4 sm:px-5">
          {children}
          {pending ? <p className="text-xs text-ink/60">La valoración programada seguirá pendiente hasta registrar un resultado funcional.</p> : null}
          <div className="flex flex-wrap justify-end gap-2">
            <button className="rounded-md border border-line bg-white px-3 py-2 text-sm font-semibold text-ink" onClick={onClose} type="button">Cerrar</button>
            {!readOnly ? <button className="rounded-md bg-ink px-3 py-2 text-sm font-semibold text-white disabled:opacity-45" disabled={!canSave} onClick={onSave} type="button">Guardar valoración</button> : null}
          </div>
        </div>
      </section>
    </div>
  );
}
