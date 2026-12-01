"use client";
// Hoja de un familiar: chips de un toque para las condiciones frecuentes y detalle por condición.
// Los cambios se guardan al instante (no hay botón Guardar).
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleHelp, Minus, Plus, Trash2, X } from "lucide-react";
import { Button, Field, Input, Sheet, ease } from "@/components/ui";
import { useSalud } from "@/lib/store";
import { cn } from "@/lib/cn";
import type { AntecedenteFamiliar, Familiar } from "@/lib/types";
import {
  CERTEZAS, CONDICIONES, GRUPO_COLOR, PARENTESCOS, condicionDe, etiquetaFamiliar, familiaresVisibles, grupoDe, nombreCondicion,
} from "./catalogo";

export function FamiliarSheet({ familiar, onClose }: { familiar: Familiar | null; onClose: () => void }) {
  const familiares = useSalud((s) => s.familiares);
  const visibles = familiaresVisibles(familiares);
  const titulo = familiar ? etiquetaFamiliar(visibles.find((f) => f.id === familiar.id) ?? familiar, visibles) : "";
  return (
    <Sheet open={!!familiar} onClose={onClose} title={titulo}>
      {familiar && <Contenido key={familiar.id} base={familiar} onClose={onClose} />}
    </Sheet>
  );
}

function Contenido({ base, onClose }: { base: Familiar; onClose: () => void }) {
  const familiares = useSalud((s) => s.familiares);
  const todos = useSalud((s) => s.antecedentesFamiliares);
  const { agregar, actualizar, eliminar } = useSalud.getState();
  const guardado = familiares.find((f) => f.id === base.id);
  const f = guardado ?? base;
  const propios = todos.filter((a) => a.familiarId === f.id);
  const meta = PARENTESCOS[f.parentesco];
  const [otra, setOtra] = useState("");
  const [abierto, setAbierto] = useState<string | null>(null);
  const [quitar, setQuitar] = useState(false);

  const asegurar = (cambios: Partial<Familiar> = {}) => {
    if (useSalud.getState().familiares.some((x) => x.id === f.id)) actualizar("familiares", f.id, cambios);
    else agregar("familiares", { ...f, ...cambios });
  };

  const nuevo = (condicion: string, cie10?: string) => {
    asegurar({ estado: undefined });
    const id = agregar("antecedentesFamiliares", {
      familiarId: f.id, parentesco: f.parentesco, nombreParentesco: f.nombreParentesco,
      condicion, cie10, certeza: "confirmado", creado: new Date().toISOString(),
    });
    setAbierto(id);
  };

  const alternar = (c: (typeof CONDICIONES)[number]) => {
    const ya = propios.find((a) => a.condicion === c.id);
    if (ya) eliminar("antecedentesFamiliares", ya.id);
    else nuevo(c.id, c.cie10);
  };

  const agregarOtra = () => {
    const t = otra.trim();
    if (!t) return;
    nuevo(t);
    setOtra("");
  };

  const setEstado = (e: Familiar["estado"]) => asegurar({ estado: f.estado === e ? undefined : e });

  const quitarFamiliar = () => {
    propios.forEach((a) => eliminar("antecedentesFamiliares", a.id));
    if (guardado) eliminar("familiares", f.id);
    onClose();
  };

  const otras = propios.filter((a) => !condicionDe(a.condicion));

  return (
    <div className="flex flex-col gap-5 pb-2">
      {f.parentesco === "otro" && (
        <Field label="Parentesco" hint="Solo el parentesco, sin nombres.">
          <Input value={f.nombreParentesco ?? ""} placeholder="p. ej. sobrino, bisabuela" maxLength={40}
            onChange={(e) => {
              asegurar({ nombreParentesco: e.target.value });
              propios.forEach((a) => actualizar("antecedentesFamiliares", a.id, { nombreParentesco: e.target.value }));
            }} />
        </Field>
      )}

      {/* Estado sin condiciones */}
      <div className="grid grid-cols-2 gap-2">
        <BotonEstado activo={f.estado === "sin_antecedentes"} disabled={propios.length > 0} onClick={() => setEstado("sin_antecedentes")}
          icon={<Check size={16} strokeWidth={2} />} tono="accent">Sin antecedentes conocidos</BotonEstado>
        <BotonEstado activo={f.estado === "no_se"} disabled={propios.length > 0} onClick={() => setEstado("no_se")}
          icon={<CircleHelp size={16} strokeWidth={2} />} tono="neutral">No sé</BotonEstado>
      </div>

      {/* Chips de condiciones */}
      <div>
        <p className="mb-2 text-[13px] font-medium text-muted">Toca lo que haya tenido o tenga</p>
        <div className="flex flex-wrap gap-2">
          {CONDICIONES.map((c) => {
            const on = propios.some((a) => a.condicion === c.id);
            return (
              <motion.button key={c.id} type="button" whileTap={{ scale: 0.95 }} onClick={() => alternar(c)} aria-pressed={on}
                className={cn("inline-flex min-h-9 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[14px] transition-colors",
                  on ? "border-accent bg-accent-soft font-medium text-accent" : "border-line bg-surface text-ink active:bg-surface-2")}>
                <span className={cn("size-2 shrink-0 rounded-full", GRUPO_COLOR[c.grupo])} />
                {c.label}
                {on && <Check size={14} strokeWidth={2.2} />}
              </motion.button>
            );
          })}
        </div>
        <div className="mt-3 flex gap-2">
          <Input value={otra} onChange={(e) => setOtra(e.target.value)} placeholder="Otra…" maxLength={60}
            onKeyDown={(e) => { if (e.key === "Enter") { e.preventDefault(); agregarOtra(); } }} aria-label="Otra condición" />
          <Button type="button" onClick={agregarOtra} disabled={!otra.trim()} className="h-10 shrink-0"><Plus size={16} strokeWidth={1.8} /> Añadir</Button>
        </div>
        {otras.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-2">
            {otras.map((a) => (
              <span key={a.id} className="inline-flex min-h-9 items-center gap-1.5 rounded-full border border-accent bg-accent-soft py-1 pl-3 pr-1 text-[14px] font-medium text-accent">
                <span className={cn("size-2 rounded-full", GRUPO_COLOR.otro)} />{a.condicion}
                <button type="button" onClick={() => eliminar("antecedentesFamiliares", a.id)} className="grid size-7 place-items-center rounded-full hover:bg-surface/60" aria-label={`Quitar ${a.condicion}`}>
                  <X size={14} strokeWidth={2} />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Detalle por condición */}
      {propios.length > 0 && (
        <div className="flex flex-col gap-2">
          <p className="text-[13px] font-medium text-muted">Detalles (opcionales)</p>
          {propios.map((a) => (
            <Detalle key={a.id} a={a} abierto={abierto === a.id} onAbrir={() => setAbierto(abierto === a.id ? null : a.id)}
              cambiar={(c) => actualizar("antecedentesFamiliares", a.id, c)} quitar={() => eliminar("antecedentesFamiliares", a.id)} />
          ))}
        </div>
      )}

      {meta.multiple && (
        <div className="border-t border-line pt-4">
          {quitar ? (
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[14px] text-muted">¿Quitar a este familiar y sus datos?</p>
              <div className="flex gap-2">
                <Button variant="ghost" onClick={() => setQuitar(false)}>Cancelar</Button>
                <Button variant="danger" onClick={quitarFamiliar}>Quitar</Button>
              </div>
            </div>
          ) : (
            <Button variant="ghost" className="px-2 text-danger" onClick={() => setQuitar(true)}><Trash2 size={15} strokeWidth={1.8} /> Quitar familiar</Button>
          )}
        </div>
      )}
    </div>
  );
}

function BotonEstado({ activo, disabled, onClick, icon, tono, children }: {
  activo: boolean; disabled: boolean; onClick: () => void; icon: React.ReactNode; tono: "accent" | "neutral"; children: React.ReactNode;
}) {
  return (
    <motion.button type="button" whileTap={disabled ? undefined : { scale: 0.97 }} onClick={onClick} disabled={disabled} aria-pressed={activo}
      className={cn("flex min-h-12 items-center justify-center gap-2 rounded-2xl border px-3 py-2 text-center text-[14px] font-medium leading-tight transition-colors disabled:opacity-40",
        activo ? (tono === "accent" ? "border-accent bg-accent-soft text-accent" : "border-ink/30 bg-surface-2 text-ink") : "border-line bg-surface text-muted")}>
      {icon}{children}
    </motion.button>
  );
}

function Detalle({ a, abierto, onAbrir, cambiar, quitar }: {
  a: AntecedenteFamiliar; abierto: boolean; onAbrir: () => void; cambiar: (c: Partial<AntecedenteFamiliar>) => void; quitar: () => void;
}) {
  const resumen = [
    a.edadDiagnostico != null && `${a.edadDiagnostico} años`,
    CERTEZAS.find((c) => c.value === a.certeza)?.label,
    a.causaFallecimiento ? `falleció por esto${a.edadFallecimiento != null ? ` (${a.edadFallecimiento})` : ""}` : a.fallecio ? "falleció por otra causa" : null,
  ].filter(Boolean).join(" · ");
  const muerte = a.causaFallecimiento ? "esto" : a.fallecio ? "otra" : "no";

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <button type="button" onClick={onAbrir} aria-expanded={abierto} className="flex w-full items-center gap-3 px-4 py-3 text-left active:bg-surface-2">
        <span className={cn("size-2.5 shrink-0 rounded-full", GRUPO_COLOR[grupoDe(a.condicion)])} />
        <span className="min-w-0 flex-1">
          <span className="block text-[15px] font-medium">{nombreCondicion(a)}</span>
          <span className="block truncate text-[12px] text-muted">{resumen}</span>
        </span>
        <motion.span animate={{ rotate: abierto ? 45 : 0 }} transition={{ duration: 0.2 }} className="text-faint"><Plus size={18} strokeWidth={1.8} /></motion.span>
      </button>
      <AnimatePresence initial={false}>
        {abierto && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.28, ease }}>
            <div className="flex flex-col gap-4 border-t border-line px-4 pb-4 pt-3">
              {a.condicion === "cancer" && (
                <Field label="Tipo de cáncer">
                  <Input value={a.detalle ?? ""} placeholder="p. ej. colon, mama, próstata" maxLength={50} onChange={(e) => cambiar({ detalle: e.target.value || undefined })} />
                </Field>
              )}
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted">Edad aproximada al diagnóstico</span>
                <Edad valor={a.edadDiagnostico} onChange={(v) => cambiar({ edadDiagnostico: v })} etiqueta="Edad al diagnóstico" />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted">Certeza</span>
                <Opciones id={`c-${a.id}`} value={a.certeza} onChange={(v) => cambiar({ certeza: v })} options={CERTEZAS} />
              </div>
              <div className="flex flex-col gap-1.5">
                <span className="text-[13px] font-medium text-muted">¿Falleció?</span>
                <Opciones id={`m-${a.id}`} value={muerte} options={[{ value: "no", label: "No" }, { value: "esto", label: "Por esto" }, { value: "otra", label: "Otra causa" }]}
                  onChange={(v) => cambiar(v === "no" ? { fallecio: undefined, causaFallecimiento: undefined, edadFallecimiento: undefined }
                    : { fallecio: true, causaFallecimiento: v === "esto" ? true : undefined })} />
              </div>
              {a.fallecio && (
                <div className="flex flex-col gap-1.5">
                  <span className="text-[13px] font-medium text-muted">Edad al fallecer</span>
                  <Edad valor={a.edadFallecimiento} onChange={(v) => cambiar({ edadFallecimiento: v })} etiqueta="Edad al fallecer" />
                </div>
              )}
              <Field label="Nota">
                <Input value={a.notas ?? ""} placeholder="Opcional" maxLength={140} onChange={(e) => cambiar({ notas: e.target.value || undefined })} />
              </Field>
              <Button variant="ghost" className="self-start px-2 text-danger" onClick={quitar}><Trash2 size={15} strokeWidth={1.8} /> Quitar condición</Button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Control rápido de edad: −5 / valor editable / +5, más "?" para borrarla. */
function Edad({ valor, onChange, etiqueta }: { valor?: number; onChange: (v?: number) => void; etiqueta: string }) {
  const paso = (d: number) => onChange(Math.min(110, Math.max(0, (valor ?? 50) + (valor == null ? 0 : d))));
  return (
    <div className="flex items-center gap-2">
      <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => paso(-5)} className="grid size-10 place-items-center rounded-full bg-surface-2 text-ink" aria-label="Restar 5 años">
        <Minus size={18} strokeWidth={2} />
      </motion.button>
      <input type="number" inputMode="numeric" min={0} max={110} value={valor ?? ""} placeholder="—" aria-label={etiqueta}
        onChange={(e) => { const n = parseInt(e.target.value, 10); onChange(Number.isFinite(n) ? Math.min(110, Math.max(0, n)) : undefined); }}
        className="h-10 w-20 rounded-xl border border-line bg-surface text-center text-[17px] font-semibold tabular outline-none focus:border-accent focus:ring-4 focus:ring-accent-soft" />
      <motion.button type="button" whileTap={{ scale: 0.9 }} onClick={() => paso(5)} className="grid size-10 place-items-center rounded-full bg-surface-2 text-ink" aria-label="Sumar 5 años">
        <Plus size={18} strokeWidth={2} />
      </motion.button>
      <span className="text-[13px] text-muted">años</span>
      {valor != null && (
        <button type="button" onClick={() => onChange(undefined)} className="ml-auto text-[13px] font-medium text-muted">No sé</button>
      )}
    </div>
  );
}

/** Segmentado local (layoutId propio por instancia, para varias en la misma hoja). */
function Opciones<T extends string>({ id, value, onChange, options }: { id: string; value: T; onChange: (v: T) => void; options: readonly { value: T; label: string }[] }) {
  return (
    <div className="grid rounded-full bg-surface-2 p-1" style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0, 1fr))` }}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className="relative rounded-full px-2 py-1.5 text-[13px] font-medium">
          {value === o.value && (
            <motion.span layoutId={`op-${id}`} className="absolute inset-0 rounded-full bg-surface shadow-sm" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />
          )}
          <span className={cn("relative", value === o.value ? "text-ink" : "text-muted")}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}
