"use client";
import { useMemo, useState } from "react";
import { motion } from "motion/react";
import { MapPin, Pencil, Plus, UserRound } from "lucide-react";
import { Badge, Button, Card, Empty, Field, Input, Sheet, ease } from "@/components/ui";
import { Select, Textarea } from "./campos";
import { hoyISO, useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { clasificarPA } from "@/lib/health";
import { cn } from "@/lib/cn";
import type { Consulta } from "@/lib/types";
import { IlusCorazon } from "@/components/ui/ilustraciones";

const base = (e: string) => e.split(/\s[—(-]\s?|\s\(/)[0].trim();

type Borrador = Omit<Consulta, "id" | "paSis" | "paDia"> & { id?: string; paSis: string; paDia: string };
const vacio = (): Borrador => ({ fecha: hoyISO(), especialidad: "", profesional: "", lugarId: "", resumen: "", paSis: "", paDia: "" });

export function Consultas() {
  const consultas = useSalud((s) => s.consultas);
  const lugares = useSalud((s) => s.lugares);
  const [filtro, setFiltro] = useState<string>("todas");
  const [edit, setEdit] = useState<Borrador | null>(null);

  const especialidades = useMemo(() => [...new Set(consultas.map((c) => base(c.especialidad)))].sort(), [consultas]);
  const lista = useMemo(
    () => [...consultas].filter((c) => filtro === "todas" || base(c.especialidad) === filtro).sort((a, b) => b.fecha.localeCompare(a.fecha)),
    [consultas, filtro],
  );

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-4 flex gap-1.5 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:flex-wrap md:px-0">
          {["todas", ...especialidades].map((e) => (
            <button
              key={e}
              onClick={() => setFiltro(e)}
              className={cn(
                "shrink-0 rounded-full border px-3 py-1 text-[13px] font-medium transition",
                filtro === e ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-surface-2",
              )}
            >
              {e === "todas" ? "Todas" : e}
            </button>
          ))}
        </div>
        <Button onClick={() => setEdit(vacio())}><Plus size={16} strokeWidth={1.8} /> Añadir consulta</Button>
      </div>

      {lista.length === 0 ? (
        <Card><Empty ilustracion={<IlusCorazon />} title="Sin consultas" text="Registra tus citas médicas para verlas en una línea de tiempo." /></Card>
      ) : (
        <ol className="relative ml-2 border-l border-line pl-6 md:ml-3 md:pl-8">
          {lista.map((c, i) => {
            const lugar = lugares.find((l) => l.id === c.lugarId);
            const pa = c.paSis && c.paDia ? clasificarPA(c.paSis, c.paDia) : null;
            return (
              <motion.li
                key={c.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ duration: 0.4, ease, delay: Math.min(i * 0.04, 0.4) }}
                className="relative pb-8 last:pb-0"
              >
                <span className="absolute -left-[31px] top-1.5 size-3 rounded-full border-2 border-surface bg-accent ring-4 ring-bg md:-left-[39px]" />
                <p className="text-[13px] font-medium text-muted">{fFecha(c.fecha, "d 'de' MMMM yyyy")}</p>
                <Card className="group mt-2 p-4 md:p-5">
                  <div className="flex items-start justify-between gap-3">
                    <h3 className="font-semibold">{c.especialidad}</h3>
                    <button onClick={() => setEdit({ ...c, profesional: c.profesional ?? "", lugarId: c.lugarId ?? "", paSis: c.paSis ? String(c.paSis) : "", paDia: c.paDia ? String(c.paDia) : "" })} className="-m-1 rounded-full p-1.5 text-faint transition hover:bg-surface-2 hover:text-muted md:opacity-0 md:group-hover:opacity-100" aria-label="Editar consulta">
                      <Pencil size={15} strokeWidth={1.8} />
                    </button>
                  </div>
                  {(c.profesional || lugar) && (
                    <div className="mt-1 flex flex-wrap gap-x-4 gap-y-1 text-[13px] text-muted">
                      {c.profesional && <span className="flex items-center gap-1"><UserRound size={13} strokeWidth={1.8} /> {c.profesional}</span>}
                      {lugar && <span className="flex items-center gap-1"><MapPin size={13} strokeWidth={1.8} /> {lugar.nombre}</span>}
                    </div>
                  )}
                  {c.resumen && <p className="mt-2.5 text-[14px] leading-relaxed">{c.resumen}</p>}
                  {(pa || c.documentoId) && (
                    <div className="mt-3 flex flex-wrap gap-2">
                      {pa && <Badge tone="neutral"><span className="tabular">PA {c.paSis}/{c.paDia}</span> mmHg</Badge>}
                      {c.documentoId && <Badge tone="info">Desde documento</Badge>}
                    </div>
                  )}
                </Card>
              </motion.li>
            );
          })}
        </ol>
      )}

      <EditorConsulta borrador={edit} onClose={() => setEdit(null)} especialidades={especialidades} />
    </div>
  );
}

function EditorConsulta({ borrador, onClose, especialidades }: { borrador: Borrador | null; onClose: () => void; especialidades: string[] }) {
  return (
    <Sheet open={!!borrador} onClose={onClose} title={borrador?.id ? "Editar consulta" : "Nueva consulta"}>
      {borrador && <FormConsulta key={borrador.id ?? "nueva"} inicial={borrador} onClose={onClose} especialidades={especialidades} />}
    </Sheet>
  );
}

function FormConsulta({ inicial, onClose, especialidades }: { inicial: Borrador; onClose: () => void; especialidades: string[] }) {
  const { lugares, agregar, actualizar, eliminar } = useSalud();
  const [b, setB] = useState(inicial);
  const set = (c: Partial<Borrador>) => setB((x) => ({ ...x, ...c }));
  const n = (s: string) => (s.trim() ? Number(s) || undefined : undefined);

  const guardar = () => {
    const datos = {
      fecha: b.fecha, especialidad: b.especialidad.trim(), profesional: b.profesional?.trim() || undefined, lugarId: b.lugarId || undefined,
      resumen: b.resumen.trim(), paSis: n(b.paSis), paDia: n(b.paDia), documentoId: b.documentoId,
    };
    if (b.id) actualizar("consultas", b.id, datos);
    else agregar("consultas", datos);
    onClose();
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha"><Input type="date" value={b.fecha} onChange={(e) => set({ fecha: e.target.value })} /></Field>
        <Field label="Lugar">
          <Select value={b.lugarId} onChange={(e) => set({ lugarId: e.target.value })}>
            <option value="">Sin especificar</option>
            {lugares.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
          </Select>
        </Field>
      </div>
      <Field label="Especialidad">
        <Input list="dl-especialidades" value={b.especialidad} onChange={(e) => set({ especialidad: e.target.value })} placeholder="Medicina General" />
        <datalist id="dl-especialidades">{especialidades.map((e) => <option key={e} value={e} />)}</datalist>
      </Field>
      <Field label="Profesional"><Input value={b.profesional} onChange={(e) => set({ profesional: e.target.value })} /></Field>
      <Field label="Resumen"><Textarea value={b.resumen} onChange={(e) => set({ resumen: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="PA sistólica"><Input inputMode="numeric" value={b.paSis} onChange={(e) => set({ paSis: e.target.value })} placeholder="mmHg" className="tabular" /></Field>
        <Field label="PA diastólica"><Input inputMode="numeric" value={b.paDia} onChange={(e) => set({ paDia: e.target.value })} placeholder="mmHg" className="tabular" /></Field>
      </div>
      <div className="mt-2 flex items-center justify-between gap-2">
        {b.id ? (
          <Button variant="danger" onClick={() => { if (confirm("¿Eliminar esta consulta?")) { eliminar("consultas", b.id!); onClose(); } }}>Eliminar</Button>
        ) : <span />}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={!b.fecha || !b.especialidad.trim()} onClick={guardar}>Guardar</Button>
        </div>
      </div>
    </div>
  );
}
