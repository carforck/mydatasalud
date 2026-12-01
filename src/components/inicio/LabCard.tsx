"use client";
import Link from "next/link";
import { ArrowDownRight, ArrowUpRight, Minus } from "lucide-react";
import { Card, CardTitle, Empty } from "@/components/ui";
import { IlusGota } from "@/components/ui/ilustraciones";
import { Sparkline } from "./graficos";
import { cn } from "@/lib/cn";
import { ANALITOS, fueraDeRango } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import type { AnalitoKey, Laboratorio } from "@/lib/types";

const CLAVE: AnalitoKey[] = ["ldl", "glucosa", "trigliceridos", "hdl"];

/** Valores numéricos de un analito, del más reciente al más antiguo. */
function historial(labs: Laboratorio[], analito: AnalitoKey) {
  return labs
    .flatMap((l) => l.resultados.filter((r) => r.analito === analito && typeof r.valor === "number").map((r) => ({ fecha: l.fecha, valor: r.valor as number })))
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

export function LabCard({ laboratorios }: { laboratorios: Laboratorio[] }) {
  const ultimo = [...laboratorios].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  const filas = CLAVE.map((k) => ({ k, h: historial(laboratorios, k) })).filter((x) => x.h.length);

  return (
    <Card className="h-full">
      <CardTitle hint={ultimo ? `Último laboratorio: ${fFecha(ultimo.fecha)}` : undefined}
        action={<Link href="/examenes" className="text-[13px] font-medium text-accent">Exámenes</Link>}>
        Laboratorio
      </CardTitle>
      {!filas.length ? (
        <Empty ilustracion={<IlusGota size={64} />} title="Sin resultados de laboratorio" />
      ) : (
        <ul className="grid grid-cols-1 gap-x-6 sm:grid-cols-2">
          {filas.map(({ k, h }) => {
            const a = ANALITOS[k];
            const [act, ant] = h;
            const fuera = fueraDeRango(k, act.valor);
            const dif = ant ? act.valor - ant.valor : 0;
            const Flecha = !ant || Math.abs(dif) < 0.5 ? Minus : dif > 0 ? ArrowUpRight : ArrowDownRight;
            const rango = a.min != null && a.max != null ? `${fNum(a.min, 0)}–${fNum(a.max, 0)}` : a.max != null ? `< ${fNum(a.max, 0)}` : a.min != null ? `> ${fNum(a.min, 0)}` : "";
            return (
              <li key={k} className="flex items-center justify-between gap-3 border-b border-line py-3 last:border-0 sm:[&:nth-last-child(2)]:border-0">
                <div className="min-w-0">
                  <p className="truncate text-[14px] font-medium">{a.nombre}</p>
                  <p className="text-[12px] text-muted">
                    {fFecha(act.fecha, "MMM yyyy")}{rango && ` · ref. ${rango}`}
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-1.5">
                  {h.length > 1 && (
                    <Sparkline valores={h.slice(0, 6).reverse().map((x) => x.valor)} ancho={40} alto={18} area={false}
                      color={fuera ? "var(--warn)" : "var(--chart-1)"} className="mr-1.5 hidden min-[380px]:block" />
                  )}
                  <span className={cn("text-[17px] font-semibold tabular", fuera && "text-warn")}>{fNum(act.valor, act.valor % 1 ? 1 : 0)}</span>
                  <span className="text-[12px] text-muted">{a.unidad}</span>
                  <span title={ant ? `Anterior: ${fNum(ant.valor, ant.valor % 1 ? 1 : 0)} (${fFecha(ant.fecha, "MMM yyyy")})` : "Sin valor anterior"}
                    className={cn("ml-1 flex size-6 items-center justify-center rounded-full", fuera ? "bg-warn-soft text-warn" : "bg-surface-2 text-muted")}>
                    <Flecha size={14} strokeWidth={1.8} />
                  </span>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
