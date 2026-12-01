import type { AnalitoKey, Medicion, Perfil } from "./types";
import { NIVEL_NUM, bandaDe, clasificarPresion, esMetrica, esProblema } from "./rangos";

export function imc(pesoKg: number, estaturaM: number) {
  return pesoKg / (estaturaM * estaturaM);
}

/** Clasificación OMS del IMC (bandas en rangos.ts). `nivel`: 0 normal … 3 obesidad (escala de toneFromLevel). */
export function clasificarImc(v: number): { etiqueta: string; nivel: 0 | 1 | 2 | 3 | 4 } {
  const x = bandaDe("imc", v);
  return { etiqueta: x.etiqueta, nivel: NIVEL_NUM[x.nivel] };
}

export function edad(nacimiento: string, hoy = new Date()) {
  const n = new Date(nacimiento + "T00:00:00");
  let e = hoy.getFullYear() - n.getFullYear();
  const m = hoy.getMonth() - n.getMonth();
  if (m < 0 || (m === 0 && hoy.getDate() < n.getDate())) e--;
  return e;
}

/** Mediciones con peso, ordenadas por fecha ascendente. */
export function seriePeso(m: Medicion[]) {
  return m.filter((x) => x.pesoKg != null).sort((a, b) => a.fecha.localeCompare(b.fecha));
}

export function ultimo<T extends keyof Medicion>(m: Medicion[], campo: T) {
  // Ante varias del mismo día gana la registrada más tarde (orden estable sobre la lista invertida).
  const s = [...m].reverse().filter((x) => x[campo] != null).sort((a, b) => b.fecha.localeCompare(a.fecha));
  return s[0];
}

/** Presión del último día con tomas: promedio de todas las tomas de ese día (criterio clínico habitual). */
export function ultimaPA(m: Medicion[]) {
  const con = m.filter((x) => x.paSis != null && x.paDia != null);
  if (!con.length) return null;
  const fecha = con.reduce((f, x) => (x.fecha > f ? x.fecha : f), con[0].fecha);
  const dia = con.filter((x) => x.fecha === fecha);
  const prom = (k: "paSis" | "paDia") => Math.round(dia.reduce((s, x) => s + x[k]!, 0) / dia.length);
  const sis = prom("paSis");
  const diaS = prom("paDia");
  return { fecha, sis, dia: diaS, tomas: dia.length, ...clasificarPA(sis, diaS) };
}

export function cinturaAltura(cinturaCm: number, estaturaM: number) {
  return cinturaCm / (estaturaM * 100);
}

/** Clasificación AHA/ACC 2017 (bandas en rangos.ts): el peor de sistólica y diastólica. */
export function clasificarPA(sis: number, dia: number): { etiqueta: string; nivel: 0 | 1 | 2 | 3 | 4 } {
  const x = clasificarPresion(sis, dia);
  return { etiqueta: x.etiqueta, nivel: NIVEL_NUM[x.nivel] };
}

export const ANALITOS: Record<AnalitoKey, { nombre: string; unidad: string; min?: number; max?: number; meta?: string }> = {
  glucosa: { nombre: "Glucosa en ayunas", unidad: "mg/dL", min: 70, max: 100 },
  hba1c: { nombre: "Hemoglobina glicada", unidad: "%", max: 5.7 },
  colesterol_total: { nombre: "Colesterol total", unidad: "mg/dL", max: 200 },
  hdl: { nombre: "HDL", unidad: "mg/dL", min: 40 },
  ldl: { nombre: "LDL", unidad: "mg/dL", max: 100, meta: "< 100" },
  trigliceridos: { nombre: "Triglicéridos", unidad: "mg/dL", max: 150 },
  creatinina: { nombre: "Creatinina", unidad: "mg/dL", min: 0.67, max: 1.17 },
  microalbuminuria: { nombre: "Microalbuminuria", unidad: "mg/L", max: 20 },
  creatinuria: { nombre: "Creatinuria", unidad: "mg/dL", min: 40, max: 278 },
  rac: { nombre: "Relación albúmina/creatinina", unidad: "mg/g", max: 30 },
  hemoglobina: { nombre: "Hemoglobina", unidad: "g/dL", min: 13.5, max: 17.5 },
  hematocrito: { nombre: "Hematocrito", unidad: "%", min: 40, max: 52 },
  plaquetas: { nombre: "Plaquetas", unidad: "/µL", min: 150000, max: 450000 },
  leucocitos: { nombre: "Leucocitos", unidad: "/µL", min: 4500, max: 11000 },
  tfg: { nombre: "Filtración glomerular", unidad: "mL/min/1,73m²", min: 90 },
};

/** Fuera de rango = banda de atención o peor según rangos.ts (misma fuente que la guía "¿Qué significa?"). */
export function fueraDeRango(analito: string, valor: number, sexo: "M" | "F" = "M") {
  if (esMetrica(analito)) return esProblema(bandaDe(analito, valor, sexo).nivel);
  const a = ANALITOS[analito as AnalitoKey];
  if (!a) return false;
  return (a.min != null && valor < a.min) || (a.max != null && valor > a.max);
}

export function perfilImcActual(perfil: Perfil, m: Medicion[]) {
  const u = ultimo(m, "pesoKg");
  if (!u?.pesoKg) return null;
  const v = imc(u.pesoKg, perfil.estaturaM);
  return { valor: v, ...clasificarImc(v), fecha: u.fecha, pesoKg: u.pesoKg };
}
