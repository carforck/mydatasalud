"use client";
// Hoja para revisar un resultado marcado "por verificar": corregir valor o fecha y marcarlo como verificado.
import { useState } from "react";
import { Check } from "lucide-react";
import { Button, Field, Input, Sheet } from "@/components/ui";
import { hoyISO, useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { nombreAnalito, numero } from "./datos";

export interface ObjetivoVerificar { labId: string; analito: string }

export function VerificarSheet({ objetivo, onClose }: { objetivo: ObjetivoVerificar | null; onClose: () => void }) {
  return (
    <Sheet open={!!objetivo} onClose={onClose} title={objetivo ? `Revisar ${nombreAnalito(objetivo.analito).toLowerCase()}` : "Revisar dato"}>
      {objetivo && <Formulario key={`${objetivo.labId}-${objetivo.analito}`} objetivo={objetivo} onClose={onClose} />}
    </Sheet>
  );
}

function Formulario({ objetivo, onClose }: { objetivo: ObjetivoVerificar; onClose: () => void }) {
  const lab = useSalud((s) => s.laboratorios.find((l) => l.id === objetivo.labId));
  const actualizar = useSalud((s) => s.actualizar);
  const r = lab?.resultados.find((x) => x.analito === objetivo.analito);
  const [valor, setValor] = useState(r ? String(r.valor).replace(".", ",") : "");
  const [fecha, setFecha] = useState(lab?.fecha ?? "");
  if (!lab || !r) return <p className="text-[14px] text-muted">No se encontró el resultado.</p>;

  const n = numero(valor);
  const valido = n != null && !!fecha;

  const guardar = (verificado: boolean) => {
    if (!valido) return;
    actualizar("laboratorios", lab.id, {
      fecha,
      resultados: lab.resultados.map((x) => (x.analito === r.analito ? { ...x, valor: n, porVerificar: verificado ? undefined : x.porVerificar } : x)),
    });
    onClose();
  };

  return (
    <div className="flex flex-col gap-4">
      {r.interpretacion && <p className="rounded-xl bg-warn-soft px-3 py-2 text-[13px] text-warn">{r.interpretacion}</p>}
      <div className="grid grid-cols-2 gap-3">
        <Field label={`Valor${r.unidad ? ` (${r.unidad})` : ""}`}>
          <Input inputMode="decimal" value={valor} onChange={(e) => setValor(e.target.value)} className="tabular" aria-invalid={n == null} />
        </Field>
        <Field label="Fecha de la toma" hint={lab.resultados.length > 1 ? `Cambia la fecha de los ${lab.resultados.length} resultados de esta toma` : undefined}>
          <Input type="date" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} />
        </Field>
      </div>
      <p className="text-[13px] text-muted">Registrado: {String(r.valor).replace(".", ",")} {r.unidad} · {fFecha(lab.fecha)}. Compáralo con el documento original del laboratorio.</p>
      <div className="mt-1 flex flex-wrap justify-end gap-2">
        <Button variant="ghost" onClick={() => guardar(false)} disabled={!valido}>Guardar sin verificar</Button>
        <Button variant="primary" onClick={() => guardar(true)} disabled={!valido}><Check size={16} strokeWidth={1.8} /> Marcar verificado</Button>
      </div>
    </div>
  );
}
