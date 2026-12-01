"use client";
// Almacén local (localStorage) con zustand. Cuando se conecte Supabase, este módulo
// se reemplaza por un repositorio con la misma interfaz (ver supabase/README.md).
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { useSyncExternalStore } from "react";
import * as seed from "@/data/seed";
import eps from "@/data/eps.json";
import type {
  Alternativa, AntecedenteFamiliar, CampoPerfil, AtencionEps, Familiar, Consulta, DispensacionEps, Diagnostico, DocumentoMedico, EntradaBitacora, Estudio, Evento,
  Intervencion, Laboratorio, Lugar, Medicamento, Medicion, Perfil, PreguntaMedico, Toma,
} from "./types";

export interface Colecciones {
  mediciones: Medicion[];
  diagnosticos: Diagnostico[];
  medicamentos: Medicamento[];
  tomas: Toma[];
  intervenciones: Intervencion[];
  laboratorios: Laboratorio[];
  estudios: Estudio[];
  consultas: Consulta[];
  lugares: Lugar[];
  bitacora: EntradaBitacora[];
  eventos: Evento[];
  documentos: DocumentoMedico[];
  preguntas: PreguntaMedico[];
  alternativas: Alternativa[];
  atenciones: AtencionEps[];
  dispensaciones: DispensacionEps[];
  familiares: Familiar[];
  antecedentesFamiliares: AntecedenteFamiliar[];
}

type Clave = keyof Colecciones;
type Item<K extends Clave> = Colecciones[K][number];

interface Estado extends Colecciones {
  perfil: Perfil;
  setPerfil: (p: Partial<Perfil>) => void;
  agregar: <K extends Clave>(k: K, item: Omit<Item<K>, "id"> & { id?: string }) => string;
  actualizar: <K extends Clave>(k: K, id: string, cambios: Partial<Item<K>>) => void;
  eliminar: <K extends Clave>(k: K, id: string) => void;
  restablecer: () => void;
}

const inicial = (): Colecciones & { perfil: Perfil } => ({
  perfil: seed.perfilSeed,
  mediciones: seed.medicionesSeed,
  diagnosticos: seed.diagnosticosSeed,
  medicamentos: seed.medicamentosSeed,
  tomas: [],
  intervenciones: seed.intervencionesSeed,
  laboratorios: seed.laboratoriosSeed,
  estudios: seed.estudiosSeed,
  consultas: seed.consultasSeed,
  lugares: seed.lugaresSeed,
  bitacora: [],
  eventos: seed.eventosSeed,
  documentos: seed.documentosSeed,
  preguntas: seed.preguntasSeed,
  alternativas: seed.alternativasSeed,
  atenciones: eps.atenciones as AtencionEps[],
  dispensaciones: eps.dispensaciones as DispensacionEps[],
  familiares: [],
  antecedentesFamiliares: [],
});

export const uid = () =>
  typeof crypto !== "undefined" && "randomUUID" in crypto
    ? crypto.randomUUID()
    : Math.random().toString(36).slice(2);

export const useSalud = create<Estado>()(
  persist(
    (set) => ({
      ...inicial(),
      setPerfil: (p) => set((s) => ({ perfil: { ...s.perfil, ...p } })),
      agregar: (k, item) => {
        const id = item.id ?? uid();
        set((s) => ({ [k]: [...(s[k] as unknown[]), { ...item, id }] }) as Partial<Estado>);
        return id;
      },
      actualizar: (k, id, cambios) =>
        set((s) => ({
          [k]: (s[k] as { id: string }[]).map((x) => (x.id === id ? { ...x, ...cambios } : x)),
        }) as Partial<Estado>),
      eliminar: (k, id) =>
        set((s) => ({ [k]: (s[k] as { id: string }[]).filter((x) => x.id !== id) }) as Partial<Estado>),
      restablecer: () => set(inicial()),
    }),
    {
      name: "datasalud-v1",
      version: 5,
      // v2: agrega a datos ya guardados las mediciones nuevas de la semilla (por id), sin tocar las existentes.
      // v3: colecciones de antecedentes familiares (vacías), marca "por verificar" en m10 y la glucosa de lab5,
      //     y datos del ECG del 18 ago 2026 (e5, m14, p-ecg-hvi) agregados por id si no existen.
      // v5: `perfil.procedencia` (de qué documento y fecha viene cada dato de estado actual).
      // Regla: si hay un documento más reciente que otro, el más reciente actualiza los datos. Las series
      // (mediciones, laboratorios) ya la cumplen por fecha; los datos de estado actual (perfil, estado de
      // diagnósticos y medicamentos) se comparan contra su `procedencia` al revisar un documento.
      migrate: (guardado, version) => {
        const s = guardado as Partial<Estado>;
        if (version < 2 && Array.isArray(s.mediciones)) {
          const ids = new Set(s.mediciones.map((m) => m.id));
          const nuevas = seed.medicionesSeed.filter((m) => !ids.has(m.id) && ["m11", "m12", "m13"].includes(m.id));
          s.mediciones = [...s.mediciones, ...nuevas].sort((a, b) => a.fecha.localeCompare(b.fecha));
        }
        if (version < 3) {
          if (!Array.isArray(s.familiares)) s.familiares = [];
          if (!Array.isArray(s.antecedentesFamiliares)) s.antecedentesFamiliares = [];
          if (Array.isArray(s.mediciones))
            s.mediciones = s.mediciones.map((m) => (m.id === "m10" ? { ...m, porVerificar: true } : m));
          if (Array.isArray(s.laboratorios))
            s.laboratorios = s.laboratorios.map((l) =>
              l.id !== "lab5" ? l : { ...l, resultados: l.resultados.map((r) => (r.analito === "glucosa" ? { ...r, porVerificar: true } : r)) });
          // ECG del 18 ago 2026: estudio e5, medición m14 y pregunta p-ecg-hvi (solo si no existen).
          const sumar = <T extends { id: string }>(lista: T[] | undefined, item: T) =>
            Array.isArray(lista) ? (lista.some((x) => x.id === item.id) ? lista : [...lista, item]) : lista;
          const de = <T extends { id: string }>(arr: T[], id: string) => arr.find((x) => x.id === id)!;
          s.estudios = sumar(s.estudios, de(seed.estudiosSeed, "e5"));
          s.preguntas = sumar(s.preguntas, de(seed.preguntasSeed, "p-ecg-hvi"));
          const m14 = sumar(s.mediciones, de(seed.medicionesSeed, "m14"));
          if (m14 && m14 !== s.mediciones) s.mediciones = m14.sort((a, b) => a.fecha.localeCompare(b.fecha));
        }
        if (version < 4) {
          // v4: datos de contacto y vivienda en el perfil (si faltan) y los PDF del ECG en Documentos.
          if (s.perfil) {
            const { direccion, celular, correo } = seed.perfilSeed;
            s.perfil = { direccion, celular, correo, ...s.perfil };
          }
          if (Array.isArray(s.documentos)) {
            const ids = new Set(s.documentos.map((d) => d.id));
            s.documentos = [...s.documentos, ...seed.documentosSeed.filter((d) => !ids.has(d.id))];
          }
        }
        if (version < 5 && s.perfil) {
          // v5: procedencia inicial, solo para campos con valor que aún no la tienen.
          const perfil = s.perfil;
          const base = Object.fromEntries(
            Object.entries(seed.perfilSeed.procedencia ?? {}).filter(([k]) => perfil[k as CampoPerfil] != null),
          );
          s.perfil = { ...perfil, procedencia: { ...base, ...perfil.procedencia } };
        }
        return s as Estado;
      },
      // Las colecciones EPS vienen de eps.json (solo lectura): no se persisten.
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      partialize: (s) => { const { atenciones: _a, dispensaciones: _d, ...resto } = s; return resto; },
    },
  ),
);

/** Evita desajustes de hidratación: true solo tras montar en el cliente. */
const suscribirNada = () => () => {};
export function useHidratado() {
  return useSyncExternalStore(suscribirNada, () => true, () => false);
}

export const hoyISO = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};
