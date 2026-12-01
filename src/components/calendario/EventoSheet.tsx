"use client";
import { useState } from "react";
import { Button, Field, Input, Sheet } from "@/components/ui";
import { cn } from "@/lib/cn";
import { useSalud } from "@/lib/store";
import type { Evento } from "@/lib/types";
import { CATEGORIAS, TIPOS_EVENTO } from "./eventos";

export type Borrador = Omit<Evento, "id"> & { id?: string };

const campo =
  "w-full rounded-xl border border-line bg-surface px-3 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft";

/** Crear / editar / eliminar un evento propio. Montar con `key` para reiniciar el formulario. */
export function EventoSheet({ inicial, onClose }: { inicial: Borrador | null; onClose: () => void }) {
  return (
    <Sheet open={!!inicial} onClose={onClose} title={inicial?.id ? "Editar evento" : "Nuevo evento"}>
      {inicial && <Formulario key={inicial.id ?? "nuevo"} inicial={inicial} onClose={onClose} />}
    </Sheet>
  );
}

function Formulario({ inicial, onClose }: { inicial: Borrador; onClose: () => void }) {
  const lugares = useSalud((s) => s.lugares);
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const eliminar = useSalud((s) => s.eliminar);
  const [b, setB] = useState<Borrador>(inicial);
  const [confirmar, setConfirmar] = useState(false);
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((p) => ({ ...p, [k]: v }));

  const valido = b.titulo.trim() && b.fecha;
  const guardar = () => {
    if (!valido) return;
    const datos: Omit<Evento, "id"> = {
      titulo: b.titulo.trim(),
      tipo: b.tipo,
      fecha: b.fecha,
      hora: b.hora || undefined,
      lugarId: b.lugarId || undefined,
      notas: b.notas?.trim() || undefined,
    };
    if (b.id) actualizar("eventos", b.id, datos);
    else agregar("eventos", datos);
    onClose();
  };

  return (
    <form onSubmit={(e) => { e.preventDefault(); guardar(); }} className="flex flex-col gap-4">
      <Field label="Título">
        <Input autoFocus value={b.titulo} onChange={(e) => set("titulo", e.target.value)} placeholder="Ej.: Control con medicina interna" />
      </Field>
      <div className="flex flex-col gap-1.5">
        <span className="text-[13px] font-medium text-muted">Tipo</span>
        <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
          {TIPOS_EVENTO.map((t) => (
            <button key={t} type="button" onClick={() => set("tipo", t)} aria-pressed={b.tipo === t}
              className={cn(
                "flex h-9 items-center justify-center gap-1.5 rounded-xl border text-[13px] font-medium transition-colors",
                b.tipo === t ? "border-ink/80 bg-surface-2 text-ink" : "border-line text-muted hover:bg-surface-2",
              )}>
              <span className="size-2 rounded-full" style={{ background: CATEGORIAS[t].color }} />
              {CATEGORIAS[t].label}
            </button>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Fecha">
          <Input type="date" value={b.fecha} onChange={(e) => set("fecha", e.target.value)} required />
        </Field>
        <Field label="Hora" hint="Opcional">
          <Input type="time" value={b.hora ?? ""} onChange={(e) => set("hora", e.target.value)} />
        </Field>
      </div>
      <Field label="Lugar">
        <select value={b.lugarId ?? ""} onChange={(e) => set("lugarId", e.target.value)} className={cn(campo, "h-10 appearance-none")}>
          <option value="">Sin lugar</option>
          {lugares.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
        </select>
      </Field>
      <Field label="Notas">
        <textarea value={b.notas ?? ""} onChange={(e) => set("notas", e.target.value)} rows={3} placeholder="Qué llevar, ayuno, órdenes…"
          className={cn(campo, "resize-none py-2.5 placeholder:text-faint")} />
      </Field>
      <div className="mt-1 flex items-center gap-2">
        {b.id && (
          confirmar ? (
            <Button type="button" variant="danger" onClick={() => { eliminar("eventos", b.id!); onClose(); }}>Confirmar</Button>
          ) : (
            <Button type="button" variant="ghost" className="text-danger" onClick={() => setConfirmar(true)}>Eliminar</Button>
          )
        )}
        <Button type="button" variant="ghost" className="ml-auto" onClick={onClose}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={!valido}>Guardar</Button>
      </div>
    </form>
  );
}
