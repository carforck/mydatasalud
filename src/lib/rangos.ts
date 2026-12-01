// Rangos de referencia: ÚNICA fuente de verdad numérica para clasificar valores de salud.
// Lógica pura (sin React ni store). La usan health.ts (clasificarPA, clasificarImc, fueraDeRango)
// e interpretacion.ts (textos, evaluación y prioridades). Adultos, hombre.
//
// Convención de bandas: ordenadas de menor a mayor; cada banda cubre [desde, hasta) — `hasta`
// excluido — salvo que `hastaIncluido` sea true. La primera empieza en −∞ y la última llega a +∞.

export type Nivel = "optimo" | "aceptable" | "atencion" | "alto" | "critico";

/** Orden de gravedad (0 = mejor). Coincide con la escala numérica histórica de la app (toneFromLevel). */
export const NIVEL_NUM: Record<Nivel, 0 | 1 | 2 | 3 | 4> = { optimo: 0, aceptable: 1, atencion: 2, alto: 3, critico: 4 };

/** Niveles que se consideran "fuera de rango" / para trabajar. */
export const esProblema = (n: Nivel) => NIVEL_NUM[n] >= 2;

export interface Banda {
  /** Límite superior; ausente en la última banda. */
  hasta?: number;
  hastaIncluido?: boolean;
  nivel: Nivel;
  /** Etiqueta corta (badge). */
  etiqueta: string;
  /** Frase para completar "Tu X está …" (p. ej. "en rango de prediabetes"). */
  frase: string;
}

export type MetricaId =
  | "presion" | "pas" | "pad" | "fc"
  | "imc" | "cintura" | "ica"
  | "glucosa" | "hba1c"
  | "colesterol_total" | "ldl" | "hdl" | "trigliceridos"
  | "creatinina" | "tfg" | "rac" | "microalbuminuria" | "creatinuria"
  | "hemoglobina" | "hematocrito" | "plaquetas" | "leucocitos";

/** Hacia dónde conviene que se mueva el valor (para la tendencia). */
export type Direccion = "bajar" | "subir" | "rango";

export interface DefRango {
  nombre: string;
  unidad: string;
  decimales: number;
  direccion: Direccion;
  /** Días tras los cuales el dato se considera desactualizado. */
  vigenciaDias: number;
  /** Rango de referencia en texto (lo que se considera adecuado). */
  referencia: string;
  /** Límites visibles de la barra (los extremos de las bandas abiertas). */
  escala: [number, number];
  bandas: Banda[];
}

const b = (hasta: number | undefined, nivel: Nivel, etiqueta: string, frase: string, hastaIncluido = false): Banda =>
  ({ hasta, nivel, etiqueta, frase, hastaIncluido });

/** Bandas simples "bajo / normal / alto" a partir del rango de referencia del laboratorio (ambos extremos incluidos). */
const rangoLab = (min: number, max: number, bajo = "Bajo", alto = "Alto"): Banda[] => [
  b(min, "atencion", bajo, "por debajo del rango de referencia"),
  b(max, "optimo", "Normal", "dentro del rango de referencia", true),
  b(undefined, "atencion", alto, "por encima del rango de referencia"),
];

export const RANGOS: Record<MetricaId, DefRango> = {
  // ── Corazón y presión ── AHA/ACC 2017
  presion: {
    nombre: "Presión arterial", unidad: "mmHg", decimales: 0, direccion: "bajar", vigenciaDias: 30,
    referencia: "menor de 120/80 mmHg", escala: [90, 200],
    // Bandas de la sistólica como referencia; la clasificación real combina ambas (ver clasificarPresion).
    bandas: [
      b(120, "optimo", "Normal", "en rango normal"),
      b(130, "atencion", "Elevada", "en rango de presión elevada"),
      b(140, "atencion", "HTA grado 1", "en rango de HTA grado 1"),
      b(180, "alto", "HTA grado 2", "en rango de HTA grado 2"),
      b(undefined, "critico", "Crisis", "en rango de crisis hipertensiva"),
    ],
  },
  pas: {
    nombre: "Presión sistólica (la alta)", unidad: "mmHg", decimales: 0, direccion: "bajar", vigenciaDias: 30,
    referencia: "menor de 120 mmHg", escala: [90, 200],
    bandas: [
      b(120, "optimo", "Normal", "en rango normal"),
      b(130, "atencion", "Elevada", "en rango de presión elevada"),
      b(140, "atencion", "HTA grado 1", "en rango de HTA grado 1"),
      b(180, "alto", "HTA grado 2", "en rango de HTA grado 2"),
      b(undefined, "critico", "Crisis", "en rango de crisis hipertensiva"),
    ],
  },
  pad: {
    nombre: "Presión diastólica (la baja)", unidad: "mmHg", decimales: 0, direccion: "bajar", vigenciaDias: 30,
    referencia: "menor de 80 mmHg", escala: [55, 130],
    bandas: [
      b(80, "optimo", "Normal", "en rango normal"),
      b(90, "atencion", "HTA grado 1", "en rango de HTA grado 1"),
      b(120, "alto", "HTA grado 2", "en rango de HTA grado 2"),
      b(undefined, "critico", "Crisis", "en rango de crisis hipertensiva"),
    ],
  },
  fc: {
    nombre: "Frecuencia cardiaca en reposo", unidad: "lpm", decimales: 0, direccion: "rango", vigenciaDias: 30,
    referencia: "60–100 lpm", escala: [40, 120],
    bandas: [
      b(60, "aceptable", "Baja", "por debajo de 60"),
      b(100, "optimo", "Normal", "en rango normal", true),
      b(undefined, "atencion", "Alta", "por encima de 100 en reposo"),
    ],
  },

  // ── Peso y medidas ── OMS; IDF (Latinoamérica) y OMS/ATP III para cintura
  imc: {
    nombre: "Índice de masa corporal (IMC)", unidad: "kg/m²", decimales: 1, direccion: "bajar", vigenciaDias: 60,
    referencia: "18,5–24,9 kg/m²", escala: [16, 45],
    bandas: [
      b(18.5, "atencion", "Bajo peso", "en rango de bajo peso"),
      b(25, "optimo", "Normal", "en rango normal"),
      b(30, "atencion", "Sobrepeso", "en rango de sobrepeso"),
      b(35, "alto", "Obesidad grado I", "en rango de obesidad grado I"),
      b(40, "alto", "Obesidad grado II", "en rango de obesidad grado II"),
      b(undefined, "alto", "Obesidad grado III", "en rango de obesidad grado III"),
    ],
  },
  cintura: {
    nombre: "Perímetro de cintura", unidad: "cm", decimales: 0, direccion: "bajar", vigenciaDias: 180,
    referencia: "menor de 90 cm (hombre)", escala: [70, 125],
    bandas: [
      b(90, "optimo", "Adecuada", "en rango adecuado"),
      b(102, "atencion", "Riesgo aumentado", "en rango de riesgo aumentado"),
      b(undefined, "alto", "Riesgo alto", "en rango de riesgo alto"),
    ],
  },
  ica: {
    nombre: "Índice cintura-estatura", unidad: "", decimales: 2, direccion: "bajar", vigenciaDias: 180,
    referencia: "menor de 0,5", escala: [0.38, 0.75],
    bandas: [
      b(0.5, "optimo", "Adecuado", "en rango adecuado"),
      b(0.6, "atencion", "Aumentado", "en rango aumentado"),
      b(undefined, "alto", "Alto", "en rango alto"),
    ],
  },

  // ── Azúcar ── ADA
  glucosa: {
    nombre: "Glucosa en ayunas", unidad: "mg/dL", decimales: 0, direccion: "bajar", vigenciaDias: 365,
    referencia: "70–99 mg/dL", escala: [50, 280],
    bandas: [
      b(70, "critico", "Baja", "por debajo de 70 (glucosa baja)"),
      b(100, "optimo", "Normal", "en rango normal"),
      b(126, "atencion", "Rango de prediabetes", "en rango de prediabetes"),
      b(250, "alto", "Rango de diabetes", "en rango de diabetes (requiere confirmación con otra prueba)"),
      b(undefined, "critico", "Muy alta", "muy alta"),
    ],
  },
  hba1c: {
    nombre: "Hemoglobina glicada (HbA1c)", unidad: "%", decimales: 1, direccion: "bajar", vigenciaDias: 365,
    referencia: "menor de 5,7 %", escala: [4.5, 8],
    bandas: [
      b(5.7, "optimo", "Normal", "en rango normal"),
      b(6.5, "atencion", "Rango de prediabetes", "en rango de prediabetes"),
      b(undefined, "alto", "Rango de diabetes", "en rango de diabetes (requiere confirmación)"),
    ],
  },

  // ── Grasas en sangre ── NCEP ATP III
  colesterol_total: {
    nombre: "Colesterol total", unidad: "mg/dL", decimales: 0, direccion: "bajar", vigenciaDias: 180,
    referencia: "menor de 200 mg/dL", escala: [120, 300],
    bandas: [
      b(200, "optimo", "Deseable", "en rango deseable"),
      b(240, "atencion", "Limítrofe", "en rango limítrofe"),
      b(undefined, "alto", "Alto", "en rango alto"),
    ],
  },
  ldl: {
    nombre: "Colesterol LDL (el «malo»)", unidad: "mg/dL", decimales: 0, direccion: "bajar", vigenciaDias: 180,
    referencia: "menor de 100 mg/dL", escala: [50, 210],
    bandas: [
      b(100, "optimo", "Óptimo", "en rango óptimo"),
      // Con HTA, dislipidemia y estatina la meta suele ser < 100: por eso 100–129 ya pide atención.
      b(130, "atencion", "Cerca de óptimo", "cerca de óptimo, pero por encima de una meta de 100"),
      b(160, "atencion", "Limítrofe", "en rango limítrofe"),
      b(190, "alto", "Alto", "en rango alto"),
      b(undefined, "alto", "Muy alto", "en rango muy alto"),
    ],
  },
  hdl: {
    nombre: "Colesterol HDL (el «bueno»)", unidad: "mg/dL", decimales: 0, direccion: "subir", vigenciaDias: 180,
    referencia: "40 mg/dL o más (hombre)", escala: [25, 80],
    bandas: [
      b(40, "atencion", "Bajo", "bajo (menos protección)"),
      b(60, "aceptable", "Aceptable", "en rango aceptable"),
      b(undefined, "optimo", "Protector", "en rango protector"),
    ],
  },
  trigliceridos: {
    nombre: "Triglicéridos", unidad: "mg/dL", decimales: 0, direccion: "bajar", vigenciaDias: 180,
    referencia: "menor de 150 mg/dL", escala: [50, 550],
    bandas: [
      b(150, "optimo", "Normal", "en rango normal"),
      b(200, "atencion", "Limítrofe alto", "en rango limítrofe alto"),
      b(500, "alto", "Alto", "en rango alto"),
      b(undefined, "critico", "Muy alto", "en rango muy alto"),
    ],
  },

  // ── Riñón ── KDIGO; creatinina: referencia del laboratorio
  creatinina: {
    nombre: "Creatinina", unidad: "mg/dL", decimales: 2, direccion: "rango", vigenciaDias: 365,
    referencia: "0,67–1,17 mg/dL", escala: [0.4, 1.5],
    bandas: rangoLab(0.67, 1.17, "Algo baja", "Alta"),
  },
  tfg: {
    nombre: "Filtración glomerular (TFG)", unidad: "mL/min/1,73m²", decimales: 0, direccion: "rango", vigenciaDias: 365,
    referencia: "90 mL/min/1,73 m² o más", escala: [0, 160],
    bandas: [
      b(15, "critico", "G5", "en categoría G5 (falla renal)"),
      b(30, "alto", "G4", "en categoría G4 (muy disminuida)"),
      b(45, "alto", "G3b", "en categoría G3b (moderada a severamente disminuida)"),
      b(60, "atencion", "G3a", "en categoría G3a (leve a moderadamente disminuida)"),
      b(90, "atencion", "G2", "en categoría G2 (levemente disminuida)"),
      b(130, "optimo", "G1 · Normal", "en categoría G1 (normal)", true),
      b(undefined, "aceptable", "G1 · Alta", "en categoría G1, por encima de lo habitual"),
    ],
  },
  rac: {
    nombre: "Albúmina/creatinina en orina (RAC)", unidad: "mg/g", decimales: 1, direccion: "rango", vigenciaDias: 365,
    referencia: "menor de 30 mg/g", escala: [0, 330],
    bandas: [
      b(30, "optimo", "A1 · Normal", "en categoría A1 (normal)"),
      b(300, "atencion", "A2 · Aumentada", "en categoría A2 (moderadamente aumentada)", true),
      b(undefined, "alto", "A3 · Muy aumentada", "en categoría A3 (severamente aumentada)"),
    ],
  },
  microalbuminuria: {
    nombre: "Microalbuminuria", unidad: "mg/L", decimales: 1, direccion: "rango", vigenciaDias: 365,
    referencia: "hasta 20 mg/L", escala: [0, 40],
    bandas: [
      b(20, "optimo", "Normal", "dentro del rango de referencia", true),
      b(undefined, "atencion", "Alta", "por encima del rango de referencia"),
    ],
  },
  creatinuria: {
    nombre: "Creatinuria", unidad: "mg/dL", decimales: 0, direccion: "rango", vigenciaDias: 365,
    referencia: "40–278 mg/dL", escala: [0, 320],
    bandas: rangoLab(40, 278, "Baja", "Alta"),
  },

  // ── Sangre ── referencias habituales de laboratorio, hombre
  hemoglobina: {
    nombre: "Hemoglobina", unidad: "g/dL", decimales: 1, direccion: "rango", vigenciaDias: 365,
    referencia: "13,5–17,5 g/dL", escala: [10, 20], bandas: rangoLab(13.5, 17.5, "Baja", "Alta"),
  },
  hematocrito: {
    nombre: "Hematocrito", unidad: "%", decimales: 0, direccion: "rango", vigenciaDias: 365,
    referencia: "40–52 %", escala: [32, 60], bandas: rangoLab(40, 52, "Bajo", "Alto"),
  },
  plaquetas: {
    nombre: "Plaquetas", unidad: "/µL", decimales: 0, direccion: "rango", vigenciaDias: 365,
    referencia: "150.000–450.000 /µL", escala: [50000, 550000], bandas: rangoLab(150000, 450000, "Bajas", "Altas"),
  },
  leucocitos: {
    nombre: "Leucocitos (defensas)", unidad: "/µL", decimales: 0, direccion: "rango", vigenciaDias: 365,
    referencia: "4.500–11.000 /µL", escala: [2000, 14000], bandas: rangoLab(4500, 11000, "Bajos", "Altos"),
  },
};

export const esMetrica = (k: string): k is MetricaId => k in RANGOS;

/* ─── Sexo y edad ────────────────────────────────────────────────────────── */

export type Sexo = "M" | "F";

/**
 * Cómo depende cada rango de la persona (adultos):
 * - "adultos": el mismo para todos los adultos, sin importar edad ni sexo;
 * - "sexo": distinto para hombres y mujeres (RANGOS trae el de hombre; MUJER, el de mujer);
 * - "edad": el rango no cambia, pero lo esperado sí varía con la edad (se da contexto aparte).
 */
export const DEPENDE: Record<MetricaId, "adultos" | "sexo" | "edad"> = {
  presion: "adultos", pas: "adultos", pad: "adultos", fc: "edad",
  imc: "adultos", cintura: "sexo", ica: "adultos",
  glucosa: "adultos", hba1c: "adultos",
  colesterol_total: "adultos", ldl: "adultos", hdl: "sexo", trigliceridos: "adultos",
  creatinina: "sexo", tfg: "edad", rac: "adultos", microalbuminuria: "adultos", creatinuria: "adultos",
  hemoglobina: "sexo", hematocrito: "sexo", plaquetas: "adultos", leucocitos: "adultos",
};

/** Bandas de mujer para las métricas que dependen del sexo (IDF/OMS, ATP III y referencias habituales). */
const MUJER: Partial<Record<MetricaId, { referencia: string; bandas: Banda[] }>> = {
  cintura: {
    referencia: "menor de 80 cm (mujer)",
    bandas: [
      b(80, "optimo", "Adecuada", "en rango adecuado"),
      b(88, "atencion", "Riesgo aumentado", "en rango de riesgo aumentado"),
      b(undefined, "alto", "Riesgo alto", "en rango de riesgo alto"),
    ],
  },
  hdl: {
    referencia: "50 mg/dL o más (mujer)",
    bandas: [
      b(50, "atencion", "Bajo", "bajo (menos protección)"),
      b(60, "aceptable", "Aceptable", "en rango aceptable"),
      b(undefined, "optimo", "Protector", "en rango protector"),
    ],
  },
  creatinina: { referencia: "0,51–0,95 mg/dL", bandas: rangoLab(0.51, 0.95, "Algo baja", "Alta") },
  hemoglobina: { referencia: "12–15,5 g/dL", bandas: rangoLab(12, 15.5, "Baja", "Alta") },
  hematocrito: { referencia: "36–48 %", bandas: rangoLab(36, 48, "Bajo", "Alto") },
};

export const bandasDe = (m: MetricaId, sexo: Sexo = "M") => (sexo === "F" ? MUJER[m]?.bandas : undefined) ?? RANGOS[m].bandas;
export const referenciaDe = (m: MetricaId, sexo: Sexo = "M") => (sexo === "F" ? MUJER[m]?.referencia : undefined) ?? RANGOS[m].referencia;

/** Banda en la que cae un valor (por defecto, la última). */
export function bandaDe(metrica: MetricaId, valor: number, sexo: Sexo = "M"): Banda {
  const bandas = bandasDe(metrica, sexo);
  for (const x of bandas) {
    if (x.hasta == null) return x;
    if (x.hastaIncluido ? valor <= x.hasta : valor < x.hasta) return x;
  }
  return bandas[bandas.length - 1];
}

/** Presión: se clasifica por el peor de los dos valores (criterio AHA/ACC 2017). */
export function clasificarPresion(sis: number, dia: number): Banda {
  const s = bandaDe("pas", sis);
  const d = bandaDe("pad", dia);
  const bandas = RANGOS.presion.bandas;
  // Índices: 0 normal, 1 elevada, 2 HTA 1, 3 HTA 2, 4 crisis. La diastólica no tiene "elevada".
  const iS = RANGOS.pas.bandas.indexOf(s);
  const iD = [0, 2, 3, 4][RANGOS.pad.bandas.indexOf(d)];
  return bandas[Math.max(iS, iD)];
}

/** Segmentos [desde, hasta] de cada banda dentro de la escala visible (para dibujar la barra). */
export function segmentos(metrica: MetricaId, sexo: Sexo = "M") {
  const { escala } = RANGOS[metrica];
  const bandas = bandasDe(metrica, sexo);
  const [lo, hi] = escala;
  let desde = lo;
  return bandas
    .map((x) => {
      const hasta = x.hasta == null ? hi : Math.min(hi, Math.max(lo, x.hasta));
      const seg = { banda: x, desde, hasta };
      desde = hasta;
      return seg;
    })
    .filter((s) => s.hasta > s.desde);
}

/** Posición 0–1 de un valor en la escala visible de la barra (recortada a los extremos). */
export function posicionEn(metrica: MetricaId, valor: number) {
  const [lo, hi] = RANGOS[metrica].escala;
  return Math.min(1, Math.max(0, (valor - lo) / (hi - lo)));
}
