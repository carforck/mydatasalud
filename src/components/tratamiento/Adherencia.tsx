"use client";
import { useMemo } from "react";
import { motion } from "motion/react";
import { getISODay, parseISO } from "date-fns";
import { Card, CardTitle, ease } from "@/components/ui";
import { useSalud, hoyISO } from "@/lib/store";
import { fFecha, fNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Medicamento, Toma } from "@/lib/types";
import { sumarDias } from "./comun";

const DIAS = 60;

const activoEn = (m: Medicamento, d: string) => (!m.inicio || m.inicio <= d) && (!m.fin || d <= m.fin);

/**
 * Porcentaje de un día: tomadas / esperadas.
 * Esperadas = medicamentos no tópicos activos ese día + tópicos que tengan registro ese día
 * (los tópicos son "según indicación": no se cuentan como fallo si no se registran).
 * Sin ningún registro ese día → null (neutro).
 */
function pctDia(d: string, meds: Medicamento[], tomasDia: Toma[]) {
  if (!tomasDia.length) return null;
  const conRegistro = new Set(tomasDia.map((t) => t.medicamentoId));
  const esperados = meds.filter((m) => activoEn(m, d) && (m.momento !== "tópico" || conRegistro.has(m.id)));
  const ids = new Set(esperados.map((m) => m.id));
  const tomadas = tomasDia.filter((t) => t.tomada && ids.has(t.medicamentoId)).length;
  const den = Math.max(esperados.length, 1);
  return Math.min(1, tomadas / den);
}

function tono(p: number | null) {
  if (p == null) return "bg-surface-2";
  if (p === 0) return "bg-warn-soft";
  if (p < 0.5) return "bg-accent/25";
  if (p < 1) return "bg-accent/55";
  return "bg-accent";
}

export function Adherencia() {
  const medicamentos = useSalud((s) => s.medicamentos);
  const tomas = useSalud((s) => s.tomas);
  const hoy = hoyISO();

  const { dias, relleno } = useMemo(() => {
    const porFecha = new Map<string, Toma[]>();
    for (const t of tomas) porFecha.set(t.fecha, [...(porFecha.get(t.fecha) ?? []), t]);
    const desde = sumarDias(hoy, -(DIAS - 1));
    const dias = Array.from({ length: DIAS }, (_, i) => {
      const d = sumarDias(desde, i);
      const td = porFecha.get(d) ?? [];
      return { d, p: pctDia(d, medicamentos, td), n: td.filter((t) => t.tomada).length };
    });
    // Celdas vacías para alinear la primera columna en lunes.
    const relleno = getISODay(parseISO(desde)) - 1;
    return { dias, relleno };
  }, [tomas, medicamentos, hoy]);

  const porMed = useMemo(() => {
    const fechasConRegistro = new Set(tomas.map((t) => t.fecha));
    const calc = (m: Medicamento, n: number) => {
      let den = 0, num = 0;
      for (let i = 0; i < n; i++) {
        const d = sumarDias(hoy, -i);
        if (!activoEn(m, d)) continue;
        const t = tomas.find((x) => x.medicamentoId === m.id && x.fecha === d);
        if (m.momento === "tópico") { if (t?.tomada) num++; continue; }
        if (!fechasConRegistro.has(d)) continue;
        den++;
        if (t?.tomada) num++;
      }
      return m.momento === "tópico" ? { aplicaciones: num } : { pct: den ? num / den : null };
    };
    return medicamentos.filter((m) => m.activo).map((m) => ({ m, s7: calc(m, 7), s30: calc(m, 30) }));
  }, [tomas, medicamentos, hoy]);

  const registrados = dias.filter((x) => x.p != null);
  const global = registrados.length ? registrados.reduce((a, x) => a + (x.p ?? 0), 0) / registrados.length : null;

  return (
    <div className="grid gap-4 lg:grid-cols-[auto_1fr]">
      <Card>
        <CardTitle hint={`Últimos ${DIAS} días · días sin registro en gris neutro`}>Mapa de tomas</CardTitle>
        <div className="flex gap-3">
          <div className="grid grid-rows-7 gap-[5px] pt-0 text-[10px] leading-[18px] text-faint">
            {["L", "", "X", "", "V", "", "D"].map((l, i) => <span key={i} className="h-[18px] sm:h-5 sm:leading-5">{l}</span>)}
          </div>
          <div className="grid grid-flow-col grid-rows-7 gap-[5px]">
            {Array.from({ length: relleno }).map((_, i) => <span key={`r${i}`} className="h-[18px] w-[18px] sm:h-5 sm:w-5" />)}
            {dias.map((x, i) => (
              <motion.span
                key={x.d}
                initial={{ opacity: 0, scale: 0.6 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: i * 0.006, duration: 0.3, ease }}
                title={`${fFecha(x.d)} · ${x.p == null ? "sin registro" : `${Math.round(x.p * 100)} %`}`}
                className={cn(
                  "h-[18px] w-[18px] rounded-[5px] sm:h-5 sm:w-5",
                  tono(x.p),
                  x.d === hoy && "ring-1 ring-ink/40 ring-offset-1 ring-offset-surface",
                )}
              />
            ))}
          </div>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-faint">
          <Leyenda cls="bg-surface-2" t="Sin registro" />
          <Leyenda cls="bg-warn-soft" t="0 %" />
          <Leyenda cls="bg-accent/25" t="< 50 %" />
          <Leyenda cls="bg-accent/55" t="< 100 %" />
          <Leyenda cls="bg-accent" t="Completo" />
        </div>
      </Card>

      <Card>
        <CardTitle
          hint="Sobre los días con algún registro. Los tópicos muestran aplicaciones registradas."
          action={global != null ? <span className="text-[13px] text-muted">Promedio 60 d <span className="tabular font-medium text-ink">{fNum(global * 100, 0)} %</span></span> : undefined}
        >
          Adherencia por medicamento
        </CardTitle>
        {registrados.length === 0 && <p className="mb-3 text-[13px] text-faint">Aún no hay registros. Marca las tomas en “Hoy”.</p>}
        <div className="flex flex-col divide-y divide-line">
          <div className="grid grid-cols-[1fr_72px_72px] gap-3 pb-2 text-[11px] font-medium uppercase tracking-wide text-faint sm:grid-cols-[1fr_120px_120px]">
            <span>Medicamento</span><span>7 días</span><span>30 días</span>
          </div>
          {porMed.map(({ m, s7, s30 }) => (
            <div key={m.id} className="grid grid-cols-[1fr_72px_72px] items-center gap-3 py-2.5 sm:grid-cols-[1fr_120px_120px]">
              <span className="truncate text-[14px]">{m.nombre}</span>
              <Celda s={s7} />
              <Celda s={s30} />
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

function Celda({ s }: { s: { pct?: number | null; aplicaciones?: number } }) {
  if (s.aplicaciones != null) return <span className="tabular text-[13px] text-muted">{s.aplicaciones} apl.</span>;
  if (s.pct == null) return <span className="text-[13px] text-faint">—</span>;
  return (
    <span className="flex items-center gap-2">
      <span className="hidden h-1.5 flex-1 overflow-hidden rounded-full bg-surface-2 sm:block">
        <motion.span className="block h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${s.pct * 100}%` }} transition={{ duration: 0.7, ease }} />
      </span>
      <span className="tabular w-10 text-right text-[13px] font-medium">{Math.round(s.pct * 100)} %</span>
    </span>
  );
}

function Leyenda({ cls, t }: { cls: string; t: string }) {
  return <span className="flex items-center gap-1"><span className={cn("h-2.5 w-2.5 rounded-[3px]", cls)} />{t}</span>;
}
