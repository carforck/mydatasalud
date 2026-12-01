"use client";
// Silueta frontal tipo diagrama médico, sin rasgos faciales, con los órganos en su sitio.
// Los no resaltados quedan muy tenues; los resaltados toman el color de su tono, con un halo
// que aparece escalonado y una etiqueta opcional con línea guía.
import { useId, useRef, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/cn";
import { bucle, tr, useQuieto, type Ctx } from "./animacion";
import { dibujoOrgano } from "./organos";
import { colorTono, esUrgente, suave, type OrganoTipo, type Tono } from "./tipos";

export type Resaltado = { organo: OrganoTipo; tono: Tono };
export type MapaCuerpoProps = {
  resaltar: Resaltado[];
  /** Alto en px (el ancho se deriva). */
  size?: number;
  etiquetas?: boolean;
  animar?: boolean;
  /** false: solo la animación de entrada, sin bucles. */
  bucles?: boolean;
  className?: string;
};

type Lugar = "cerebro" | "ojos" | "pulmones" | "corazon" | "higado" | "pancreas" | "rinones" | "vasos" | "rodillas" | "cintura" | "piel";

const LUGAR: Partial<Record<OrganoTipo, Lugar>> = {
  cerebro: "cerebro", mente: "cerebro", ojo: "ojos", retina: "ojos", pulmones: "pulmones", respiracion: "pulmones",
  corazon: "corazon", pulso_fc: "corazon", higado: "higado", pancreas_azucar: "pancreas", rinones: "rinones",
  vasos: "vasos", arterias: "vasos", sangre: "vasos", articulaciones: "rodillas", rodilla: "rodillas",
  bascula_cuerpo: "cintura", piel: "piel",
};

/** Etiqueta según el órgano pedido (no solo el lugar). */
const ETIQUETA: Partial<Record<OrganoTipo, string>> = {
  cerebro: "Cerebro", mente: "Mente", ojo: "Ojos", retina: "Retina", pulmones: "Pulmones", respiracion: "Respiración",
  corazon: "Corazón", pulso_fc: "Corazón", higado: "Hígado", pancreas_azucar: "Páncreas", rinones: "Riñones",
  vasos: "Arterias", arterias: "Arterias", sangre: "Sangre", articulaciones: "Rodillas", rodilla: "Rodillas",
  bascula_cuerpo: "Cintura", piel: "Piel",
};

// Coordenadas con x centrada en 0; alto 200.
type Slot = { icono?: { tipo: OrganoTipo; x: number; y: number; s: number }; ancla: [number, number]; lado: -1 | 1; halo: [number, number, number][] };
const SLOT: Record<Lugar, Slot> = {
  cerebro: { icono: { tipo: "cerebro", x: 0, y: 13.5, s: 21 }, ancla: [-8, 12], lado: -1, halo: [[0, 13, 12]] },
  ojos: { ancla: [7, 21.5], lado: 1, halo: [[0, 21.5, 8]] },
  pulmones: { icono: { tipo: "pulmones", x: 0, y: 61, s: 42 }, ancla: [-15, 65], lado: -1, halo: [[0, 62, 19]] },
  corazon: { icono: { tipo: "corazon", x: 4, y: 64, s: 17 }, ancla: [10, 63], lado: 1, halo: [[4, 64, 10]] },
  higado: { icono: { tipo: "higado", x: -6, y: 81, s: 24 }, ancla: [-15, 80], lado: -1, halo: [[-6, 81, 12]] },
  pancreas: { icono: { tipo: "pancreas_azucar", x: 4.5, y: 89.5, s: 17 }, ancla: [11, 88], lado: 1, halo: [[4.5, 89, 9]] },
  rinones: { icono: { tipo: "rinones", x: 0, y: 100, s: 25 }, ancla: [9, 98], lado: 1, halo: [[0, 100, 13]] },
  vasos: { ancla: [-10, 140], lado: -1, halo: [] },
  rodillas: { ancla: [14.5, 160], lado: 1, halo: [[-11, 160, 8], [11, 160, 8]] },
  cintura: { ancla: [-19.5, 92], lado: -1, halo: [] },
  piel: { ancla: [-27, 74], lado: -1, halo: [] },
};
/** Orden de pintado (de atrás hacia adelante). */
const ORDEN: Lugar[] = ["vasos", "pulmones", "higado", "rinones", "pancreas", "corazon", "cerebro", "ojos", "rodillas", "cintura"];

const MEDIA = "M5.5 29.6 C5.5 34 6.5 36.8 12 38.6 L21 41.4 C27 43.2 29.6 47 30 52 L32.4 91.5 C32.7 96.5 33.4 100.6 32 103.8 C30.6 106.4 27.6 106 27.1 102.6 L25.1 70 C24.8 66 23.8 62.4 22.2 60 C21.6 70 20.2 82 19.6 92 C21 99 22 104.5 22 112 C22 130 19.2 148 17.2 162 C16 172 15 182 15 189 C17 191 18.4 193 17 195 H7.2 C5.6 194 5.4 191 6 188 C6.6 178 5.2 168 5 160 C4.6 148 3 132 0 120";
const VASOS = "M2 66 V108 C2 113 9 118 10 132 L10.5 182 M2 108 C2 113 -5 118 -9.5 132 L-10 182 M1.5 58 L-3.2 31 M3 58 L4.2 31";
const OJO = "M-3 0 C-1.6 -2 1.6 -2 3 0 C1.6 2 -1.6 2 -3 0 Z";

/** Separa posiciones (ordenadas) para que haya al menos `gap` entre ellas. */
function apilar(ys: number[], gap: number): number[] {
  const out: number[] = [];
  for (const y of ys) out.push(Math.max(y, (out.at(-1) ?? -Infinity) + gap));
  return out;
}

/** Token del tono, para elegir el gradiente del halo. */
const tonoColor = (t: Tono) => (t === "optimo" || t === "aceptable" ? "accent" : t === "atencion" ? "warn" : t === "neutro" ? "muted" : "danger");

const ANCHO = 230;
const ANCHO_SIN = 96;
const COL = 44;

export function MapaCuerpo({ resaltar, size = 200, etiquetas = true, animar = true, bucles = true, className }: MapaCuerpoProps) {
  const ref = useRef<SVGSVGElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.35 });
  const visible = useInView(ref, { amount: 0.1 });
  const quieto = useQuieto() || !animar;
  const on = quieto || visto;
  const uid = "mapa" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const W = etiquetas ? ANCHO : ANCHO_SIN;
  const escala = size / 200; // px por unidad
  const u = (px: number) => px / escala; // px → unidades

  // Un lugar por órgano (gana el primero de la lista).
  const activos = new Map<Lugar, { tipo: OrganoTipo; tono: Tono; i: number }>();
  resaltar.forEach((r) => {
    const l = LUGAR[r.organo];
    if (l && !activos.has(l)) activos.set(l, { tipo: r.organo, tono: r.tono, i: activos.size });
  });

  const ctx = (lugar: Lugar, s: number, key: string): Ctx => {
    const a = activos.get(lugar);
    const sw = u(a ? 1.5 : 1.15) / (s / 48);
    if (!a) return { on: true, quieto: true, loop: false, d0: 0, color: "var(--faint)", fill: "none", sw, rapido: false, uid: uid + key };
    const color = colorTono(a.tono);
    return { on, quieto, loop: bucles && on && visible && !quieto, d0: 0.25 + a.i * 0.18, color, fill: suave(color, 20), sw, rapido: esUrgente(a.tono), uid: uid + key };
  };

  // Etiquetas: columna izquierda/derecha sin solaparse.
  const filas: { lugar: Lugar; texto: string; color: string; ax: number; ay: number; ly: number; lado: -1 | 1 }[] = [];
  if (etiquetas) {
    for (const lado of [-1, 1] as const) {
      const col = [...activos].filter(([l]) => SLOT[l].lado === lado).sort((a, b) => SLOT[a[0]].ancla[1] - SLOT[b[0]].ancla[1]);
      const ys = apilar(col.map(([l]) => SLOT[l].ancla[1]), Math.max(15, u(14)));
      const exceso = Math.max(0, (ys.at(-1) ?? 0) - 194);
      col.forEach(([l, a], k) => {
        filas.push({ lugar: l, texto: ETIQUETA[a.tipo] ?? l, color: colorTono(a.tono), ax: SLOT[l].ancla[0], ay: SLOT[l].ancla[1], ly: Math.max(8, ys[k] - exceso), lado });
      });
    }
  }

  const piel = activos.get("piel");
  const contorno = piel ? colorTono(piel.tono) : "var(--faint)";
  const nombres = [...activos.values()].map((a) => ETIQUETA[a.tipo]).filter(Boolean).join(", ");

  const halo = (lugar: Lugar): ReactNode => {
    const a = activos.get(lugar);
    if (!a) return null;
    const c = ctx(lugar, 48, "h" + lugar);
    const respira = bucle(c, { opacity: [1, 0.55, 1] }, { opacity: 1 }, { duration: 3.6, delay: 1.6 });
    return SLOT[lugar].halo.map(([x, y, r], k) => (
      <motion.g key={`${lugar}${k}`} style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial={{ opacity: quieto ? 1 : 0, scale: quieto ? 1 : 0.5 }} animate={{ opacity: on ? 1 : 0, scale: on ? 1 : 0.5 }}
        transition={tr(c, 0, 0.8)}>
        <motion.circle cx={x} cy={y} r={r} fill={`url(#${uid}-halo-${tonoColor(a.tono)})`} {...respira} />
      </motion.g>
    ));
  };

  const organo = (lugar: Lugar): ReactNode => {
    const slot = SLOT[lugar];
    const a = activos.get(lugar);
    if (lugar === "vasos") {
      const c = ctx("vasos", 48, "v");
      const flujo = bucle(c, { strokeDashoffset: [0, -9] }, { strokeDashoffset: 0 }, { duration: c.rapido ? 0.7 : 1.1, ease: "linear", delay: 1.2 });
      return (
        <g key="vasos">
          <path d={VASOS} fill="none" stroke={c.color} strokeWidth={u(a ? 1.3 : 1)} strokeLinecap="round" opacity={a ? 0.75 : 0.4} />
          {a && (
            <motion.g initial={{ opacity: quieto ? 1 : 0 }} animate={{ opacity: on ? 1 : 0 }} transition={tr(c, 0.4, 0.6)}>
              <motion.path d={VASOS} fill="none" stroke={c.color} strokeWidth={u(2.2)} strokeLinecap="round" strokeDasharray="0.001 8.999" {...flujo} />
            </motion.g>
          )}
        </g>
      );
    }
    if (lugar === "ojos") {
      if (!a) return null; // sin rasgos faciales salvo que se resalte
      const c = ctx("ojos", 48, "o");
      return (
        <motion.g key="ojos" initial={{ opacity: quieto ? 1 : 0 }} animate={{ opacity: on ? 1 : 0 }} transition={tr(c, 0, 0.6)}>
          {[-4.8, 4.8].map((x) => (
            <g key={x} transform={`translate(${x} 21.5)`}>
              <path d={OJO} style={{ fill: c.fill }} stroke={c.color} strokeWidth={u(1.3)} strokeLinejoin="round" />
              <circle r="1" style={{ fill: c.color }} />
            </g>
          ))}
        </motion.g>
      );
    }
    if (lugar === "rodillas") {
      const c = ctx("rodillas", 48, "r");
      return (
        <g key="rodillas" opacity={a ? 1 : 0.5}>
          {[-11, 11].map((x) => (
            <rect key={x} x={x - 3.6} y={155} width={7.2} height={10} rx={3.6} style={{ fill: a ? c.fill : "none" }} stroke={c.color} strokeWidth={u(a ? 1.4 : 1.1)} />
          ))}
        </g>
      );
    }
    if (lugar === "cintura") {
      if (!a) return null;
      const c = ctx("cintura", 48, "c");
      return (
        <motion.g key="cintura" initial={{ opacity: quieto ? 1 : 0 }} animate={{ opacity: on ? 1 : 0 }} transition={tr(c, 0, 0.6)}>
          <path d="M-19.6 90.6 C-12 95.6 12 95.6 19.6 90.6" fill="none" stroke={suave(c.color, 45)} strokeWidth={u(4)} strokeLinecap="round" />
          <path d="M-18 92 C-11 96 11 96 18 92" fill="none" stroke={c.color} strokeWidth={u(1)} strokeDasharray="0.8 2.6" />
        </motion.g>
      );
    }
    if (!slot.icono) return null;
    const { tipo, x, y, s } = slot.icono;
    const c = ctx(lugar, s, lugar);
    return (
      <svg key={lugar} x={x - s / 2} y={y - s / 2} width={s} height={s} viewBox="0 0 48 48" overflow="visible" opacity={a ? 1 : 0.55}>
        {dibujoOrgano(tipo, c)}
      </svg>
    );
  };

  return (
    <svg ref={ref} width={(size * W) / 200} height={size} viewBox={`0 0 ${W} 200`} role="img" overflow="visible"
      aria-label={nombres ? `Mapa del cuerpo: ${nombres}` : "Mapa del cuerpo"} className={cn("shrink-0", className)}>
      <defs>
        {(["accent", "warn", "danger", "muted"] as const).map((k) => (
          <radialGradient key={k} id={`${uid}-halo-${k}`}>
            <stop offset="0" style={{ stopColor: `var(--${k})`, stopOpacity: 0.34 }} />
            <stop offset="0.6" style={{ stopColor: `var(--${k})`, stopOpacity: 0.12 }} />
            <stop offset="1" style={{ stopColor: `var(--${k})`, stopOpacity: 0 }} />
          </radialGradient>
        ))}
      </defs>
      <g transform={`translate(${W / 2} 0)`}>
        {ORDEN.map(halo)}
        {/* Silueta: una sola línea, simétrica, sin rasgos faciales. */}
        <g fill="none" stroke={contorno} strokeWidth={u(piel ? 1.6 : 1.3)} strokeLinecap="round" strokeLinejoin="round" opacity={piel ? 1 : 0.8}>
          <circle cx="0" cy="17.5" r="12.2" />
          <path d={MEDIA} />
          <path d={MEDIA} transform="scale(-1 1)" />
        </g>
        {ORDEN.map(organo)}
        {filas.map((f) => {
          const c = ctx(f.lugar, 48, "e" + f.lugar);
          const lx = f.lado * COL;
          return (
            <motion.g key={f.lugar} initial={{ opacity: quieto ? 1 : 0 }} animate={{ opacity: on ? 1 : 0 }} transition={tr(c, 0.35, 0.5)}>
              <path d={`M${f.ax} ${f.ay} L${lx - f.lado * 5} ${f.ly} H${lx - f.lado * 2}`} fill="none" stroke={f.color} strokeWidth={u(1)} opacity={0.7} strokeLinecap="round" strokeLinejoin="round" />
              <circle cx={f.ax} cy={f.ay} r={u(1.8)} style={{ fill: f.color }} />
              <text x={lx} y={f.ly} dy="0.35em" textAnchor={f.lado < 0 ? "end" : "start"} fontSize={u(11.5)} fontWeight={600}
                style={{ fill: "var(--ink)", letterSpacing: "-0.01em" }}>
                {f.texto}
              </text>
            </motion.g>
          );
        })}
      </g>
    </svg>
  );
}
