"use client";
import { useEffect, useState } from "react";
import { flushSync } from "react-dom";

/** true mientras el navegador prepara/imprime la página (para fijar el ancho de las gráficas y quitar animaciones). */
export function useImpresion(inicial = false) {
  const [imprimiendo, setImprimiendo] = useState(inicial);
  useEffect(() => {
    const on = () => flushSync(() => setImprimiendo(true));
    const off = () => setImprimiendo(false);
    const mq = window.matchMedia("print");
    const cambio = (e: MediaQueryListEvent) => (e.matches ? on() : off());
    window.addEventListener("beforeprint", on);
    window.addEventListener("afterprint", off);
    mq.addEventListener("change", cambio);
    return () => {
      window.removeEventListener("beforeprint", on);
      window.removeEventListener("afterprint", off);
      mq.removeEventListener("change", cambio);
    };
  }, []);
  return imprimiendo;
}
