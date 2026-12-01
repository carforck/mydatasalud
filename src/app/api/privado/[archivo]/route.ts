// Sirve documentos médicos originales guardados en app/privado/ (carpeta ignorada por git).
// Solo en desarrollo local: en producción responde 404 (allí los archivos irán a Supabase Storage).
import { readFile } from "node:fs/promises";
import path from "node:path";

const PERMITIDOS = new Set([
  "2026-08-18_ecg_trazado_ips-delta.pdf",
  "2026-08-19_ecg_lectura_medicina-interna.pdf",
]);

export async function GET(_req: Request, { params }: { params: Promise<{ archivo: string }> }) {
  const { archivo } = await params;
  if (process.env.NODE_ENV === "production" || !PERMITIDOS.has(archivo)) {
    return new Response("No encontrado", { status: 404 });
  }
  const datos = await readFile(path.join(process.cwd(), "privado", archivo));
  return new Response(new Uint8Array(datos), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `inline; filename="${archivo}"`,
      "Cache-Control": "private, no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}
