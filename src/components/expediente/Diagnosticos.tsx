"use client";
import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, Check, Pencil, Plus } from "lucide-react";
import { Badge, Button, Card, Empty, Field, Input, Sheet, ease } from "@/components/ui";
import { Textarea } from "./campos";
import { useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import type { Diagnostico } from "@/lib/types";
import { IlusDocumento } from "@/components/ui/ilustraciones";

const ESTADOS = ["Activo", "Crónico", "Controlado", "Controlado con fármaco", "Sospecha", "Resuelto"];
type Borrador = Omit<Diagnostico, "id"> & { id?: string };
const vacio = (): Borrador => ({ nombre: "", cie10: "", desde: "", estado: "Activo", notas: "", verificado: false });

export function Diagnosticos() {
  const dx = useSalud((s) => s.diagnosticos);
  const actualizar = useSalud((s) => s.actualizar);
  const [edit, setEdit] = useState<Borrador | null>(null);
  const sinVerificar = dx.filter((d) => !d.verificado).length;

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-[14px] text-muted">
          {dx.length} diagnósticos{sinVerificar > 0 && ` · ${sinVerificar} sin verificar contra el documento original`}
        </p>
        <Button onClick={() => setEdit(vacio())}><Plus size={16} strokeWidth={1.8} /> Añadir diagnóstico</Button>
      </div>

      {dx.length === 0 ? (
        <Card><Empty ilustracion={<IlusDocumento />} title="Sin diagnósticos registrados" /></Card>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-line">
            {dx.map((d, i) => (
              <motion.li key={d.id} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.35, ease, delay: Math.min(i * 0.03, 0.3) }} className="group px-4 py-4 md:px-5">
                <div className="flex items-start gap-3">
                  <span className="tabular mt-0.5 w-14 shrink-0 rounded-lg bg-surface-2 px-1.5 py-1 text-center text-[12px] font-medium text-muted">{d.cie10 || "—"}</span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="font-medium">{d.nombre}</p>
                      {!d.verificado && <Badge tone="warn">Sin verificar</Badge>}
                    </div>
                    <p className="mt-0.5 text-[13px] text-muted">
                      {d.estado}{d.desde && ` · desde ${fFecha(d.desde)}`}
                    </p>
                    {d.notas && <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{d.notas}</p>}
                    <div className="mt-2 flex flex-wrap gap-1.5">
                      {!d.verificado && (
                        <Button variant="ghost" className="h-8 px-2.5 text-[13px] text-accent" onClick={() => actualizar("diagnosticos", d.id, { verificado: true })}>
                          <Check size={15} strokeWidth={1.8} /> Marcar verificado
                        </Button>
                      )}
                      <Button variant="ghost" className="h-8 px-2.5 text-[13px] text-muted" onClick={() => setEdit({ ...d })}>
                        <Pencil size={14} strokeWidth={1.8} /> Editar
                      </Button>
                    </div>
                  </div>
                </div>
              </motion.li>
            ))}
          </ul>
        </Card>
      )}

      <Link href="/antecedentes" className="inline-flex items-center gap-1 self-start text-[14px] font-medium text-accent">
        Antecedentes familiares <ArrowRight size={14} strokeWidth={1.8} />
      </Link>

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar diagnóstico" : "Nuevo diagnóstico"}>
        {edit && <FormDx key={edit.id ?? "nuevo"} inicial={edit} onClose={() => setEdit(null)} />}
      </Sheet>
    </div>
  );
}

function FormDx({ inicial, onClose }: { inicial: Borrador; onClose: () => void }) {
  const { agregar, actualizar, eliminar } = useSalud();
  const [b, setB] = useState(inicial);
  const set = (c: Partial<Borrador>) => setB((x) => ({ ...x, ...c }));

  const guardar = () => {
    const datos = { ...b, nombre: b.nombre.trim(), cie10: b.cie10?.trim().toUpperCase() || undefined, desde: b.desde?.trim() || undefined, notas: b.notas?.trim() || undefined };
    delete datos.id;
    if (b.id) actualizar("diagnosticos", b.id, datos);
    else agregar("diagnosticos", datos);
    onClose();
  };

  return (
    <div className="flex flex-col gap-4">
      <Field label="Nombre"><Input value={b.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="CIE-10"><Input value={b.cie10 ?? ""} onChange={(e) => set({ cie10: e.target.value })} placeholder="I10X" className="uppercase" /></Field>
        <Field label="Desde" hint="AAAA, AAAA-MM o AAAA-MM-DD"><Input value={b.desde ?? ""} onChange={(e) => set({ desde: e.target.value })} placeholder="2023-03-04" /></Field>
      </div>
      <Field label="Estado">
        <Input list="dl-estados-dx" value={b.estado} onChange={(e) => set({ estado: e.target.value })} />
        <datalist id="dl-estados-dx">{ESTADOS.map((e) => <option key={e} value={e} />)}</datalist>
      </Field>
      <Field label="Notas"><Textarea value={b.notas ?? ""} onChange={(e) => set({ notas: e.target.value })} /></Field>
      <label className="flex items-center gap-2 text-[14px]">
        <input type="checkbox" checked={b.verificado} onChange={(e) => set({ verificado: e.target.checked })} className="size-4 accent-accent" />
        Verificado contra el documento original
      </label>
      <div className="mt-2 flex items-center justify-between gap-2">
        {b.id ? <Button variant="danger" onClick={() => { if (confirm("¿Eliminar este diagnóstico?")) { eliminar("diagnosticos", b.id!); onClose(); } }}>Eliminar</Button> : <span />}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={!b.nombre.trim() || !b.estado.trim()} onClick={guardar}>Guardar</Button>
        </div>
      </div>
    </div>
  );
}
