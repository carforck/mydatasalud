"use client";
import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import { Button, Field, Input, Sheet } from "@/components/ui";
import { Select } from "@/components/expediente/campos";
import { ANALITOS } from "@/lib/health";
import { hoyISO, useSalud } from "@/lib/store";
import type { AnalitoKey, ResultadoLab } from "@/lib/types";
import { GRUPOS, numero } from "./datos";

interface Fila { analito: string; valor: string; unidad: string }
const filaVacia = (): Fila => ({ analito: "glucosa", valor: "", unidad: ANALITOS.glucosa.unidad });

export function ResultadoSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  const lugares = useSalud((s) => s.lugares);
  const agregar = useSalud((s) => s.agregar);
  const [fecha, setFecha] = useState(hoyISO());
  const [lugarId, setLugarId] = useState("");
  const [filas, setFilas] = useState<Fila[]>([filaVacia()]);

  const validas = filas.filter((f) => numero(f.valor) != null);

  const cambiar = (i: number, c: Partial<Fila>) =>
    setFilas((fs) => fs.map((f, j) => {
      if (j !== i) return f;
      const n = { ...f, ...c };
      if (c.analito) n.unidad = ANALITOS[c.analito as AnalitoKey]?.unidad ?? n.unidad;
      return n;
    }));

  const guardar = () => {
    const resultados: ResultadoLab[] = validas.map((f) => ({ analito: f.analito, valor: numero(f.valor)!, unidad: f.unidad || undefined }));
    agregar("laboratorios", { fecha, lugarId: lugarId || undefined, resultados });
    setFilas([filaVacia()]);
    onClose();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Añadir resultado">
      <div className="flex flex-col gap-4">
        <div className="grid grid-cols-2 gap-3">
          <Field label="Fecha"><Input type="date" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} /></Field>
          <Field label="Lugar">
            <Select value={lugarId} onChange={(e) => setLugarId(e.target.value)}>
              <option value="">Sin especificar</option>
              {lugares.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
            </Select>
          </Field>
        </div>

        <div className="flex flex-col gap-2">
          <span className="text-[13px] font-medium text-muted">Resultados</span>
          {filas.map((f, i) => (
            <div key={i} className="grid grid-cols-[1fr_88px_auto] items-center gap-2 md:grid-cols-[1fr_96px_88px_auto]">
              <Select value={f.analito} onChange={(e) => cambiar(i, { analito: e.target.value })} aria-label="Analito">
                {GRUPOS.map((g) => (
                  <optgroup key={g.id} label={g.nombre}>
                    {g.analitos.map((a) => <option key={a} value={a}>{ANALITOS[a].nombre}</option>)}
                  </optgroup>
                ))}
              </Select>
              <Input inputMode="decimal" placeholder="Valor" value={f.valor} onChange={(e) => cambiar(i, { valor: e.target.value })} aria-label="Valor" className="tabular" />
              <Input value={f.unidad} onChange={(e) => cambiar(i, { unidad: e.target.value })} aria-label="Unidad" className="hidden text-[14px] md:block" />
              <button
                onClick={() => setFilas((fs) => (fs.length > 1 ? fs.filter((_, j) => j !== i) : fs))}
                className="rounded-full p-2 text-faint hover:bg-surface-2 hover:text-muted"
                aria-label="Quitar fila"
              >
                <Trash2 size={16} strokeWidth={1.8} />
              </button>
            </div>
          ))}
          <Button variant="ghost" className="self-start px-2 text-accent" onClick={() => setFilas((fs) => [...fs, filaVacia()])}>
            <Plus size={16} strokeWidth={1.8} /> Otro analito
          </Button>
        </div>

        <div className="mt-2 flex justify-end gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={!fecha || validas.length === 0} onClick={guardar}>
            Guardar {validas.length > 0 && `(${validas.length})`}
          </Button>
        </div>
      </div>
    </Sheet>
  );
}
