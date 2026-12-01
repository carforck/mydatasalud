"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown, Plus } from "lucide-react";
import { Badge, Button, Card, CardTitle, ease } from "@/components/ui";
import { useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { AtencionEps } from "@/lib/types";
import { agruparDiagnosticos, diagnosticoDesdeEps, diagnosticoEnPerfil, esCodigoZ, type GrupoDx } from "./datos";

export function DiagnosticosEps({ atenciones }: { atenciones: AtencionEps[] }) {
  const perfil = useSalud((s) => s.diagnosticos);
  const agregar = useSalud((s) => s.agregar);
  const [abierto, setAbierto] = useState(false);

  const grupos = agruparDiagnosticos(atenciones);
  const clinicos = grupos.filter((g) => !esCodigoZ(g.codigo));
  const z = grupos.filter((g) => esCodigoZ(g.codigo));
  const sinDx = atenciones.filter((a) => !a.dxCodigo).length;
  const nuevos = clinicos.filter((g) => !diagnosticoEnPerfil(g, perfil)).length;

  return (
    <Card className="p-0">
      <div className="px-5 pt-5">
        <CardTitle hint={`${clinicos.length} códigos CIE-10 · ${nuevos} no están en tus diagnósticos`}>Diagnósticos registrados</CardTitle>
      </div>
      <ul className="divide-y divide-line border-t border-line">
        {clinicos.map((g, i) => (
          <FilaDx key={g.codigo} g={g} i={i} enPerfil={diagnosticoEnPerfil(g, perfil)?.nombre}
            onAgregar={() => agregar("diagnosticos", diagnosticoDesdeEps(g))} />
        ))}
      </ul>

      {z.length > 0 && (
        <div className="border-t border-line">
          <button onClick={() => setAbierto((v) => !v)} aria-expanded={abierto}
            className="flex w-full items-center justify-between gap-3 px-5 py-3.5 text-left hover:bg-surface-2/50">
            <span>
              <span className="block text-[14px] font-medium">Controles y prevención</span>
              <span className="block text-[12px] text-muted">{z.length} códigos Z · {z.reduce((s, g) => s + g.conteo, 0)} atenciones</span>
            </span>
            <ChevronDown size={18} strokeWidth={1.8} className={cn("shrink-0 text-muted transition-transform", abierto && "rotate-180")} />
          </button>
          <AnimatePresence initial={false}>
            {abierto && (
              <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease }} className="divide-y divide-line overflow-hidden border-t border-line">
                {z.map((g, i) => <FilaDx key={g.codigo} g={g} i={i} tenue />)}
              </motion.ul>
            )}
          </AnimatePresence>
        </div>
      )}
      {sinDx > 0 && (
        <p className="border-t border-line px-5 py-3 text-[12px] text-faint">{sinDx} atenciones sin diagnóstico reportado.</p>
      )}
    </Card>
  );
}

function FilaDx({ g, i, enPerfil, onAgregar, tenue }: { g: GrupoDx; i: number; enPerfil?: string; onAgregar?: () => void; tenue?: boolean }) {
  const nuevo = !tenue && !enPerfil;
  const rango = g.primera === g.ultima ? fFecha(g.primera) : `${fFecha(g.primera)} – ${fFecha(g.ultima)}`;
  return (
    <motion.li initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: Math.min(i * 0.03, 0.3) }}
      className="flex items-start gap-3 px-4 py-3.5 md:px-5">
      <span className="tabular mt-0.5 w-14 shrink-0 rounded-lg bg-surface-2 px-1.5 py-1 text-center text-[12px] font-medium text-muted">{g.codigo}</span>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <p className={cn("font-medium", tenue && "text-[14px]")}>{g.nombre}</p>
          {nuevo && <Badge tone="info">Nuevo</Badge>}
        </div>
        <p className="mt-0.5 text-[13px] text-muted">
          <span className="tabular">{g.conteo}</span> {g.conteo === 1 ? "atención" : "atenciones"} · {rango}
        </p>
        {!tenue && enPerfil && (
          <p className="mt-1 flex items-center gap-1 text-[12px] text-faint"><Check size={13} strokeWidth={1.8} /> En tus diagnósticos: {enPerfil}</p>
        )}
        {nuevo && onAgregar && (
          <Button variant="ghost" className="mt-1.5 h-8 px-2.5 text-[13px] text-accent" onClick={onAgregar}>
            <Plus size={15} strokeWidth={1.8} /> Agregar a diagnósticos
          </Button>
        )}
      </div>
    </motion.li>
  );
}
