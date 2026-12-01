"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, ChevronDown } from "lucide-react";
import { parseISO } from "date-fns";
import { Badge, Card, Empty, ease } from "@/components/ui";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { DispensacionEps } from "@/lib/types";
import { agruparDispensaciones, tipoMed, type GrupoMed } from "./datos";
import { IlusPastilla } from "@/components/ui/ilustraciones";

const COLORES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)"];

export function MedicamentosEps({ dispensaciones }: { dispensaciones: DispensacionEps[] }) {
  const grupos = agruparDispensaciones(dispensaciones);
  if (!grupos.length) return <Card><Empty ilustracion={<IlusPastilla />} title="Sin entregas registradas" /></Card>;

  const fechas = dispensaciones.map((d) => d.fecha).sort();
  const ini = parseISO(fechas[0].slice(0, 7) + "-01").getTime();
  const finD = parseISO(fechas.at(-1)!);
  const fin = new Date(finD.getFullYear(), finD.getMonth() + 1, 1).getTime();
  const pos = (f: string) => ((parseISO(f).getTime() - ini) / (fin - ini)) * 100;
  const annos: string[] = [];
  for (let y = Number(fechas[0].slice(0, 4)) + 1; y <= finD.getFullYear(); y++) annos.push(String(y));

  return (
    <div className="flex flex-col gap-3">
      <Card className="p-0">
        <ul className="divide-y divide-line">
          {grupos.map((g, i) => <FilaMed key={g.id} g={g} i={i} pos={pos} annos={annos} />)}
        </ul>
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-line px-5 py-3 text-[12px] text-faint">
          <span>{fFecha(fechas[0], "MMM yyyy")} – {fFecha(fechas.at(-1)!, "MMM yyyy")} · {dispensaciones.length} entregas</span>
        </div>
      </Card>
      <p className="flex flex-wrap items-center gap-1 text-[13px] text-muted">
        Tratamiento actual (desde 2025):
        <Link href="/tratamiento" className="inline-flex items-center gap-1 font-medium text-accent">ver Tratamiento <ArrowRight size={14} strokeWidth={1.8} /></Link>
      </p>
    </div>
  );
}

function FilaMed({ g, i, pos, annos }: { g: GrupoMed; i: number; pos: (f: string) => number; annos: string[] }) {
  const [abierto, setAbierto] = useState(false);
  const color = (conc: string) => COLORES[g.concentraciones.findIndex((c) => c.conc === conc) % COLORES.length];
  const cronico = tipoMed(g.tipo) === "Crónico";

  return (
    <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: Math.min(i * 0.04, 0.3) }}
      className="px-4 py-4 md:px-5">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div className="min-w-0">
          <p className="font-medium">{g.nombre}</p>
          <p className="text-[13px] text-muted">
            {g.forma ? `${g.forma} · ` : ""}{g.concentraciones.map((c) => c.conc).join(" → ")}
          </p>
        </div>
        <Badge tone={cronico ? "accent" : "neutral"}>{tipoMed(g.tipo)}</Badge>
      </div>

      {/* Pista temporal: un punto por entrega, color por concentración */}
      <div className="relative mt-3 h-6" aria-hidden>
        <div className="absolute inset-x-0 top-1/2 h-px -translate-y-1/2 bg-line" />
        {annos.map((y) => (
          <div key={y} className="absolute top-0 h-full w-px bg-line" style={{ left: `${pos(`${y}-01-01`)}%` }} />
        ))}
        {g.concentraciones.length > 1 && g.concentraciones.map((c) => (
          <div key={c.conc} className="absolute top-1/2 h-[3px] -translate-y-1/2 rounded-full opacity-40"
            style={{ left: `${pos(c.primera)}%`, width: `max(${pos(c.ultima) - pos(c.primera)}%, 0px)`, background: color(c.conc) }} />
        ))}
        {g.entregas.map((e, k) => {
          // Entregas del mismo día (p. ej. dos concentraciones) se apilan en vertical.
          const mismas = g.entregas.slice(0, k).filter((x) => x.fecha === e.fecha).length;
          const total = g.entregas.filter((x) => x.fecha === e.fecha).length;
          const dy = mismas * 8 - (total - 1) * 4;
          return (
            <span key={e.id} title={`${fFecha(e.fecha)} · ${e.conc} · ${e.cantidad}`}
              className="absolute top-1/2 size-2.5 rounded-full ring-2 ring-surface"
              style={{ left: `${pos(e.fecha)}%`, background: color(e.conc), transform: `translate(-50%, calc(-50% + ${dy}px))` }} />
          );
        })}
      </div>
      <div className="relative h-4 text-[11px] text-faint" aria-hidden>
        {annos.map((y) => <span key={y} className="absolute -translate-x-1/2 tabular" style={{ left: `${pos(`${y}-01-01`)}%` }}>{y}</span>)}
      </div>

      <ul className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {g.concentraciones.map((c) => (
          <li key={c.conc} className="flex items-center gap-1.5">
            <span className="size-2 rounded-full" style={{ background: color(c.conc) }} />
            <span className="font-medium text-ink">{c.conc}</span>
            {c.primera === c.ultima ? fFecha(c.primera, "MMM yyyy") : `${fFecha(c.primera, "MMM yyyy")} – ${fFecha(c.ultima, "MMM yyyy")}`}
            <span className="text-faint">· {c.n} {c.n === 1 ? "entrega" : "entregas"}</span>
          </li>
        ))}
      </ul>

      <button onClick={() => setAbierto((v) => !v)} aria-expanded={abierto} className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-accent">
        {abierto ? "Ocultar entregas" : "Ver entregas"}
        <ChevronDown size={15} strokeWidth={1.8} className={cn("transition-transform", abierto && "rotate-180")} />
      </button>
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.3, ease }} className="overflow-hidden">
            {g.entregas.map((e) => (
              <li key={e.id} className="flex items-baseline justify-between gap-3 border-b border-line py-2 text-[13px] last:border-0">
                <span className="tabular whitespace-nowrap">{fFecha(e.fecha)}</span>
                <span className="min-w-0 flex-1 truncate text-muted">{e.conc} · {e.cantidad.toLocaleString("es-CO")} {e.cantidad === 1 ? "unidad" : "unidades"}</span>
                <span className="hidden truncate text-faint sm:inline">{e.dispensario ?? "—"}</span>
              </li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>
    </motion.li>
  );
}
