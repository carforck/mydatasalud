"use client";
// Presentación de niveles (tono, color por token) y hook que evalúa los datos del store.
import { useMemo } from "react";
import { panorama, type Hallazgo, type Nivel } from "@/lib/interpretacion";
import type { MetricaId } from "@/lib/rangos";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";

export type Tono = "accent" | "warn" | "danger";

export const TONO: Record<Nivel, Tono> = { optimo: "accent", aceptable: "accent", atencion: "warn", alto: "danger", critico: "danger" };

/** Color de cada banda en la barra (solo tokens). */
export const COLOR_BANDA: Record<Nivel, string> = {
  optimo: "var(--accent)",
  aceptable: "color-mix(in srgb, var(--accent) 55%, var(--surface-2))",
  atencion: "var(--warn)",
  alto: "color-mix(in srgb, var(--danger) 75%, var(--surface-2))",
  critico: "var(--danger)",
};

/** Fondo suave y texto según el nivel (para cajas de resumen). */
export const CAJA: Record<Tono, string> = {
  accent: "bg-accent-soft text-ink",
  warn: "bg-warn-soft text-ink",
  danger: "bg-danger-soft text-ink",
};

export const TEXTO_TONO: Record<Tono, string> = { accent: "text-accent", warn: "text-warn", danger: "text-danger" };

/**
 * Panorama completo calculado desde el store (memorizado).
 * Antes de hidratar no se lee la fecha actual (con cacheComponents, `new Date()` en el render del
 * servidor bloquea la ruta): se usa la fecha del dato más reciente, y la vista muestra su esqueleto.
 */
export function usePanorama() {
  const ok = useHidratado();
  const perfil = useSalud((s) => s.perfil);
  const mediciones = useSalud((s) => s.mediciones);
  const laboratorios = useSalud((s) => s.laboratorios);
  const medicamentos = useSalud((s) => s.medicamentos);
  const estudios = useSalud((s) => s.estudios);
  return useMemo(() => {
    const hoy = ok ? hoyISO() : [...mediciones, ...laboratorios].reduce((f, x) => (x.fecha > f ? x.fecha : f), "2000-01-01");
    return panorama({ perfil, mediciones, laboratorios, medicamentos, estudios }, hoy);
  }, [ok, perfil, mediciones, laboratorios, medicamentos, estudios]);
}

export function useHallazgo(m: MetricaId): Hallazgo | undefined {
  const p = usePanorama();
  return p.hallazgos.find((h) => h.metrica === m);
}
