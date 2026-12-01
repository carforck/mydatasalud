"use client";
import { useState } from "react";
import { Button, Field, Input, Sheet } from "@/components/ui";
import { hoyISO, useSalud } from "@/lib/store";
import type { Medicion } from "@/lib/types";
import { celebrar } from "@/components/ui/celebracion";
import { clasificarPA, seriePeso, ultimaPA } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import { formDesde, formVacio, validar, type Errores, type FormMedicion } from "./util";

/**
 * Hoja para crear o editar una medición.
 * `rapido` muestra solo peso, cintura y presión (registro rápido desde Inicio).
 */
export function MedicionSheet({ open, onClose, editando, rapido, onGuardado }: {
  open: boolean;
  onClose: () => void;
  editando?: Medicion | null;
  rapido?: boolean;
  onGuardado?: () => void;
}) {
  return (
    <Sheet open={open} onClose={onClose} title={editando ? "Editar medición" : rapido ? "Añadir medición" : "Nueva medición"}>
      {/* El contenido solo se monta con la hoja abierta: el estado del formulario parte limpio cada vez. */}
      <Formulario key={editando?.id ?? "nueva"} editando={editando} rapido={rapido} onClose={onClose} onGuardado={onGuardado} />
    </Sheet>
  );
}

function Formulario({ onClose, editando, rapido, onGuardado }: {
  onClose: () => void;
  editando?: Medicion | null;
  rapido?: boolean;
  onGuardado?: () => void;
}) {
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const [f, setF] = useState<FormMedicion>(() => (editando ? formDesde(editando) : formVacio(hoyISO())));
  const [err, setErr] = useState<Errores>({});
  const [porVerificar, setPorVerificar] = useState(!!editando?.porVerificar);

  const set = (k: keyof FormMedicion) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setF((x) => ({ ...x, [k]: e.target.value }));
    if (err[k] || err.general) setErr((x) => ({ ...x, [k]: undefined, general: undefined }));
  };

  const guardar = (e: React.FormEvent) => {
    e.preventDefault();
    const { errores, valores } = validar(f, hoyISO());
    if (!valores) return setErr(errores);
    if (editando) {
      actualizar("mediciones", editando.id, { ...valores, porVerificar: porVerificar || undefined });
    } else {
      const previas = useSalud.getState().mediciones;
      const meta = useSalud.getState().perfil.metaPesoKg;
      agregar("mediciones", { ...valores, fuente: "manual" });
      celebrarSiMejora(valores, previas, meta);
    }
    onGuardado?.();
    onClose();
  };

  const num = (k: keyof FormMedicion, label: string, unidad: string, ph: string, decimal = true) => (
    <Field label={`${label} (${unidad})`}>
      <Input inputMode={decimal ? "decimal" : "numeric"} value={f[k]} onChange={set(k)} placeholder={ph}
        aria-invalid={!!err[k]} className={err[k] ? "border-danger" : undefined} />
      {err[k] && <span className="text-[12px] text-danger">{err[k]}</span>}
    </Field>
  );

  return (
      <form onSubmit={guardar} className="flex flex-col gap-4" noValidate>
        <Field label="Fecha">
          <Input type="date" value={f.fecha} max={hoyISO()} onChange={set("fecha")} aria-invalid={!!err.fecha} />
          {err.fecha && <span className="text-[12px] text-danger">{err.fecha}</span>}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          {num("pesoKg", "Peso", "kg", "Ej. 108,4")}
          {num("cinturaCm", "Cintura", "cm", "Ej. 110")}
          {num("paSis", "Sistólica", "mmHg", "Ej. 128", false)}
          {num("paDia", "Diastólica", "mmHg", "Ej. 82", false)}
          {!rapido && num("fc", "Frec. cardiaca", "lpm", "Ej. 72", false)}
          {!rapido && num("grasaPct", "Grasa corporal", "%", "Ej. 32")}
        </div>
        {!rapido && (
          <Field label="Nota">
            <textarea value={f.nota} onChange={set("nota")} rows={2} placeholder="Opcional"
              className="w-full resize-none rounded-xl border border-line bg-surface px-3 py-2 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft" />
          </Field>
        )}
        {editando && (
          <label className="flex items-center gap-3 rounded-xl bg-surface-2 px-3 py-2.5">
            <span className="min-w-0 flex-1">
              <span className="block text-[14px] font-medium">Dato por verificar</span>
              <span className="block text-[12px] text-muted">Apágalo cuando confirmes el valor y la fecha con el documento original.</span>
            </span>
            <input type="checkbox" role="switch" checked={porVerificar} onChange={(e) => setPorVerificar(e.target.checked)} className="size-5 shrink-0 accent-[var(--warn)]" />
          </label>
        )}
        {err.general && <p className="text-[13px] text-danger">{err.general}</p>}
        <div className="mt-1 flex justify-end gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary">Guardar</Button>
        </div>
      </form>
  );
}

/** Celebración sobria solo cuando el nuevo registro mejora al anterior (o alcanza la meta). */
function celebrarSiMejora(v: Partial<Medicion>, previas: Medicion[], meta?: number) {
  const antPeso = seriePeso(previas).filter((m) => m.fecha <= (v.fecha ?? "9")).at(-1);
  if (v.pesoKg != null && antPeso?.pesoKg != null) {
    if (meta != null && v.pesoKg <= meta && antPeso.pesoKg > meta) {
      return celebrar("trofeo", "Meta de peso alcanzada", `${fNum(v.pesoKg, 1)} kg · meta ${fNum(meta, 0)} kg`);
    }
    const dif = antPeso.pesoKg - v.pesoKg;
    if (dif >= 0.1) return celebrar("corazon", `${fNum(dif, 1)} kg menos`, `Frente a tu registro del ${fFecha(antPeso.fecha)}`);
  }
  const antPA = ultimaPA(previas);
  if (v.paSis != null && v.paDia != null && antPA) {
    const nueva = clasificarPA(v.paSis, v.paDia);
    if (nueva.nivel < antPA.nivel) return celebrar("corazon", `Presión en rango «${nueva.etiqueta}»`, `Antes: ${antPA.sis}/${antPA.dia} (${antPA.etiqueta})`);
  }
}
