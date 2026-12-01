// Procesamiento de documentos: lectura de archivos, normalización de lo extraído por IA.
import { ANALITOS } from "@/lib/health";
import type { AnalitoKey } from "@/lib/types";

export const LIMITE_BYTES = 4 * 1024 * 1024;

/** Archivos de esta sesión (para reintentar sin recargar). No se persisten. */
export const archivosEnMemoria = new Map<string, File>();

export const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase().trim();

export function leerDataUrl(f: File): Promise<string> {
  return new Promise((res, rej) => {
    const r = new FileReader();
    r.onload = () => res(String(r.result));
    r.onerror = () => rej(r.error);
    r.readAsDataURL(f);
  });
}

export async function dataUrlAArchivo(dataUrl: string, nombre: string, mime: string) {
  const b = await (await fetch(dataUrl)).blob();
  return new File([b], nombre, { type: mime || b.type });
}

export function tipoPorMime(mime: string): "imagen" | "audio" | "otro" {
  if (mime.startsWith("image/")) return "imagen";
  if (mime.startsWith("audio/")) return "audio";
  return "otro";
}

export const aceptado = (f: File) =>
  f.type === "application/pdf" || f.type.startsWith("image/") || f.type.startsWith("audio/") || /\.(pdf|jpe?g|png|heic|webp|m4a|mp3|wav|ogg|webm)$/i.test(f.name);

export function fTamano(b: number) {
  if (b < 1024) return `${b} B`;
  if (b < 1024 * 1024) return `${Math.round(b / 1024)} KB`;
  return `${(b / 1024 / 1024).toLocaleString("es-CO", { maximumFractionDigits: 1 })} MB`;
}

/** Mensaje legible a partir del error de /api/extraer. */
export function mensajeError(e: unknown) {
  const m = e instanceof Error ? e.message : String(e);
  if (!m || m.length > 180 || m.trim().startsWith("<") || /failed to fetch|networkerror/i.test(m)) {
    return "El servicio de lectura automática no está disponible en este momento.";
  }
  return m;
}

const ALIAS: Record<string, AnalitoKey> = {
  "glucosa": "glucosa", "glicemia": "glucosa", "glucemia": "glucosa", "glucosa en ayunas": "glucosa", "glicemia basal": "glucosa",
  "hba1c": "hba1c", "hemoglobina glicada": "hba1c", "hemoglobina glicosilada": "hba1c", "a1c": "hba1c",
  "colesterol total": "colesterol_total", "colesterol": "colesterol_total",
  "hdl": "hdl", "colesterol hdl": "hdl", "ldl": "ldl", "colesterol ldl": "ldl",
  "trigliceridos": "trigliceridos", "creatinina": "creatinina", "creatinina serica": "creatinina",
  "microalbuminuria": "microalbuminuria", "albumina en orina": "microalbuminuria",
  "creatinuria": "creatinuria", "creatinina en orina": "creatinuria",
  "rac": "rac", "relacion albumina/creatinina": "rac", "relacion albumina creatinina": "rac",
  "hemoglobina": "hemoglobina", "hematocrito": "hematocrito", "plaquetas": "plaquetas",
  "leucocitos": "leucocitos", "tfg": "tfg", "filtracion glomerular": "tfg", "tasa de filtracion glomerular": "tfg",
};

/** Intenta llevar el nombre de un analito a su clave conocida. */
export function claveAnalito(a: string): string {
  if (a in ANALITOS) return a;
  const n = sinTildes(a).replace(/[_-]/g, " ").replace(/\s+/g, " ");
  if (ALIAS[n]) return ALIAS[n];
  const hit = Object.entries(ALIAS).find(([k]) => n.startsWith(k + " ") || n.endsWith(" " + k));
  return hit ? hit[1] : a;
}

/** ¿La unidad difiere de la habitual para ese analito? */
export function unidadDistinta(analito: string, unidad?: string) {
  const def = ANALITOS[analito as AnalitoKey];
  if (!def || !unidad) return false;
  const norm = (u: string) => sinTildes(u).replace(/\s|µ/g, (c) => (c === "µ" ? "u" : "")).replace("μ", "u");
  const a = norm(def.unidad);
  const b = norm(unidad);
  return !(b === a || b.startsWith(a) || a.startsWith(b));
}
