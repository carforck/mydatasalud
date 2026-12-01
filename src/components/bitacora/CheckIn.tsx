"use client";
import { AnimatePresence, animate, motion, useDragControls, useMotionValue, useReducedMotion } from "motion/react";
import { AlertTriangle, Check, ChevronLeft, ChevronRight, Plus, X } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { LottieCheck } from "@/components/inicio/LottieCheck";
import { cn } from "@/lib/cn";
import { extraerDocumento } from "@/lib/ia/contrato";
import { useSalud } from "@/lib/store";
import type { DimensionBienestar } from "@/lib/types";
import { CaraEstado } from "./CaraEstado";
import {
  DIMENSIONES, DIM_INICIAL, ESTADOS, SINTOMAS_ALERTA, canonico, clamp15, dimsDesdeEstado, nivelAlerta,
  sintomasOrdenados, vibrar, type Estado, type NivelAlerta,
} from "./dimensiones";
import { EscalaDimension } from "./EscalaDimension";
import { NotaVoz, blobADataUrl, type AudioNota } from "./GrabadoraVoz";

/* ─── Borrador del check-in (vive en la vista para poder preseleccionar el estado) ─── */

export interface Borrador {
  estado: Estado | null;
  dims: Partial<Record<DimensionBienestar, number>>; // solo las que el usuario tocó
  sintomas: string[];
  otros: string[];
  nota: string;
  paraMedico: boolean;
  audio: AudioNota | null;
}
const VACIO: Borrador = { estado: null, dims: {}, sintomas: [], otros: [], nota: "", paraMedico: false, audio: null };

export function useBorrador() {
  const [b, setB] = useState<Borrador>(VACIO);
  const set = useCallback(<K extends keyof Borrador>(k: K, v: Borrador[K] | ((prev: Borrador[K]) => Borrador[K])) => {
    setB((p) => ({ ...p, [k]: typeof v === "function" ? (v as (x: Borrador[K]) => Borrador[K])(p[k]) : v }));
  }, []);
  const reiniciar = useCallback(() => setB(VACIO), []);
  return { b, set, setB, reiniciar };
}
export type BorradorApi = ReturnType<typeof useBorrador>;

/** Valores finales: lo tocado manda; lo demás sale del estado general (o neutro si no hay). */
export function dimsEfectivas(b: Borrador): Record<DimensionBienestar, number> {
  const base = b.estado
    ? dimsDesdeEstado(b.estado, b.sintomas)
    : { ...DIM_INICIAL, nauseas: dimsDesdeEstado(3, b.sintomas).nauseas };
  return { ...base, ...b.dims } as Record<DimensionBienestar, number>;
}

const PAGINAS = 1 + DIMENSIONES.length + 2; // estado · 6 dimensiones · síntomas · nota

/* ─── Panel ─────────────────────────────────────────────────────────────── */

export function CheckIn({ open, onClose, borrador, onGuardado }: {
  open: boolean;
  onClose: () => void;
  borrador: BorradorApi;
  onGuardado: (id: string) => void;
}) {
  const reduce = useReducedMotion();
  const dragY = useDragControls();
  const [ok, setOk] = useState(false);

  useEffect(() => {
    if (!open) return;
    const html = document.documentElement;
    const prev = html.style.overflow;
    html.style.overflow = "hidden";
    return () => { html.style.overflow = prev; };
  }, [open]);

  return (
    <AnimatePresence onExitComplete={() => setOk(false)}>
      {open && (
        <motion.div className="fixed inset-0 z-50 flex items-end justify-center md:items-center md:p-6" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
          <motion.div className="absolute inset-0 bg-scrim backdrop-blur-[2px]" onClick={onClose} />
          <motion.div
            role="dialog"
            aria-modal="true"
            aria-label="Registrar cómo me siento"
            className="relative flex h-[min(90dvh,700px)] w-full flex-col overflow-hidden rounded-t-[28px] bg-surface shadow-2xl md:h-[min(86dvh,680px)] md:max-w-[440px] md:rounded-[28px]"
            initial={{ y: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: reduce ? 0 : "100%", opacity: reduce ? 0 : 1 }}
            transition={{ type: "spring", bounce: 0.12, duration: 0.45 }}
            drag="y"
            dragListener={false}
            dragControls={dragY}
            dragConstraints={{ top: 0, bottom: 0 }}
            dragElastic={{ top: 0, bottom: 0.6 }}
            onDragEnd={(_, i) => { if (i.offset.y > 110 || i.velocity.y > 600) onClose(); }}
          >
            {ok ? (
              <Confirmacion />
            ) : (
              <Contenido
                borrador={borrador}
                onClose={onClose}
                onArrastreCierre={(e) => dragY.start(e)}
                onGuardado={(id) => {
                  setOk(true);
                  setTimeout(() => { onClose(); onGuardado(id); }, reduce ? 500 : 950);
                }}
              />
            )}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Confirmacion() {
  return (
    <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
      className="flex flex-1 flex-col items-center justify-center gap-3" role="status">
      <LottieCheck size={112} />
      <p className="font-display text-[22px] font-semibold tracking-tight">Guardado</p>
    </motion.div>
  );
}

function Contenido({ borrador, onClose, onArrastreCierre, onGuardado }: {
  borrador: BorradorApi;
  onClose: () => void;
  onArrastreCierre: (e: React.PointerEvent) => void;
  onGuardado: (id: string) => void;
}) {
  const { b, set, setB, reiniciar } = borrador;
  const agregar = useSalud((s) => s.agregar);
  const reduce = useReducedMotion();

  const [pagina, setPagina] = useState(0);
  const [ancho, setAncho] = useState(0);
  const [guardando, setGuardando] = useState(false);
  const [interpretando, setInterpretando] = useState(false);
  const [avisoIA, setAvisoIA] = useState<string | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const x = useMotionValue(0);
  const dragX = useDragControls();

  const dims = dimsEfectivas(b);
  const puedeGuardar = b.estado !== null || Object.keys(b.dims).length > 0 || b.sintomas.length > 0 || !!b.nota.trim() || !!b.audio;

  useLayoutEffect(() => {
    const el = viewport.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setAncho(e.contentRect.width));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const c = animate(x, -pagina * ancho, reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 });
    return () => c.stop();
  }, [pagina, ancho, x, reduce]);

  useEffect(() => { panelRef.current?.focus({ preventScroll: true }); }, []);

  const ir = (i: number) => {
    const n = Math.max(0, Math.min(PAGINAS - 1, i));
    if (n !== pagina) vibrar(6);
    setPagina(n);
    // si la página destino ya está en su sitio, el efecto no se dispara: reubica igual
    animate(x, -n * ancho, reduce ? { duration: 0 } : { type: "spring", stiffness: 420, damping: 40 });
  };

  const guardar = async () => {
    if (!puedeGuardar || guardando) return;
    setGuardando(true);
    let audioDataUrl: string | undefined;
    try {
      if (b.audio) audioDataUrl = await blobADataUrl(b.audio.blob);
    } catch {
      audioDataUrl = undefined;
    }
    const id = agregar("bitacora", {
      fechaHora: new Date().toISOString(),
      dimensiones: dims,
      sintomas: b.sintomas,
      nota: b.nota.trim() || undefined,
      audioDataUrl,
      paraMedico: b.paraMedico,
    });
    if (b.audio) URL.revokeObjectURL(b.audio.url);
    vibrar(14);
    reiniciar();
    onGuardado(id);
  };

  const interpretar = async () => {
    if (!b.audio) return;
    setInterpretando(true);
    setAvisoIA(null);
    try {
      const a = b.audio;
      const ext = (a.mime.split(";")[0].split("/")[1] || "webm").replace("mp4", "m4a");
      const r = await extraerDocumento(new File([a.blob], `nota.${ext}`, { type: a.mime }));
      const bi = r.bienestar;
      if (!bi && !r.resumen) throw new Error("vacío");
      setB((p) => {
        const n = { ...p, dims: { ...p.dims } };
        const d = bi?.dimensiones ?? {};
        (Object.keys(d) as DimensionBienestar[]).forEach((k) => {
          const v = d[k];
          if (typeof v === "number") n.dims[k] = clamp15(v);
        });
        if (bi?.sintomas?.length) {
          const canon = bi.sintomas.map((s) => canonico(s)).filter(Boolean);
          n.sintomas = Array.from(new Set([...p.sintomas, ...canon]));
          n.otros = Array.from(new Set([...p.otros, ...canon]));
        }
        const texto = bi?.transcripcion || r.resumen;
        if (texto) n.nota = p.nota.trim() ? `${p.nota.trim()}\n${texto}` : texto;
        return n;
      });
      setAvisoIA("Completé el registro con lo que dijiste. Revísalo antes de guardar.");
    } catch {
      setAvisoIA("La interpretación automática no está disponible. El audio se conserva.");
    } finally {
      setInterpretando(false);
    }
  };

  const onKey = (e: React.KeyboardEvent) => {
    const t = e.target as HTMLElement;
    if (e.key === "Escape") { e.preventDefault(); onClose(); return; }
    if (t.closest("input, textarea, [role=slider], [data-no-swipe]")) return;
    if (e.key === "ArrowRight") ir(pagina + 1);
    if (e.key === "ArrowLeft") ir(pagina - 1);
  };

  const paginas: ReactNode[] = [
    <PaginaEstado key="estado" estado={b.estado} onEstado={(v) => { vibrar(10); set("estado", v); }} />,
    ...DIMENSIONES.map((d) => (
      <Pagina key={d.key} kicker={d.label} titulo={d.pregunta}>
        <EscalaDimension dim={d} value={dims[d.key]}
          pista={d.key in b.dims ? undefined : b.estado ? "Sugerido · toca o desliza" : "Neutro · toca o desliza"}
          onChange={(v) => set("dims", (p) => ({ ...p, [d.key]: v }))} />
      </Pagina>
    )),
    <PaginaSintomas key="sintomas" borrador={borrador} />,
    <Pagina key="nota" kicker="Opcional" titulo="¿Algo más?">
      <div className="flex flex-col gap-5">
        <NotaVoz audio={b.audio} onAudio={(a) => set("audio", a)} onInterpretar={interpretar} interpretando={interpretando} />
        {avisoIA && <p className="-mt-2 text-[12.5px] text-muted">{avisoIA}</p>}
        <textarea
          value={b.nota}
          onChange={(e) => set("nota", e.target.value)}
          placeholder="Qué comiste, cómo dormiste, algo que notaste…"
          rows={3}
          className="min-h-[96px] w-full resize-none rounded-2xl border border-line bg-surface px-3.5 py-3 text-[16px] outline-none transition placeholder:text-faint focus:border-accent focus:ring-4 focus:ring-accent-soft"
        />
        <Interruptor on={b.paraMedico} onChange={(v) => set("paraMedico", v)} label="Mostrar al médico" />
      </div>
    </Pagina>,
  ];

  return (
    <div ref={panelRef} tabIndex={-1} onKeyDown={onKey} className="flex min-h-0 flex-1 flex-col outline-none">
      {/* Cabecera: arrastrar hacia abajo cierra */}
      <div className="touch-none select-none px-4 pb-2 pt-2.5" onPointerDown={onArrastreCierre}>
        <div className="mx-auto mb-1.5 h-1.5 w-10 rounded-full bg-line" />
        <div className="flex items-center justify-between">
          <span className="w-11 text-[13px] font-medium tabular text-faint">{pagina + 1}/{PAGINAS}</span>
          <div className="flex items-center" role="tablist" aria-label="Pasos">
            {Array.from({ length: PAGINAS }).map((_, i) => (
              <button key={i} type="button" role="tab" aria-selected={i === pagina} aria-label={`Paso ${i + 1}`}
                onPointerDown={(e) => e.stopPropagation()} onClick={() => ir(i)} className="flex h-8 w-[18px] items-center justify-center">
                <motion.span className={cn("block h-1.5 rounded-full", i === pagina ? "bg-ink" : i === 0 && b.estado ? "bg-accent" : "bg-line")}
                  animate={{ width: i === pagina ? 16 : 6 }} transition={{ type: "spring", bounce: 0.3, duration: 0.35 }} />
              </button>
            ))}
          </div>
          <button type="button" onPointerDown={(e) => e.stopPropagation()} onClick={onClose} aria-label="Cerrar"
            className="flex size-11 items-center justify-center rounded-full text-muted active:bg-surface-2">
            <X size={20} strokeWidth={1.8} />
          </button>
        </div>
      </div>

      {/* Carrusel */}
      <div
        ref={viewport}
        className="relative min-h-0 flex-1 touch-pan-y overflow-hidden"
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest("[data-no-swipe], input, textarea, audio")) return;
          dragX.start(e);
        }}
      >
        <motion.div
          className="flex h-full"
          style={{ x, width: ancho ? ancho * PAGINAS : "100%" }}
          drag="x"
          dragListener={false}
          dragControls={dragX}
          dragDirectionLock
          dragMomentum={false}
          dragElastic={0.18}
          dragConstraints={{ left: -(PAGINAS - 1) * ancho, right: 0 }}
          onDragEnd={(_, i) => {
            const umbral = ancho * 0.18;
            if (i.offset.x < -umbral || i.velocity.x < -450) ir(pagina + 1);
            else if (i.offset.x > umbral || i.velocity.x > 450) ir(pagina - 1);
            else ir(pagina);
          }}
        >
          {paginas.map((p, i) => (
            <div key={i} style={{ width: ancho || "100%" }} className="h-full shrink-0 overflow-y-auto overscroll-contain px-5 pb-4"
              aria-hidden={i !== pagina} inert={i !== pagina}>
              {p}
            </div>
          ))}
        </motion.div>
      </div>

      {/* Pie: Guardar siempre visible */}
      <div className="flex items-center gap-2 border-t border-line px-4 pb-[max(12px,env(safe-area-inset-bottom))] pt-3">
        <button type="button" onClick={() => ir(pagina - 1)} disabled={pagina === 0} aria-label="Anterior"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink transition active:scale-95 disabled:opacity-30">
          <ChevronLeft size={22} strokeWidth={1.8} />
        </button>
        <motion.button
          type="button"
          onClick={guardar}
          disabled={!puedeGuardar || guardando}
          whileTap={{ scale: 0.97 }}
          className="flex h-12 flex-1 items-center justify-center gap-2 rounded-full bg-ink text-[16px] font-semibold text-bg transition-opacity disabled:opacity-35"
        >
          {puedeGuardar ? <><Check size={18} strokeWidth={2.2} /> Guardar</> : "Elige cómo te sientes"}
        </motion.button>
        <button type="button" onClick={() => ir(pagina + 1)} disabled={pagina === PAGINAS - 1} aria-label="Siguiente"
          className="flex size-12 shrink-0 items-center justify-center rounded-full bg-surface-2 text-ink transition active:scale-95 disabled:opacity-30">
          <ChevronRight size={22} strokeWidth={1.8} />
        </button>
      </div>
    </div>
  );
}

/* ─── Páginas ───────────────────────────────────────────────────────────── */

function Pagina({ kicker, titulo, children }: { kicker: string; titulo: string; children: ReactNode }) {
  return (
    <div className="flex min-h-full flex-col pt-4">
      <p className="text-[13px] font-medium uppercase tracking-wide text-faint">{kicker}</p>
      <h2 className="mb-8 mt-1 font-display text-[26px] font-semibold leading-tight tracking-tight">{titulo}</h2>
      {children}
    </div>
  );
}

function PaginaEstado({ estado, onEstado }: { estado: Estado | null; onEstado: (v: Estado) => void }) {
  return (
    <div className="flex min-h-full flex-col pt-4">
      <h2 className="font-display text-[28px] font-semibold leading-tight tracking-tight">¿Cómo te sientes?</h2>
      <p className="mt-1 text-[14px] text-muted">Un toque basta.</p>
      <div className="my-auto py-6">
        <div role="radiogroup" aria-label="Estado general" className="grid grid-cols-5 gap-1.5">
          {ESTADOS.map((e) => {
            const on = estado === e.v;
            return (
              <motion.button
                key={e.v}
                type="button"
                role="radio"
                aria-checked={on}
                aria-label={e.label}
                onClick={() => onEstado(e.v)}
                whileTap={{ scale: 0.9 }}
                animate={{ scale: on ? 1.08 : estado ? 0.94 : 1, opacity: on || !estado ? 1 : 0.55 }}
                transition={{ type: "spring", bounce: 0.45, duration: 0.4 }}
                className="flex flex-col items-center gap-2 rounded-2xl py-2 outline-none focus-visible:ring-4 focus-visible:ring-accent-soft"
              >
                <CaraEstado v={e.v} size={56} activa={on || !estado} />
                <span className={cn("text-[12px] font-medium", on ? "text-ink" : "text-muted")}>{e.label}</span>
              </motion.button>
            );
          })}
        </div>
      </div>
      <AnimatePresence>
        {estado && (
          <motion.p initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
            className="mb-2 flex items-center justify-center gap-1 text-center text-[13px] text-muted">
            Guarda ya, o desliza para afinar <ChevronRight size={14} strokeWidth={2} />
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

function PaginaSintomas({ borrador }: { borrador: BorradorApi }) {
  const { b, set } = borrador;
  const bitacora = useSalud((s) => s.bitacora);
  const { lista, frecuentes } = useMemo(() => sintomasOrdenados(bitacora), [bitacora]);
  const [libre, setLibre] = useState("");
  const [todos, setTodos] = useState(false);
  const extra = b.otros.filter((o) => !lista.includes(o) && !SINTOMAS_ALERTA.includes(o));
  const chips = [...lista, ...extra];
  const VISIBLES = 9;
  // Siempre se ven los marcados aunque estén "plegados".
  const mostrados = todos ? chips : chips.filter((c, i) => i < VISIBLES || b.sintomas.includes(c) || extra.includes(c));
  const alerta = nivelAlerta(b.sintomas);

  const toggle = (s: string) => {
    vibrar();
    const on = !b.sintomas.includes(s);
    set("sintomas", (xs) => (on ? [...xs, s] : xs.filter((x) => x !== s)));
    if (on && SINTOMAS_ALERTA.includes(s)) set("paraMedico", true);
  };
  const anadir = () => {
    const t = libre.trim();
    if (!t) return;
    const c = canonico(t);
    if (![...chips, ...SINTOMAS_ALERTA].includes(c)) set("otros", (o) => [...o, c]);
    set("sintomas", (xs) => (xs.includes(c) ? xs : [...xs, c]));
    setLibre("");
  };

  return (
    <Pagina kicker="Síntomas" titulo="¿Notas algo?">
      <div className="flex flex-wrap gap-2">
        {mostrados.map((s) => (
          <Chip key={s} on={b.sintomas.includes(s)} onClick={() => toggle(s)} marca={frecuentes.has(s)}>{s}</Chip>
        ))}
        {!todos && chips.length > mostrados.length && (
          <button type="button" onClick={() => setTodos(true)} className="inline-flex h-11 items-center rounded-full px-4 text-[14.5px] font-medium text-accent active:bg-accent-soft">
            Más ({chips.length - mostrados.length})
          </button>
        )}
        <form onSubmit={(e) => { e.preventDefault(); anadir(); }}
          className="inline-flex h-11 items-center rounded-full border border-dashed border-line pl-3.5 pr-1 focus-within:border-accent">
          <input value={libre} onChange={(e) => setLibre(e.target.value)} placeholder="Otro…" aria-label="Añadir síntoma" enterKeyHint="done"
            className="w-24 bg-transparent text-[16px] outline-none placeholder:text-faint" />
          <button type="submit" aria-label="Añadir" disabled={!libre.trim()} className="flex size-9 items-center justify-center rounded-full text-muted disabled:opacity-40">
            <Plus size={17} strokeWidth={1.8} />
          </button>
        </form>
      </div>

      <p className="mb-2 mt-6 text-[12px] font-medium uppercase tracking-wide text-faint">Señales de alerta</p>
      <div className="flex flex-wrap gap-2">
        {SINTOMAS_ALERTA.map((s) => (
          <Chip key={s} on={b.sintomas.includes(s)} onClick={() => toggle(s)} alerta>{s}</Chip>
        ))}
      </div>
      <AvisoPresion nivel={alerta} />
    </Pagina>
  );
}

function Chip({ on, onClick, children, marca, alerta }: { on: boolean; onClick: () => void; children: ReactNode; marca?: boolean; alerta?: boolean }) {
  return (
    <motion.button
      type="button"
      onClick={onClick}
      aria-pressed={on}
      whileTap={{ scale: 0.94 }}
      className={cn(
        "inline-flex h-11 items-center gap-1.5 rounded-full border px-4 text-[14.5px] font-medium transition-colors",
        on
          ? alerta ? "border-transparent bg-danger-soft text-danger" : "border-transparent bg-accent-soft text-accent"
          : "border-line bg-surface text-ink/80 active:bg-surface-2",
      )}
    >
      <AnimatePresence initial={false}>
        {on && (
          <motion.span initial={{ width: 0, opacity: 0 }} animate={{ width: 15, opacity: 1 }} exit={{ width: 0, opacity: 0 }} className="flex overflow-hidden">
            <Check size={15} strokeWidth={2.2} />
          </motion.span>
        )}
      </AnimatePresence>
      {children}
      {marca && !on && <span className="size-1.5 rounded-full bg-accent/60" aria-label="frecuente" />}
    </motion.button>
  );
}

function AvisoPresion({ nivel }: { nivel: NivelAlerta }) {
  const avisoRef = useRef<HTMLDivElement>(null);
  return (
    <AnimatePresence initial={false}>
      {nivel && (
        <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden"
          onAnimationComplete={(def) => {
            if (typeof def === "object" && def && "height" in def && def.height === "auto") avisoRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
          }}>
          <div ref={avisoRef} role="status" className={cn("mt-4 flex gap-3 rounded-2xl p-3.5 text-[13.5px] leading-snug",
            nivel === "urgente" ? "bg-danger-soft" : "bg-warn-soft")}>
            <AlertTriangle size={18} strokeWidth={1.8} className={cn("mt-0.5 shrink-0", nivel === "urgente" ? "text-danger" : "text-warn")} />
            <p>
              {nivel === "urgente"
                ? "Mide tu presión ahora. Si está en 180/120 o más, o el dolor de pecho o la falta de aire no ceden en unos minutos, ve a urgencias o llama al 123."
                : "Conviene medir tu presión ahora. Si está en 180/120 o más, o los síntomas empeoran, consulta urgencias."}
            </p>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

export function Interruptor({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return (
    <button type="button" role="switch" aria-checked={on} onClick={() => { vibrar(); onChange(!on); }}
      className="flex min-h-11 items-center justify-between gap-3 text-[15px]">
      <span className="font-medium">{label}</span>
      <span className={cn("relative h-[31px] w-[51px] shrink-0 rounded-full transition-colors", on ? "bg-accent" : "bg-line")}>
        <motion.span className="absolute top-[2px] size-[27px] rounded-full bg-surface shadow" initial={false} animate={{ left: on ? 22 : 2 }}
          transition={{ type: "spring", bounce: 0.25, duration: 0.35 }} />
      </span>
    </button>
  );
}
