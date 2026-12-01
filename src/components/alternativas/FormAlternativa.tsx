"use client";
import { useState } from "react";
import { Button, Field, Input, Sheet } from "@/components/ui";
import { useSalud } from "@/lib/store";
import type { Alternativa } from "@/lib/types";
import { Select, Textarea } from "@/components/tratamiento/comun";
import { CRITERIOS } from "./Matriz";

type Borrador = Omit<Alternativa, "id">;

const vacio = (): Borrador => ({
  nombre: "", principioActivo: "", via: "oral", categoria: "farmaco", estadoInvima: "por verificar", registroInvima: "",
  indicacion: "", precios: [], notas: "", puntajes: Object.fromEntries(CRITERIOS.map((c) => [c.key, 3])),
});

export function FormAlternativa({ abierto, onClose }: { abierto: Alternativa | "nuevo" | null; onClose: () => void }) {
  return (
    <Sheet open={abierto != null} onClose={onClose} title={abierto === "nuevo" ? "Nueva alternativa" : "Editar alternativa"}>
      {abierto != null && <Cuerpo key={abierto === "nuevo" ? "n" : abierto.id} inicial={abierto} onClose={onClose} />}
    </Sheet>
  );
}

function Cuerpo({ inicial, onClose }: { inicial: Alternativa | "nuevo"; onClose: () => void }) {
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const eliminar = useSalud((s) => s.eliminar);
  const intervenciones = useSalud((s) => s.intervenciones);
  const nuevo = inicial === "nuevo";
  const [b, setB] = useState<Borrador>(() => (nuevo ? vacio() : { ...inicial }));
  const [precio, setPrecio] = useState({ presentacion: "", precioCop: "", rindeDias: "30" });
  const [borrar, setBorrar] = useState(false);
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((x) => ({ ...x, [k]: v }));
  const valido = b.nombre.trim() && b.indicacion.trim();

  const guardar = () => {
    if (!valido) return;
    const datos: Borrador = {
      ...b,
      nombre: b.nombre.trim(),
      principioActivo: b.principioActivo.trim() || "—",
      registroInvima: b.registroInvima?.trim() || undefined,
      notas: b.notas?.trim() || undefined,
      intervencionId: b.intervencionId || undefined,
    };
    if (nuevo) {
      const p = Number(precio.precioCop), d = Number(precio.rindeDias);
      if (precio.presentacion.trim() && p > 0 && d > 0) {
        datos.precios = [{ presentacion: precio.presentacion.trim(), precioCop: p, rindeDias: d, fuente: "manual", anno: new Date().getFullYear() }];
      }
      agregar("alternativas", datos);
    } else actualizar("alternativas", inicial.id, datos);
    onClose();
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <Field label="Nombre"><Input value={b.nombre} onChange={(e) => set("nombre", e.target.value)} required /></Field>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Principio activo"><Input value={b.principioActivo === "—" ? "" : b.principioActivo} onChange={(e) => set("principioActivo", e.target.value)} /></Field>
        <Field label="Vía">
          <Select value={b.via} onChange={(e) => set("via", e.target.value as Alternativa["via"])}>
            <option value="oral">Oral</option>
            <option value="inyectable">Inyectable</option>
            <option value="no farmacológica">No farmacológica</option>
            <option value="quirúrgica">Quirúrgica</option>
          </Select>
        </Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Categoría">
          <Select value={b.categoria} onChange={(e) => set("categoria", e.target.value as Alternativa["categoria"])}>
            <option value="farmaco">Fármaco</option>
            <option value="habito">Hábito</option>
            <option value="procedimiento">Procedimiento</option>
          </Select>
        </Field>
        <Field label="Estado INVIMA">
          <Select value={b.estadoInvima} onChange={(e) => set("estadoInvima", e.target.value as Alternativa["estadoInvima"])}>
            <option value="vigente">Vigente</option>
            <option value="sin registro">Sin registro</option>
            <option value="por verificar">Por verificar</option>
            <option value="no aplica">No aplica</option>
          </Select>
        </Field>
      </div>
      <Field label="Registro INVIMA"><Input value={b.registroInvima ?? ""} onChange={(e) => set("registroInvima", e.target.value)} /></Field>
      <Field label="Indicación"><Input value={b.indicacion} onChange={(e) => set("indicacion", e.target.value)} required /></Field>

      {nuevo && (
        <div className="rounded-2xl border border-line p-3">
          <p className="mb-3 text-[13px] font-medium">Precio de referencia <span className="font-normal text-faint">(opcional)</span></p>
          <div className="grid gap-3 sm:grid-cols-3">
            <Field label="Presentación"><Input value={precio.presentacion} onChange={(e) => setPrecio({ ...precio, presentacion: e.target.value })} /></Field>
            <Field label="Precio (COP)"><Input inputMode="numeric" value={precio.precioCop} onChange={(e) => setPrecio({ ...precio, precioCop: e.target.value.replace(/\D/g, "") })} /></Field>
            <Field label="Rinde (días)"><Input inputMode="numeric" value={precio.rindeDias} onChange={(e) => setPrecio({ ...precio, rindeDias: e.target.value.replace(/\D/g, "") })} /></Field>
          </div>
        </div>
      )}

      <Field label="Ya la probé" hint="Relaciónala con una intervención para ver el cambio de peso real.">
        <Select value={b.intervencionId ?? ""} onChange={(e) => set("intervencionId", e.target.value || undefined)}>
          <option value="">No relacionada</option>
          {intervenciones.map((i) => <option key={i.id} value={i.id}>{i.nombre}</option>)}
        </Select>
      </Field>
      <Field label="Notas"><Textarea value={b.notas ?? ""} onChange={(e) => set("notas", e.target.value)} /></Field>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <div>
          {!nuevo && (borrar
            ? <Button type="button" variant="danger" onClick={() => { eliminar("alternativas", inicial.id); onClose(); }}>Confirmar</Button>
            : <Button type="button" variant="ghost" className="text-muted" onClick={() => setBorrar(true)}>Eliminar</Button>)}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={!valido}>Guardar</Button>
        </div>
      </div>
    </form>
  );
}
