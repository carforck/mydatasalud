import type { MetadataRoute } from "next";
import { COLOR_CLARO } from "@/lib/tema-constantes";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DataSalud",
    short_name: "DataSalud",
    description: "Seguimiento personal de salud. Tus datos se quedan en este dispositivo.",
    lang: "es",
    start_url: "/",
    scope: "/",
    display: "standalone",
    orientation: "portrait",
    background_color: COLOR_CLARO,
    theme_color: COLOR_CLARO,
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
      { src: "/icons/maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
