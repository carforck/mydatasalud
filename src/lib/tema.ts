"use client";
// Tema (sistema / claro / oscuro) y estado de la barra lateral.
// Se aplica como atributos en <html>; el script inline de layout.tsx los fija antes de pintar.
import { useSyncExternalStore } from "react";

export type { Tema } from "./tema-constantes";
import type { Tema } from "./tema-constantes";

import { CLAVE_NAV, CLAVE_TEMA, COLOR_CLARO, COLOR_OSCURO } from "./tema-constantes";

const oyentes = new Set<() => void>();
const avisar = () => oyentes.forEach((f) => f());
const suscribir = (f: () => void) => {
  oyentes.add(f);
  const onStorage = (e: StorageEvent) => {
    if (e.key === CLAVE_TEMA) {
      aplicarTema(leerTema());
      f();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    oyentes.delete(f);
    window.removeEventListener("storage", onStorage);
  };
};

function leerTema(): Tema {
  try {
    const t = localStorage.getItem(CLAVE_TEMA);
    return t === "claro" || t === "oscuro" ? t : "sistema";
  } catch {
    return "sistema";
  }
}

function aplicarTema(t: Tema) {
  const d = document.documentElement;
  if (t === "sistema") d.removeAttribute("data-theme");
  else d.setAttribute("data-theme", t === "oscuro" ? "dark" : "light");
  // Meta theme-color propio (sin media) delante de los de Next: gana mientras exista.
  let m = document.getElementById("tema-color") as HTMLMetaElement | null;
  if (t === "sistema") {
    m?.remove();
    return;
  }
  if (!m) {
    m = document.createElement("meta");
    m.name = "theme-color";
    m.id = "tema-color";
    document.head.prepend(m);
  }
  m.content = t === "oscuro" ? COLOR_OSCURO : COLOR_CLARO;
}

export function fijarTema(t: Tema) {
  try {
    if (t === "sistema") localStorage.removeItem(CLAVE_TEMA);
    else localStorage.setItem(CLAVE_TEMA, t);
  } catch {}
  aplicarTema(t);
  avisar();
}

export function useTema(): [Tema, (t: Tema) => void] {
  const t = useSyncExternalStore(suscribir, leerTema, () => "sistema" as Tema);
  return [t, fijarTema];
}

// ─── Barra lateral colapsada ────────────────────────────────────────────────
const leerNav = () => typeof document !== "undefined" && document.documentElement.getAttribute("data-nav") === "mini";

export function fijarNavMini(mini: boolean) {
  const d = document.documentElement;
  if (mini) d.setAttribute("data-nav", "mini");
  else d.removeAttribute("data-nav");
  try {
    if (mini) localStorage.setItem(CLAVE_NAV, "mini");
    else localStorage.removeItem(CLAVE_NAV);
  } catch {}
  avisar();
}

export function useNavMini(): [boolean, (v: boolean) => void] {
  const v = useSyncExternalStore(suscribir, leerNav, () => false);
  return [v, fijarNavMini];
}
