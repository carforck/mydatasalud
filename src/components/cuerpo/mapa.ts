// Lógica pura: de qué parte del cuerpo trata cada métrica y qué órganos se afectan
// "si no se controla". Sin React, para poder usarla en servidor o cliente.
import type { OrganoTipo, Tono } from "./tipos";

export type MetricaCuerpo =
  | "presion" | "fc" | "imc" | "peso" | "cintura" | "cintura_altura"
  | "glucosa" | "hba1c"
  | "colesterol_total" | "ldl" | "hdl" | "trigliceridos"
  | "creatinina" | "tfg" | "rac" | "microalbuminuria" | "creatinuria"
  | "hemoglobina" | "hematocrito" | "plaquetas" | "leucocitos"
  | "sindrome_metabolico";

export type Afectado = { organo: OrganoTipo; /** Explicación breve en lenguaje sencillo. */ nota: string };
type Ficha = { principal: OrganoTipo; afectados: Afectado[] };

const a = (organo: OrganoTipo, nota: string): Afectado => ({ organo, nota });

const PESO: Afectado[] = [
  a("corazon", "El corazón trabaja con más carga."),
  a("pancreas_azucar", "Aumenta la resistencia a la insulina."),
  a("higado", "Favorece la grasa en el hígado."),
  a("articulaciones", "Más desgaste en rodillas y caderas."),
  a("pulmones", "Se asocia a apnea del sueño."),
];
const RINON: Afectado[] = [
  a("rinones", "Indica cómo filtran los riñones."),
  a("corazon", "El daño renal suma riesgo cardiovascular."),
  a("vasos", "Se relaciona con la presión y los vasos."),
];

const FICHAS: Record<MetricaCuerpo, Ficha> = {
  presion: {
    principal: "corazon",
    afectados: [
      a("corazon", "El corazón bombea contra más resistencia."),
      a("cerebro", "Aumenta el riesgo de derrame cerebral."),
      a("rinones", "Daña los filtros finos del riñón."),
      a("retina", "Afecta los vasos de la retina."),
      a("vasos", "Endurece y daña las arterias."),
    ],
  },
  fc: {
    principal: "pulso_fc",
    afectados: [a("corazon", "Refleja el ritmo y el esfuerzo del corazón.")],
  },
  imc: { principal: "bascula_cuerpo", afectados: PESO },
  peso: { principal: "bascula_cuerpo", afectados: PESO },
  cintura: { principal: "bascula_cuerpo", afectados: PESO },
  cintura_altura: { principal: "bascula_cuerpo", afectados: PESO },
  glucosa: {
    principal: "pancreas_azucar",
    afectados: [
      a("retina", "El azúcar alto daña los vasos de la retina."),
      a("rinones", "Sobrecarga los filtros del riñón."),
      a("vasos", "Daña arterias grandes y pequeñas."),
      a("corazon", "Aumenta el riesgo de infarto."),
    ],
  },
  hba1c: {
    principal: "pancreas_azucar",
    afectados: [
      a("retina", "El azúcar alto sostenido daña la retina."),
      a("rinones", "Sobrecarga los filtros del riñón."),
      a("vasos", "Daña arterias grandes y pequeñas."),
      a("corazon", "Aumenta el riesgo de infarto."),
    ],
  },
  colesterol_total: {
    principal: "arterias",
    afectados: [a("corazon", "Las placas pueden tapar las coronarias."), a("cerebro", "Las placas pueden causar un derrame.")],
  },
  ldl: {
    principal: "arterias",
    afectados: [a("corazon", "Forma placas que estrechan las coronarias."), a("cerebro", "Las placas en el cuello aumentan el riesgo de derrame.")],
  },
  hdl: {
    principal: "vasos",
    afectados: [a("corazon", "El HDL bajo protege menos al corazón."), a("cerebro", "Menos protección de las arterias del cerebro.")],
  },
  trigliceridos: {
    principal: "vasos",
    afectados: [
      a("corazon", "Suman riesgo cardiovascular."),
      a("pancreas_azucar", "Muy altos pueden inflamar el páncreas."),
      a("higado", "Se asocian a hígado graso."),
    ],
  },
  creatinina: { principal: "rinones", afectados: RINON },
  tfg: { principal: "rinones", afectados: RINON },
  rac: { principal: "rinones", afectados: RINON },
  microalbuminuria: { principal: "rinones", afectados: RINON },
  creatinuria: { principal: "rinones", afectados: RINON },
  hemoglobina: {
    principal: "sangre",
    afectados: [a("sangre", "Transporta el oxígeno."), a("corazon", "Con anemia el corazón trabaja más."), a("cerebro", "Menos oxígeno causa cansancio.")],
  },
  hematocrito: {
    principal: "sangre",
    afectados: [a("sangre", "Proporción de glóbulos rojos."), a("corazon", "Con anemia el corazón trabaja más.")],
  },
  plaquetas: { principal: "sangre", afectados: [a("sangre", "Ayudan a coagular y a cerrar heridas.")] },
  leucocitos: { principal: "sangre", afectados: [a("sangre", "Defensas contra infecciones.")] },
  sindrome_metabolico: {
    principal: "bascula_cuerpo",
    afectados: [
      a("corazon", "Suma varios riesgos para el corazón."),
      a("pancreas_azucar", "Antesala de la diabetes."),
      a("higado", "Favorece el hígado graso."),
      a("vasos", "Daña las arterias."),
      a("cerebro", "Aumenta el riesgo de derrame."),
    ],
  },
};

export const METRICAS_CUERPO = Object.keys(FICHAS) as MetricaCuerpo[];

/** Claves de `@/lib/rangos` que aquí tienen otro nombre. */
const ALIAS: Record<string, MetricaCuerpo> = { pas: "presion", pad: "presion", ica: "cintura_altura" };

const ficha = (m: string): Ficha | null => {
  const k = ALIAS[m] ?? m;
  return k in FICHAS ? FICHAS[k as MetricaCuerpo] : null;
};

/** Órgano principal de la métrica (para el ícono). null si la clave no se conoce. */
export function organoDe(metrica: string): OrganoTipo | null {
  return ficha(metrica)?.principal ?? null;
}

/** Órganos que se afectan "si no se controla". */
export function afectados(metrica: string): OrganoTipo[] {
  return ficha(metrica)?.afectados.map((x) => x.organo) ?? [];
}

/** Igual que `afectados`, con una nota breve en lenguaje sencillo. */
export function afectadosDetalle(metrica: string): Afectado[] {
  return ficha(metrica)?.afectados ?? [];
}

/**
 * Lista lista para <MapaCuerpo resaltar=…>: el órgano principal con el tono de la métrica
 * y los afectados con el mismo tono (o `tonoAfectados`). Sin duplicados.
 */
export function resaltadoPara(metrica: string, tono: Tono, tonoAfectados: Tono = tono): { organo: OrganoTipo; tono: Tono }[] {
  const p = organoDe(metrica);
  if (!p) return [];
  const out = [{ organo: p, tono }];
  for (const o of afectados(metrica)) if (!out.some((x) => x.organo === o)) out.push({ organo: o, tono: tonoAfectados });
  return out;
}

/* ─── Categorías (encabezados de sección) ─── */

export type CategoriaCuerpo = "Corazón y presión" | "Peso y medidas" | "Azúcar" | "Grasas en sangre" | "Riñón" | "Sangre";

export const ORGANO_CATEGORIA: Record<CategoriaCuerpo, OrganoTipo> = {
  "Corazón y presión": "corazon",
  "Peso y medidas": "bascula_cuerpo",
  "Azúcar": "pancreas_azucar",
  "Grasas en sangre": "arterias",
  "Riñón": "rinones",
  "Sangre": "sangre",
};

const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();
const CATEGORIA_NORMAL = new Map(Object.entries(ORGANO_CATEGORIA).map(([k, v]) => [sinTildes(k), v]));

/** Órgano de una categoría; tolera mayúsculas y tildes ("riñon", "AZUCAR"). */
export function organoDeCategoria(categoria: string): OrganoTipo | null {
  return CATEGORIA_NORMAL.get(sinTildes(categoria)) ?? null;
}
