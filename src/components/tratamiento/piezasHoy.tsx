"use client";
// Piezas visuales del registro de tomas, compartidas por Tratamiento → Hoy y la tarjeta Hoy del inicio.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { AnimatePresence, animate, motion, useMotionValue, useReducedMotion, useTransform, type PanInfo } from "motion/react";
import { Check, Clock3, Undo2 } from "lucide-react";
import { ease } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useToastTomas, vibrar, type EstadoToma } from "./tomas";

/* ── Anillo de progreso ───────────────────────────────────────────────── */
export function AnilloProgreso({ hechas, total, size = 76, grosor = 7, compacto }: { hechas: number; total: number; size?: number; grosor?: number; compacto?: boolean }) {
  const r = (size - grosor) / 2;
  const p = total ? hechas / total : 0;
  const completo = total > 0 && hechas === total;
  const reducir = useReducedMotion();
  // Solo se celebra si se completa mientras se mira (no al abrir la pantalla ya completa).
  const [celebrar, setCelebrar] = useState(false);
  const [previo, setPrevio] = useState(completo);
  if (previo !== completo) { setPrevio(completo); setCelebrar(completo); }
  useEffect(() => { if (celebrar) vibrar(18); }, [celebrar]);

  return (
    <motion.div
      className="relative shrink-0"
      style={{ width: size, height: size }}
      animate={celebrar && !reducir ? { scale: [1, 1.08, 1] } : { scale: 1 }}
      transition={{ duration: 0.5, ease }}
      role="img"
      aria-label={`${hechas} de ${total} tomas registradas`}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={grosor} className="stroke-surface-2" />
        <motion.circle
          cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={grosor} strokeLinecap="round"
          className="stroke-accent"
          initial={false}
          animate={{ pathLength: Math.max(p, 0.0001), opacity: p > 0 ? 1 : 0 }}
          transition={{ type: "spring", bounce: 0.15, duration: 0.7 }}
        />
      </svg>
      <div className="absolute inset-0 flex items-center justify-center">
        <AnimatePresence mode="wait" initial={false}>
          {completo ? (
            <motion.span key="ok" initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.5, opacity: 0 }} transition={{ duration: 0.25, ease }} className="text-accent">
              {celebrar && !reducir ? <CheckDibujado size={size * (compacto ? 0.5 : 0.42)} /> : <Check size={compacto ? size * 0.42 : size * 0.36} strokeWidth={2.4} />}
            </motion.span>
          ) : (
            <motion.span key="n" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="text-center leading-none">
              <span className={cn("tabular font-semibold", compacto ? "text-[13px]" : "font-display text-[20px]")}>{hechas}</span>
              <span className={cn("tabular text-muted", compacto ? "text-[11px]" : "text-[13px]")}>/{total}</span>
            </motion.span>
          )}
        </AnimatePresence>
      </div>
    </motion.div>
  );
}

/** Check que se dibuja (celebración sobria al completar el día). */
function CheckDibujado({ size }: { size: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <motion.path d="M5 12.5 L10 17.5 L19 7.5" stroke="currentColor" strokeWidth={2.6} strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.45, delay: 0.15, ease }} />
    </svg>
  );
}

/* ── Círculo de check (botón de 44 px) ────────────────────────────────── */
export function CirculoToma({ estado, onClick, nombre, size = 26 }: { estado: EstadoToma; onClick: () => void; nombre: string; size?: number }) {
  const hecho = estado === "tomada";
  return (
    <motion.button
      type="button"
      role="checkbox"
      aria-checked={hecho}
      aria-label={hecho ? `Desmarcar ${nombre}` : `Marcar ${nombre} como tomada`}
      onClick={(e) => { e.stopPropagation(); onClick(); }}
      whileTap={{ scale: 0.85 }}
      className="-m-2 flex size-11 shrink-0 items-center justify-center rounded-full"
    >
      <span
        style={{ width: size, height: size }}
        className={cn(
          "flex items-center justify-center rounded-full border-[1.5px] transition-colors duration-200",
          hecho ? "border-accent bg-accent text-surface" : estado === "omitida" ? "border-dashed border-faint" : "border-line bg-surface",
        )}
      >
        <AnimatePresence initial={false}>
          {hecho && (
            <motion.span initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.3, opacity: 0 }} transition={{ type: "spring", bounce: 0.5, duration: 0.35 }}>
              <Check size={size * 0.56} strokeWidth={2.6} />
            </motion.span>
          )}
        </AnimatePresence>
      </span>
    </motion.button>
  );
}

/* ── Fila deslizable ──────────────────────────────────────────────────── */
const UMBRAL = 88;   // px
const VELOCIDAD = 550; // px/s

/** Señal global: mientras una fila se arrastra, el swipe entre pestañas se ignora. */
export const arrastreFila = { activo: false };

export function FilaDeslizable({
  children, onDerecha, onIzquierda, etiquetaDerecha = "Tomada", etiquetaIzquierda = "Omitir", className,
}: {
  children: ReactNode; onDerecha: () => void; onIzquierda: () => void; etiquetaDerecha?: string; etiquetaIzquierda?: string; className?: string;
}) {
  const x = useMotionValue(0);
  const opDer = useTransform(x, [0, 24, UMBRAL], [0, 0.6, 1]);
  const opIzq = useTransform(x, [-UMBRAL, -24, 0], [1, 0.6, 0]);
  const escDer = useTransform(x, [0, UMBRAL], [0.6, 1.1]);
  const escIzq = useTransform(x, [-UMBRAL, 0], [1.1, 0.6]);
  const pasado = useRef(false);
  const arrastro = useRef(false);

  const alArrastrar = (_: unknown, info: PanInfo) => {
    const ahora = Math.abs(info.offset.x) > UMBRAL;
    if (ahora !== pasado.current) { pasado.current = ahora; if (ahora) vibrar(8); }
  };
  const alSoltar = (_: unknown, info: PanInfo) => {
    const { offset, velocity } = info;
    const der = offset.x > UMBRAL || (offset.x > 32 && velocity.x > VELOCIDAD);
    const izq = offset.x < -UMBRAL || (offset.x < -32 && velocity.x < -VELOCIDAD);
    pasado.current = false;
    animate(x, 0, { type: "spring", bounce: 0.2, duration: 0.4 });
    // Se libera en el siguiente tick para que el swipe de pestañas vea que fue una fila.
    setTimeout(() => { arrastreFila.activo = false; arrastro.current = false; }, 0);
    if (der) onDerecha();
    else if (izq) onIzquierda();
  };

  return (
    <div className={cn("relative overflow-hidden rounded-2xl", className)}>
      <motion.div aria-hidden style={{ opacity: opDer }} className="absolute inset-0 flex items-center gap-2 bg-accent pl-5 text-[14px] font-semibold text-surface">
        <motion.span style={{ scale: escDer }}><Check size={20} strokeWidth={2.6} /></motion.span> {etiquetaDerecha}
      </motion.div>
      <motion.div aria-hidden style={{ opacity: opIzq }} className="absolute inset-0 flex items-center justify-end gap-2 bg-surface-2 pr-5 text-[14px] font-semibold text-muted">
        {etiquetaIzquierda} <motion.span style={{ scale: escIzq }}><Clock3 size={19} strokeWidth={2} /></motion.span>
      </motion.div>
      <motion.div
        drag="x"
        dragDirectionLock
        dragConstraints={{ left: 0, right: 0 }}
        dragElastic={0.55}
        dragMomentum={false}
        onDragStart={() => { arrastreFila.activo = true; arrastro.current = true; }}
        // Tras un arrastre no debe dispararse el toque de los botones de la fila.
        onClickCapture={(e) => { if (arrastro.current) { e.stopPropagation(); e.preventDefault(); } }}
        onDrag={alArrastrar}
        onDragEnd={alSoltar}
        style={{ x, touchAction: "pan-y" }}
        className="relative bg-surface"
      >
        {children}
      </motion.div>
    </div>
  );
}

/* ── Toast con Deshacer ───────────────────────────────────────────────── */
export function ToastDeshacer() {
  const toast = useToastTomas((s) => s.toast);
  const cerrar = useToastTomas((s) => s.cerrar);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(cerrar, 5000);
    return () => clearTimeout(t);
  }, [toast, cerrar]);

  // Al salir de la pantalla no debe quedar un deshacer "colgado".
  useEffect(() => () => cerrar(), [cerrar]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(max(env(safe-area-inset-bottom),12px)+76px)] z-50 flex justify-center px-4 md:bottom-6 md:pl-60">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            initial={{ opacity: 0, y: 16, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 10, scale: 0.98 }}
            transition={{ duration: 0.28, ease }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl bg-ink py-2 pl-4 pr-2 text-bg shadow-[var(--shadow-card)]"
          >
            <p className="min-w-0 flex-1 truncate text-[14px]">{toast.mensaje}</p>
            {toast.deshacer && (
              <button
                type="button"
                onClick={() => { toast.deshacer?.(); cerrar(); vibrar(); }}
                className="flex h-10 shrink-0 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-accent-soft active:opacity-70"
              >
                <Undo2 size={16} strokeWidth={2} /> Deshacer
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
