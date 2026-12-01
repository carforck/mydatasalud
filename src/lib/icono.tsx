// Ícono de la app: trazo de pulso sobrio en blanco sobre verde salvia.
// Lo usan app/icon.tsx, app/apple-icon.tsx y las rutas /icons/*.png (ImageResponse).
import { ImageResponse } from "next/og";
import { PULSO } from "./pulso";

export const SALVIA = "#3f7a5f";

/** `relleno` = fracción del lado que ocupa el trazo (maskable necesita ~0.6). `radio` en px. */
export function imagenIcono(lado: number, { relleno = 0.78, radio = 0 }: { relleno?: number; radio?: number } = {}) {
  const t = Math.round(lado * relleno);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", alignItems: "center", justifyContent: "center", background: SALVIA, borderRadius: radio }}>
        <svg width={t} height={t} viewBox="0 0 100 100">
          <path d={PULSO} fill="none" stroke="#ffffff" strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </div>
    ),
    { width: lado, height: lado },
  );
}
