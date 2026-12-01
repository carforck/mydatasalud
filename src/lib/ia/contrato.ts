// Contrato entre la UI (Expediente, Bitácora) y el motor de extracción con IA.
// La UI SOLO importa desde aquí. El agente de IA implementa `extraerDocumento` (llama a /api/extraer).
import type { AnalitoKey, DimensionBienestar } from "@/lib/types";

export interface Extraccion {
  tipoDocumento: "laboratorio" | "historia_clinica" | "formula" | "imagen" | "audio" | "otro";
  fecha?: string;                 // YYYY-MM-DD
  lugar?: string;
  profesional?: string;
  documentoIdentidad?: { tipo: "TI" | "CC" | "otro"; numero: string };
  resumen: string;
  laboratorios?: { analito: AnalitoKey | string; valor: number | string; unidad?: string; referencia?: string }[];
  mediciones?: { pesoKg?: number; cinturaCm?: number; paSis?: number; paDia?: number; fc?: number };
  medicamentos?: { nombre: string; concentracion?: string; posologia?: string }[];
  diagnosticos?: { cie10?: string; nombre: string; estado?: string }[];
  /** Datos del paciente que aparezcan en el documento (estado actual: lo actualiza el documento más reciente). */
  paciente?: {
    estaturaM?: number;
    direccion?: string;
    barrio?: string;
    celular?: string;
    correo?: string;
    eps?: string;
    regimen?: string;
    ipsPrimaria?: string;
    programa?: string;
  };
  bienestar?: { dimensiones?: Partial<Record<DimensionBienestar, number>>; sintomas?: string[]; transcripcion?: string };
  confianza: number;              // 0..1
  modo: "gemini" | "simulado";
}

/** Envía un archivo (PDF, imagen o audio) y devuelve datos estructurados PARA REVISIÓN (nunca se guardan solos). */
export async function extraerDocumento(archivo: File): Promise<Extraccion> {
  const fd = new FormData();
  fd.append("archivo", archivo);
  const r = await fetch("/api/extraer", { method: "POST", body: fd });
  if (!r.ok) throw new Error((await r.text()) || "No se pudo procesar el archivo");
  return r.json();
}
