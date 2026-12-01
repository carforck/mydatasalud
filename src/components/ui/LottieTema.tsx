"use client";
import { useEffect, useState, type ReactNode } from "react";
import { useReducedMotion } from "motion/react";
import { DotLottieReact, setWasmUrl, type DotLottie } from "@lottiefiles/dotlottie-react";

// El reproductor usa un .wasm; se sirve localmente para no depender de un CDN.
setWasmUrl("/lottie/dotlottie-player.wasm");

/**
 * Los JSON de public/lottie usan colores "marcador" que aquí se sustituyen por los tokens del tema
 * activo (claro u oscuro). Así un Lottie hecho a mano respeta el acento igual que el resto de la app.
 */
const MARCADORES: Record<string, string> = {
  "[0.247,0.478,0.373,1]": "--accent",
  "[0.999,0.999,0.999,1]": "--surface",
};

function aRgb(css: string): string | null {
  const h = css.trim().replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(h)) return null;
  const n = [0, 2, 4].map((i) => Math.round((parseInt(h.slice(i, i + 2), 16) / 255) * 1000) / 1000);
  return `[${n.join(",")},1]`;
}

const cache = new Map<string, Promise<string>>();
function cargar(src: string) {
  if (!cache.has(src)) cache.set(src, fetch(src).then((r) => (r.ok ? r.text() : Promise.reject(new Error(String(r.status))))));
  return cache.get(src)!;
}

function teñir(json: string) {
  const css = getComputedStyle(document.documentElement);
  let out = json;
  for (const [marca, token] of Object.entries(MARCADORES)) {
    const rgb = aRgb(css.getPropertyValue(token));
    if (rgb) out = out.split(marca).join(rgb);
  }
  return out;
}

/**
 * Lottie de un solo uso con los colores del tema. Si falla la carga, muestra `fallback`;
 * con movimiento reducido muestra `estatico` (o el fallback).
 */
export function LottieTema({ src, size = 56, fallback, estatico, loop = false }: { src: string; size?: number; fallback: ReactNode; estatico?: ReactNode; loop?: boolean }) {
  const reducido = useReducedMotion();
  const [data, setData] = useState<string | null>(null);
  const [fallo, setFallo] = useState(false);
  const [player, setPlayer] = useState<DotLottie | null>(null);

  useEffect(() => {
    let vivo = true;
    cargar(src).then((t) => vivo && setData(teñir(t))).catch(() => vivo && setFallo(true));
    return () => { vivo = false; };
  }, [src]);

  useEffect(() => {
    if (!player) return;
    const onError = () => setFallo(true);
    player.addEventListener("loadError", onError);
    return () => player.removeEventListener("loadError", onError);
  }, [player]);

  if (reducido) return <>{estatico ?? fallback}</>;
  if (fallo) return <>{fallback}</>;
  return (
    <div style={{ width: size, height: size }} aria-hidden>
      {data && <DotLottieReact data={data} autoplay loop={loop} dotLottieRefCallback={setPlayer} style={{ width: size, height: size }} />}
    </div>
  );
}
