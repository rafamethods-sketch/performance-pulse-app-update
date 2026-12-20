"use client";

import { useState, type Dispatch, type SetStateAction } from "react";
import { ClipboardCheck, Plus, Trash2 } from "lucide-react";
import { assessmentCatalog, getAssessmentCatalogCategory, getAssessmentCatalogTest, type AssessmentCatalogCategoryId } from "@/lib/assessment-catalog";
import {
  formatScheduledAssessmentDate, getScheduledAssessmentStatus, scheduledAssessmentTypes,
  type ScheduledAssessment, type ScheduledAssessmentStatus
} from "@/lib/scheduled-assessments";

const controlClass = "mt-1 block h-9 w-full min-w-0 rounded-md border border-line bg-white px-2 text-sm text-ink";

export function getScheduledAssessmentScope(assessment: ScheduledAssessment) {
  const category = getAssessmentCatalogCategory(assessment.categoryId ?? null)?.label;
  const tests = (assessment.testIds ?? []).map((id) => getAssessmentCatalogTest(id)?.label ?? id);
  return [category, assessment.region, ...tests].filter(Boolean).join(" · ");
}

export function ScheduledAssessmentBadge({ status }: { status: ScheduledAssessmentStatus }) {
  const tone = status === "Atrasada" || status === "Hoy" ? "border-clay/25 bg-wheat text-clay"
    : status === "Realizada" ? "border-moss/25 bg-mint text-moss"
      : status === "Próxima" ? "border-steel/25 bg-sky text-steel" : "border-line bg-panel/40 text-ink/60";
  return <span className={`w-fit rounded border px-1.5 py-0.5 text-xs font-semibold ${tone}`}>{status}</span>;
}

export function ScheduledAssessmentDate({ date }: { date: string }) {
  return <time dateTime={date || undefined}>{formatScheduledAssessmentDate(date)}</time>;
}

export function ScheduledAssessmentFields({ items, setItems, blocks, completedIds, today, createId, focusId }: {
  items: ScheduledAssessment[];
  setItems: Dispatch<SetStateAction<ScheduledAssessment[]>>;
  blocks: readonly { id: string; name: string }[];
  completedIds: ReadonlySet<string>;
  today: string;
  createId: () => string;
  focusId?: string;
}) {
  const [openId, setOpenId] = useState(focusId);
  const update = (id: string, patch: Partial<ScheduledAssessment>) =>
    setItems((current) => current.map((item) => item.id === id ? { ...item, ...patch } : item));

  return (
    <section className="grid gap-2 rounded-md border border-line bg-panel/20 p-3" aria-label="Valoraciones programadas">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h4 className="text-sm font-semibold text-ink">Valoraciones programadas</h4>
        <button className="inline-flex items-center gap-1 rounded-md border border-line bg-white px-2 py-1 text-xs font-semibold text-ink" onClick={() => {
          const id = createId();
          setItems((current) => [...current, { id, date: "", type: "followUp" }]);
          setOpenId(id);
        }} type="button"><Plus size={14} aria-hidden="true" /> Programar valoración</button>
      </div>
      {items.map((item) => {
        const scope = getScheduledAssessmentScope(item);
        const status = getScheduledAssessmentStatus(item.date, today, completedIds.has(item.id));
        const expanded = item.id === openId;
        const tests = assessmentCatalog.flatMap((category) => category.subcategories.flatMap((subcategory) =>
          subcategory.tests.filter(({ id }) => !item.categoryId || category.id === item.categoryId || item.testIds?.includes(id))
        ));
        return (
          <div className="min-w-0 rounded-md border border-line bg-white" key={item.id}>
            <div className="flex items-center gap-1 px-2">
              <button aria-expanded={expanded} className="flex min-w-0 flex-1 flex-wrap items-center gap-x-2 gap-y-1 py-2 text-left text-xs text-ink" onClick={() => setOpenId(expanded ? undefined : item.id)} type="button">
                <ClipboardCheck className="shrink-0 text-steel" size={15} aria-hidden="true" />
                <span className="font-semibold">{scheduledAssessmentTypes[item.type]}</span>
                <ScheduledAssessmentDate date={item.date} />
                <ScheduledAssessmentBadge status={status} />
                {scope ? <span className="max-w-full truncate text-ink/55">{scope}</span> : null}
              </button>
              <button aria-label={`Eliminar valoración ${scheduledAssessmentTypes[item.type]} del ${formatScheduledAssessmentDate(item.date)}`} className="grid size-8 shrink-0 place-items-center rounded text-ink/60 hover:bg-panel hover:text-clay" onClick={() => setItems((current) => current.filter(({ id }) => id !== item.id))} type="button"><Trash2 size={15} /></button>
            </div>
            {expanded ? (
              <div className="grid gap-2 border-t border-line p-2 text-xs font-semibold text-ink/70 sm:grid-cols-2 lg:grid-cols-3">
                <label>Tipo
                  <select className={controlClass} value={item.type} onChange={(event) => update(item.id, { type: event.target.value as ScheduledAssessment["type"] })}>
                    {Object.entries(scheduledAssessmentTypes).map(([id, label]) => <option value={id} key={id}>{label}</option>)}
                  </select>
                </label>
                <label>Fecha prevista
                  <input className={controlClass} onChange={(event) => update(item.id, { date: event.target.value })} required type="date" value={item.date} />
                </label>
                <label>Mesociclo
                  <select className={controlClass} onChange={(event) => update(item.id, { mesocycleId: event.target.value || undefined })} value={item.mesocycleId ?? ""}>
                    <option value="">Sin asociar</option>
                    {blocks.map((block) => <option key={block.id} value={block.id}>{block.name}</option>)}
                  </select>
                </label>
                <label>Categoría
                  <select className={controlClass} onChange={(event) => update(item.id, { categoryId: (event.target.value || undefined) as AssessmentCatalogCategoryId | undefined })} value={item.categoryId ?? ""}>
                    <option value="">Cualquier categoría</option>
                    {assessmentCatalog.map((category) => <option key={category.id} value={category.id}>{category.label}</option>)}
                  </select>
                </label>
                <label>Región
                  <input className={controlClass} onChange={(event) => update(item.id, { region: event.target.value })} value={item.region ?? ""} />
                </label>
                <details className="self-end rounded-md border border-line px-2 py-2 sm:col-span-2 lg:col-span-3">
                  <summary className="cursor-pointer">Pruebas del catálogo{item.testIds?.length ? ` (${item.testIds.length})` : ""}</summary>
                  <div className="mt-2 grid max-h-48 gap-2 overflow-auto sm:grid-cols-2 lg:grid-cols-3">
                    {tests.map((test) => (
                      <label className="flex items-center gap-2 font-normal" key={test.id}>
                        <input checked={item.testIds?.includes(test.id) ?? false} onChange={(event) => update(item.id, {
                          testIds: event.target.checked ? [...(item.testIds ?? []), test.id] : item.testIds?.filter((id) => id !== test.id)
                        })} type="checkbox" />
                        {test.label}
                      </label>
                    ))}
                  </div>
                </details>
                <label className="sm:col-span-2 lg:col-span-3">Observaciones
                  <textarea className="mt-1 block w-full rounded-md border border-line bg-white px-2 py-1 text-sm text-ink" onChange={(event) => update(item.id, { notes: event.target.value })} rows={2} value={item.notes ?? ""} />
                </label>
              </div>
            ) : null}
          </div>
        );
      })}
    </section>
  );
}

export function ScheduledAssessmentSummary({ items, blocks, completedIds, today }: {
  items: readonly ScheduledAssessment[];
  blocks: readonly { id: string; name: string }[];
  completedIds: ReadonlySet<string>;
  today: string;
}) {
  if (!items.length) return null;
  return (
    <section className="rounded-md border border-line bg-panel/25 p-3">
      <h4 className="text-sm font-semibold text-ink">Valoraciones programadas</h4>
      <ul className="mt-1 divide-y divide-line">
        {items.map((item) => (
          <li className="flex flex-wrap items-center gap-x-2 gap-y-1 py-1.5 text-xs text-ink/75" key={item.id}>
            <ClipboardCheck size={14} aria-hidden="true" />
            <strong>{scheduledAssessmentTypes[item.type]}</strong><ScheduledAssessmentDate date={item.date} />
            <ScheduledAssessmentBadge status={getScheduledAssessmentStatus(item.date, today, completedIds.has(item.id))} />
            {[blocks.find(({ id }) => id === item.mesocycleId)?.name, getScheduledAssessmentScope(item)].filter(Boolean).join(" · ")}
          </li>
        ))}
      </ul>
    </section>
  );
}
