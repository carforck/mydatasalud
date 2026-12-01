"use client";
import { addDays, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { motion } from "motion/react";
import { useMemo, useState } from "react";
import { Card, Segmented } from "@/components/ui";
import { cn } from "@/lib/cn";
import { fNum } from "@/lib/format";
import type { EntradaBitacora } from "@/lib/types";
import { CaraEstado } from "./CaraEstado";
import { diaLocal, estadoDeEntrada, etiquetaEstado, tonoEstado } from "./dimensiones";

type Rango = "7" | "30";
const W = 300;
const H = 56;

/** Promedio diario del estado general; null en días sin registro. */
function serie(entradas: EntradaBitacora[], hoy: string, dias: number, desplazamiento = 0) {
  const porDia = new Map<string, number[]>();
  for (const e of entradas) {
    const d = diaLocal(e);
    porDia.set(d, [...(porDia.get(d) ?? []), estadoDeEntrada(e)]);
  }
  const h = parseISO(hoy);
  return Array.from({ length: dias }, (_, i) => {
    const d = format(addDays(h, -(dias - 1 - i) - desplazamiento), "yyyy-MM-dd");
    const xs = porDia.get(d);
    return xs ? xs.reduce((a, b) => a + b, 0) / xs.length : null;
  });
}
const media = (xs: (number | null)[]) => {
  const v = xs.filter((x): x is number => x != null);
  return v.length ? v.reduce((a, b) => a + b, 0) / v.length : null;
};

/** Mini tendencia sobria del estado general (7/30 días) con comparación al periodo anterior. */
export function Tendencia({ entradas, hoy }: { entradas: EntradaBitacora[]; hoy: string }) {
  const [rango, setRango] = useState<Rango>("7");
  const n = Number(rango);
  const { puntos, prom, delta } = useMemo(() => {
    const s = serie(entradas, hoy, n);
    const prev = media(serie(entradas, hoy, n, n));
    const p = media(s);
    return { puntos: s, prom: p, delta: p != null && prev != null ? p - prev : null };
  }, [entradas, hoy, n]);

  // Segmentos continuos (se cortan en días sin registro).
  const paso = W / Math.max(1, n - 1);
  const y = (v: number) => H - 4 - ((v - 1) / 4) * (H - 8);
  const tramos: string[] = [];
  let actual = "";
  puntos.forEach((v, i) => {
    if (v == null) { if (actual) tramos.push(actual); actual = ""; return; }
    actual += `${actual ? "L" : "M"}${(i * paso).toFixed(1)} ${y(v).toFixed(1)} `;
  });
  if (actual) tramos.push(actual);
  const ultimoIdx = puntos.findLastIndex((v) => v != null);

  return (
    <Card className="flex flex-col gap-3">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          {prom != null ? <CaraEstado v={prom} size={40} /> : <CaraEstado v={3} size={40} activa={false} />}
          <div>
            <p className={cn("font-display text-[20px] font-semibold leading-tight tracking-tight", prom != null ? tonoEstado(prom) : "text-faint")}>
              {prom != null ? etiquetaEstado(prom) : "Sin datos"}
            </p>
            <p className="text-[12.5px] text-muted">
              {prom != null ? `Promedio ${fNum(prom, 1)} / 5` : `Últimos ${n} días`}
              {delta != null && Math.abs(delta) >= 0.15 && (
                <span className={delta > 0 ? "text-accent" : "text-warn"}> · {delta > 0 ? "mejor" : "peor"} que antes</span>
              )}
            </p>
          </div>
        </div>
        <Segmented value={rango} onChange={setRango} options={[{ value: "7", label: "7 d" }, { value: "30", label: "30 d" }]} />
      </div>

      <div className="relative h-14 w-full">
        <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full overflow-visible" aria-hidden>
          {[1, 3, 5].map((v) => (
            <line key={v} x1={0} x2={W} y1={y(v)} y2={y(v)} className="stroke-line" strokeDasharray={v === 3 ? "3 4" : undefined} vectorEffect="non-scaling-stroke" />
          ))}
          {tramos.map((d, i) => (
            <motion.path key={`${rango}-${i}`} d={d} fill="none" className="stroke-accent" strokeWidth={2} strokeLinecap="round" strokeLinejoin="round"
              vectorEffect="non-scaling-stroke" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }} />
          ))}
        </svg>
        {puntos.map((v, i) => v != null && (tramos.length === 0 || i === ultimoIdx || n === 7) && (
          <span key={`${rango}-${i}`} className={cn("absolute size-[7px] -translate-x-1/2 -translate-y-1/2 rounded-full ring-2 ring-surface", i === ultimoIdx ? "bg-accent" : "bg-accent/50")}
            style={{ left: `${(i / Math.max(1, n - 1)) * 100}%`, top: `${(y(v) / H) * 100}%` }} />
        ))}
      </div>
      <div className="flex justify-between text-[11px] text-faint">
        <span>{format(addDays(parseISO(hoy), -(n - 1)), "d MMM", { locale: es })}</span>
        <span>Hoy</span>
      </div>
    </Card>
  );
}
