import { imagenIcono } from "@/lib/icono";

export const size = { width: 64, height: 64 };
export const contentType = "image/png";

export default function Icon() {
  return imagenIcono(64, { relleno: 0.86, radio: 14 });
}
