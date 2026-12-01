"use client";
import { useEffect } from "react";

/** Registra el service worker solo en producción (en dev interferiría con la recarga en caliente). */
export function RegistroSW() {
  useEffect(() => {
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    navigator.serviceWorker.register("/sw.js", { scope: "/" }).catch(() => {});
  }, []);
  return null;
}
