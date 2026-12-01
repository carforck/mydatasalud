"use client";
import {
  addDays, eachDayOfInterval, endOfMonth, endOfWeek, format, isSameMonth, parseISO, startOfMonth, startOfWeek,
} from "date-fns";
import { es } from "date-fns/locale";
import { AnimatePresence, motion } from "motion/react";
import { ArrowUpRight, ChevronLeft, ChevronRight, Clock, MapPin } from "lucide-react";
import Link from "next/link";
import { ease } from "@/components/ui";
import { cn } from "@/lib/cn";
import { CATEGORIAS, type Categoria, type ItemCal } from "./eventos";

const DIAS_SEMANA = ["L", "M", "X", "J", "V", "S", "D"];
const ORDEN: Categoria[] = ["cita", "examen", "medicamento", "recordatorio", "bitacora"];

export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Cuadrícula mensual lunes–domingo, siempre de 6 filas para que la altura no salte. */
export function MesGrid({
  mes, dir, hoy, seleccion, porDia, onSeleccion, onMover, onHoy,
}: {
  mes: Date; dir: number; hoy: string; seleccion: string;
  porDia: Map<string, ItemCal[]>;
  onSeleccion: (d: string) => void; onMover: (delta: number) => void; onHoy: () => void;
}) {
  const ini = startOfWeek(startOfMonth(mes), { weekStartsOn: 1 });
  const fin = endOfWeek(endOfMonth(mes), { weekStartsOn: 1 });
  let dias = eachDayOfInterval({ start: ini, end: fin });
  while (dias.length < 42) dias = [...dias, addDays(dias[dias.length - 1], 1)];
  const clave = format(mes, "yyyy-MM");
  const esMesActual = clave === hoy.slice(0, 7);

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-2">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.h2
            key={clave}
            custom={dir}
            variants={{ in: (d: number) => ({ opacity: 0, y: d * 8 }), on: { opacity: 1, y: 0 }, out: (d: number) => ({ opacity: 0, y: d * -8 }) }}
            initial="in" animate="on" exit="out" transition={{ duration: 0.25, ease }}
            className="font-display text-[20px] font-semibold tracking-tight"
          >
            {capital(format(mes, "MMMM", { locale: es }))} <span className="font-normal text-muted">{format(mes, "yyyy")}</span>
          </motion.h2>
        </AnimatePresence>
        <div className="flex items-center gap-1">
          {!esMesActual && (
            <button onClick={onHoy} className="h-8 rounded-full px-3 text-[13px] font-medium text-accent hover:bg-accent-soft">Hoy</button>
          )}
          <button onClick={() => onMover(-1)} aria-label="Mes anterior" className="rounded-full p-1.5 text-muted hover:bg-surface-2"><ChevronLeft size={19} strokeWidth={1.8} /></button>
          <button onClick={() => onMover(1)} aria-label="Mes siguiente" className="rounded-full p-1.5 text-muted hover:bg-surface-2"><ChevronRight size={19} strokeWidth={1.8} /></button>
        </div>
      </div>

      <div className="grid grid-cols-7 pb-1.5 text-center text-[11px] font-medium text-faint">
        {DIAS_SEMANA.map((d) => <span key={d}>{d}</span>)}
      </div>

      <div className="relative overflow-hidden">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={clave}
            custom={dir}
            variants={{ in: (d: number) => ({ x: `${d * 30}%`, opacity: 0 }), on: { x: 0, opacity: 1 }, out: (d: number) => ({ x: `${d * -30}%`, opacity: 0 }) }}
            initial="in" animate="on" exit="out" transition={{ duration: 0.32, ease }}
            drag="x" dragConstraints={{ left: 0, right: 0 }} dragElastic={0.12}
            onDragEnd={(_, i) => { if (i.offset.x < -60) onMover(1); else if (i.offset.x > 60) onMover(-1); }}
            className="grid touch-pan-y grid-cols-7 gap-y-0.5"
          >
            {dias.map((d) => {
              const iso = format(d, "yyyy-MM-dd");
              const fuera = !isSameMonth(d, mes);
              const items = porDia.get(iso) ?? [];
              const cats = ORDEN.filter((c) => items.some((i) => i.categoria === c));
              const esHoy = iso === hoy;
              const sel = iso === seleccion;
              return (
                <button
                  key={iso}
                  onClick={() => onSeleccion(iso)}
                  aria-label={`${format(d, "EEEE d 'de' MMMM", { locale: es })}${items.length ? `, ${items.length} elementos` : ""}`}
                  aria-current={esHoy ? "date" : undefined}
                  className={cn("relative flex h-[52px] flex-col items-center gap-1 rounded-xl pt-1.5 transition-colors md:h-[72px] md:pt-2", !sel && "hover:bg-surface-2/60")}
                >
                  {sel && <motion.span layoutId="cal-sel" className="absolute inset-0.5 rounded-xl bg-surface-2" transition={{ type: "spring", bounce: 0.15, duration: 0.35 }} />}
                  <span
                    className={cn(
                      "relative flex size-7 items-center justify-center rounded-full text-[14px] tabular",
                      esHoy ? "bg-accent font-semibold text-bg" : fuera ? "text-faint" : "text-ink",
                      sel && !esHoy && "font-semibold",
                    )}
                  >
                    {d.getDate()}
                  </span>
                  <span className={cn("relative flex h-1.5 items-center gap-[3px]", fuera && "opacity-50")}>
                    {cats.map((c) => (
                      <span key={c} className={cn("rounded-full", c === "bitacora" ? "size-1" : "size-1.5")} style={{ background: CATEGORIAS[c].color }} />
                    ))}
                  </span>
                </button>
              );
            })}
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-[12px] text-muted">
        {ORDEN.map((c) => (
          <span key={c} className="flex items-center gap-1.5">
            <span className={cn("rounded-full", c === "bitacora" ? "size-1.5" : "size-2")} style={{ background: CATEGORIAS[c].color }} />
            {CATEGORIAS[c].label}
          </span>
        ))}
      </div>
    </div>
  );
}

/** Fila de evento: propios abren el editor; derivados enlazan a su pantalla. */
export function FilaEvento({ it, onEditar, mostrarFecha }: { it: ItemCal; onEditar: (it: ItemCal) => void; mostrarFecha?: boolean }) {
  const cuerpo = (
    <>
      <span className="mt-1 w-[3px] self-stretch rounded-full" style={{ background: CATEGORIAS[it.categoria].color }} />
      {mostrarFecha && (
        <span className="flex w-10 shrink-0 flex-col items-center leading-none">
          <span className="text-[11px] font-medium uppercase text-muted">{format(parseISO(it.fecha), "MMM", { locale: es }).replace(".", "")}</span>
          <span className="font-display text-[20px] font-semibold tabular">{format(parseISO(it.fecha), "d")}</span>
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[14.5px] font-medium">{it.titulo}</span>
        <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[12.5px] text-muted">
          {it.hora && <span className="flex items-center gap-1"><Clock size={12} strokeWidth={1.8} />{it.hora}</span>}
          {it.lugar && <span className="flex min-w-0 items-center gap-1"><MapPin size={12} strokeWidth={1.8} /><span className="truncate">{it.lugar.nombre}</span></span>}
          {!it.hora && !it.lugar && <span>{CATEGORIAS[it.categoria].label}</span>}
        </span>
        {it.detalle && <span className="mt-1 line-clamp-2 block text-[12.5px] text-faint">{it.detalle}</span>}
      </span>
      {it.href && (
        <span className="flex shrink-0 items-center gap-0.5 self-center text-[12px] text-faint">
          {it.origen}<ArrowUpRight size={13} strokeWidth={1.8} />
        </span>
      )}
    </>
  );
  const cls = "flex w-full items-start gap-3 rounded-xl px-2 py-2.5 text-left transition-colors hover:bg-surface-2";
  return it.href ? (
    <Link href={it.href} className={cls}>{cuerpo}</Link>
  ) : (
    <button type="button" onClick={() => onEditar(it)} className={cls}>{cuerpo}</button>
  );
}
