"use client";
// Piezas de estilo comunes para las gráficas recharts de Inicio y Mediciones.
import type { ReactNode } from "react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { fFecha } from "@/lib/format";

export const axisProps = {
  tick: { fill: "var(--muted)", fontSize: 12 },
  tickLine: false,
  axisLine: false,
} as const;

export const gridProps = { vertical: false, stroke: "var(--line)", strokeDasharray: "0" } as const;

export const fechaTick = (t: number) => format(new Date(t), "MMM yy", { locale: es });

/** Contenido de tooltip con el estilo de Card. */
export function TooltipCard({ fecha, children }: { fecha: number | string; children: ReactNode }) {
  return (
    <div className="rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-[var(--shadow-card)]">
      <p className="mb-1 text-[12px] text-muted">{typeof fecha === "number" ? format(new Date(fecha), "d MMM yyyy", { locale: es }) : fFecha(fecha)}</p>
      <div className="flex flex-col gap-0.5 text-[14px] font-semibold tabular">{children}</div>
    </div>
  );
}

/** Punto discreto: pequeño círculo relleno con borde del fondo. */
export function Punto({ cx, cy, color }: { cx?: number; cy?: number; color: string }) {
  if (cx == null || cy == null) return null;
  return <circle cx={cx} cy={cy} r={3.5} fill={color} stroke="var(--surface)" strokeWidth={1.5} />;
}

export function ChartSkeleton({ h = 260 }: { h?: number }) {
  return <div className="w-full animate-pulse rounded-2xl bg-surface-2" style={{ height: h }} />;
}
