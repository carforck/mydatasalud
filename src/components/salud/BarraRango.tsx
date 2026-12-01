"use client";
// Barra horizontal segmentada por bandas (colores por token) con un marcador que llega con muelle al valor.
import { motion, useReducedMotion } from "motion/react";
import { RANGOS, posicionEn, segmentos, type MetricaId, type Sexo } from "@/lib/rangos";
import { cn } from "@/lib/cn";
import { COLOR_BANDA } from "./nivel";

const fmt = (m: MetricaId, v: number) =>
  v >= 10000 ? `${Math.round(v / 1000)}k` : v.toLocaleString("es-CO", { maximumFractionDigits: RANGOS[m].decimales > 0 && v < 10 ? RANGOS[m].decimales : 0 });

export function BarraRango({ metrica, valor, compacta, etiqueta, className, sexo = "M" }: {
  metrica: MetricaId; valor: number; compacta?: boolean; etiqueta?: string; className?: string; sexo?: Sexo;
}) {
  const reducido = useReducedMotion();
  const segs = segmentos(metrica, sexo);
  const [lo, hi] = RANGOS[metrica].escala;
  const pct = posicionEn(metrica, valor) * 100;
  const ancho = hi - lo;

  // Límites entre bandas como etiquetas mínimas; se omiten los que quedarían encimados.
  const limites: { v: number; p: number }[] = [];
  for (const s of segs.slice(0, -1)) {
    const p = ((s.hasta - lo) / ancho) * 100;
    if (!limites.length || p - limites[limites.length - 1].p >= 9) limites.push({ v: s.hasta, p });
  }

  return (
    <div className={cn("w-full", className)}>
      {etiqueta && <p className="mb-1.5 text-[12px] font-medium text-muted">{etiqueta}</p>}
      <div className={cn("relative", compacta ? "h-1.5" : "h-2.5")} role="img"
        aria-label={`${RANGOS[metrica].nombre}: ${valor.toLocaleString("es-CO")} en una escala de ${lo} a ${hi}`}>
        <div className="flex h-full w-full gap-[2px] overflow-hidden rounded-full">
          {segs.map((s, i) => (
            <span key={i} className="h-full" style={{ flexGrow: ((s.hasta - s.desde) / ancho) * 100, flexBasis: 0, background: COLOR_BANDA[s.banda.nivel], opacity: 0.9 }} />
          ))}
        </div>
        <motion.span
          aria-hidden
          className={cn(
            "absolute top-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full border-ink bg-surface shadow-[var(--shadow-card)]",
            compacta ? "size-3 border-2" : "size-[18px] border-[3px]",
          )}
          initial={reducido ? false : { left: "0%", opacity: 0 }}
          animate={{ left: `${pct}%`, opacity: 1 }}
          transition={reducido ? { duration: 0 } : { type: "spring", bounce: 0.12, duration: 0.7, delay: 0.1 }}
        />
      </div>
      {!compacta && (
        <div className="relative mt-1.5 h-4 text-[11px] text-faint tabular">
          {limites.map((l) => (
            <span key={l.v} className="absolute -translate-x-1/2 whitespace-nowrap" style={{ left: `${l.p}%` }}>{fmt(metrica, l.v)}</span>
          ))}
        </div>
      )}
    </div>
  );
}

/** Presión: dos barras (sistólica y diastólica). */
export function BarraPresion({ sis, dia, compacta }: { sis: number; dia: number; compacta?: boolean }) {
  if (compacta) return <BarraRango metrica="pas" valor={sis} compacta />;
  return (
    <div className="flex flex-col gap-3">
      <BarraRango metrica="pas" valor={sis} etiqueta={`Sistólica (la alta): ${sis}`} />
      <BarraRango metrica="pad" valor={dia} etiqueta={`Diastólica (la baja): ${dia}`} />
    </div>
  );
}
