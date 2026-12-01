// Tipos y colores compartidos por las ilustraciones del cuerpo. Lógica pura (sin React).

export const ORGANOS = [
  "corazon", "vasos", "arterias", "cerebro", "rinones", "pancreas_azucar", "higado", "sangre",
  "ojo", "retina", "pulmones", "respiracion", "bascula_cuerpo", "pulso_fc", "articulaciones",
  "rodilla", "piel", "diente", "escudo_vacuna", "mente",
] as const;
export type OrganoTipo = (typeof ORGANOS)[number];

export type Tono = "optimo" | "aceptable" | "atencion" | "alto" | "critico" | "neutro";

/** Nombre en español, para aria-label y etiquetas. */
export const NOMBRE_ORGANO: Record<OrganoTipo, string> = {
  corazon: "Corazón",
  vasos: "Vasos sanguíneos",
  arterias: "Arterias",
  cerebro: "Cerebro",
  rinones: "Riñones",
  pancreas_azucar: "Páncreas",
  higado: "Hígado",
  sangre: "Sangre",
  ojo: "Ojos",
  retina: "Retina",
  pulmones: "Pulmones",
  respiracion: "Respiración",
  bascula_cuerpo: "Peso y cintura",
  pulso_fc: "Pulso",
  articulaciones: "Articulaciones",
  rodilla: "Rodillas",
  piel: "Piel",
  diente: "Dientes",
  escudo_vacuna: "Prevención",
  mente: "Salud mental",
};

/** Color pleno del tono (token CSS). */
export function colorTono(tono: Tono = "neutro"): string {
  switch (tono) {
    case "optimo":
    case "aceptable":
      return "var(--accent)";
    case "atencion":
      return "var(--warn)";
    case "alto":
    case "critico":
      return "var(--danger)";
    default:
      return "var(--muted)";
  }
}

/** Relleno suave: el color del tono mezclado al `pct` % con transparente. */
export const suave = (color: string, pct = 18) => `color-mix(in srgb, ${color} ${pct}%, transparent)`;

/** Tonos que aceleran los bucles (latido, flujo). */
export const esUrgente = (tono?: Tono) => tono === "alto" || tono === "critico";
