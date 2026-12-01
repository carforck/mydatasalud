"use client";
import { useState } from "react";
import { ArrowUpRight, Building2, Dumbbell, FlaskConical, Hospital, MapPin, Pencil, Pill, Plus } from "lucide-react";
import { Button, Card, Empty, Field, Input, Sheet } from "@/components/ui";
import { Select } from "./campos";
import { useSalud } from "@/lib/store";
import type { Lugar } from "@/lib/types";
import { IlusUbicacion } from "@/components/ui/ilustraciones";

const TIPOS: { v: Lugar["tipo"]; l: string; icon: typeof Hospital }[] = [
  { v: "ips", l: "IPS", icon: Building2 },
  { v: "clinica", l: "Clínicas", icon: Hospital },
  { v: "laboratorio", l: "Laboratorios", icon: FlaskConical },
  { v: "farmacia", l: "Farmacias", icon: Pill },
  { v: "gimnasio", l: "Gimnasios", icon: Dumbbell },
  { v: "otro", l: "Otros", icon: MapPin },
];
const SINGULAR: Record<Lugar["tipo"], string> = { ips: "IPS", clinica: "Clínica", laboratorio: "Laboratorio", farmacia: "Farmacia", gimnasio: "Gimnasio", otro: "Otro" };

type Borrador = Omit<Lugar, "id"> & { id?: string };

export const urlMapa = (l: Pick<Lugar, "nombre" | "direccion" | "ciudad">) =>
  `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent([l.nombre, l.direccion, l.ciudad].filter(Boolean).join(", "))}`;

export function Lugares() {
  const lugares = useSalud((s) => s.lugares);
  const consultas = useSalud((s) => s.consultas);
  const labs = useSalud((s) => s.laboratorios);
  const estudios = useSalud((s) => s.estudios);
  const ciudad = useSalud((s) => s.perfil.ciudad);
  const [edit, setEdit] = useState<Borrador | null>(null);

  const conteo = (id: string) => ({
    c: consultas.filter((x) => x.lugarId === id).length,
    e: labs.filter((x) => x.lugarId === id).length + estudios.filter((x) => x.lugarId === id).length,
  });

  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">
        <Button onClick={() => setEdit({ nombre: "", tipo: "ips", ciudad: ciudad.replace(/ de Indias$/, ""), direccion: "" })}><Plus size={16} strokeWidth={1.8} /> Añadir lugar</Button>
      </div>
      {lugares.length === 0 && <Card><Empty ilustracion={<IlusUbicacion />} title="Sin lugares" /></Card>}
      {TIPOS.map(({ v, l, icon: Icon }) => {
        const grupo = lugares.filter((x) => x.tipo === v);
        if (!grupo.length) return null;
        return (
          <section key={v}>
            <h3 className="mb-2.5 text-[13px] font-semibold uppercase tracking-wide text-faint">{l}</h3>
            <div className="grid gap-3 md:grid-cols-2">
              {grupo.map((x) => {
                const n = conteo(x.id);
                const partes = [n.c && `${n.c} ${n.c === 1 ? "consulta" : "consultas"}`, n.e && `${n.e} ${n.e === 1 ? "examen" : "exámenes"}`].filter(Boolean);
                return (
                  <Card key={x.id} className="group flex items-start gap-3 p-4">
                    <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted"><Icon size={17} strokeWidth={1.8} /></div>
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{x.nombre}</p>
                      <p className="text-[13px] text-muted">{[x.direccion, x.ciudad].filter(Boolean).join(" · ")}</p>
                      <p className="mt-1 text-[12px] text-faint">{partes.length ? partes.join(" · ") : "Sin registros asociados"}</p>
                      <a href={urlMapa(x)} target="_blank" rel="noopener noreferrer" className="mt-2 inline-flex items-center gap-1 text-[13px] font-medium text-accent hover:underline">
                        Abrir en mapa <ArrowUpRight size={14} strokeWidth={1.8} />
                      </a>
                    </div>
                    <button onClick={() => setEdit({ ...x, direccion: x.direccion ?? "" })} className="rounded-full p-1.5 text-faint transition hover:bg-surface-2 hover:text-muted md:opacity-0 md:group-hover:opacity-100" aria-label="Editar lugar">
                      <Pencil size={15} strokeWidth={1.8} />
                    </button>
                  </Card>
                );
              })}
            </div>
          </section>
        );
      })}

      <Sheet open={!!edit} onClose={() => setEdit(null)} title={edit?.id ? "Editar lugar" : "Nuevo lugar"}>
        {edit && <FormLugar key={edit.id ?? "nuevo"} inicial={edit} onClose={() => setEdit(null)} enUso={edit.id ? Object.values(conteo(edit.id)).some(Boolean) : false} />}
      </Sheet>
    </div>
  );
}

function FormLugar({ inicial, onClose, enUso }: { inicial: Borrador; onClose: () => void; enUso: boolean }) {
  const { agregar, actualizar, eliminar } = useSalud();
  const [b, setB] = useState(inicial);
  const set = (c: Partial<Borrador>) => setB((x) => ({ ...x, ...c }));
  const guardar = () => {
    const datos = { nombre: b.nombre.trim(), tipo: b.tipo, ciudad: b.ciudad.trim(), direccion: b.direccion?.trim() || undefined };
    if (b.id) actualizar("lugares", b.id, datos);
    else agregar("lugares", datos);
    onClose();
  };
  return (
    <div className="flex flex-col gap-4">
      <Field label="Nombre"><Input value={b.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo">
          <Select value={b.tipo} onChange={(e) => set({ tipo: e.target.value as Lugar["tipo"] })}>
            {TIPOS.map((t) => <option key={t.v} value={t.v}>{SINGULAR[t.v]}</option>)}
          </Select>
        </Field>
        <Field label="Ciudad"><Input value={b.ciudad} onChange={(e) => set({ ciudad: e.target.value })} /></Field>
      </div>
      <Field label="Dirección"><Input value={b.direccion ?? ""} onChange={(e) => set({ direccion: e.target.value })} /></Field>
      <div className="mt-2 flex items-center justify-between gap-2">
        {b.id ? (
          <Button
            variant="danger"
            disabled={enUso}
            title={enUso ? "Tiene registros asociados" : undefined}
            onClick={() => { if (confirm("¿Eliminar este lugar?")) { eliminar("lugares", b.id!); onClose(); } }}
          >
            Eliminar
          </Button>
        ) : <span />}
        <div className="flex gap-2">
          <Button variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button variant="primary" disabled={!b.nombre.trim()} onClick={guardar}>Guardar</Button>
        </div>
      </div>
    </div>
  );
}
