"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { ChevronDown, Pencil, Plus, Pause, RotateCcw } from "lucide-react";
import { Badge, Button, Card, Field, Input, Segmented, Sheet, ease } from "@/components/ui";
import { useSalud, hoyISO } from "@/lib/store";
import { fFecha } from "@/lib/format";
import type { Medicamento, MomentoToma } from "@/lib/types";
import { Select, Textarea } from "./comun";

const CATEGORIAS: { value: Medicamento["categoria"]; label: string }[] = [
  { value: "cardiovascular", label: "Cardiovascular" },
  { value: "metabolico", label: "Metabólico" },
  { value: "dermatologico", label: "Dermatológico" },
  { value: "peso", label: "Peso" },
  { value: "otro", label: "Otro" },
];
const catLabel = (c: Medicamento["categoria"]) => CATEGORIAS.find((x) => x.value === c)?.label ?? c;

type Borrador = Omit<Medicamento, "id">;
const vacio = (): Borrador => ({
  nombre: "", principioActivo: "", concentracion: "", via: "Oral", posologia: "", momento: "mañana",
  categoria: "otro", prescriptor: "", inicio: hoyISO(), activo: true, notas: "",
});

export function Medicamentos() {
  const medicamentos = useSalud((s) => s.medicamentos);
  const actualizar = useSalud((s) => s.actualizar);
  const [editando, setEditando] = useState<Medicamento | "nuevo" | null>(null);
  const [verSuspendidos, setVerSuspendidos] = useState(false);
  const activos = medicamentos.filter((m) => m.activo);
  const suspendidos = medicamentos.filter((m) => !m.activo).sort((a, b) => (b.fin ?? "").localeCompare(a.fin ?? ""));

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setEditando("nuevo")}><Plus size={16} strokeWidth={1.8} /> Añadir medicamento</Button>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <AnimatePresence initial={false}>
          {activos.map((m) => (
            <motion.div key={m.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, scale: 0.97 }} transition={{ duration: 0.3, ease }}>
              <TarjetaMed m={m} onEditar={() => setEditando(m)} onSuspender={() => actualizar("medicamentos", m.id, { activo: false, fin: hoyISO() })} />
            </motion.div>
          ))}
        </AnimatePresence>
      </div>

      {suspendidos.length > 0 && (
        <div className="mt-5">
          <button onClick={() => setVerSuspendidos((v) => !v)} className="flex items-center gap-1.5 text-[14px] font-medium text-muted hover:text-ink">
            <motion.span animate={{ rotate: verSuspendidos ? 180 : 0 }} transition={{ duration: 0.25 }}><ChevronDown size={16} strokeWidth={1.8} /></motion.span>
            Suspendidos ({suspendidos.length})
          </button>
          <AnimatePresence initial={false}>
            {verSuspendidos && (
              <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.3, ease }} className="overflow-hidden">
                <Card className="mt-3 p-2">
                  <ul className="divide-y divide-line">
                    {suspendidos.map((m) => (
                      <li key={m.id} className="flex items-center gap-3 px-3 py-3">
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-[14px] font-medium">{m.nombre} <span className="font-normal text-muted">{m.concentracion}</span></p>
                          <p className="text-[12px] text-faint">
                            {m.inicio ? fFecha(m.inicio) : "Inicio sin fecha"} → {m.fin ? fFecha(m.fin) : "—"}
                          </p>
                        </div>
                        <Button variant="ghost" className="h-8 px-3 text-[13px]" onClick={() => actualizar("medicamentos", m.id, { activo: true, fin: undefined })}>
                          <RotateCcw size={14} strokeWidth={1.8} /> Reactivar
                        </Button>
                      </li>
                    ))}
                  </ul>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      <FormMedicamento abierto={editando} onClose={() => setEditando(null)} />
    </div>
  );
}

function TarjetaMed({ m, onEditar, onSuspender }: { m: Medicamento; onEditar: () => void; onSuspender: () => void }) {
  const [confirmar, setConfirmar] = useState(false);
  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-tight">{m.nombre}</h3>
          <p className="mt-0.5 text-[13px] text-muted">{m.principioActivo}</p>
        </div>
        <Badge>{catLabel(m.categoria)}</Badge>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-[13px]">
        <Dato k="Concentración" v={m.concentracion} />
        <Dato k="Vía" v={m.via} />
        <Dato k="Posología" v={m.posologia} />
        <Dato k="Momento" v={m.momento.charAt(0).toUpperCase() + m.momento.slice(1)} />
        <Dato k="Prescriptor" v={m.prescriptor || "—"} className="col-span-2" />
        {m.inicio && <Dato k="Desde" v={fFecha(m.inicio)} />}
      </dl>
      {m.notas && <p className="mt-3 rounded-xl bg-surface-2 px-3 py-2 text-[13px] text-muted">{m.notas}</p>}
      <div className="mt-auto flex justify-end gap-1 pt-4">
        <Button variant="ghost" className="h-8 px-3 text-[13px]" onClick={onEditar}><Pencil size={14} strokeWidth={1.8} /> Editar</Button>
        {confirmar ? (
          <Button variant="danger" className="h-8 px-3 text-[13px]" onClick={onSuspender} onBlur={() => setConfirmar(false)} autoFocus>
            Confirmar suspensión
          </Button>
        ) : (
          <Button variant="ghost" className="h-8 px-3 text-[13px] text-muted" onClick={() => setConfirmar(true)}><Pause size={14} strokeWidth={1.8} /> Suspender</Button>
        )}
      </div>
    </Card>
  );
}

function Dato({ k, v, className }: { k: string; v: string; className?: string }) {
  return (
    <div className={className}>
      <dt className="text-[11px] font-medium uppercase tracking-wide text-faint">{k}</dt>
      <dd className="mt-0.5">{v}</dd>
    </div>
  );
}

function FormMedicamento({ abierto, onClose }: { abierto: Medicamento | "nuevo" | null; onClose: () => void }) {
  const titulo = abierto === "nuevo" ? "Nuevo medicamento" : "Editar medicamento";
  return (
    <Sheet open={abierto != null} onClose={onClose} title={titulo}>
      {abierto != null && <CuerpoForm key={abierto === "nuevo" ? "nuevo" : abierto.id} inicial={abierto} onClose={onClose} />}
    </Sheet>
  );
}

function CuerpoForm({ inicial, onClose }: { inicial: Medicamento | "nuevo"; onClose: () => void }) {
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const [b, setB] = useState<Borrador>(() => (inicial === "nuevo" ? vacio() : { ...inicial }));
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((x) => ({ ...x, [k]: v }));
  const valido = b.nombre.trim() && b.posologia.trim();

  const guardar = () => {
    if (!valido) return;
    const limpio: Borrador = { ...b, nombre: b.nombre.trim(), prescriptor: b.prescriptor?.trim() || undefined, notas: b.notas?.trim() || undefined, inicio: b.inicio || undefined };
    if (inicial === "nuevo") agregar("medicamentos", limpio);
    else actualizar("medicamentos", inicial.id, limpio);
    onClose();
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <Field label="Nombre comercial"><Input value={b.nombre} onChange={(e) => set("nombre", e.target.value)} required autoFocus /></Field>
      <Field label="Principio activo"><Input value={b.principioActivo} onChange={(e) => set("principioActivo", e.target.value)} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Concentración"><Input value={b.concentracion} onChange={(e) => set("concentracion", e.target.value)} placeholder="5 mg" /></Field>
        <Field label="Vía"><Input value={b.via} onChange={(e) => set("via", e.target.value)} /></Field>
      </div>
      <Field label="Posología" hint="Tal como la indicó el médico."><Input value={b.posologia} onChange={(e) => set("posologia", e.target.value)} placeholder="1 tableta cada 24 h" required /></Field>
      <Field label="Momento">
        <div>
          <Segmented<MomentoToma>
            value={b.momento}
            onChange={(v) => set("momento", v)}
            options={[{ value: "mañana", label: "Mañana" }, { value: "noche", label: "Noche" }, { value: "tópico", label: "Tópico" }, { value: "otro", label: "Otro" }]}
          />
        </div>
      </Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Categoría">
          <Select value={b.categoria} onChange={(e) => set("categoria", e.target.value as Medicamento["categoria"])}>
            {CATEGORIAS.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}
          </Select>
        </Field>
        <Field label="Inicio"><Input type="date" value={b.inicio ?? ""} onChange={(e) => set("inicio", e.target.value)} /></Field>
      </div>
      <Field label="Prescriptor"><Input value={b.prescriptor ?? ""} onChange={(e) => set("prescriptor", e.target.value)} /></Field>
      <Field label="Notas"><Textarea value={b.notas ?? ""} onChange={(e) => set("notas", e.target.value)} /></Field>
      <div className="mt-1 flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={!valido}>Guardar</Button>
      </div>
    </form>
  );
}
