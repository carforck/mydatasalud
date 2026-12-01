"use client";
// Ilustraciones animadas y sobrias para estados vacíos. Trazos en currentColor (text-faint) con un
// solo detalle en el acento, así se ven bien en claro y oscuro. Se animan una vez al entrar en vista;
// solo el corazón tiene un latido en bucle, y se pausa fuera de vista. Con movimiento reducido: estáticas.
import { useRef, type ReactNode } from "react";
import { motion, useInView, useReducedMotion, type Transition } from "motion/react";
import { cn } from "@/lib/cn";

const ease = [0.22, 1, 0.36, 1] as const;
const trazo = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;
const acento = { ...trazo, stroke: "var(--accent)" } as const;

type Props = { size?: number; className?: string };
type Ctx = { on: boolean; quieto: boolean; t: (delay?: number, dur?: number) => Transition };

/** Lienzo común: decide si animar (en vista y sin movimiento reducido). */
function Lienzo({ size = 76, className, children }: Props & { children: (c: Ctx & { visible: boolean }) => ReactNode }) {
  const ref = useRef<SVGSVGElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.4 });
  const visible = useInView(ref, { amount: 0.1 });
  const quieto = !!useReducedMotion();
  const on = quieto || visto;
  const t = (delay = 0, dur = 0.6): Transition => (quieto ? { duration: 0 } : { duration: dur, delay, ease });
  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 80 80" aria-hidden className={cn("text-faint", className)} overflow="visible">
      {children({ on, quieto, t, visible })}
    </svg>
  );
}

/** Trazo que se dibuja. */
function Dibujo({ c, d, delay = 0, dur = 0.7, estilo = trazo }: { c: Ctx; d: string; delay?: number; dur?: number; estilo?: typeof trazo | typeof acento }) {
  return <motion.path d={d} {...estilo} initial={{ pathLength: c.quieto ? 1 : 0 }} animate={{ pathLength: c.on ? 1 : 0 }} transition={c.t(delay, dur)} />;
}

/** Aparición con fundido y leve desplazamiento. */
function Entra({ c, children, delay = 0, y = 6, x = 0, scale = 1 }: { c: Ctx; children: ReactNode; delay?: number; y?: number; x?: number; scale?: number }) {
  const oculto = { opacity: 0, y, x, scale };
  return (
    <motion.g initial={c.quieto ? false : oculto} animate={c.on ? { opacity: 1, y: 0, x: 0, scale: 1 } : oculto}
      transition={c.quieto ? { duration: 0 } : { type: "spring", bounce: 0.3, duration: 0.7, delay }} style={{ transformBox: "fill-box", transformOrigin: "center" }}>
      {children}
    </motion.g>
  );
}

/** Carpeta con un documento que entra. */
export function IlusDocumento(p: Props) {
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <Dibujo c={c} d="M12 40 V26 a4 4 0 0 1 4-4 H32 l6 6 H64 a4 4 0 0 1 4 4 V40" dur={0.7} />
          <motion.g initial={c.quieto ? false : { y: -26, opacity: 0 }} animate={c.on ? { y: 0, opacity: 1 } : { y: -26, opacity: 0 }}
            transition={c.quieto ? { duration: 0 } : { type: "spring", bounce: 0.25, duration: 0.9, delay: 0.5 }}>
            <rect x="24" y="16" width="32" height="36" rx="3" {...trazo} fill="var(--surface)" />
            <path d="M30 26 H50 M30 33 H50 M30 40 H42" {...acento} />
          </motion.g>
          <path d="M12 40 H68 V62 a4 4 0 0 1-4 4 H16 a4 4 0 0 1-4-4 Z" fill="var(--surface)" stroke="none" />
          <Dibujo c={c} d="M12 40 H68 V62 a4 4 0 0 1-4 4 H16 a4 4 0 0 1-4-4 Z" delay={0.2} dur={0.8} />
        </>
      )}
    </Lienzo>
  );
}

/** Gráfica que crece: barras y línea de tendencia. */
export function IlusGrafica(p: Props) {
  const barras = [[18, 22], [32, 30], [46, 18], [60, 36]];
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <Dibujo c={c} d="M12 14 V66 H70" dur={0.6} />
          {barras.map(([x, h], i) => (
            <motion.rect key={x} x={x - 4} y={66 - h} width="8" height={h} rx="2" fill="currentColor" opacity={0.35}
              initial={c.quieto ? false : { scaleY: 0 }} animate={{ scaleY: c.on ? 1 : 0 }} transition={c.t(0.3 + i * 0.08, 0.6)}
              style={{ transformBox: "fill-box", transformOrigin: "bottom" }} />
          ))}
          <Dibujo c={c} d="M18 46 L32 38 L46 44 L60 24" estilo={acento} delay={0.75} dur={0.7} />
          <Entra c={c} delay={1.35} y={0} scale={0.3}><circle cx="60" cy="24" r="3.5" fill="var(--accent)" /></Entra>
        </>
      )}
    </Lienzo>
  );
}

/** Calendario con un día que se marca. */
export function IlusCalendario(p: Props) {
  const dias = Array.from({ length: 9 }, (_, i) => [26 + (i % 3) * 14, 40 + Math.floor(i / 3) * 9] as const);
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <Dibujo c={c} d="M18 18 H62 a4 4 0 0 1 4 4 V64 a4 4 0 0 1-4 4 H18 a4 4 0 0 1-4-4 V22 a4 4 0 0 1 4-4 Z" dur={0.8} />
          <Dibujo c={c} d="M14 30 H66 M28 12 V22 M52 12 V22" delay={0.3} dur={0.5} />
          {dias.map(([x, y], i) => (
            <motion.circle key={i} cx={x} cy={y} r="1.8" fill="currentColor"
              initial={c.quieto ? false : { opacity: 0 }} animate={{ opacity: c.on ? 1 : 0 }} transition={c.t(0.5 + i * 0.04, 0.3)} />
          ))}
          <Dibujo c={c} d="M54 49 m-6 0 a6 6 0 1 0 12 0 a6 6 0 1 0-12 0" estilo={acento} delay={1} dur={0.6} />
        </>
      )}
    </Lienzo>
  );
}

/** Corazón con trazo de pulso; late despacio solo mientras está en vista. */
export function IlusCorazon(p: Props) {
  return (
    <Lienzo {...p}>
      {(c) => (
        <motion.g style={{ transformBox: "fill-box", transformOrigin: "center" }}
          animate={c.on && c.visible && !c.quieto ? { scale: [1, 1.06, 1, 1.04, 1] } : { scale: 1 }}
          transition={c.visible && !c.quieto ? { duration: 1.1, times: [0, 0.15, 0.3, 0.45, 0.6], repeat: Infinity, repeatDelay: 1.2, delay: 1.2 } : { duration: 0.2 }}>
          <Dibujo c={c} d="M40 30 C42 22 62 18 64 34 C66 48 48 58 40 66 C32 58 14 48 16 34 C18 18 38 22 40 30 Z" dur={0.9} />
          <Dibujo c={c} d="M22 44 H31 L35 36 L41 52 L45 42 L48 44 H58" estilo={acento} delay={0.7} dur={0.7} />
        </motion.g>
      )}
    </Lienzo>
  );
}

/** Gota que se llena. */
export function IlusGota(p: Props) {
  const gota = "M40 12 C48 26 60 38 60 50 a20 20 0 0 1-40 0 C20 38 32 26 40 12 Z";
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <defs><clipPath id="ilus-gota"><path d={gota} /></clipPath></defs>
          <g clipPath="url(#ilus-gota)">
            <motion.rect x="16" y="40" width="48" height="34" fill="var(--accent)" opacity={0.22}
              initial={c.quieto ? false : { y: 34 }} animate={{ y: c.on ? 0 : 34 }} transition={c.t(0.6, 1)} />
          </g>
          <Dibujo c={c} d={gota} dur={0.9} />
          <Dibujo c={c} d="M30 50 a10 10 0 0 0 6 9" estilo={acento} delay={1.2} dur={0.4} />
        </>
      )}
    </Lienzo>
  );
}

/** Tubo de laboratorio que se llena. */
export function IlusFrasco(p: Props) {
  const tubo = "M32 12 V58 a8 8 0 0 0 16 0 V12";
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <defs><clipPath id="ilus-tubo"><path d="M32 12 V58 a8 8 0 0 0 16 0 V12 Z" /></clipPath></defs>
          <g clipPath="url(#ilus-tubo)">
            <motion.rect x="30" y="38" width="20" height="32" fill="var(--accent)" opacity={0.25}
              initial={c.quieto ? false : { y: 32 }} animate={{ y: c.on ? 0 : 32 }} transition={c.t(0.5, 1)} />
          </g>
          <Dibujo c={c} d={tubo} dur={0.8} />
          <Dibujo c={c} d="M28 12 H52" delay={0.4} dur={0.3} />
          <Dibujo c={c} d="M32 38 H48" estilo={acento} delay={1.3} dur={0.4} />
          <Entra c={c} delay={1.1} y={4}><path d="M58 24 H66 M58 34 H64" {...trazo} /></Entra>
        </>
      )}
    </Lienzo>
  );
}

/** Cápsula que se inclina y se completa. */
export function IlusPastilla(p: Props) {
  return (
    <Lienzo {...p}>
      {(c) => (
        <motion.g style={{ transformBox: "fill-box", transformOrigin: "center" }}
          initial={c.quieto ? false : { rotate: 0 }} animate={{ rotate: c.on ? -40 : 0 }}
          transition={c.quieto ? { duration: 0 } : { type: "spring", bounce: 0.35, duration: 0.9, delay: 0.5 }}>
          <motion.path d="M40 26 H52 a14 14 0 0 1 0 28 H40 Z" fill="var(--accent)" opacity={0.22}
            initial={c.quieto ? false : { opacity: 0 }} animate={{ opacity: c.on ? 0.22 : 0 }} transition={c.t(0.9, 0.5)} />
          <Dibujo c={c} d="M28 26 H52 a14 14 0 0 1 0 28 H28 a14 14 0 0 1 0-28 Z" dur={0.9} />
          <Dibujo c={c} d="M40 26 V54" estilo={acento} delay={0.7} dur={0.3} />
        </motion.g>
      )}
    </Lienzo>
  );
}

/** Libreta cuyas líneas se escriben una a una. */
export function IlusNotas(p: Props) {
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <Dibujo c={c} d="M22 12 H58 a4 4 0 0 1 4 4 V64 a4 4 0 0 1-4 4 H22 a4 4 0 0 1-4-4 V16 a4 4 0 0 1 4-4 Z" dur={0.8} />
          <Dibujo c={c} d="M28 12 V68" delay={0.3} dur={0.4} />
          {[26, 35, 44].map((y, i) => <Dibujo key={y} c={c} d={`M35 ${y} H${i === 2 ? 46 : 54}`} delay={0.6 + i * 0.25} dur={0.35} />)}
          <Dibujo c={c} d="M35 53 H50" estilo={acento} delay={1.35} dur={0.35} />
        </>
      )}
    </Lienzo>
  );
}

/** Pin de ubicación que cae con un pequeño rebote. */
export function IlusUbicacion(p: Props) {
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <motion.ellipse cx="40" cy="66" rx="12" ry="3" fill="currentColor" opacity={0.3}
            initial={c.quieto ? false : { scale: 0.2, opacity: 0 }} animate={c.on ? { scale: 1, opacity: 0.3 } : { scale: 0.2, opacity: 0 }}
            transition={c.t(0.3, 0.6)} style={{ transformBox: "fill-box", transformOrigin: "center" }} />
          <motion.g initial={c.quieto ? false : { y: -22, opacity: 0 }} animate={c.on ? { y: 0, opacity: 1 } : { y: -22, opacity: 0 }}
            transition={c.quieto ? { duration: 0 } : { type: "spring", bounce: 0.45, duration: 0.8, delay: 0.15 }}>
            <path d="M40 64 C34 56 22 44 22 32 a18 18 0 0 1 36 0 C58 44 46 56 40 64 Z" {...trazo} fill="var(--surface)" />
            <circle cx="40" cy="32" r="6" {...acento} />
          </motion.g>
        </>
      )}
    </Lienzo>
  );
}

/** Burbuja de conversación con tres puntos. */
export function IlusBurbuja(p: Props) {
  return (
    <Lienzo {...p}>
      {(c) => (
        <>
          <Dibujo c={c} d="M18 16 H62 a6 6 0 0 1 6 6 V46 a6 6 0 0 1-6 6 H36 L24 64 V52 H18 a6 6 0 0 1-6-6 V22 a6 6 0 0 1 6-6 Z" dur={0.9} />
          {[30, 40, 50].map((x, i) => (
            <Entra key={x} c={c} delay={0.8 + i * 0.12} y={0} scale={0.2}>
              <circle cx={x} cy="34" r="3" fill={i === 2 ? "var(--accent)" : "currentColor"} />
            </Entra>
          ))}
        </>
      )}
    </Lienzo>
  );
}
