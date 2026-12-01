"use client";
// Piezas de la ruta de salud: línea de vida, filas de intervención e iconos de estado.
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { AlertCircle, CheckCircle2, ChevronRight, CircleDashed, Clock, Stethoscope, CalendarClock, Hourglass } from "lucide-react";
import { differenceInCalendarDays, parseISO } from "date-fns";
import { ease } from "@/components/ui";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import { MOMENTOS, textoFrecuencia, type Estado, type Evaluada, type MomentoVida } from "@/lib/ruta";
import { confianza, estatusFuente, titulo } from "./textos";

/* ─── Estado ─────────────────────────────────────────────────────────────── */

const ICONO: Record<Estado, { Icon: typeof CheckCircle2; cls: string }> = {
  al_dia: { Icon: CheckCircle2, cls: "bg-accent-soft text-accent" },
  pendiente: { Icon: Clock, cls: "bg-warn-soft text-warn" },
  vencido: { Icon: AlertCircle, cls: "bg-danger-soft text-danger" },
  sin_datos: { Icon: CircleDashed, cls: "bg-surface-2 text-muted" },
  segun_riesgo: { Icon: Stethoscope, cls: "bg-surface-2 text-muted" },
  no_aplica_aun: { Icon: Hourglass, cls: "bg-surface-2 text-faint" },
};
export const COLOR_ESTADO: Record<Estado, string> = {
  al_dia: "text-accent", pendiente: "text-warn", vencido: "text-danger", sin_datos: "text-muted", segun_riesgo: "text-muted", no_aplica_aun: "text-faint",
};

export function IconoEstado({ estado, size = 30 }: { estado: Estado; size?: number }) {
  const { Icon, cls } = ICONO[estado];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full", cls)} style={{ width: size, height: size }} aria-hidden>
      <Icon size={Math.round(size * 0.56)} strokeWidth={1.9} />
    </span>
  );
}

/** Línea secundaria de una fila: estado en palabras + fechas clave. */
export function lineaEstado(x: Evaluada): { estado: string; detalle: string } {
  const e = x.estado;
  const it = x.item;
  const u = e.ultimaVez && fFecha(e.ultimaVez.fecha);
  switch (e.estado) {
    case "al_dia":
      if (e.limite) return { estado: "Al día", detalle: `Hecha el ${u}` };
      return { estado: "Al día", detalle: e.proximaFecha ? `Próxima: ${fFecha(e.proximaFecha)}` : `Hecha el ${u}` };
    case "pendiente":
      return { estado: "Pendiente", detalle: e.limite ? `Hasta el ${fFecha(e.limite)}` : `Toca el ${fFecha(e.proximaFecha!)}` };
    case "vencido":
      return { estado: "Vencido", detalle: `Desde el ${fFecha(e.vencioEl!)}` };
    case "sin_datos":
      return { estado: "Sin registro", detalle: it.frecuencia.tipo === "segun_riesgo" ? "Pregunta en tu EPS" : textoFrecuencia(it) };
    case "no_aplica_aun":
      return { estado: "Más adelante", detalle: `Desde los ${it.edadMin} años` };
    default:
      if (it.enConsulta) return { estado: "En la consulta", detalle: "Valoración integral" };
      if (u) return { estado: "Según criterio", detalle: `Última: ${u}` };
      return { estado: /por demanda/i.test(it.criterio ?? "") ? "Por solicitud" : "Según criterio", detalle: criterioCorto(it.criterio) };
  }
}

/** Criterio en pocas palabras para la fila (el completo va en el detalle). */
function criterioCorto(c?: string) {
  if (!c || /por demanda/i.test(c)) return "Cuando lo necesites";
  if (/^ver sección/i.test(c)) return "Según tu carné de vacunas";
  const corto = c.split(/[:;(]| y nacido| \(/)[0].trim();
  return corto.length > 44 ? corto.slice(0, 42).replace(/\s+\S*$/, "") + "…" : corto;
}

/** Etiqueta corta de la fuente para filas del programa crónico. */
const CORTA: Record<string, string> = { proyecto: "Proyecto", GPC: "GPC", "proyecto+GPC": "GPC · Proyecto", lineamiento: "Lineamiento" };

export function Etiqueta({ children, className }: { children: ReactNode; className?: string }) {
  return <span className={cn("inline-flex shrink-0 items-center rounded-md border border-line px-1.5 py-px text-[10.5px] font-medium uppercase tracking-[0.04em] text-muted", className)}>{children}</span>;
}

/* ─── Fila ───────────────────────────────────────────────────────────────── */

export function FilaIntervencion({ x, onClick, mostrarFuente, i = 0 }: { x: Evaluada; onClick: () => void; mostrarFuente?: boolean; i?: number }) {
  const { estado, detalle } = lineaEstado(x);
  const conf = confianza(x.item);
  return (
    <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: Math.min(i * 0.025, 0.25) }}>
      <button type="button" onClick={onClick}
        className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2 md:px-5"
        aria-label={`${titulo(x.item)}: ${estado}, ${detalle}`}>
        <IconoEstado estado={x.estado.estado} />
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-snug">{titulo(x.item)}</p>
          <p className="mt-0.5 flex flex-wrap items-center gap-x-1.5 gap-y-1 text-[13px] leading-snug">
            <span className={cn("font-medium", COLOR_ESTADO[x.estado.estado])}>{estado}</span>
            <span className="text-faint" aria-hidden>·</span>
            <span className="tabular text-muted">{detalle}</span>
            {x.estado.agendado && (
              <span className="inline-flex items-center gap-1 text-muted"><CalendarClock size={12} strokeWidth={2} className="text-info" /><span className="tabular">{fFecha(x.estado.agendado.fecha, "d MMM")}</span></span>
            )}
            {mostrarFuente && x.item.estatusFuente && <Etiqueta className="ml-0.5">{CORTA[x.item.estatusFuente]}</Etiqueta>}
            {conf === "baja" && <Etiqueta className="ml-0.5 text-warn">Confianza baja</Etiqueta>}
          </p>
        </div>
        <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-faint" aria-hidden />
      </button>
    </motion.li>
  );
}

export function Subgrupo({ titulo, extra, children }: { titulo: string; extra?: ReactNode; children: ReactNode }) {
  return (
    <section className="border-t border-line first:border-t-0">
      <div className="flex items-center justify-between gap-2 px-4 pb-1 pt-4 md:px-5">
        <h3 className="text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">{titulo}</h3>
        {extra}
      </div>
      <ul className="divide-y divide-line/70">{children}</ul>
    </section>
  );
}

/* ─── Línea de vida ──────────────────────────────────────────────────────── */

export function LineaDeVida({ momento, nacimiento, hoy }: { momento: MomentoVida; nacimiento: string; hoy: string }) {
  const dias = differenceInCalendarDays(parseISO(hoy), parseISO(nacimiento));
  const edadExacta = dias / 365.2425;
  const fin = (momento.hasta ?? momento.desde + 20) + 1;
  const frac = Math.min(1, Math.max(0, (edadExacta - momento.desde) / (fin - momento.desde)));
  const n = MOMENTOS.length;
  // El segmento actual es 1,5 veces más ancho (más espacio para su etiqueta y el marcador).
  const pos = ((momento.indice + frac * 1.5) / (n + 0.5)) * 100;
  const sig = momento.siguiente;
  const faltan = sig?.fecha ? differenceInCalendarDays(parseISO(sig.fecha), parseISO(hoy)) : null;
  const tiempo = faltan == null ? null : faltan >= 365
    ? `${Math.floor(faltan / 365)} ${Math.floor(faltan / 365) === 1 ? "año" : "años"}${Math.floor((faltan % 365) / 30.44) ? ` y ${Math.floor((faltan % 365) / 30.44)} ${Math.floor((faltan % 365) / 30.44) === 1 ? "mes" : "meses"}` : ""}`
    : `${Math.max(1, Math.round(faltan / 30.44))} meses`;

  return (
    <div>
      <div className="relative pt-7" role="img" aria-label={`Línea de vida: estás en ${momento.nombre}, ${Math.floor(edadExacta)} años.`}>
        {/* Marcador */}
        <motion.div className="absolute top-0 -translate-x-1/2" style={{ left: `${pos}%` }}
          initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.5, ease, delay: 0.2 }}>
          <span className="tabular block whitespace-nowrap rounded-full bg-ink px-2 py-0.5 text-[11px] font-semibold text-bg">{Math.floor(edadExacta)} años</span>
        </motion.div>
        <div className="flex gap-[3px]">
          {MOMENTOS.map((m, i) => (
            <div key={m.id} style={{ flexGrow: i === momento.indice ? 1.5 : 1 }} className={cn("relative h-2 basis-0 overflow-hidden first:rounded-l-full last:rounded-r-full",
              i < momento.indice ? "bg-accent/35" : i === momento.indice ? "bg-accent-soft" : "bg-surface-2")}>
              {i === momento.indice && (
                <motion.div className="absolute inset-y-0 left-0 bg-accent" initial={{ width: 0 }} animate={{ width: `${frac * 100}%` }} transition={{ duration: 0.8, ease }} />
              )}
            </div>
          ))}
        </div>
        <motion.span aria-hidden className="absolute top-[26px] size-3 -translate-x-1/2 rounded-full border-2 border-surface bg-accent shadow-sm"
          style={{ left: `${pos}%` }} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.3, duration: 0.5, delay: 0.5 }} />
        <div className="mt-2 flex gap-[3px]">
          {MOMENTOS.map((m, i) => (
            <div key={m.id} style={{ flexGrow: i === momento.indice ? 1.5 : 1 }} className="min-w-0 basis-0 text-center" lang="es">
              <p className={cn("hyphens-auto break-words text-[10.5px] leading-tight", i === momento.indice ? "font-semibold text-ink" : "text-muted")}>{m.nombre}</p>
              <p className="tabular text-[10px] leading-tight text-faint">{m.hasta == null ? `${m.desde}+` : `${m.desde}–${m.hasta}`}</p>
            </div>
          ))}
        </div>
      </div>
      <div className="mt-4 flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-t border-line pt-3 text-[13px]">
        <p><span className="text-muted">Momento actual: </span><span className="font-semibold">{momento.nombre}</span> <span className="tabular text-muted">({momento.desde} a {momento.hasta} años)</span></p>
        {sig?.fecha && (
          <p className="text-muted">Pasas a {sig.nombre} el <span className="tabular font-medium text-ink">{fFecha(sig.fecha)}</span>{tiempo && <span className="tabular"> · en {tiempo}</span>}</p>
        )}
      </div>
    </div>
  );
}

/** Texto discreto de estatus y confianza (para el detalle). */
export function FuenteChips({ x }: { x: Evaluada }) {
  const c = confianza(x.item);
  return (
    <div className="flex flex-wrap gap-1.5">
      <Etiqueta>{estatusFuente(x.item)}</Etiqueta>
      <Etiqueta className={c === "baja" ? "text-warn" : undefined}>Confianza {c}</Etiqueta>
    </div>
  );
}
