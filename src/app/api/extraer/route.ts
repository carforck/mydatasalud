// POST /api/extraer — recibe multipart con "archivo" (PDF, imagen o audio, máx. 15 MB)
// y devuelve una `Extraccion` (ver src/lib/ia/contrato.ts) PARA REVISIÓN.
// Con cacheComponents activo no se declara `runtime`: el runtime por defecto ya es Node.js.
// Nunca se registra en logs el contenido del archivo.
import { extraccionSimulada, extraerConGemini, llaveGemini } from "@/lib/ia/servidor";

export const maxDuration = 60;

const LIMITE = 15 * 1024 * 1024;
const EXTENSIONES: Record<string, string> = {
  pdf: "application/pdf", png: "image/png", jpg: "image/jpeg", jpeg: "image/jpeg", webp: "image/webp",
  heic: "image/heic", heif: "image/heif", mp3: "audio/mpeg", m4a: "audio/mp4", wav: "audio/wav",
  ogg: "audio/ogg", oga: "audio/ogg", opus: "audio/ogg", webm: "audio/webm", aac: "audio/aac", flac: "audio/flac",
};

const error = (mensaje: string, status: number) =>
  new Response(mensaje, { status, headers: { "content-type": "text/plain; charset=utf-8" } });

function tipoMime(archivo: File) {
  const base = (archivo.type || "").split(";")[0].trim().toLowerCase();
  if (base && base !== "application/octet-stream") return base;
  const ext = archivo.name.split(".").pop()?.toLowerCase() ?? "";
  return EXTENSIONES[ext] ?? base;
}

const admitido = (mime: string) =>
  mime === "application/pdf" || mime.startsWith("image/") || mime.startsWith("audio/") || mime === "video/webm";

export async function POST(req: Request) {
  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    return error("La solicitud debe ser multipart/form-data con el campo «archivo».", 400);
  }

  const archivo = form.get("archivo");
  if (!(archivo instanceof File)) return error("Falta el campo «archivo».", 400);
  if (archivo.size === 0) return error("El archivo está vacío.", 400);
  if (archivo.size > LIMITE) return error("El archivo supera el límite de 15 MB.", 413);

  let mime = tipoMime(archivo);
  if (mime === "video/webm") mime = "audio/webm"; // grabaciones del navegador
  if (!admitido(mime)) return error("Formato no admitido. Usa PDF, imagen (JPG, PNG, WEBP, HEIC) o audio.", 415);

  if (!llaveGemini()) {
    await new Promise((r) => setTimeout(r, 1200));
    return Response.json(extraccionSimulada(mime));
  }

  try {
    const bytes = new Uint8Array(await archivo.arrayBuffer());
    const extraccion = await extraerConGemini(bytes, mime, archivo.name);
    return Response.json(extraccion);
  } catch (e) {
    // Solo metadatos del error; jamás el contenido del archivo.
    const nombre = e instanceof Error ? e.name : "Error";
    console.error(`[api/extraer] Falló la extracción con Gemini (${nombre}, ${mime}, ${archivo.size} bytes)`);
    return error("No se pudo procesar el archivo con Gemini. Intenta de nuevo o revisa la configuración del servidor.", 502);
  }
}
