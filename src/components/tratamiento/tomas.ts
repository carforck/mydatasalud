"use client";
// Lógica compartida del registro de tomas (vista Hoy de Tratamiento y tarjeta Hoy del inicio).
//
// Convención del modelo (sin cambiar tipos):
//  · Sin Toma ese día            → pendiente.
//  · Toma { tomada: true, hora } → tomada.
//  · Toma { tomada: false, hora }→ omitida a propósito (cuenta como "no tomada" en Adherencia).
//  · "No tenía el medicamento"   → Toma omitida + Evento tipo "medicamento" que deja constancia del
//    desabastecimiento (Toma no tiene campo `motivo`).
import { useMemo, useSyncExternalStore } from "react";
import { create } from "zustand";
import { Droplet, Moon, Pill, Sun } from "lucide-react";
import { hoyISO, useSalud } from "@/lib/store";
import type { Medicamento, MomentoToma, Toma } from "@/lib/types";
import { sumarDias } from "./comun";

export const MOMENTOS: { key: MomentoToma; label: string; icon: typeof Sun }[] = [
  { key: "mañana", label: "Mañana", icon: Sun },
  { key: "noche", label: "Noche", icon: Moon },
  { key: "tópico", label: "Tópicos", icon: Droplet },
  { key: "otro", label: "Otros", icon: Pill },
];

/** Hora a partir de la cual un grupo pendiente se resalta (sobrio, sin alarma). */
export const HORA_RECORDATORIO: Partial<Record<MomentoToma, number>> = { mañana: 11, noche: 23 };

export type EstadoToma = "pendiente" | "tomada" | "omitida";

export const horaActual = () => new Date().toTimeString().slice(0, 5);

/** Vibración corta (Android/Chrome); en iOS no existe y se ignora. */
export function vibrar(ms = 10) {
  try { navigator.vibrate?.(ms); } catch { /* sin soporte */ }
}

const activoEn = (m: Medicamento, d: string) =>
  (m.activo || !!m.fin) && (!m.inicio || m.inicio <= d) && (!m.fin || d <= m.fin);

/** Marca de minuto actual (se actualiza sola). null en el servidor. */
const suscribirMinuto = (cb: () => void) => {
  const id = setInterval(cb, 30_000);
  return () => clearInterval(id);
};
export function useMinuto(): Date | null {
  const t = useSyncExternalStore(suscribirMinuto, () => Math.floor(Date.now() / 60_000), () => 0);
  return t ? new Date(t * 60_000) : null;
}

/* ── Toast con "Deshacer" ─────────────────────────────────────────────── */
interface ToastEstado {
  toast: { id: number; mensaje: string; deshacer?: () => void } | null;
  mostrar: (mensaje: string, deshacer?: () => void) => void;
  cerrar: () => void;
}
export const useToastTomas = create<ToastEstado>()((set) => ({
  toast: null,
  mostrar: (mensaje, deshacer) => set({ toast: { id: Date.now(), mensaje, deshacer } }),
  cerrar: () => set({ toast: null }),
}));

/* ── Racha de días con adherencia completa ────────────────────────────── */
function calcularRacha(medicamentos: Medicamento[], tomas: Toma[], hoy: string) {
  const tomadasPorDia = new Map<string, Set<string>>();
  for (const t of tomas) {
    if (!t.tomada) continue;
    const s = tomadasPorDia.get(t.fecha) ?? new Set<string>();
    s.add(t.medicamentoId);
    tomadasPorDia.set(t.fecha, s);
  }
  const completo = (d: string) => {
    const esperados = medicamentos.filter((m) => m.momento !== "tópico" && activoEn(m, d));
    if (!esperados.length) return false;
    const s = tomadasPorDia.get(d);
    return !!s && esperados.every((m) => s.has(m.id));
  };
  // Si hoy aún no está completo, la racha cuenta hasta ayer (el día no ha terminado).
  let d = completo(hoy) ? hoy : sumarDias(hoy, -1);
  let n = 0;
  while (n < 1000 && completo(d)) { n++; d = sumarDias(d, -1); }
  return n;
}

/* ── Hook principal ───────────────────────────────────────────────────── */
export function useTomasHoy() {
  const medicamentos = useSalud((s) => s.medicamentos);
  const tomas = useSalud((s) => s.tomas);
  const mostrar = useToastTomas((s) => s.mostrar);
  const hoy = hoyISO();

  const datos = useMemo(() => {
    const activos = medicamentos.filter((m) => m.activo);
    const deHoy = new Map<string, Toma>();
    for (const t of tomas) if (t.fecha === hoy && !deHoy.has(t.medicamentoId)) deHoy.set(t.medicamentoId, t);
    const estado = (m: Medicamento): EstadoToma => {
      const t = deHoy.get(m.id);
      return !t ? "pendiente" : t.tomada ? "tomada" : "omitida";
    };
    // Esperados: los de horario fijo + los tópicos aplicados hoy (los tópicos son "según indicación").
    const esperados = activos.filter((m) => m.momento !== "tópico" || deHoy.get(m.id)?.tomada);
    const hechas = esperados.filter((m) => estado(m) === "tomada").length;
    const omitidas = esperados.filter((m) => estado(m) === "omitida").length;
    const grupos = MOMENTOS.map((g) => ({ ...g, items: activos.filter((m) => m.momento === g.key) })).filter((g) => g.items.length);
    return { activos, deHoy, estado, esperados, hechas, omitidas, total: esperados.length, grupos };
  }, [medicamentos, tomas, hoy]);

  const racha = useMemo(() => calcularRacha(medicamentos, tomas, hoy), [medicamentos, tomas, hoy]);

  /** Aplica `tomada` a varios medicamentos y ofrece deshacer. */
  const registrar = (ms: Medicamento[], tomada: boolean, opciones: { sinMedicamento?: boolean; mensaje?: string } = {}) => {
    if (!ms.length) return;
    const { agregar, actualizar } = useSalud.getState();
    const fecha = hoyISO();
    const hora = horaActual();
    const previas = ms.map((m) => ({ medicamentoId: m.id, previa: datos.deHoy.get(m.id) }));
    for (const { medicamentoId, previa } of previas) {
      if (previa) actualizar("tomas", previa.id, { tomada, hora });
      else agregar("tomas", { medicamentoId, fecha, hora, tomada });
    }
    const eventos: string[] = [];
    if (opciones.sinMedicamento) {
      for (const m of ms) {
        eventos.push(agregar("eventos", {
          fecha, hora, tipo: "medicamento", titulo: `Sin ${m.nombre}: no se tomó`,
          notas: "Registrado desde Tratamiento → Hoy: no tenía el medicamento (desabastecimiento o sin entrega).",
        }));
      }
    }
    vibrar();
    const nombre = ms.length === 1 ? ms[0].nombre : `${ms.length} medicamentos`;
    mostrar(
      opciones.mensaje ?? (tomada ? `Tomada · ${nombre}` : opciones.sinMedicamento ? `Sin medicamento · ${nombre}` : `Omitida · ${nombre}`),
      () => restaurar(previas, fecha, eventos),
    );
  };

  /** Vuelve a "pendiente" (borra la toma de hoy). */
  const quitar = (m: Medicamento) => {
    const previa = datos.deHoy.get(m.id);
    if (!previa) return;
    useSalud.getState().eliminar("tomas", previa.id);
    vibrar();
    mostrar(`Sin registrar · ${m.nombre}`, () => restaurar([{ medicamentoId: m.id, previa }], previa.fecha, []));
  };

  const alternar = (m: Medicamento) => (datos.estado(m) === "tomada" ? quitar(m) : registrar([m], true));

  /** Cambia la hora registrada de la toma de hoy. */
  const cambiarHora = (m: Medicamento, hora: string) => {
    const t = datos.deHoy.get(m.id);
    if (t && hora) useSalud.getState().actualizar("tomas", t.id, { hora });
  };

  return { ...datos, hoy, racha, completo: datos.total > 0 && datos.hechas === datos.total, registrar, quitar, alternar, cambiarHora };
}

function restaurar(previas: { medicamentoId: string; previa?: Toma }[], fecha: string, eventos: string[]) {
  const { tomas, agregar, actualizar, eliminar } = useSalud.getState();
  for (const { medicamentoId, previa } of previas) {
    const actual = tomas.find((t) => t.medicamentoId === medicamentoId && t.fecha === fecha);
    if (!previa) { if (actual) eliminar("tomas", actual.id); continue; }
    if (actual) actualizar("tomas", actual.id, { tomada: previa.tomada, hora: previa.hora });
    else agregar("tomas", previa);
  }
  for (const id of eventos) eliminar("eventos", id);
}
