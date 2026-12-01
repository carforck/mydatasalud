// Utilidades de las pantallas Inicio y Mediciones (sin dependencias de React).
import { addDays, parseISO } from "date-fns";
import type { Fuente, Medicion } from "@/lib/types";

export const DIA_MS = 86_400_000;
export const ts = (iso: string) => parseISO(iso).getTime();

export const FUENTES: Record<Fuente, { label: string; tone: "neutral" | "accent" | "info" }> = {
  historia_clinica: { label: "Historia clínica", tone: "neutral" },
  manual: { label: "Manual", tone: "accent" },
  ia: { label: "IA", tone: "info" },
  dispositivo: { label: "Dispositivo", tone: "neutral" },
};

/** Recta de mínimos cuadrados sobre (x, y). */
export function regresion(puntos: { x: number; y: number }[]) {
  const n = puntos.length;
  if (n < 2) return null;
  const mx = puntos.reduce((a, p) => a + p.x, 0) / n;
  const my = puntos.reduce((a, p) => a + p.y, 0) / n;
  let num = 0;
  let den = 0;
  for (const p of puntos) {
    num += (p.x - mx) * (p.y - my);
    den += (p.x - mx) ** 2;
  }
  if (den === 0) return null;
  const pendiente = num / den;
  return { pendiente, intercepto: my - pendiente * mx };
}

export type Proyeccion =
  | { estado: "sin-datos" }
  | { estado: "sin-meta" }
  | { estado: "alcanzada" }
  | { estado: "no-se-acerca"; kgPorMes: number }
  | { estado: "estimada"; fecha: Date; kgPorMes: number; dias: number };

/** Proyección lineal del peso hacia la meta con los últimos `n` registros. */
export function proyectarMeta(serie: Medicion[], meta: number | undefined, n = 6): Proyeccion {
  if (meta == null) return { estado: "sin-meta" };
  const ult = serie.slice(-n).filter((m) => m.pesoKg != null);
  if (ult.length < 2) return { estado: "sin-datos" };
  const ultimo = ult[ult.length - 1];
  const actual = ultimo.pesoKg!;
  const r = regresion(ult.map((m) => ({ x: ts(m.fecha) / DIA_MS, y: m.pesoKg! })));
  if (!r) return { estado: "sin-datos" };
  const kgPorMes = r.pendiente * 30.44;
  // La meta de peso se asume como meta de reducción: alcanzada si el peso actual ya está en o bajo ella.
  if (actual <= meta + 0.05) return { estado: "alcanzada" };
  if (r.pendiente >= 0) return { estado: "no-se-acerca", kgPorMes };
  const dias = (meta - actual) / r.pendiente;
  return { estado: "estimada", fecha: addDays(parseISO(ultimo.fecha), Math.round(dias)), kgPorMes, dias };
}

export interface FormMedicion {
  fecha: string;
  pesoKg: string;
  cinturaCm: string;
  paSis: string;
  paDia: string;
  fc: string;
  grasaPct: string;
  nota: string;
}

export const formVacio = (fecha: string): FormMedicion => ({
  fecha, pesoKg: "", cinturaCm: "", paSis: "", paDia: "", fc: "", grasaPct: "", nota: "",
});

export const formDesde = (m: Medicion): FormMedicion => ({
  fecha: m.fecha,
  pesoKg: m.pesoKg?.toString().replace(".", ",") ?? "",
  cinturaCm: m.cinturaCm?.toString().replace(".", ",") ?? "",
  paSis: m.paSis?.toString() ?? "",
  paDia: m.paDia?.toString() ?? "",
  fc: m.fc?.toString() ?? "",
  grasaPct: m.grasaPct?.toString().replace(".", ",") ?? "",
  nota: m.nota ?? "",
});

const num = (s: string) => {
  const t = s.trim().replace(",", ".");
  if (!t) return undefined;
  const v = Number(t);
  return Number.isFinite(v) ? v : NaN;
};

const RANGOS = {
  pesoKg: [30, 300, "Peso entre 30 y 300 kg"],
  cinturaCm: [40, 200, "Cintura entre 40 y 200 cm"],
  paSis: [70, 260, "Sistólica entre 70 y 260 mmHg"],
  paDia: [40, 160, "Diastólica entre 40 y 160 mmHg"],
  fc: [30, 220, "Frecuencia cardiaca entre 30 y 220 lpm"],
  grasaPct: [3, 70, "Grasa corporal entre 3 % y 70 %"],
} as const;

type CampoNum = keyof typeof RANGOS;
export type Errores = Partial<Record<keyof FormMedicion | "general", string>>;

/** Valida el formulario. Devuelve errores o los valores listos para guardar. */
export function validar(f: FormMedicion, hoy: string): { errores: Errores; valores?: Omit<Medicion, "id" | "fuente"> } {
  const errores: Errores = {};
  const v: Partial<Record<CampoNum, number>> = {};
  if (!/^\d{4}-\d{2}-\d{2}$/.test(f.fecha)) errores.fecha = "Fecha inválida";
  else if (f.fecha > hoy) errores.fecha = "La fecha no puede ser futura";

  (Object.keys(RANGOS) as CampoNum[]).forEach((k) => {
    const x = num(f[k]);
    if (x === undefined) return;
    const [min, max, msg] = RANGOS[k];
    if (Number.isNaN(x) || x < min || x > max) errores[k] = msg;
    else v[k] = x;
  });

  if ((f.paSis.trim() === "") !== (f.paDia.trim() === "")) errores.paDia = errores.paDia ?? "Registra sistólica y diastólica juntas";
  if (v.paSis != null && v.paDia != null && v.paDia >= v.paSis) errores.paDia = "La diastólica debe ser menor que la sistólica";

  const alguno = (Object.keys(RANGOS) as CampoNum[]).some((k) => f[k].trim() !== "");
  if (!alguno) errores.general = "Registra al menos un valor";

  if (Object.keys(errores).length) return { errores };
  const nota = f.nota.trim();
  return {
    errores,
    valores: {
      fecha: f.fecha,
      pesoKg: v.pesoKg, cinturaCm: v.cinturaCm, paSis: v.paSis, paDia: v.paDia, fc: v.fc, grasaPct: v.grasaPct,
      nota: nota || undefined,
    },
  };
}
