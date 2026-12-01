"use client";
// Iconografía de órganos para explicar "de qué parte del cuerpo trata" cada dato.
// Rejilla de 48 (2 × 24), trazo uniforme con remate redondo, relleno suave del color del estado
// y animaciones lentas con propósito (latido, flujo, filtración). Sin rasgos caricaturescos.
import { useId, useRef, type ReactNode } from "react";
import { motion, useInView } from "motion/react";
import { cn } from "@/lib/cn";
import { Aparece, bucle, Forma, Linea, origen, tr, useQuieto, type Ctx } from "./animacion";
import { colorTono, esUrgente, NOMBRE_ORGANO, suave, type OrganoTipo, type Tono } from "./tipos";

const ESPEJO = "matrix(-1 0 0 1 48 0)";

/* ───────────────────────── Dibujos (viewBox 0 0 48 48) ───────────────────────── */

const P = {
  corazon: "M24 39.5 C14.5 33 8 27 8 19 C8 13.8 11.8 10 16.5 10 C20 10 22.6 12 24 14.8 C25.4 12 28 10 31.5 10 C36.2 10 40 13.8 40 19 C40 27 33.5 33 24 39.5 Z",
  cerebroMitad: "M24 11 C21.5 8.5 16 8.5 14 12 C10 12.5 8 16.5 9 20 C6.5 22.5 6.5 27.5 9.5 29.5 C9.5 33.5 13 36.5 17 36 C19 38.5 22.5 39 24 37 Z",
  rinon: "M15.5 8 C10 8 7 13.5 7 20 C7 26.5 10 32 15.5 32 C19.5 32 21 29 19.6 26.6 C18.5 24.6 18.5 21.6 19.6 19.6 C21 17 20 8 15.5 8 Z",
  pancreas: "M8 28 C6 22 10 18 15 19 C20 20 24 18 30 16 C35 14.5 41 14 42 17 C43 20 38 21 34 22.5 C28 24.5 23 27 19 30 C15 33 9.5 32 8 28 Z",
  higado: "M6 20 C6 14 12 11 20 11 C28 11 36 11 41 13 C44 14.5 43 17.5 40 19.5 C34 23.5 26 29 18 34 C13 37 8 35 7 30 C6.3 26.5 6 23 6 20 Z",
  pulmon: "M20 14 C17 12 12 15 9.5 21 C7 27 6.5 34 8 38 C9 40.5 12 41 15 39.5 C18 38 21 36.5 21 32 V18 C21 16 21 15 20 14 Z",
  ojo: "M5 24 C10.5 15.5 17 12 24 12 C31 12 37.5 15.5 43 24 C37.5 32.5 31 36 24 36 C17 36 10.5 32.5 5 24 Z",
  bascula: "M15 9 H33 a7 7 0 0 1 7 7 V34 a7 7 0 0 1 -7 7 H15 a7 7 0 0 1 -7 -7 V16 a7 7 0 0 1 7 -7 Z",
  dial: "M14.5 26 A9.5 9.5 0 0 1 33.5 26 Z",
  femur: "M19 4 V16.5 C19 19 15 20.5 15 24 C15 26.5 17 27.5 19.5 27 C21.5 26.6 22.5 25.8 24 25.8 C25.5 25.8 26.5 26.6 28.5 27 C31 27.5 33 26.5 33 24 C33 20.5 29 19 29 16.5 V4",
  tibia: "M19 44 V38.5 C19 36 15 35 15 32.5 C15 31.2 16 30.6 17.5 30.6 H30.5 C32 30.6 33 31.2 33 32.5 C33 35 29 36 29 38.5 V44",
  pielSup: "M5 15 C9 12.6 13 12.6 17 15 C21 17.4 25 17.4 29 15 C33 12.6 37 12.6 41 15 L43 15",
  pielEpi: "M5 19 C9 16.6 13 16.6 17 19 C21 21.4 25 21.4 29 19 C33 16.6 37 16.6 43 19",
  pielDer: "M5 28.5 C11 27 17 30 23 28.5 C29 27 35 30 43 28.5",
  pielInf: "M5 39.5 C13 38.6 21 40.4 29 39.5 C34 39 38.5 39.2 43 39.5",
  diente: "M15.5 9 C11.5 9 8.5 12 8.5 17 C8.5 22 10.5 25 11.5 29 C12.5 34 13 41 16 41 C19 41 19 33 20.5 30 C21.5 28 22.7 27.5 24 27.5 C25.3 27.5 26.5 28 27.5 30 C29 33 29 41 32 41 C35 41 35.5 34 36.5 29 C37.5 25 39.5 22 39.5 17 C39.5 12 36.5 9 32.5 9 C29 9 27.5 11 24 11 C20.5 11 19 9 15.5 9 Z",
  escudo: "M24 6 L37.5 11 V22.5 C37.5 31 32 37.5 24 42 C16 37.5 10.5 31 10.5 22.5 V11 Z",
  cabeza: "M15 42 V36.2 C10.2 33.4 7.5 28.4 7.5 22.2 C7.5 13.6 14.4 7 23.2 7 C31.4 7 37.6 12.4 37.8 19.8 L40.6 26.4 C41 27.4 40.5 28.3 39.4 28.5 L37.8 28.8 V33.6 C37.8 35.8 36.3 37 34.2 37 H31 V42",
  ecg: "M4 26 H13 L16 21.5 L19.5 30 L23.5 11 L28 37 L31 26 H44",
};

/** Onda continua para "mente" (se desplaza dentro de un círculo). */
const ONDA = (() => {
  let d = "M-8 22";
  for (let i = 0; i < 16; i++) d += i === 0 ? " q2 -3.4 4 0" : " t4 0";
  return d;
})();

function Corazon(c: Ctx) {
  const b = bucle(c, { scale: [1, 1.06, 1, 1.03, 1] }, { scale: 1 },
    { duration: c.rapido ? 0.62 : 1, times: [0, 0.14, 0.3, 0.42, 1], ease: "easeOut" });
  return (
    <motion.g style={origen} {...b}>
      <Forma c={c} d={P.corazon} dur={0.9} />
      <Linea c={c} d="M24 14.8 C23.2 18 23.4 21 24.6 24" ancho={c.sw * 0.75} opacidad={0.55} delay={0.6} dur={0.4} />
      <Linea c={c} d="M13.2 18.6 C13.4 16.3 14.7 14.9 16.8 14.5" ancho={c.sw * 0.75} opacidad={0.7} delay={0.7} dur={0.4} />
    </motion.g>
  );
}

/** Flujo: puntos que recorren la línea central (dash animado). */
function Flujo({ c, d, periodo = 6, grosor }: { c: Ctx; d: string; periodo?: number; grosor?: number }) {
  const b = bucle(c, { strokeDashoffset: [0, -periodo] }, { strokeDashoffset: 0 },
    { duration: c.rapido ? 0.55 : 0.9, ease: "linear", delay: 1.1 });
  return (
    <Aparece c={c} delay={0.9}>
      <motion.path d={d} fill="none" stroke={c.color} strokeWidth={grosor ?? c.sw * 1.35} strokeLinecap="round"
        strokeDasharray={`0.001 ${periodo - 0.001}`} {...b} />
    </Aparece>
  );
}

function Vasos(c: Ctx) {
  const arriba = "M4 17 C14 13.5 22 21 32 18.5 C37 17.2 40.5 16 44 16.5";
  const abajo = "M4 31 C14 27.5 22 35 32 32.5 C37 31.2 40.5 30 44 30.5";
  const area = `${arriba} L44 30.5 C40.5 30 37 31.2 32 32.5 C22 35 14 27.5 4 31 Z`;
  return (
    <>
      <Aparece c={c} delay={0.5} dur={0.6}><path d={area} style={{ fill: c.fill }} /></Aparece>
      <Linea c={c} d={arriba} dur={0.8} />
      <Linea c={c} d={abajo} dur={0.8} delay={0.1} />
      <Linea c={c} d="M44 16.5 C46.2 17.2 46.2 29.8 44 30.5 C41.8 29.8 41.8 17.2 44 16.5 Z" delay={0.6} dur={0.4} />
      <Flujo c={c} d="M5 24 C14 20.5 22 28 32 25.5 C36 24.4 39 23.6 41.5 23.5" />
    </>
  );
}

function Arterias(c: Ctx) {
  return (
    <>
      <Aparece c={c} delay={0.5} dur={0.6}><path d="M4 16 H44 V32 H4 Z" style={{ fill: c.fill }} /></Aparece>
      <Linea c={c} d="M4 16 H44" dur={0.7} />
      <Linea c={c} d="M4 32 H44" dur={0.7} delay={0.1} />
      <Linea c={c} d="M44 16 C46.4 16.8 46.4 31.2 44 32 C41.6 31.2 41.6 16.8 44 16 Z" delay={0.6} dur={0.4} />
      {/* Placa: engrosamiento de la pared que estrecha la luz del vaso. */}
      <motion.g style={{ transformBox: "fill-box", transformOrigin: "bottom" }}
        initial={{ scaleY: c.quieto ? 1 : 0 }} animate={{ scaleY: c.on ? 1 : 0 }} transition={tr(c, 0.8, 0.9)}>
        <Forma c={c} d="M13 32 C15.5 24.5 30.5 24.5 33 32 Z" relleno={suave(c.color, 45)} />
      </motion.g>
      <motion.g style={{ transformBox: "fill-box", transformOrigin: "top" }}
        initial={{ scaleY: c.quieto ? 1 : 0 }} animate={{ scaleY: c.on ? 1 : 0 }} transition={tr(c, 0.95, 0.9)}>
        <Forma c={c} d="M19 16 C21 19.6 27 19.6 29 16 Z" relleno={suave(c.color, 35)} />
      </motion.g>
      <Flujo c={c} d="M5 22.4 H41.5" periodo={5} grosor={c.sw * 1.15} />
    </>
  );
}

function Cerebro(c: Ctx) {
  const surcos = [
    "M14 12 C14.5 15 16.8 16.6 19.5 16.2",
    "M9 20 C11.8 20 14.2 21.8 14.8 24.6",
    "M9.5 29.5 C12.4 29.6 15 28.3 16.4 26",
    "M17 36 C16.8 33.2 18.4 31 21 30.4",
    "M19.5 16.2 C19.6 18.8 20.6 20.8 22.2 22",
  ];
  const mitad = (espejo: boolean) => (
    <g transform={espejo ? ESPEJO : undefined}>
      <Forma c={c} d={P.cerebroMitad} dur={0.9} />
      {surcos.map((d, i) => {
        const b = bucle(c, { opacity: [0.45, 1, 0.45] }, { opacity: 0.8 }, { duration: 3.2, delay: 1.3 + i * 0.35 + (espejo ? 0.18 : 0) });
        return (
          <motion.g key={d} {...b}>
            <Linea c={c} d={d} ancho={c.sw * 0.8} delay={0.5 + i * 0.08} dur={0.4} />
          </motion.g>
        );
      })}
    </g>
  );
  return <>{mitad(false)}{mitad(true)}</>;
}

/** Gota pequeña centrada en (0,0). */
const GOTA = "M0 -2.6 C1.4 -0.8 2 0.3 2 1.1 a2 2 0 0 1 -4 0 C-2 0.3 -1.4 -0.8 0 -2.6 Z";

function Rinones(c: Ctx) {
  const lado = (espejo: boolean) => {
    const b = bucle(c, { y: [0, 11], opacity: [0, 1, 0] }, { y: 0, opacity: 0 }, { duration: 2.2, ease: "easeIn", repeatDelay: 0.5, delay: 1.4 + (espejo ? 1.1 : 0) });
    return (
      <g transform={espejo ? ESPEJO : undefined}>
        <Forma c={c} d={P.rinon} dur={0.9} />
        <Linea c={c} d="M19.2 21 C16.4 21.2 15.2 23 15.8 25.6" ancho={c.sw * 0.75} opacidad={0.6} delay={0.6} dur={0.4} />
        <Linea c={c} d="M19.4 24.2 C21.8 25.6 21.9 31 21.4 43" ancho={c.sw * 0.85} delay={0.7} dur={0.6} />
        <motion.g initial={{ opacity: 0 }} {...b}>
          <path d={GOTA} transform="translate(21.7 30)" style={{ fill: c.color }} />
        </motion.g>
      </g>
    );
  };
  return <>{lado(false)}{lado(true)}</>;
}

function Pancreas(c: Ctx) {
  const cubos: [number, number, number][] = [[17, 38.5, -8], [26.5, 36, 6], [35.5, 30.5, -4]];
  return (
    <>
      <Forma c={c} d={P.pancreas} dur={0.9} />
      <Linea c={c} d="M12 26.5 C19 24.5 28 20.5 38.5 17.8" ancho={c.sw * 0.75} opacidad={0.6} delay={0.6} dur={0.5} />
      {cubos.map(([x, y, r], i) => {
        const b = bucle(c, { opacity: [1, 0.25, 1] }, { opacity: 1 }, { duration: 3.6, delay: 1.6 + i * 0.6 });
        return (
          <Aparece key={x} c={c} delay={0.9 + i * 0.15}>
            <motion.g {...b}>
              <rect x={x - 2.6} y={y - 2.6} width="5.2" height="5.2" rx="1.1" transform={`rotate(${r} ${x} ${y})`}
                style={{ fill: suave(c.color, 30) }} stroke={c.color} strokeWidth={c.sw * 0.8} strokeLinejoin="round" />
            </motion.g>
          </Aparece>
        );
      })}
    </>
  );
}

function Higado(c: Ctx) {
  const b = bucle(c, { opacity: [0.35, 0.9, 0.35] }, { opacity: 0.7 }, { duration: 4, delay: 1.4 });
  return (
    <>
      <Forma c={c} d={P.higado} dur={1} />
      <Linea c={c} d="M27.5 11.4 C26.4 16 24.6 20.4 21.6 24.6" ancho={c.sw * 0.8} opacidad={0.65} delay={0.6} dur={0.5} />
      <motion.g {...b}>
        <Linea c={c} d="M10.5 18.5 C12 15.6 15 14.2 18.6 14" ancho={c.sw * 0.75} delay={0.8} dur={0.4} />
      </motion.g>
    </>
  );
}

function Sangre(c: Ctx) {
  const tubo = "M15 12 H33 a12 12 0 0 1 0 24 H15 a12 12 0 0 1 0 -24 Z";
  const celulas: [number, number, number][] = [[-12, 21.5, 0.85], [0, 27, 0.8], [12, 21, 0.85], [24, 27.5, 0.8], [36, 21.5, 0.85], [48, 27, 0.8]];
  const b = bucle(c, { x: [0, 12] }, { x: 0 }, { duration: c.rapido ? 1.4 : 2.2, ease: "linear", delay: 1 });
  return (
    <>
      <defs><clipPath id={`${c.uid}-tubo`}><path d={tubo} /></clipPath></defs>
      <Aparece c={c} delay={0.5}><path d={tubo} style={{ fill: suave(c.color, 10) }} /></Aparece>
      <Aparece c={c} delay={0.6}>
        <g clipPath={`url(#${c.uid}-tubo)`}>
          <motion.g {...b}>
            {celulas.map(([x, y, s]) => (
              <g key={x} transform={`translate(${x} ${y}) scale(${s})`}>
                <ellipse rx="5.2" ry="4.4" style={{ fill: suave(c.color, 32) }} stroke={c.color} strokeWidth={c.sw * 0.85} />
                <path d="M-2.6 0.3 C-1.2 -0.9 1.2 -0.9 2.6 0.3" fill="none" stroke={c.color} strokeWidth={c.sw * 0.6} strokeLinecap="round" opacity={0.6} />
              </g>
            ))}
            {[[-6, 31], [6, 16.5], [18, 31.5], [30, 16.5], [42, 31]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.1" style={{ fill: c.color }} />)}
          </motion.g>
        </g>
      </Aparece>
      <Forma c={c} d={tubo} relleno={false} dur={0.9} />
    </>
  );
}

function Ojo(c: Ctx, retina: boolean) {
  const b = bucle(c, { scaleY: [1, 1, 0.08, 1] }, { scaleY: 1 }, { duration: 5.5, times: [0, 0.9, 0.94, 1], ease: "easeInOut", delay: 1.5 });
  return (
    <motion.g style={origen} {...b}>
      <Forma c={c} d={P.ojo} dur={0.9} />
      <Linea c={c} d="M24 16.5 a7.5 7.5 0 1 1 0 15 a7.5 7.5 0 1 1 0 -15 Z" delay={0.5} dur={0.5} />
      {retina && (
        <Linea c={c} d="M20.5 21.5 L18 19.4 M20.8 26.4 L18.2 28.6 M27.2 21.4 L29.8 19.6 M27.4 26.6 L29.6 28.8" ancho={c.sw * 0.6} opacidad={0.7} delay={0.8} dur={0.4} />
      )}
      <Aparece c={c} delay={0.8}>
        <circle cx="24" cy="24" r="3.3" style={{ fill: c.color }} />
      </Aparece>
    </motion.g>
  );
}

function Pulmones(c: Ctx) {
  const lado = (espejo: boolean) => {
    const b = bucle(c, { scale: [1, 1.05, 1] }, { scale: 1 }, { duration: 4, delay: 1.3 });
    return (
      <g transform={espejo ? ESPEJO : undefined}>
        <motion.g style={{ transformBox: "fill-box", transformOrigin: "100% 40%" }} {...b}>
          <Forma c={c} d={P.pulmon} dur={0.9} />
          <Linea c={c} d="M19 24 L15 27.5 M16.8 25.8 L16 31" ancho={c.sw * 0.7} opacidad={0.6} delay={0.7} dur={0.4} />
        </motion.g>
        <Linea c={c} d="M24 19.5 C24 21.8 21.8 23 19 24" delay={0.5} dur={0.4} />
      </g>
    );
  };
  return (
    <>
      <Linea c={c} d="M24 5 V19.5" dur={0.4} />
      {lado(false)}{lado(true)}
    </>
  );
}

/** Ángulo de la aguja según el tono (izquierda = bien, derecha = alto). */
const AGUJA: Record<string, number> = { optimo: -22, aceptable: -10, atencion: 14, alto: 32, critico: 40 };

function Bascula(c: Ctx, tono: Tono) {
  const ang = AGUJA[tono] ?? 0;
  const pivote = { transformBox: "view-box", transformOrigin: "24px 26px" } as const;
  const asienta = bucle(c, { rotate: [0, 4, -1.5, 0] }, { rotate: 0 }, { duration: 4.2, times: [0, 0.35, 0.7, 1], delay: 1.8 });
  // Marcas de la escala en el arco del visor.
  const marcas = [-60, -30, 0, 30, 60].map((g) => {
    const r = (g * Math.PI) / 180, s = Math.sin(r), k = Math.cos(r);
    const n = (v: number) => Math.round(v * 100) / 100;
    return `M${n(24 + 6.4 * s)} ${n(26 - 6.4 * k)} L${n(24 + 7.9 * s)} ${n(26 - 7.9 * k)}`;
  }).join(" ");
  return (
    <>
      <Forma c={c} d={P.bascula} dur={1} />
      <Forma c={c} d={P.dial} relleno={suave(c.color, 22)} delay={0.4} dur={0.6} ancho={c.sw * 0.85} />
      <Linea c={c} d={marcas} ancho={c.sw * 0.55} opacidad={0.7} delay={0.8} dur={0.3} />
      <Linea c={c} d="M19 34.5 H29" ancho={c.sw * 0.7} opacidad={0.45} delay={0.9} dur={0.4} />
      <Aparece c={c} delay={0.9}>
        <motion.g style={pivote} initial={{ rotate: c.quieto ? ang : -64 }} animate={{ rotate: c.on ? ang : -64 }} transition={tr(c, 0.95, 1.2)}>
          <motion.g style={pivote} {...asienta}>
            <path d="M24 26 V18.6" fill="none" stroke={c.color} strokeWidth={c.sw * 0.85} strokeLinecap="round" />
          </motion.g>
        </motion.g>
        <circle cx="24" cy="26" r="1.5" style={{ fill: c.color }} />
      </Aparece>
    </>
  );
}

function PulsoFC(c: Ctx) {
  const b = bucle(c, { pathOffset: [0, 1.3] }, { pathOffset: 1.3 }, { duration: c.rapido ? 1.1 : 1.8, ease: "linear", delay: 1.1, repeatDelay: 0.2 });
  return (
    <>
      <Linea c={c} d={P.ecg} dur={1} opacidad={c.quieto ? 1 : 0.3} />
      <motion.path d={P.ecg} fill="none" stroke={c.color} strokeWidth={c.sw * 1.15} strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0.3, pathOffset: 1.3 }} {...b} />
      <Aparece c={c} delay={0.9}><circle cx="44" cy="26" r="1.6" style={{ fill: c.color }} /></Aparece>
    </>
  );
}

function Articulaciones(c: Ctx) {
  const carga = bucle(c, { y: [0, 1.2, 0] }, { y: 0 }, { duration: 2.6, delay: 1.3 });
  const desgaste = bucle(c, { opacity: [0.3, 1, 0.3] }, { opacity: 0.8 }, { duration: 2.6, delay: 1.3 });
  return (
    <>
      <Forma c={c} d={P.tibia} dur={0.8} delay={0.1} />
      <motion.g {...carga}>
        <Forma c={c} d={P.femur} dur={0.8} />
        <Linea c={c} d="M8 6 V14 M5.6 11.6 L8 14 L10.4 11.6 M40 6 V14 M37.6 11.6 L40 14 L42.4 11.6" ancho={c.sw * 0.85} opacidad={0.75} delay={0.8} dur={0.5} />
      </motion.g>
      {/* Cartílago adelgazado con zonas de desgaste */}
      <Linea c={c} d="M17.5 28.9 H22 M26 28.9 H30.5" ancho={c.sw * 1.1} delay={0.7} dur={0.4} />
      <motion.g {...desgaste}>
        <Linea c={c} d="M23 28.9 H25" ancho={c.sw * 0.6} delay={0.9} dur={0.2} />
      </motion.g>
    </>
  );
}

function Piel(c: Ctx) {
  // Corte de piel: superficie (epidermis), dermis con un capilar y tejido graso en lóbulos.
  const bloque = `${P.pielSup} L43 39.5 C38.5 39.2 34 39 29 39.5 C21 40.4 13 38.6 5 39.5 Z`;
  const epi = `${P.pielSup} L43 19 C37 16.6 33 16.6 29 19 C25 21.4 21 21.4 17 19 C13 16.6 9 16.6 5 19 Z`;
  const lobulos: [number, number, number, number][] = [[10.5, 34.4, 3.6, 2.8], [18.6, 33.6, 3.9, 3.1], [27, 34.5, 3.5, 2.7], [35.2, 33.8, 3.8, 3]];
  const capilar = "M15 28.8 V24.6 a2.6 2.6 0 0 1 5.2 0 V29.2 M30 28.4 V24.2 a2.6 2.6 0 0 1 5.2 0 V28.6";
  const fluye = bucle(c, { strokeDashoffset: [0, -5] }, { strokeDashoffset: 0 }, { duration: 1.6, ease: "linear", delay: 1.4 });
  return (
    <>
      <Aparece c={c} delay={0.5} dur={0.6}>
        <path d={bloque} style={{ fill: suave(c.color, 9) }} />
        <path d={epi} style={{ fill: suave(c.color, 22) }} />
      </Aparece>
      <Linea c={c} d={P.pielSup} dur={0.9} />
      <Linea c={c} d={P.pielEpi} ancho={c.sw * 0.6} opacidad={0.55} delay={0.25} dur={0.7} />
      <Linea c={c} d={P.pielDer} ancho={c.sw * 0.7} opacidad={0.6} delay={0.4} dur={0.7} />
      <Linea c={c} d={P.pielInf} ancho={c.sw * 0.7} opacidad={0.45} delay={0.5} dur={0.7} />
      <Linea c={c} d={capilar} ancho={c.sw * 0.65} opacidad={0.7} delay={0.8} dur={0.6} />
      <Aparece c={c} delay={1}>
        <motion.path d={capilar} fill="none" stroke={c.color} strokeWidth={c.sw * 1.05} strokeLinecap="round"
          strokeDasharray="0.001 4.999" {...fluye} />
      </Aparece>
      {lobulos.map(([x, y, rx, ry], i) => (
        <Aparece key={x} c={c} delay={0.9 + i * 0.08}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} style={{ fill: suave(c.color, 14) }} stroke={c.color} strokeWidth={c.sw * 0.6} opacity={0.75} />
        </Aparece>
      ))}
    </>
  );
}

function Diente(c: Ctx) {
  const b = bucle(c, { opacity: [0.4, 1, 0.4] }, { opacity: 0.8 }, { duration: 4, delay: 1.4 });
  return (
    <>
      <Forma c={c} d={P.diente} dur={1} />
      <motion.g {...b}>
        <Linea c={c} d="M13.5 16 C13.8 13.6 15.2 12.4 17.2 12.3" ancho={c.sw * 0.75} delay={0.7} dur={0.4} />
      </motion.g>
      <Linea c={c} d="M17 21 C20 22.4 28 22.4 31 21" ancho={c.sw * 0.7} opacidad={0.45} delay={0.8} dur={0.4} />
    </>
  );
}

function Escudo(c: Ctx) {
  return (
    <>
      <Forma c={c} d={P.escudo} dur={1} />
      <Linea c={c} d="M24 16.5 V30.5 M17 23.5 H31" ancho={c.sw * 1.1} delay={0.8} dur={0.6} />
    </>
  );
}

function Mente(c: Ctx) {
  const b = bucle(c, { x: [0, -8] }, { x: 0 }, { duration: c.rapido ? 1.6 : 2.8, ease: "linear", delay: 1.2 });
  return (
    <>
      <Forma c={c} d={`${P.cabeza} Z`} relleno={suave(c.color, 12)} dur={0} />
      <Forma c={c} d={P.cabeza} relleno={false} dur={1.1} />
      <defs><clipPath id={`${c.uid}-mente`}><circle cx="22.5" cy="22" r="9.5" /></clipPath></defs>
      <Aparece c={c} delay={0.8}>
        <g clipPath={`url(#${c.uid}-mente)`}>
          <motion.path d={ONDA} fill="none" stroke={c.color} strokeWidth={c.sw} strokeLinecap="round" {...b} />
        </g>
      </Aparece>
    </>
  );
}

/** Dibuja el contenido (sin <svg>) de un órgano. Lo usa también MapaCuerpo. */
export function dibujoOrgano(tipo: OrganoTipo, c: Ctx, tono: Tono = "neutro"): ReactNode {
  switch (tipo) {
    case "corazon": return Corazon(c);
    case "vasos": return Vasos(c);
    case "arterias": return Arterias(c);
    case "cerebro": return Cerebro(c);
    case "rinones": return Rinones(c);
    case "pancreas_azucar": return Pancreas(c);
    case "higado": return Higado(c);
    case "sangre": return Sangre(c);
    case "ojo": return Ojo(c, false);
    case "retina": return Ojo(c, true);
    case "pulmones":
    case "respiracion": return Pulmones(c);
    case "bascula_cuerpo": return Bascula(c, tono);
    case "pulso_fc": return PulsoFC(c);
    case "articulaciones":
    case "rodilla": return Articulaciones(c);
    case "piel": return Piel(c);
    case "diente": return Diente(c);
    case "escudo_vacuna": return Escudo(c);
    case "mente": return Mente(c);
  }
}

/** Grosor en px según el tamaño: ~1.6–2.2 px reales. */
export const grosorPx = (size: number) => Math.min(2.2, Math.max(1.6, size / 26));

export type OrganoProps = {
  tipo: OrganoTipo;
  tono?: Tono;
  size?: number;
  animar?: boolean;
  /** false: solo la animación de entrada, sin bucles (para listas). */
  bucles?: boolean;
  className?: string;
  /** Texto accesible; por defecto el nombre del órgano. */
  titulo?: string;
};

/** Ícono ilustrado y animado de un órgano, coloreado por el tono del estado. */
export function Organo({ tipo, tono = "neutro", size = 48, animar = true, bucles = true, className, titulo }: OrganoProps) {
  const ref = useRef<SVGSVGElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.4 });
  const visible = useInView(ref, { amount: 0.1 });
  const quieto = useQuieto() || !animar;
  const on = quieto || visto;
  const uid = "org" + useId().replace(/[^a-zA-Z0-9]/g, "");
  const color = colorTono(tono);
  const c: Ctx = {
    on, quieto, loop: bucles && on && visible && !quieto, d0: 0, color, fill: suave(color, 18),
    sw: (grosorPx(size) * 48) / size, rapido: esUrgente(tono), uid,
  };
  const nombre = titulo ?? NOMBRE_ORGANO[tipo];
  return (
    <svg ref={ref} width={size} height={size} viewBox="0 0 48 48" role="img" aria-label={nombre}
      className={cn("shrink-0", className)} overflow="visible">
      {dibujoOrgano(tipo, c, tono)}
    </svg>
  );
}
