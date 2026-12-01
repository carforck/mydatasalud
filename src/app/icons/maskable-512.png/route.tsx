import { imagenIcono } from "@/lib/icono";

// URL estable para el manifest PWA.
export function GET() {
  return imagenIcono(512, { relleno: 0.58 });
}
