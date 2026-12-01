"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Info, Plus } from "lucide-react";
import { Button, PageHeader, Stagger, StaggerItem, ease } from "@/components/ui";
import { useHidratado, useSalud } from "@/lib/store";
import type { Alternativa } from "@/lib/types";
import { Hueso, Seccion } from "@/components/tratamiento/comun";
import { TarjetaAlternativa } from "./TarjetaAlternativa";
import { Matriz } from "./Matriz";
import { FormAlternativa } from "./FormAlternativa";

export function AlternativasPantalla() {
  const ok = useHidratado();
  const alternativas = useSalud((s) => s.alternativas);
  const [editando, setEditando] = useState<Alternativa | "nuevo" | null>(null);
  const subtitulo = "Opciones para revisar en consulta, con costo y registro sanitario.";
  const accion = <Button onClick={() => setEditando("nuevo")}><Plus size={16} strokeWidth={1.8} /> Añadir</Button>;

  return (
    <div>
      <PageHeader title="Alternativas" subtitle={subtitulo} actions={ok ? accion : undefined} />
      <p className="-mt-2 mb-8 flex items-start gap-2 text-[13px] text-muted md:-mt-4">
        <Info size={15} strokeWidth={1.8} className="mt-px shrink-0 text-faint" />
        Información para conversar con tu médico. No reemplaza su criterio.
      </p>

      {!ok ? (
        <>
          <div className="grid gap-4 md:grid-cols-2"><Hueso className="h-72" /><Hueso className="h-72" /></div>
          <Hueso className="mt-10 h-80" />
        </>
      ) : (
        <Stagger className="flex flex-col gap-10">
          <StaggerItem>
            <Seccion titulo="Opciones">
              <div className="grid gap-4 md:grid-cols-2">
                <AnimatePresence initial={false}>
                  {alternativas.map((a) => (
                    <motion.div key={a.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3, ease }}>
                      <TarjetaAlternativa a={a} onEditar={() => setEditando(a)} />
                    </motion.div>
                  ))}
                </AnimatePresence>
              </div>
            </Seccion>
          </StaggerItem>
          <StaggerItem>
            <Seccion titulo="Comparación" hint="Ajusta qué te importa y califica cada opción. El orden se recalcula al instante.">
              <Matriz />
            </Seccion>
          </StaggerItem>
        </Stagger>
      )}

      <FormAlternativa abierto={editando} onClose={() => setEditando(null)} />
    </div>
  );
}
