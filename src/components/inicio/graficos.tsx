"use client";
// Gráficos mínimos del Inicio: sparkline que se dibuja al entrar en vista y trazo de pulso (ECG).
import { useId, useRef } from "react";
import { motion, useInView, useReducedMotion } from "motion/react";
import { cn } from "@/lib/cn";

const ease = [0.22, 1, 0.36, 1] as const;

/** Línea mínima de una serie. Se dibuja con pathLength la primera vez que entra en vista. */
export function Sparkline({ valores, ancho = 96, alto = 28, color = "var(--chart-1)", className, area = true }: {
  valores: number[]; ancho?: number; alto?: number; color?: string; className?: string; area?: boolean;
}) {
  const ref = useRef<SVGSVGElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.6 });
  const quieto = !!useReducedMotion();
  const gid = useId().replace(/:/g, "");
  if (valores.length < 2) return null;

  const pad = 3;
  const min = Math.min(...valores), max = Math.max(...valores);
  const rango = max - min || 1;
  const pts = valores.map((v, i) => [pad + (i * (ancho - pad * 2)) / (valores.length - 1), pad + (1 - (v - min) / rango) * (alto - pad * 2)] as const);
  const d = pts.map(([x, y], i) => `${i ? "L" : "M"}${x.toFixed(1)} ${y.toFixed(1)}`).join(" ");
  const [ux, uy] = pts.at(-1)!;
  const on = quieto || visto;

  return (
    <svg ref={ref} width={ancho} height={alto} viewBox={`0 0 ${ancho} ${alto}`} className={cn("overflow-visible", className)} aria-hidden>
      {area && (
        <>
          <defs>
            <linearGradient id={`sp${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: color, stopOpacity: 0.18 }} />
              <stop offset="100%" style={{ stopColor: color, stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <motion.path d={`${d} L${ux.toFixed(1)} ${alto} L${pad} ${alto} Z`} fill={`url(#sp${gid})`}
            initial={quieto ? false : { opacity: 0 }} animate={{ opacity: on ? 1 : 0 }} transition={{ duration: 0.6, delay: quieto ? 0 : 0.6 }} />
        </>
      )}
      <motion.path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
        initial={quieto ? false : { pathLength: 0 }} animate={{ pathLength: on ? 1 : 0 }} transition={quieto ? { duration: 0 } : { duration: 1, ease }} />
      <motion.circle cx={ux} cy={uy} r={2.6} fill={color} stroke="var(--surface)" strokeWidth={1.2}
        initial={quieto ? false : { scale: 0 }} animate={{ scale: on ? 1 : 0 }} transition={quieto ? { duration: 0 } : { type: "spring", bounce: 0.5, duration: 0.5, delay: 0.9 }}
        style={{ transformBox: "fill-box", transformOrigin: "center" }} />
    </svg>
  );
}

/** Trazos de ECG: dos latidos en 120×24 o uno en 60×24. */
const ECG = {
  2: { d: "M0 14 H22 L26 11 L29 14 H34 L37 3 L41 22 L44 14 H54 L58 11 L61 14 H74 L78 11 L81 14 H86 L89 3 L93 22 L96 14 H120", w: 120 },
  1: { d: "M0 14 H14 L18 11 L21 14 H25 L28 3 L32 22 L35 14 H40 L44 11 L47 14 H60", w: 60 },
} as const;

/**
 * Trazo de pulso tipo monitor: se dibuja y se borra en un bucle lento.
 * Solo corre en vista y sin movimiento reducido (si no, queda dibujado y quieto).
 */
export function PulsoLinea({ color = "var(--accent)", className, ancho = 120, alto = 24, latidos = 2 }: { color?: string; className?: string; ancho?: number; alto?: number; latidos?: 1 | 2 }) {
  const { d, w } = ECG[latidos];
  const ref = useRef<SVGSVGElement>(null);
  const visible = useInView(ref, { amount: 0.3 });
  const quieto = !!useReducedMotion();
  const corre = visible && !quieto;
  return (
    <svg ref={ref} width={ancho} height={alto} viewBox={`0 0 ${w} 24`} className={cn("overflow-visible", className)} aria-hidden>
      <path d={d} fill="none" stroke={color} strokeOpacity={0.14} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round" />
      <motion.path d={d} fill="none" stroke={color} strokeWidth={1.8} strokeLinecap="round" strokeLinejoin="round"
        initial={false}
        animate={corre ? { pathLength: [0, 0.55, 0], pathOffset: [0, 0.45, 1] } : { pathLength: 1, pathOffset: 0 }}
        transition={corre ? { duration: 3.2, ease: "linear", repeat: Infinity, repeatDelay: 0.8, times: [0, 0.5, 1] } : { duration: 0.3 }} />
    </svg>
  );
}

/** Anillo de progreso que se llena al entrar en vista. `p` entre 0 y 1. */
export function AnilloMeta({ p, size = 64, grosor = 6, children }: { p: number; size?: number; grosor?: number; children?: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.5 });
  const quieto = !!useReducedMotion();
  const r = (size - grosor) / 2;
  const objetivo = Math.max(0, Math.min(1, p));
  const on = quieto || visto;
  return (
    <div ref={ref} className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90" aria-hidden>
        <circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={grosor} className="stroke-surface-2" />
        <motion.circle cx={size / 2} cy={size / 2} r={r} fill="none" strokeWidth={grosor} strokeLinecap="round" className="stroke-accent"
          initial={quieto ? false : { pathLength: 0, opacity: 0 }}
          animate={{ pathLength: on ? Math.max(objetivo, 0.001) : 0, opacity: on && objetivo > 0 ? 1 : 0 }}
          transition={quieto ? { duration: 0 } : { duration: 1.2, ease, delay: 0.2 }} />
      </svg>
      <div className="absolute inset-0 grid place-items-center">{children}</div>
    </div>
  );
}
