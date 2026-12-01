"use client";
// Tarjeta del día: rota datos útiles (no frases motivacionales) con una transición de texto.
// Se pausa fuera de vista o con la pestaña oculta; tocarla pasa al siguiente.
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useInView } from "motion/react";
import { differenceInCalendarDays, differenceInCalendarMonths, parseISO } from "date-fns";
import { CalendarDays, FlaskConical, Gauge, HeartPulse, Scale, type LucideIcon } from "lucide-react";
import { Card, ease } from "@/components/ui";
import { cn } from "@/lib/cn";
import { seriePeso, ultimaPA } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import { hoyISO } from "@/lib/store";
import type { Evento, Laboratorio, Medicion } from "@/lib/types";

interface Dato { id: string; icono: LucideIcon; tono: string; texto: string; detalle?: string }

const dias = (n: number) => (n === 1 ? "1 día" : `${n} días`);
const PERIODO = 6500;

function suscribirVisibilidad(f: () => void) {
  document.addEventListener("visibilitychange", f);
  return () => document.removeEventListener("visibilitychange", f);
}

export function useDatos(mediciones: Medicion[], eventos: Evento[], laboratorios: Laboratorio[]): Dato[] {
  return useMemo(() => {
    const hoy = hoyISO();
    const d = (f: string) => differenceInCalendarDays(parseISO(hoy), parseISO(f));
    const out: Dato[] = [];
    const pa = ultimaPA(mediciones);
    const tono = (n: number) => (n >= 3 ? "var(--danger)" : n === 2 ? "var(--warn)" : n === 1 ? "var(--info)" : "var(--accent)");
    if (pa) {
      const n = d(pa.fecha);
      out.push({
        id: "pa-dias", icono: Gauge, tono: n > 14 ? "var(--warn)" : "var(--accent)",
        texto: n <= 0 ? "Hoy registraste tu presión" : `Han pasado ${dias(n)} desde tu última medición de presión`,
        detalle: n > 14 ? "Una toma en casa ayuda a ver la tendencia." : undefined,
      });
      out.push({
        id: "pa-valor", icono: HeartPulse, tono: tono(pa.nivel),
        texto: pa.tomas > 1
          ? `Tu última presión fue ${pa.sis}/${pa.dia} mmHg, promedio de ${pa.tomas} tomas`
          : `Tu última toma fue ${pa.sis}/${pa.dia} mmHg`,
        detalle: `${pa.etiqueta} · ${fFecha(pa.fecha)}`,
      });
    }
    const peso = seriePeso(mediciones).at(-1);
    if (peso?.pesoKg != null) {
      const n = d(peso.fecha);
      out.push({ id: "peso", icono: Scale, tono: "var(--chart-1)", texto: `Último peso: ${fNum(peso.pesoKg, 1)} kg`, detalle: n <= 0 ? "Registrado hoy" : `Hace ${dias(n)} · ${fFecha(peso.fecha)}` });
    }
    const prox = eventos.filter((e) => e.fecha >= hoy).sort((a, b) => (a.fecha + (a.hora ?? "")).localeCompare(b.fecha + (b.hora ?? "")))[0];
    if (prox) {
      const n = d(prox.fecha) * -1;
      out.push({ id: "evento", icono: CalendarDays, tono: "var(--info)", texto: n === 0 ? `Hoy: ${prox.titulo}` : n === 1 ? `Mañana: ${prox.titulo}` : `${prox.titulo} en ${dias(n)}`, detalle: `${fFecha(prox.fecha)}${prox.hora ? ` · ${prox.hora}` : ""}` });
    }
    const lab = [...laboratorios].sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
    if (lab) {
      const m = differenceInCalendarMonths(parseISO(hoy), parseISO(lab.fecha));
      out.push({ id: "lab", icono: FlaskConical, tono: m >= 6 ? "var(--warn)" : "var(--accent)", texto: m < 1 ? "Tu último laboratorio es de este mes" : `Tu último laboratorio fue hace ${m === 1 ? "1 mes" : `${m} meses`}`, detalle: fFecha(lab.fecha) });
    }
    return out;
  }, [mediciones, eventos, laboratorios]);
}

export function DatoDelDia({ mediciones, eventos, laboratorios }: { mediciones: Medicion[]; eventos: Evento[]; laboratorios: Laboratorio[] }) {
  const datos = useDatos(mediciones, eventos, laboratorios);
  const [i, setI] = useState(0);
  const ref = useRef<HTMLDivElement>(null);
  const enVista = useInView(ref, { amount: 0.5 });
  const visible = useSyncExternalStore(suscribirVisibilidad, () => document.visibilityState === "visible", () => false);
  const n = datos.length;
  const actual = n ? datos[i % n] : null;

  useEffect(() => {
    if (n < 2 || !enVista || !visible) return;
    const t = setTimeout(() => setI((x) => (x + 1) % n), PERIODO);
    return () => clearTimeout(t);
  }, [i, n, enVista, visible]);

  if (!actual) return null;
  const Icono = actual.icono;

  return (
    <Card className="relative overflow-hidden p-0">
      <div ref={ref} role="button" tabIndex={0} aria-label="Siguiente dato" aria-live="polite"
        onClick={() => setI((x) => (x + 1) % n)} onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), setI((x) => (x + 1) % n))}
        className="tactil flex min-h-[76px] cursor-pointer items-center gap-3.5 px-4 py-3 md:px-5">
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span key={actual.id + "-i"} className="grid size-10 shrink-0 place-items-center rounded-full"
            style={{ color: actual.tono, background: `color-mix(in srgb, ${actual.tono} 14%, transparent)` }}
            initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.6, opacity: 0 }} transition={{ type: "spring", bounce: 0.3, duration: 0.5 }}>
            <Icono size={19} strokeWidth={1.9} />
          </motion.span>
        </AnimatePresence>
        <div className="relative min-w-0 flex-1">
          <AnimatePresence mode="wait" initial={false}>
            <motion.div key={actual.id} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.35, ease }}>
              <p className="text-[12px] font-medium uppercase tracking-wide text-faint">Dato del día</p>
              <p className="text-[15px] font-medium leading-snug">{actual.texto}</p>
              {actual.detalle && <p className="text-[13px] text-muted">{actual.detalle}</p>}
            </motion.div>
          </AnimatePresence>
        </div>
        {n > 1 && (
          <div className="flex shrink-0 flex-col gap-1" aria-hidden>
            {datos.map((x, j) => (
              <span key={x.id} className={cn("block h-3 w-1 rounded-full transition-[transform,background-color] duration-300", j === i % n ? "bg-ink/50" : "scale-y-[0.34] bg-faint/40")} />
            ))}
          </div>
        )}
      </div>
    </Card>
  );
}
