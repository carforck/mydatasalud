"use client";
// Encabezado vivo del Inicio: saludo según la hora, ilustración del momento del día y una luz
// ambiental muy tenue arriba que se desvanece con el scroll.
import { useRef } from "react";
import { motion, useInView, useReducedMotion, useScroll, useTransform } from "motion/react";
import { PageHeader } from "@/components/ui";

export type Momento = "mañana" | "tarde" | "noche";

export function momentoDe(h: number): Momento {
  return h >= 5 && h < 12 ? "mañana" : h >= 12 && h < 19 ? "tarde" : "noche";
}

const SALUDO: Record<Momento, string> = { mañana: "Buenos días", tarde: "Buenas tardes", noche: "Buenas noches" };
const LUZ: Record<Momento, string> = { mañana: "var(--warn)", tarde: "var(--accent)", noche: "var(--info)" };

export function Encabezado({ nombre, fecha, momento }: { nombre: string; fecha: string; momento: Momento }) {
  return (
    <>
      <LuzAmbiente momento={momento} />
      <PageHeader title={nombre ? `${SALUDO[momento]}, ${nombre}` : SALUDO[momento]} subtitle={fecha} icono={<EscenaDia momento={momento} />} />
    </>
  );
}

/** Degradado de luz del momento del día; fijo arriba, se apaga al bajar. Sin bucles. */
function LuzAmbiente({ momento }: { momento: Momento }) {
  const { scrollY } = useScroll();
  const opacidad = useTransform(scrollY, [0, 260], [1, 0]);
  return (
    <motion.div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 -z-10 h-[340px] no-print"
      style={{ opacity: opacidad, background: `linear-gradient(180deg, color-mix(in srgb, ${LUZ[momento]} 13%, transparent) 0%, color-mix(in srgb, ${LUZ[momento]} 5%, transparent) 45%, transparent 100%)` }}
      initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }} />
  );
}

const ease = [0.22, 1, 0.36, 1] as const;

/** Mini escena 64×40: sol que sale (mañana), sol alto con nube (tarde) o luna con estrellas (noche). */
export function EscenaDia({ momento }: { momento: Momento }) {
  const ref = useRef<SVGSVGElement>(null);
  const visible = useInView(ref, { amount: 0.5 });
  const quieto = !!useReducedMotion();
  const t = (delay = 0, duration = 0.8) => (quieto ? { duration: 0 } : { duration, delay, ease });
  const de = <T,>(desde: T) => (quieto ? false : desde);

  return (
    <svg ref={ref} width={64} height={40} viewBox="0 0 64 40" aria-hidden className="text-faint" overflow="visible">
      {momento === "noche" ? (
        <>
          <motion.path d="M30 6 a14 14 0 1 0 14 18 a11 11 0 0 1 -14 -18 Z" fill="var(--info)" fillOpacity={0.22} stroke="var(--info)" strokeWidth={1.8} strokeLinejoin="round"
            initial={de({ opacity: 0, rotate: -20, scale: 0.8 })} animate={{ opacity: 1, rotate: 0, scale: 1 }} transition={t(0, 0.9)}
            style={{ transformBox: "fill-box", transformOrigin: "center" }} />
          {/* Estrellas: parpadeo muy suave y desfasado; solo con la escena en vista. */}
          {([[48, 8, 1.6, 0], [56, 20, 1.2, 1.3], [12, 30, 1.1, 2.1]] as const).map(([x, y, r, d]) => (
            <motion.circle key={x} cx={x} cy={y} r={r} fill="var(--warn)"
              initial={de({ opacity: 0 })}
              animate={visible && !quieto ? { opacity: [0.9, 0.35, 0.9] } : { opacity: 0.8 }}
              transition={visible && !quieto ? { duration: 3.6, repeat: Infinity, delay: 0.6 + d, ease: "easeInOut" } : { duration: 0.4 }} />
          ))}
        </>
      ) : momento === "mañana" ? (
        <>
          <defs><clipPath id="escena-horizonte"><rect x="0" y="-20" width="64" height="52" /></clipPath></defs>
          <g clipPath="url(#escena-horizonte)">
            <motion.g initial={de({ y: 16 })} animate={{ y: 0 }} transition={t(0.1, 1.4)}>
              <circle cx="32" cy="32" r="11" fill="var(--warn)" fillOpacity={0.25} stroke="var(--warn)" strokeWidth={1.8} />
              {[-60, -30, 0, 30, 60].map((a, i) => {
                const r = (a - 90) * (Math.PI / 180);
                const p = (d: number) => `${32 + Math.cos(r) * d} ${32 + Math.sin(r) * d}`;
                return <motion.path key={a} d={`M${p(15)} L${p(20)}`} stroke="var(--warn)" strokeWidth={1.8} strokeLinecap="round"
                  initial={de({ pathLength: 0, opacity: 0 })} animate={{ pathLength: 1, opacity: 1 }} transition={t(1 + i * 0.07, 0.4)} />;
              })}
            </motion.g>
          </g>
          <motion.path d="M4 32 H60" stroke="currentColor" strokeWidth={1.8} strokeLinecap="round"
            initial={de({ pathLength: 0 })} animate={{ pathLength: 1 }} transition={t(0, 0.7)} />
        </>
      ) : (
        <>
          <motion.g initial={de({ scale: 0.6, opacity: 0 })} animate={{ scale: 1, opacity: 1 }} transition={t(0, 0.8)}
            style={{ transformBox: "fill-box", transformOrigin: "center" }}>
            <circle cx="24" cy="16" r="9" fill="var(--warn)" fillOpacity={0.25} stroke="var(--warn)" strokeWidth={1.8} />
          </motion.g>
          <motion.path d="M30 34 H54 a6 6 0 0 0 0-12 a8 8 0 0 0-15-2 a6 6 0 0 0-9 14 Z" fill="var(--surface)" stroke="currentColor" strokeWidth={1.8} strokeLinejoin="round"
            initial={de({ x: 14, opacity: 0 })} animate={{ x: 0, opacity: 1 }} transition={t(0.4, 1.4)} />
        </>
      )}
    </svg>
  );
}
