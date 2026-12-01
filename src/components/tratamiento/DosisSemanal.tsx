"use client";
// Tarjeta "Dosis de esta semana" para fármacos semanales con escalado (p. ej. GLP-1 tipo Wegovy),
// a partir de las Intervenciones de tipo fármaco con etapas.
//
// El modelo no tiene un registro de "aplicación" semanal: se guarda como Evento tipo "medicamento"
// con una marca en `notas` ([aplicacion:<intervencionId>]) para poder encontrarlo. Así además aparece
// en el Calendario.
import { useMemo } from "react";
import { AnimatePresence, motion } from "motion/react";
import { CalendarClock, Check, Syringe } from "lucide-react";
import { getISODay, parseISO } from "date-fns";
import { Card, ease } from "@/components/ui";
import { hoyISO, useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Evento, Intervencion } from "@/lib/types";
import { diasEntre, sumarDias } from "./comun";
import { estadoEtapas } from "./Intervenciones";
import { horaActual, useToastTomas, vibrar } from "./tomas";

const marca = (id: string) => `[aplicacion:${id}]`;
const DIAS = ["", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado", "domingo"];

export interface DosisInfo {
  i: Intervencion;
  dosis: string | null;          // dosis de la etapa actual
  proxima: { dosis: string; inicio: string; dias: number } | null;
  ultima: Evento | null;         // última aplicación registrada
  aplicadaEstaSemana: boolean;   // hay aplicación en los últimos 6 días
  toca: string;                  // fecha de la próxima aplicación
  diasParaToca: number;          // 0 hoy, <0 atrasada
  diaHabitual: string;           // "lunes"…
}

/** Intervenciones de fármaco con etapas vigentes (o por empezar) y su estado semanal. */
export function useDosisSemanal(): DosisInfo[] {
  const intervenciones = useSalud((s) => s.intervenciones);
  const eventos = useSalud((s) => s.eventos);
  const hoy = hoyISO();

  return useMemo(() => {
    return intervenciones
      .filter((i) => i.tipo === "farmaco" && i.etapas?.length && (!i.fin || i.fin >= hoy))
      .map((i): DosisInfo | null => {
        const { orden, actual, siguiente, diasSiguiente } = estadoEtapas(i.etapas!, hoy);
        if (actual < 0 && siguiente < 0) return null;
        const aplicaciones = eventos
          .filter((e) => e.notas?.includes(marca(i.id)))
          .sort((a, b) => (b.fecha + (b.hora ?? "")).localeCompare(a.fecha + (a.hora ?? "")));
        const ultima = aplicaciones[0] ?? null;
        const aplicadaEstaSemana = !!ultima && diasEntre(ultima.fecha, hoy) < 7 && ultima.fecha <= hoy;
        // Día de referencia: última aplicación o inicio de la etapa (o del esquema).
        const ref = ultima?.fecha ?? (actual >= 0 ? orden[actual].inicio : orden[siguiente].inicio);
        let toca: string;
        if (ultima) toca = sumarDias(ultima.fecha, 7);
        else if (ref > hoy) toca = ref;
        else toca = sumarDias(hoy, -(diasEntre(ref, hoy) % 7)); // ocurrencia más reciente del día habitual
        return {
          i,
          dosis: actual >= 0 ? orden[actual].dosis : null,
          proxima: siguiente >= 0 && diasSiguiente != null ? { dosis: orden[siguiente].dosis, inicio: orden[siguiente].inicio, dias: diasSiguiente } : null,
          ultima,
          aplicadaEstaSemana,
          toca,
          diasParaToca: diasEntre(hoy, toca),
          diaHabitual: DIAS[getISODay(parseISO(ref))],
        };
      })
      .filter((x): x is DosisInfo => x != null);
  }, [intervenciones, eventos, hoy]);
}

function useRegistrarAplicacion() {
  const mostrar = useToastTomas((s) => s.mostrar);
  return (d: DosisInfo) => {
    const { agregar, eliminar } = useSalud.getState();
    const hora = horaActual();
    const id = agregar("eventos", {
      fecha: hoyISO(), hora, tipo: "medicamento",
      titulo: `Aplicación ${d.i.nombre}${d.dosis ? ` · ${d.dosis}` : ""}`,
      notas: `Dosis semanal registrada desde Tratamiento → Hoy. ${marca(d.i.id)}`,
    });
    vibrar(14);
    mostrar(`Aplicación registrada a las ${hora}`, () => eliminar("eventos", id));
  };
}

const cuando = (dias: number, fecha: string) =>
  dias === 0 ? "hoy" : dias === 1 ? "mañana" : dias === -1 ? "ayer" : dias < 0 ? `el ${fFecha(fecha, "EEEE d")}` : `el ${fFecha(fecha, "EEEE d 'de' MMM")}`;

export function DosisSemanal() {
  const lista = useDosisSemanal();
  const registrar = useRegistrarAplicacion();
  if (!lista.length) return null;

  return (
    <div className="flex flex-col gap-3">
      {lista.map((d) => {
        const pendiente = !d.aplicadaEstaSemana && d.dosis != null && d.diasParaToca <= 0;
        return (
          <Card key={d.i.id} className={cn("p-4 transition-colors", pendiente && "border-accent/40")}>
            <div className="flex items-start gap-3">
              <span className="flex size-10 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent">
                <Syringe size={19} strokeWidth={1.9} />
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-[12px] font-medium uppercase tracking-wide text-faint">Dosis de esta semana</p>
                <p className="truncate text-[16px] font-semibold">{d.i.nombre}</p>
                <p className="mt-0.5 text-[14px]">
                  {d.dosis ? <span className="font-display text-[22px] font-semibold tracking-tight">{d.dosis}</span>
                    : <span className="text-muted">Empieza {cuando(d.diasParaToca, d.toca)}{d.proxima ? ` con ${d.proxima.dosis}` : ""}</span>}
                </p>
              </div>
            </div>

            <div className="mt-3 grid gap-1.5 text-[13px] text-muted">
              {d.dosis && (
                <p className="flex items-center gap-2">
                  <CalendarClock size={15} strokeWidth={1.8} className="shrink-0" />
                  {d.aplicadaEstaSemana && d.ultima
                    ? <>Aplicada {cuando(diasEntre(hoyISO(), d.ultima.fecha), d.ultima.fecha)}{d.ultima.hora ? ` a las ${d.ultima.hora}` : ""} · la próxima {cuando(d.diasParaToca, d.toca)}</>
                    : <>Día habitual: {d.diaHabitual} · {d.diasParaToca === 0 ? "toca hoy" : d.diasParaToca > 0 ? `toca ${cuando(d.diasParaToca, d.toca)}` : `tocaba ${cuando(d.diasParaToca, d.toca)}`}</>}
                </p>
              )}
              {d.proxima && d.dosis && (
                <p className="rounded-xl bg-surface-2 px-3 py-2">
                  Siguiente escalado: <span className="font-medium text-ink">{d.proxima.dosis}</span> {cuando(d.proxima.dias, d.proxima.inicio)}
                  {d.proxima.dias > 1 && <span className="tabular"> · en {d.proxima.dias} días</span>}
                </p>
              )}
            </div>

            {d.dosis && (
              <AnimatePresence mode="wait" initial={false}>
                {d.aplicadaEstaSemana ? (
                  <motion.div key="ok" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.25, ease }}
                    className="mt-3 flex h-11 items-center justify-center gap-2 rounded-xl bg-accent-soft text-[14px] font-medium text-accent">
                    <Check size={17} strokeWidth={2.4} /> Aplicación de la semana registrada
                  </motion.div>
                ) : (
                  <motion.button key="btn" type="button" onClick={() => registrar(d)} whileTap={{ scale: 0.97 }}
                    initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
                    className={cn("mt-3 flex h-11 w-full items-center justify-center gap-2 rounded-xl text-[14px] font-semibold",
                      pendiente ? "bg-accent text-surface" : "border border-line bg-surface text-ink")}>
                    <Syringe size={16} strokeWidth={2} /> Registrar aplicación de hoy
                  </motion.button>
                )}
              </AnimatePresence>
            )}
          </Card>
        );
      })}
    </div>
  );
}

/** Versión de una línea para la tarjeta del inicio (solo si toca o está pendiente). */
export function DosisSemanalLinea() {
  const lista = useDosisSemanal().filter((d) => d.dosis && !d.aplicadaEstaSemana && d.diasParaToca <= 0);
  const registrar = useRegistrarAplicacion();
  if (!lista.length) return null;
  return (
    <div className="flex flex-col gap-2">
      {lista.map((d) => (
        <div key={d.i.id} className="flex items-center gap-3 rounded-2xl bg-accent-soft px-3 py-2">
          <Syringe size={17} strokeWidth={1.9} className="shrink-0 text-accent" />
          <p className="min-w-0 flex-1 text-[13px]">
            <span className="font-medium">{d.i.nombre} {d.dosis}</span>
            <span className="block text-muted">{d.diasParaToca === 0 ? "Toca hoy" : `Tocaba ${cuando(d.diasParaToca, d.toca)}`}</span>
          </p>
          <motion.button type="button" whileTap={{ scale: 0.95 }} onClick={() => registrar(d)}
            className="h-11 shrink-0 rounded-xl bg-accent px-3 text-[13px] font-semibold text-surface">
            Aplicada
          </motion.button>
        </div>
      ))}
    </div>
  );
}
