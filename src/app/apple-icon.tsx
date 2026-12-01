import { imagenIcono } from "@/lib/icono";

export const size = { width: 180, height: 180 };
export const contentType = "image/png";

// iOS redondea las esquinas por su cuenta: fondo a sangre.
export default function AppleIcon() {
  return imagenIcono(180);
}
