"use client";
// Piezas pequeñas compartidas por Tratamiento y Alternativas.
import { addDays, differenceInCalendarDays, format, parseISO } from "date-fns";
import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export const isoDe = (d: Date) => format(d, "yyyy-MM-dd");
export const sumarDias = (iso: string, n: number) => isoDe(addDays(parseISO(iso), n));
export const diasEntre = (desde: string, hasta: string) => differenceInCalendarDays(parseISO(hasta), parseISO(desde));

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-[84px] w-full resize-y rounded-xl border border-line bg-surface px-3 py-2 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft",
        className,
      )}
      {...p}
    />
  );
}

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement> & { children: ReactNode }) {
  return (
    <select
      className={cn(
        "h-10 w-full appearance-none rounded-xl border border-line bg-surface px-3 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft",
        className,
      )}
      {...p}
    >
      {children}
    </select>
  );
}

/** Bloque gris de carga. */
export function Hueso({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[var(--radius-card)] bg-surface-2", className)} />;
}

/** Título de sección dentro de la pantalla. */
export function Seccion({ titulo, hint, accion, children, className }: { titulo: string; hint?: string; accion?: ReactNode; children: ReactNode; className?: string }) {
  return (
    <section className={className}>
      <div className="mb-3 flex items-end justify-between gap-3">
        <div>
          <h2 className="font-display text-[20px] font-semibold tracking-tight">{titulo}</h2>
          {hint && <p className="mt-0.5 text-[13px] text-muted">{hint}</p>}
        </div>
        {accion}
      </div>
      {children}
    </section>
  );
}

/** Tooltip sobrio para recharts. */
export function TooltipCaja({ titulo, filas }: { titulo: string; filas: { label: string; valor: string; color?: string }[] }) {
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[12px] shadow-[var(--shadow-card)]">
      <p className="mb-1 font-medium">{titulo}</p>
      {filas.map((f) => (
        <p key={f.label} className="flex items-center gap-1.5 text-muted">
          {f.color && <span className="h-2 w-2 rounded-full" style={{ background: f.color }} />}
          {f.label}: <span className="tabular text-ink">{f.valor}</span>
        </p>
      ))}
    </div>
  );
}
