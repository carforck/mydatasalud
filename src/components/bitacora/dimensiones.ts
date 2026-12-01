import { format, parseISO } from "date-fns";
import type { DimensionBienestar, EntradaBitacora } from "@/lib/types";

export interface DimMeta {
  key: DimensionBienestar;
  label: string;
  /** Pregunta corta que encabeza la tarjeta del check-in. */
  pregunta: string;
  /** true: 5 = peor (náuseas, malestar). */
  inversa: boolean;
  niveles: [string, string, string, string, string];
}

const intensidad: DimMeta["niveles"] = ["Nada", "Leve", "Moderado", "Fuerte", "Muy fuerte"];

export const DIMENSIONES: DimMeta[] = [
  { key: "energia", label: "Energía", pregunta: "¿Cuánta energía tienes?", inversa: false, niveles: ["Muy baja", "Baja", "Regular", "Buena", "Muy buena"] },
  { key: "animo", label: "Ánimo", pregunta: "¿Cómo está tu ánimo?", inversa: false, niveles: ["Muy bajo", "Bajo", "Regular", "Bueno", "Muy bueno"] },
  { key: "apetito", label: "Apetito", pregunta: "¿Cuánto apetito?", inversa: false, niveles: ["Muy poco", "Poco", "Normal", "Bastante", "Mucho"] },
  { key: "sueno", label: "Sueño", pregunta: "¿Cómo dormiste?", inversa: false, niveles: ["Muy mal", "Mal", "Regular", "Bien", "Muy bien"] },
  { key: "nauseas", label: "Náuseas", pregunta: "¿Náuseas?", inversa: true, niveles: intensidad },
  { key: "malestar", label: "Malestar", pregunta: "¿Malestar general?", inversa: true, niveles: intensidad },
];

export const DIM_INICIAL: Record<DimensionBienestar, number> = {
  energia: 3, animo: 3, apetito: 3, sueno: 3, nauseas: 1, malestar: 1,
};

/* ─── Estado general (paso 1 del check-in) ─────────────────────────────── */

export type Estado = 1 | 2 | 3 | 4 | 5;
export const ESTADOS: { v: Estado; label: string }[] = [
  { v: 1, label: "Muy mal" },
  { v: 2, label: "Mal" },
  { v: 3, label: "Regular" },
  { v: 4, label: "Bien" },
  { v: 5, label: "Muy bien" },
];
export const etiquetaEstado = (v: number) => ESTADOS[clamp15(v) - 1].label;

/** Clase de color de texto para un estado general 1..5. */
export function tonoEstado(v: number): string {
  if (v <= 1.5) return "text-danger";
  if (v <= 2.5) return "text-warn";
  if (v <= 3.5) return "text-muted";
  return "text-accent";
}

/**
 * Convierte el estado general en valores para las dimensiones que el usuario NO tocó.
 * - Energía, ánimo y sueño siguen al estado.
 * - Apetito queda en "Normal" (3): con el GLP-1 bajar de apetito es esperable, no "malo".
 * - Malestar es el espejo del estado (6 − estado).
 * - Náuseas: "Nada" salvo que haya marcado el síntoma; entonces "Moderado".
 * Así `estadoDeEntrada` recupera exactamente el estado elegido.
 */
export function dimsDesdeEstado(e: Estado, sintomas: string[]): Record<DimensionBienestar, number> {
  const conNauseas = sintomas.some((s) => canonico(s) === "Náuseas" || canonico(s) === "Vómito");
  return { energia: e, animo: e, sueno: e, apetito: 3, malestar: 6 - e, nauseas: conNauseas ? 3 : 1 };
}

/** Estado general de una entrada (promedio de energía, ánimo y malestar invertido). */
export function estadoDeEntrada(e: Pick<EntradaBitacora, "dimensiones">): number {
  const d = e.dimensiones;
  return ((d.energia ?? 3) + (d.animo ?? 3) + (6 - (d.malestar ?? 3))) / 3;
}

/* ─── Síntomas ─────────────────────────────────────────────────────────── */

/** Efectos frecuentes del GLP-1 y de la hipertensión / su tratamiento, más los propios del usuario. */
export const SINTOMAS_BASE = [
  "Náuseas", "Estreñimiento", "Reflujo", "Mareo", "Fatiga", "Dolor de cabeza",
  "Diarrea", "Dolor abdominal", "Vómito", "Palpitaciones", "Visión borrosa", "Hinchazón de pies",
  "Picazón en piel", "Brote de psoriasis",
];

/** Señales que, con presión alta, ameritan medir ya o consultar. */
export const SINTOMAS_ALERTA = ["Dolor de pecho", "Falta de aire", "Dolor de cabeza intenso"];

/** Nombres antiguos o sinónimos → nombre canónico (para contar frecuencias). */
const ALIAS: Record<string, string> = {
  cefalea: "Dolor de cabeza",
  cansancio: "Fatiga",
  vomito: "Vómito",
  nausea: "Náuseas",
  nauseas: "Náuseas",
};
const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
export function canonico(s: string): string {
  const k = sinTildes(s);
  if (ALIAS[k]) return ALIAS[k];
  const conocido = [...SINTOMAS_BASE, ...SINTOMAS_ALERTA].find((c) => sinTildes(c) === k);
  return conocido ?? s.trim();
}

/** Síntomas ordenados: primero los más usados por el usuario (últimos 90 registros), luego los típicos. */
export function sintomasOrdenados(historial: EntradaBitacora[]): { lista: string[]; frecuentes: Set<string> } {
  const cuenta = new Map<string, number>();
  const recientes = [...historial].sort((a, b) => b.fechaHora.localeCompare(a.fechaHora)).slice(0, 90);
  for (const e of recientes) for (const s of e.sintomas) {
    const c = canonico(s);
    if (SINTOMAS_ALERTA.includes(c)) continue;
    cuenta.set(c, (cuenta.get(c) ?? 0) + 1);
  }
  const usados = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).map(([s]) => s);
  const lista = [...usados, ...SINTOMAS_BASE.filter((s) => !cuenta.has(s))];
  return { lista, frecuentes: new Set(usados.slice(0, 4)) };
}

export type NivelAlerta = "urgente" | "medir" | null;
/** Dolor de pecho o falta de aire, o dolor de cabeza intenso con visión borrosa → urgente. */
export function nivelAlerta(sintomas: string[]): NivelAlerta {
  const c = new Set(sintomas.map(canonico));
  if (c.has("Dolor de pecho") || c.has("Falta de aire")) return "urgente";
  if (c.has("Dolor de cabeza intenso") && c.has("Visión borrosa")) return "urgente";
  if (c.has("Dolor de cabeza intenso") || (c.has("Visión borrosa") && c.has("Dolor de cabeza"))) return "medir";
  return null;
}

/* ─── Utilidades ───────────────────────────────────────────────────────── */

/** Clase de color (texto/fondo) según el valor; en dimensiones inversas, más alto = más intenso. */
export function tonoValor(v: number, inversa: boolean): { fill: string; text: string } {
  if (!inversa) return { fill: "bg-accent", text: "text-accent" };
  if (v <= 2) return { fill: "bg-accent", text: "text-accent" };
  if (v <= 3) return { fill: "bg-warn", text: "text-warn" };
  return { fill: "bg-danger", text: "text-danger" };
}

/** Valor normalizado donde "más alto = mejor" (invierte náuseas y malestar). */
export const normalizar = (v: number, inversa: boolean) => (inversa ? 6 - v : v);

/** Fecha local YYYY-MM-DD de una entrada. */
export const diaLocal = (e: Pick<EntradaBitacora, "fechaHora">) => format(parseISO(e.fechaHora), "yyyy-MM-dd");

export const clamp15 = (n: number) => Math.min(5, Math.max(1, Math.round(n)));

/** Vibración breve; iOS Safari no la soporta y falla en silencio. */
export function vibrar(ms = 8) {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* sin soporte */
  }
}
