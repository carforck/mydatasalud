// Utilidades de presentación para resultados de laboratorio.
import { ANALITOS, fueraDeRango } from "@/lib/health";
import { RANGOS, esMetrica } from "@/lib/rangos";
import type { AnalitoKey, Laboratorio, Lugar } from "@/lib/types";

export const GRUPOS = [
  { id: "lipidos", nombre: "Lípidos", analitos: ["colesterol_total", "hdl", "ldl", "trigliceridos"] },
  { id: "glucosa", nombre: "Glucosa", analitos: ["glucosa", "hba1c"] },
  { id: "rinon", nombre: "Riñón", analitos: ["creatinina", "tfg", "microalbuminuria", "creatinuria", "rac"] },
  { id: "sangre", nombre: "Sangre", analitos: ["hemoglobina", "hematocrito", "plaquetas", "leucocitos"] },
] as const satisfies readonly { id: string; nombre: string; analitos: readonly AnalitoKey[] }[];

export type GrupoId = (typeof GRUPOS)[number]["id"] | "otros";

export interface Punto {
  labId: string;
  fecha: string;
  valor: number;
  texto: string;
  unidad?: string;
  referencia?: string;
  interpretacion?: string;
  lugarId?: string;
  fuera: boolean;
  dudosa: boolean;
  /** Valor o fecha pendiente de confirmar (ResultadoLab.porVerificar). */
  porVerificar: boolean;
}

export const nombreAnalito = (k: string) => ANALITOS[k as AnalitoKey]?.nombre ?? k.replace(/_/g, " ");
export const unidadAnalito = (k: string) => ANALITOS[k as AnalitoKey]?.unidad ?? "";
export const esDudosa = (interp?: string) => !!interp && /verificar/i.test(interp);

export function numero(v: number | string): number | null {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const n = parseFloat(v.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export function fValor(n: number) {
  if (Math.abs(n) >= 1000) return n.toLocaleString("es-CO", { maximumFractionDigits: 0 });
  return n.toLocaleString("es-CO", { maximumFractionDigits: 2 });
}

/** Serie ascendente por fecha de un analito. */
export function serie(labs: Laboratorio[], analito: string): Punto[] {
  const out: Punto[] = [];
  for (const l of labs) {
    for (const r of l.resultados) {
      if (r.analito !== analito) continue;
      const n = numero(r.valor);
      if (n == null) continue;
      out.push({
        labId: l.id, fecha: l.fecha, valor: n, texto: fValor(n), unidad: r.unidad, referencia: r.referencia,
        interpretacion: r.interpretacion, lugarId: l.lugarId, fuera: fueraDeRango(analito, n), dudosa: esDudosa(r.interpretacion),
        porVerificar: !!r.porVerificar,
      });
    }
  }
  return out.sort((a, b) => a.fecha.localeCompare(b.fecha));
}

/** Analitos presentes en los datos, en orden de grupos; los desconocidos al final. */
export function analitosPresentes(labs: Laboratorio[]) {
  const set = new Set<string>();
  labs.forEach((l) => l.resultados.forEach((r) => numero(r.valor) != null && set.add(r.analito)));
  const conocidos: string[] = GRUPOS.flatMap((g) => g.analitos as readonly string[]).filter((a) => set.has(a));
  const otros = [...set].filter((a) => !conocidos.includes(a)).sort();
  return { conocidos, otros, todos: [...conocidos, ...otros] };
}

export function grupoDe(analito: string): GrupoId {
  return GRUPOS.find((g) => (g.analitos as readonly string[]).includes(analito))?.id ?? "otros";
}

export const nombreLugar = (lugares: Lugar[], id?: string) => (id ? lugares.find((l) => l.id === id)?.nombre : undefined);

export function rangoTexto(analito: string) {
  // Misma fuente que la guía "¿Qué significa?" (rangos.ts).
  if (esMetrica(analito)) return RANGOS[analito].referencia;
  const a = ANALITOS[analito as AnalitoKey];
  if (!a) return undefined;
  if (a.min != null && a.max != null) return `${fValor(a.min)} – ${fValor(a.max)} ${a.unidad}`;
  if (a.max != null) return `< ${fValor(a.max)} ${a.unidad}`;
  if (a.min != null) return `> ${fValor(a.min)} ${a.unidad}`;
  return undefined;
}
