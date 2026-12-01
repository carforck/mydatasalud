// Motor de extracción del lado del servidor. Solo lo importa /api/extraer.
// La llave de Gemini vive únicamente en variables de entorno del servidor.
import { createGoogle } from "@ai-sdk/google";
import { generateText, Output } from "ai";
import { z } from "zod";
import type { AnalitoKey } from "@/lib/types";
import type { Extraccion } from "./contrato";

/** Modelo Gemini Flash por defecto (ID conocido por @ai-sdk/google 4.x). Se puede cambiar con GEMINI_MODEL. */
export const MODELO_GEMINI = process.env.GEMINI_MODEL || "gemini-3.8-flash";

export const ANALITO_KEYS: AnalitoKey[] = [
  "glucosa", "hba1c", "colesterol_total", "hdl", "ldl", "trigliceridos", "creatinina",
  "microalbuminuria", "creatinuria", "rac", "hemoglobina", "hematocrito", "plaquetas", "leucocitos", "tfg",
];

export const llaveGemini = () => process.env.GEMINI_API_KEY || process.env.GOOGLE_GENERATIVE_AI_API_KEY || "";

// Esquema compatible con el "response schema" de Gemini: sin records ni uniones de tipos.
// `valor` llega como texto y se convierte a número cuando aplica.
const nivel = z.number().min(1).max(5).optional();
const esquema = z.object({
  tipoDocumento: z.enum(["laboratorio", "historia_clinica", "formula", "imagen", "audio", "otro"]),
  fecha: z.string().optional().describe("Fecha principal del documento, YYYY-MM-DD"),
  lugar: z.string().optional().describe("Institución, laboratorio o IPS"),
  profesional: z.string().optional(),
  documentoIdentidad: z.object({
    tipo: z.enum(["TI", "CC", "otro"]),
    numero: z.string().describe("Solo dígitos, sin puntos"),
  }).optional(),
  resumen: z.string().describe("Resumen breve en español de lo que contiene el documento"),
  laboratorios: z.array(z.object({
    analito: z.string().describe(`Clave normalizada si aplica: ${ANALITO_KEYS.join(", ")}; si no, el nombre tal cual`),
    valor: z.string().describe("Valor tal cual aparece (número con punto decimal o texto)"),
    unidad: z.string().optional(),
    referencia: z.string().optional(),
  })).optional(),
  mediciones: z.object({
    pesoKg: z.number().optional(),
    cinturaCm: z.number().optional(),
    paSis: z.number().optional(),
    paDia: z.number().optional(),
    fc: z.number().optional(),
  }).optional(),
  medicamentos: z.array(z.object({
    nombre: z.string(),
    concentracion: z.string().optional(),
    posologia: z.string().optional(),
  })).optional(),
  diagnosticos: z.array(z.object({
    cie10: z.string().optional(),
    nombre: z.string(),
    estado: z.string().optional().describe("Estado si el documento lo dice: Activo, Controlado, Resuelto, Sospecha…"),
  })).optional(),
  paciente: z.object({
    estaturaM: z.number().optional().describe("Estatura en metros (172 cm → 1.72)"),
    direccion: z.string().optional(),
    barrio: z.string().optional(),
    celular: z.string().optional(),
    correo: z.string().optional(),
    eps: z.string().optional().describe("EPS o aseguradora"),
    regimen: z.string().optional().describe("Régimen de afiliación: Contributivo, Subsidiado… y tipo de afiliado si aparece"),
    ipsPrimaria: z.string().optional().describe("IPS primaria asignada"),
    programa: z.string().optional().describe("Programa o ruta de atención en la que está inscrito"),
  }).optional().describe("Datos del paciente que aparezcan en el documento"),
  bienestar: z.object({
    dimensiones: z.object({
      energia: nivel, animo: nivel, apetito: nivel, nauseas: nivel, sueno: nivel, malestar: nivel,
    }).optional(),
    sintomas: z.array(z.string()).optional(),
    transcripcion: z.string().optional(),
  }).optional(),
  confianza: z.number().min(0).max(1).describe("Confianza global de la extracción, 0 a 1"),
});

const INSTRUCCIONES = `Eres un asistente de extracción de datos clínicos para un paciente en Colombia. Responde en español.
Reglas estrictas:
- Extrae SOLO lo que aparece explícitamente en el archivo. No inventes, no completes ni infieras valores ausentes. Si un campo no aparece, omítelo.
- Analitos de laboratorio: normaliza el nombre a una de estas claves cuando corresponda: ${ANALITO_KEYS.join(", ")}.
  Equivalencias: "glicemia/glucosa basal" → glucosa; "hemoglobina glicosilada/A1c" → hba1c; "colesterol HDL" → hdl; "colesterol LDL" → ldl;
  "relación albúmina/creatinina" o "RAC" → rac; "tasa de filtración glomerular/TFG/CKD-EPI" → tfg; "recuento de plaquetas" → plaquetas; "glóbulos blancos" → leucocitos.
  Si no corresponde a ninguna clave, deja el nombre tal cual aparece.
- Valores numéricos con punto decimal (convierte "5,93" a "5.93"); conserva las unidades exactamente como aparecen y el rango de referencia como texto.
- Fechas en formato YYYY-MM-DD. Si solo aparece mes y año, usa el día 01.
- Documento de identidad: detecta si es Tarjeta de Identidad (TI) o Cédula de Ciudadanía (CC) y el número sin puntos.
- Diagnósticos con su código CIE-10 si aparece, y su estado solo si el documento lo indica.
- Datos del paciente ("paciente"): estatura, dirección, barrio, celular, correo, EPS, régimen, IPS primaria y programa, solo si aparecen.
  La estatura siempre en metros (172 cm → 1.72). Si un dato no aparece, omítelo.
- El peso y la talla anotados en encabezados de equipos (por ejemplo un ECG, un holter o un monitor) pueden ser referidos
  por el paciente o copiados de otra atención, no medidos ese día: extráelos igual, pero menciónalo en el resumen.
- Si es audio: transcribe fielmente en "bienestar.transcripcion", mapea lo que la persona dice a dimensiones de bienestar de 1 a 5
  (energia, animo, apetito, sueno: 5 = mejor; nauseas y malestar: 5 = peor) solo si lo menciona, y lista los síntomas mencionados.
- "confianza": 0 a 1 según la legibilidad del archivo y la certeza de la extracción.`;

export async function extraerConGemini(bytes: Uint8Array, mime: string, nombre: string): Promise<Extraccion> {
  const google = createGoogle({ apiKey: llaveGemini() });
  const esAudio = mime.startsWith("audio/");
  const { output } = await generateText({
    model: google(MODELO_GEMINI),
    instructions: INSTRUCCIONES,
    output: Output.object({ schema: esquema }),
    messages: [{
      role: "user",
      content: [
        { type: "text", text: esAudio
          ? "Transcribe este audio de bitácora de salud y extrae los datos según el esquema."
          : "Extrae los datos clínicos de este documento según el esquema." },
        { type: "file", mediaType: mime, data: bytes, filename: nombre },
      ],
    }],
  });

  const laboratorios = output.laboratorios?.map((l) => {
    const n = Number(l.valor.replace(",", "."));
    const analito = l.analito.trim();
    return {
      ...l,
      analito: (ANALITO_KEYS as string[]).includes(analito.toLowerCase()) ? analito.toLowerCase() : analito,
      valor: l.valor.trim() !== "" && Number.isFinite(n) ? n : l.valor,
    };
  });
  return { ...output, laboratorios, confianza: Math.min(1, Math.max(0, output.confianza)), modo: "gemini" };
}

/** Extracción de ejemplo para probar la UI sin llave. Valores ficticios, distintos de los reales. */
export function extraccionSimulada(mime: string): Extraccion {
  const hoy = new Date().toISOString().slice(0, 10);
  if (mime.startsWith("audio/")) {
    return {
      tipoDocumento: "audio",
      fecha: hoy,
      resumen: "Extracción simulada: configura GEMINI_API_KEY para transcribir audios reales.",
      bienestar: {
        dimensiones: { energia: 3, animo: 4, apetito: 2, nauseas: 2, sueno: 3, malestar: 1 },
        sintomas: ["Cansancio leve en la tarde", "Poco apetito al almuerzo"],
        transcripcion: "(Ejemplo) Hoy me sentí con energía regular, dormí más o menos y almorcé poco. Sin dolor de cabeza.",
      },
      confianza: 0.5,
      modo: "simulado",
    };
  }
  return {
    tipoDocumento: "laboratorio",
    fecha: hoy,
    lugar: "Laboratorio de ejemplo",
    profesional: "Bacteriólogo de ejemplo",
    resumen: "Extracción simulada: configura GEMINI_API_KEY. Valores ficticios solo para probar la interfaz.",
    laboratorios: [
      { analito: "glucosa", valor: 88, unidad: "mg/dL", referencia: "70 – 100" },
      { analito: "hba1c", valor: 5.1, unidad: "%", referencia: "< 5.7" },
      { analito: "colesterol_total", valor: 172, unidad: "mg/dL", referencia: "< 200" },
      { analito: "hdl", valor: 47, unidad: "mg/dL", referencia: "> 40" },
      { analito: "ldl", valor: 93, unidad: "mg/dL", referencia: "< 100" },
      { analito: "trigliceridos", valor: 142, unidad: "mg/dL", referencia: "< 150" },
      { analito: "creatinina", valor: 0.82, unidad: "mg/dL", referencia: "0.67 – 1.17" },
    ],
    mediciones: { pesoKg: 101.5 },
    medicamentos: [{ nombre: "Rosuvastatina", concentracion: "20 mg", posologia: "1 tableta cada 24 h" }],
    diagnosticos: [{ cie10: "E785", nombre: "Dislipidemia mixta", estado: "Controlado" }],
    paciente: {
      estaturaM: 1.73,
      direccion: "Calle de ejemplo # 12-34",
      barrio: "Barrio de ejemplo",
      celular: "300 000 0000",
      eps: "EPS de ejemplo",
    },
    confianza: 0.5,
    modo: "simulado",
  };
}
