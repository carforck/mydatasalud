"use client";
// Base de animación de las ilustraciones del cuerpo. Mismo patrón que ui/ilustraciones.tsx:
// se dibujan una vez al entrar en vista, los bucles son lentos y se pausan fuera de vista, y con
// movimiento reducido (o animar=false) queda el estado final estático.
// Hidratación: `useQuieto` usa useSyncExternalStore con instantánea de servidor `false`, así el
// primer render del cliente coincide con el del servidor y el ajuste llega en el render siguiente.
import { useSyncExternalStore, type ReactNode } from "react";
import { motion, type Target, type Transition } from "motion/react";

export const ease = [0.22, 1, 0.36, 1] as const;
const easeInOut = [0.45, 0, 0.55, 1] as const;

const consulta = "(prefers-reduced-motion: reduce)";
function suscribir(cb: () => void) {
  const mq = window.matchMedia(consulta);
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}
/** true si el sistema pide movimiento reducido (false en el servidor y al hidratar). */
export function useQuieto(): boolean {
  return useSyncExternalStore(suscribir, () => window.matchMedia(consulta).matches, () => false);
}

export type Ctx = {
  /** Ya entró en vista (o está quieto): mostrar estado final. */
  on: boolean;
  /** Sin animación: estado final inmediato. */
  quieto: boolean;
  /** Bucles activos (en vista, sin movimiento reducido). */
  loop: boolean;
  /** Retraso base (para escalonar en el mapa). */
  d0: number;
  /** Color pleno del trazo. */
  color: string;
  /** Relleno suave. */
  fill: string;
  /** Grosor de trazo en unidades del viewBox (48). */
  sw: number;
  /** Tono alto/crítico: bucles algo más rápidos. */
  rapido: boolean;
  /** Prefijo único para ids (clipPath, gradientes). */
  uid: string;
};

export const tr = (c: Ctx, delay = 0, dur = 0.7): Transition =>
  c.quieto ? { duration: 0 } : { duration: dur, delay: c.d0 + delay, ease };

/** Bucle suave: anima `kf` en repetición solo si c.loop; si no, vuelve a `reposo`. */
export function bucle(c: Ctx, kf: Target, reposo: Target, t: Transition & { delay?: number }) {
  return c.loop
    ? { animate: kf, transition: { ease: easeInOut, repeat: Infinity, ...t, delay: c.d0 + (t.delay ?? 1.3) } as Transition }
    : { animate: reposo, transition: { duration: c.quieto ? 0 : 0.4 } as Transition };
}

export const origen = { transformBox: "fill-box", transformOrigin: "center" } as const;

/** Contorno con relleno suave: el trazo se dibuja y el relleno aparece después. */
export function Forma({ c, d, delay = 0, dur = 0.8, relleno = true, ancho, color, opacidad = 1 }: {
  c: Ctx; d: string; delay?: number; dur?: number; relleno?: boolean | string; ancho?: number; color?: string; opacidad?: number;
}) {
  return (
    <>
      {relleno && (
        <motion.path d={d} stroke="none" style={{ fill: typeof relleno === "string" ? relleno : c.fill }}
          initial={{ opacity: c.quieto ? 1 : 0 }} animate={{ opacity: c.on ? 1 : 0 }} transition={tr(c, delay + dur * 0.5, 0.6)} />
      )}
      <motion.path d={d} fill="none" stroke={color ?? c.color} strokeWidth={ancho ?? c.sw} strokeLinecap="round" strokeLinejoin="round"
        opacity={opacidad}
        initial={{ pathLength: c.quieto ? 1 : 0 }} animate={{ pathLength: c.on ? 1 : 0 }} transition={tr(c, delay, dur)} />
    </>
  );
}

/** Trazo sin relleno. */
export const Linea = (p: Omit<Parameters<typeof Forma>[0], "relleno">) => <Forma {...p} relleno={false} />;

/** Aparición con fundido (sin rebote). */
export function Aparece({ c, children, delay = 0, dur = 0.5 }: { c: Ctx; children: ReactNode; delay?: number; dur?: number }) {
  return (
    <motion.g initial={{ opacity: c.quieto ? 1 : 0 }} animate={{ opacity: c.on ? 1 : 0 }} transition={tr(c, delay, dur)}>
      {children}
    </motion.g>
  );
}
