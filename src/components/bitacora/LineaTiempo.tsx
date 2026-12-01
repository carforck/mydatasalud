"use client";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { AnimatePresence, animate, motion, useMotionValue, useTransform } from "motion/react";
import { ChevronDown, Mic, Stethoscope, StickyNote, Trash2 } from "lucide-react";
import { useEffect, useMemo, useRef, useState } from "react";
import { Badge, Card, CardTitle, Empty, ease } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useSalud } from "@/lib/store";
import type { EntradaBitacora } from "@/lib/types";
import { CaraEstado } from "./CaraEstado";
import { DIMENSIONES, SINTOMAS_ALERTA, canonico, diaLocal, estadoDeEntrada, etiquetaEstado, tonoValor, vibrar } from "./dimensiones";
import { IlusNotas } from "@/components/ui/ilustraciones";

const ACCION = 80; // ancho de cada acción oculta
const ABIERTO = -ACCION * 2;

function etiquetaDia(dia: string, hoy: string, ayer: string) {
  if (dia === hoy) return "Hoy";
  if (dia === ayer) return "Ayer";
  const t = format(parseISO(dia), "EEEE d 'de' MMMM", { locale: es });
  return t.charAt(0).toUpperCase() + t.slice(1);
}

function MiniDims({ e }: { e: EntradaBitacora }) {
  return (
    <div className="grid grid-cols-3 gap-x-4 gap-y-2.5">
      {DIMENSIONES.map((d) => {
        const v = e.dimensiones[d.key] ?? 0;
        const t = tonoValor(v, d.inversa);
        return (
          <div key={d.key} className="flex flex-col gap-1">
            <span className="flex justify-between text-[11.5px] text-muted">{d.label}<span className="tabular text-ink">{v}</span></span>
            <div className="flex gap-[2px]">
              {[1, 2, 3, 4, 5].map((n) => (
                <span key={n} className={cn("h-1 flex-1 rounded-full", n <= v ? t.fill : "bg-surface-2")} />
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

/** Fila con acciones al deslizar a la izquierda (estilo iOS) y toque para expandir. */
function Fila({ e, abierta, onAbrir, expandida, onExpandir, onEliminar }: {
  e: EntradaBitacora;
  abierta: boolean;
  onAbrir: (v: boolean) => void;
  expandida: boolean;
  onExpandir: () => void;
  onEliminar: (e: EntradaBitacora) => void;
}) {
  const actualizar = useSalud((s) => s.actualizar);
  const x = useMotionValue(0);
  const opAcciones = useTransform(x, [-24, 0], [1, 0]);
  const inicio = useRef({ x: 0, y: 0 });
  const estado = estadoDeEntrada(e);
  const alerta = e.sintomas.some((s) => SINTOMAS_ALERTA.includes(canonico(s)));
  const resumen = e.sintomas.length ? e.sintomas.join(" · ") : e.nota ? e.nota.split("\n")[0] : "Sin síntomas";

  useEffect(() => {
    const c = animate(x, abierta ? ABIERTO : 0, { type: "spring", stiffness: 500, damping: 42 });
    return () => c.stop();
  }, [abierta, x]);

  const toggleMedico = () => {
    vibrar();
    actualizar("bitacora", e.id, { paraMedico: !e.paraMedico });
    onAbrir(false);
  };

  return (
    <motion.li
      layout="position"
      initial={{ opacity: 0, y: -6 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, height: 0 }}
      transition={{ duration: 0.28, ease }}
      className="relative overflow-hidden rounded-2xl"
    >
      {/* Acciones ocultas */}
      <motion.div style={{ opacity: opAcciones }} className="absolute inset-y-0 right-0 flex" aria-hidden={!abierta}>
        <button type="button" tabIndex={abierta ? 0 : -1} onClick={toggleMedico}
          className="flex h-full flex-col items-center justify-center gap-1 bg-info text-[11.5px] font-medium text-bg" style={{ width: ACCION }}>
          <Stethoscope size={18} strokeWidth={1.8} />
          {e.paraMedico ? "Quitar" : "Médico"}
        </button>
        <button type="button" tabIndex={abierta ? 0 : -1} onClick={() => onEliminar(e)}
          className="flex h-full flex-col items-center justify-center gap-1 bg-danger text-[11.5px] font-medium text-bg" style={{ width: ACCION }}>
          <Trash2 size={18} strokeWidth={1.8} />
          Eliminar
        </button>
      </motion.div>

      {/* Contenido deslizable */}
      <motion.div
        style={{ x }}
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: ABIERTO, right: 0 }}
        dragElastic={{ left: 0.15, right: 0.02 }}
        dragMomentum={false}
        onDragEnd={(_, i) => {
          const abrir = i.velocity.x < -300 || (i.velocity.x < 300 && x.get() < ABIERTO / 2);
          if (abrir !== abierta) vibrar(6);
          onAbrir(abrir);
          animate(x, abrir ? ABIERTO : 0, { type: "spring", stiffness: 500, damping: 42 });
        }}
        className="relative touch-pan-y bg-surface"
      >
        <button
          type="button"
          onPointerDown={(ev) => { inicio.current = { x: ev.clientX, y: ev.clientY }; }}
          onClick={(ev) => {
            // si el dedo se movió, fue un deslizamiento, no un toque
            if (ev.detail > 0 && Math.hypot(ev.clientX - inicio.current.x, ev.clientY - inicio.current.y) > 8) return;
            if (abierta) onAbrir(false);
            else onExpandir();
          }}
          aria-expanded={expandida}
          className="flex min-h-[60px] w-full items-center gap-3 rounded-2xl px-2 py-2 text-left active:bg-surface-2"
        >
          <CaraEstado v={estado} size={38} />
          <span className="min-w-0 flex-1">
            <span className="flex items-baseline gap-2">
              <span className="text-[15px] font-medium">{etiquetaEstado(estado)}</span>
              <span className="tabular text-[12.5px] text-faint">{format(parseISO(e.fechaHora), "h:mm a", { locale: es })}</span>
            </span>
            <span className={cn("block truncate text-[13px]", alerta ? "text-danger" : "text-muted")}>{resumen}</span>
          </span>
          <span className="flex shrink-0 items-center gap-1.5 text-faint">
            {e.audioDataUrl && <Mic size={14} strokeWidth={1.8} aria-label="Con nota de voz" />}
            {e.nota && <StickyNote size={14} strokeWidth={1.8} aria-label="Con nota" />}
            {e.paraMedico && <Stethoscope size={14} strokeWidth={1.8} className="text-info" aria-label="Para el médico" />}
            <motion.span animate={{ rotate: expandida ? 180 : 0 }} transition={{ type: "spring", bounce: 0.2, duration: 0.3 }}>
              <ChevronDown size={16} strokeWidth={1.8} />
            </motion.span>
          </span>
        </button>

        <AnimatePresence initial={false}>
          {expandida && (
            <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
              transition={{ type: "spring", bounce: 0, duration: 0.35 }} className="overflow-hidden">
              <div className="flex flex-col gap-3 px-2 pb-3 pt-1">
                <MiniDims e={e} />
                {e.sintomas.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {e.sintomas.map((s) => <Badge key={s} tone={SINTOMAS_ALERTA.includes(canonico(s)) ? "danger" : "neutral"}>{s}</Badge>)}
                  </div>
                )}
                {e.nota && <p className="whitespace-pre-line text-[14px] leading-relaxed text-ink/90">{e.nota}</p>}
                {e.audioDataUrl && <audio src={e.audioDataUrl} controls preload="none" className="h-10 w-full" />}
                <div className="flex gap-2">
                  <button type="button" onClick={toggleMedico} aria-pressed={e.paraMedico}
                    className={cn("inline-flex h-11 items-center gap-1.5 rounded-full px-4 text-[13.5px] font-medium",
                      e.paraMedico ? "bg-info-soft text-info" : "bg-surface-2 text-muted")}>
                    <Stethoscope size={15} strokeWidth={1.8} />{e.paraMedico ? "Para el médico" : "Marcar para el médico"}
                  </button>
                  <button type="button" onClick={() => onEliminar(e)} aria-label="Eliminar registro"
                    className="ml-auto flex size-11 items-center justify-center rounded-full text-muted active:bg-danger-soft active:text-danger">
                    <Trash2 size={17} strokeWidth={1.8} />
                  </button>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>
    </motion.li>
  );
}

export function LineaTiempo({ entradas, hoy, ayer, onEliminar }: {
  entradas: EntradaBitacora[];
  hoy: string;
  ayer: string;
  onEliminar: (e: EntradaBitacora) => void;
}) {
  const [abierta, setAbierta] = useState<string | null>(null);
  const [expandida, setExpandida] = useState<string | null>(null);
  const [limite, setLimite] = useState(20);

  const orden = useMemo(() => [...entradas].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora)), [entradas]);
  const grupos = useMemo(() => {
    const m = new Map<string, EntradaBitacora[]>();
    for (const e of orden.slice(0, limite)) {
      const d = diaLocal(e);
      m.set(d, [...(m.get(d) ?? []), e]);
    }
    return [...m.entries()];
  }, [orden, limite]);

  return (
    <Card className="px-3 pb-3 md:px-4">
      <div className="px-2"><CardTitle hint={entradas.length ? "Desliza a la izquierda para más opciones" : undefined}>Registros</CardTitle></div>
      {!grupos.length ? (
        <Empty ilustracion={<IlusNotas />} title="Sin registros todavía" text="Toca una cara arriba para registrar cómo te sientes." />
      ) : (
        <div className="flex flex-col gap-4">
          {grupos.map(([dia, items]) => (
            <section key={dia}>
              <h3 className="mb-1 px-2 text-[12.5px] font-semibold uppercase tracking-wide text-faint">{etiquetaDia(dia, hoy, ayer)}</h3>
              <ul className="flex flex-col gap-0.5">
                <AnimatePresence initial={false}>
                  {items.map((e) => (
                    <Fila
                      key={e.id}
                      e={e}
                      abierta={abierta === e.id}
                      onAbrir={(v) => setAbierta(v ? e.id : null)}
                      expandida={expandida === e.id}
                      onExpandir={() => { setAbierta(null); setExpandida((x) => (x === e.id ? null : e.id)); }}
                      onEliminar={(en) => { setAbierta(null); onEliminar(en); }}
                    />
                  ))}
                </AnimatePresence>
              </ul>
            </section>
          ))}
          {orden.length > limite && (
            <button type="button" onClick={() => setLimite((l) => l + 30)}
              className="mx-auto h-11 rounded-full px-5 text-[14px] font-medium text-accent active:bg-accent-soft">
              Ver más ({orden.length - limite})
            </button>
          )}
        </div>
      )}
    </Card>
  );
}
