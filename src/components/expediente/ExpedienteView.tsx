"use client";
import { useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { PageHeader, Segmented, ease } from "@/components/ui";
import { useHidratado, useSalud } from "@/lib/store";
import { Desplazable, EsqueletoPagina } from "./campos";
import { Documentos } from "./Documentos";
import { Consultas } from "./Consultas";
import { Diagnosticos } from "./Diagnosticos";
import { Lugares } from "./Lugares";
import { PerfilSeccion } from "./PerfilSeccion";
import { Fuentes } from "./Fuentes";

const PESTANAS = [
  { value: "documentos", label: "Documentos" },
  { value: "consultas", label: "Consultas" },
  { value: "diagnosticos", label: "Diagnósticos" },
  { value: "lugares", label: "Lugares" },
  { value: "perfil", label: "Perfil" },
  { value: "fuentes", label: "Fuentes oficiales" },
] as const;
type Pestana = (typeof PESTANAS)[number]["value"];
const esPestana = (v: string | null): v is Pestana => PESTANAS.some((p) => p.value === v);

export function ExpedienteView() {
  const ok = useHidratado();
  const params = useSearchParams();
  const subir = params.get("subir") === "1";
  const tabParam = params.get("tab");
  const [tab, setTab] = useState<Pestana>(subir ? "documentos" : esPestana(tabParam) ? tabParam : "documentos");
  const [resaltar, setResaltar] = useState(subir ? 1 : 0);
  const [subirPrevio, setSubirPrevio] = useState(subir);
  const zonaRef = useRef<HTMLDivElement>(null);
  const n = { d: useSalud((s) => s.documentos.length), c: useSalud((s) => s.consultas.length) };

  const irASubir = () => {
    setTab("documentos");
    setResaltar((x) => x + 1);
  };

  // ?subir=1 → pestaña Documentos y foco en la zona de carga (también si cambia sin desmontar).
  if (subir !== subirPrevio) {
    setSubirPrevio(subir);
    if (subir) irASubir();
  }

  useEffect(() => {
    if (!resaltar || tab !== "documentos") return;
    const t = setTimeout(() => {
      zonaRef.current?.scrollIntoView({ behavior: "smooth", block: "center" });
      zonaRef.current?.focus({ preventScroll: true });
    }, 400);
    return () => clearTimeout(t);
  }, [resaltar, tab, ok]);

  if (!ok) return <EsqueletoPagina />;

  return (
    <>
      <PageHeader title="Expediente" subtitle={`${n.d} ${n.d === 1 ? "documento" : "documentos"} · ${n.c} ${n.c === 1 ? "consulta" : "consultas"} · guardado solo en este dispositivo`} />
      <Desplazable className="mb-6">
        <div className="w-max whitespace-nowrap">
          <Segmented value={tab} onChange={setTab} options={PESTANAS.map((p) => ({ value: p.value, label: p.label }))} />
        </div>
      </Desplazable>
      <AnimatePresence mode="wait">
        <motion.div key={tab} initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.25, ease }}>
          {tab === "documentos" && <Documentos zonaRef={zonaRef} resaltar={resaltar} />}
          {tab === "consultas" && <Consultas />}
          {tab === "diagnosticos" && <Diagnosticos />}
          {tab === "lugares" && <Lugares />}
          {tab === "perfil" && <PerfilSeccion />}
          {tab === "fuentes" && <Fuentes onSubir={irASubir} />}
        </motion.div>
      </AnimatePresence>
    </>
  );
}
