"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, Field, Input, Sheet, ease } from "@/components/ui";
import { useSalud, hoyISO } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { EtapaDosis, Intervencion } from "@/lib/types";
import { Select, Textarea, diasEntre } from "./comun";

export const TIPOS: { value: Intervencion["tipo"]; label: string }[] = [
  { value: "farmaco", label: "Fármaco" },
  { value: "ejercicio", label: "Ejercicio" },
  { value: "dieta", label: "Dieta" },
  { value: "programa", label: "Programa" },
  { value: "otro", label: "Otro" },
];
export const tipoLabel = (t: Intervencion["tipo"]) => TIPOS.find((x) => x.value === t)?.label ?? t;

/** Etapas ordenadas, índice de la actual y la siguiente (con días restantes). */
export function estadoEtapas(etapas: EtapaDosis[], hoy = hoyISO()) {
  const orden = [...etapas].filter((e) => e.inicio).sort((a, b) => a.inicio.localeCompare(b.inicio));
  let actual = -1;
  orden.forEach((e, i) => { if (e.inicio <= hoy) actual = i; });
  if (actual >= 0 && orden[actual].fin && orden[actual].fin! < hoy) actual = -1;
  const sig = orden.findIndex((e) => e.inicio > hoy);
  return { orden, actual, siguiente: sig, diasSiguiente: sig >= 0 ? diasEntre(hoy, orden[sig].inicio) : null };
}

export function Intervenciones() {
  const intervenciones = useSalud((s) => s.intervenciones);
  const [editando, setEditando] = useState<Intervencion | "nuevo" | null>(null);
  const hoy = hoyISO();
  const lista = [...intervenciones].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const conEtapas = lista.filter((i) => i.etapas?.length);

  return (
    <div>
      <div className="mb-3 flex justify-end">
        <Button onClick={() => setEditando("nuevo")}><Plus size={16} strokeWidth={1.8} /> Nueva intervención</Button>
      </div>
      {lista.length === 0 ? (
        <Card><p className="text-[14px] text-muted">Sin intervenciones registradas.</p></Card>
      ) : (
        <Card className="p-4 md:p-6">
          <LineaHorizontal lista={lista} hoy={hoy} onSel={setEditando} />
          <LineaVertical lista={lista} hoy={hoy} onSel={setEditando} />
        </Card>
      )}

      {conEtapas.map((i) => (
        <Card key={i.id} className="mt-4">
          <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
            <div>
              <h3 className="text-[15px] font-semibold">{i.nombre}</h3>
              <p className="text-[13px] text-muted">Esquema de dosis indicado</p>
            </div>
            <Button variant="ghost" className="h-8 px-3 text-[13px]" onClick={() => setEditando(i)}>Editar</Button>
          </div>
          <Escalado etapas={i.etapas!} />
        </Card>
      ))}

      <Sheet open={editando != null} onClose={() => setEditando(null)} title={editando === "nuevo" ? "Nueva intervención" : "Editar intervención"}>
        {editando != null && <FormIntervencion key={editando === "nuevo" ? "n" : editando.id} inicial={editando} onClose={() => setEditando(null)} />}
      </Sheet>
    </div>
  );
}

/* ── Línea de tiempo (escritorio): barras tipo Gantt ─────────────────── */
function LineaHorizontal({ lista, hoy, onSel }: { lista: Intervencion[]; hoy: string; onSel: (i: Intervencion) => void }) {
  const min = lista[0].inicio;
  const max = lista.reduce((m, i) => (i.fin && i.fin > m ? i.fin : m), hoy);
  const total = Math.max(diasEntre(min, max), 1);
  const pos = (d: string) => (diasEntre(min, d) / total) * 100;
  const anios: number[] = [];
  for (let y = Number(min.slice(0, 4)) + 1; y <= Number(max.slice(0, 4)); y++) anios.push(y);

  return (
    <div className="hidden md:block">
      <div className="relative ml-[220px] h-5 text-[11px] text-faint">
        {anios.map((y) => (
          <span key={y} className="absolute -translate-x-1/2 tabular" style={{ left: `${pos(`${y}-01-01`)}%` }}>{y}</span>
        ))}
        <span className="absolute right-0 text-accent">Hoy</span>
      </div>
      <div className="relative">
        <div className="pointer-events-none absolute inset-y-0 left-[220px] right-0">
          {anios.map((y) => <span key={y} className="absolute inset-y-0 w-px bg-line" style={{ left: `${pos(`${y}-01-01`)}%` }} />)}
          <span className="absolute inset-y-0 w-px bg-accent/50" style={{ left: `${pos(hoy)}%` }} />
        </div>
        {lista.map((i, idx) => {
          const fin = i.fin ?? hoy;
          const izq = pos(i.inicio);
          const ancho = Math.max(pos(fin) - izq, 0.8);
          return (
            <button key={i.id} onClick={() => onSel(i)} className="group flex w-full items-center py-1.5 text-left">
              <span className="w-[220px] shrink-0 pr-4">
                <span className="block truncate text-[14px] font-medium group-hover:text-accent">{i.nombre}</span>
                <span className="block text-[12px] text-faint">{tipoLabel(i.tipo)} · {fFecha(i.inicio, "MMM yyyy")}{i.fin ? ` – ${fFecha(i.fin, "MMM yyyy")}` : ""}</span>
              </span>
              <span className="relative h-7 flex-1">
                <motion.span
                  className={cn("absolute inset-y-1 origin-left rounded-full", i.fin ? "bg-surface-2" : "bg-accent-soft")}
                  style={{ left: `${izq}%`, width: `${ancho}%` }}
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.6, delay: idx * 0.06, ease }}
                >
                  {i.etapas?.length ? <EtapasEnBarra i={i} hoy={hoy} /> : null}
                  {!i.fin && <span className="absolute right-0 top-1/2 h-2.5 w-2.5 -translate-y-1/2 translate-x-1/2 rounded-full border-2 border-surface bg-accent" />}
                </motion.span>
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function EtapasEnBarra({ i, hoy }: { i: Intervencion; hoy: string }) {
  const fin = i.fin ?? hoy;
  const total = Math.max(diasEntre(i.inicio, fin), 1);
  const { orden } = estadoEtapas(i.etapas!, hoy);
  return (
    <>
      {orden.slice(1).map((e) => {
        const p = (diasEntre(i.inicio, e.inicio) / total) * 100;
        return p > 0 && p < 100 ? <span key={e.inicio} className="absolute inset-y-1 w-px bg-accent/50" style={{ left: `${p}%` }} /> : null;
      })}
    </>
  );
}

/* ── Línea de tiempo (móvil): vertical ───────────────────────────────── */
function LineaVertical({ lista, hoy, onSel }: { lista: Intervencion[]; hoy: string; onSel: (i: Intervencion) => void }) {
  return (
    <ol className="relative md:hidden">
      <span className="absolute bottom-3 left-[7px] top-3 w-px bg-line" />
      {[...lista].reverse().map((i) => {
        const activa = !i.fin || i.fin >= hoy;
        return (
          <li key={i.id}>
            <button onClick={() => onSel(i)} className="relative flex w-full gap-4 py-3 text-left">
              <span className={cn("relative z-10 mt-1 h-[15px] w-[15px] shrink-0 rounded-full border-2 border-surface", activa ? "bg-accent" : "bg-faint")} />
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-medium">{i.nombre}</span>
                <span className="mt-0.5 flex flex-wrap items-center gap-2 text-[12px] text-muted">
                  <Badge tone={activa ? "accent" : "neutral"}>{tipoLabel(i.tipo)}</Badge>
                  {fFecha(i.inicio)} {i.fin ? `→ ${fFecha(i.fin)}` : "→ en curso"}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ol>
  );
}

/* ── Esquema de escalado ─────────────────────────────────────────────── */
export function Escalado({ etapas }: { etapas: EtapaDosis[] }) {
  const { orden, actual, siguiente, diasSiguiente } = estadoEtapas(etapas);
  return (
    <div>
      <ol className="flex flex-col gap-0 md:flex-row md:gap-2">
        {orden.map((e, idx) => {
          const estado = idx === actual ? "actual" : idx < actual || (actual === -1 && siguiente === -1) || (siguiente >= 0 && idx < siguiente) ? "pasada" : "futura";
          return (
            <li key={idx} className="relative flex gap-3 md:flex-1 md:flex-col md:gap-2">
              <div className="flex flex-col items-center md:flex-row">
                <motion.span
                  className={cn(
                    "z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold tabular",
                    estado === "actual" ? "bg-accent text-bg" : estado === "pasada" ? "bg-accent-soft text-accent" : "border border-line bg-surface text-muted",
                  )}
                  initial={{ scale: 0.6, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ delay: idx * 0.07, duration: 0.35, ease }}
                >
                  {idx + 1}
                </motion.span>
                {idx < orden.length - 1 && <span className={cn("w-px flex-1 md:h-px md:w-auto md:flex-1", estado === "futura" ? "bg-line" : "bg-accent/40")} />}
              </div>
              <div className={cn("pb-4 md:pb-0", estado === "actual" && "rounded-xl")}>
                <p className={cn("text-[15px] font-semibold", estado === "futura" && "text-muted")}>{e.dosis || "—"}</p>
                <p className="text-[12px] text-faint">{fFecha(e.inicio)}{e.fin ? ` – ${fFecha(e.fin)}` : ""}</p>
                {estado === "actual" && <Badge tone="accent" className="mt-1">Etapa actual</Badge>}
              </div>
            </li>
          );
        })}
      </ol>
      {siguiente >= 0 && diasSiguiente != null && (
        <p className="mt-4 rounded-xl bg-surface-2 px-3 py-2 text-[13px] text-muted">
          Siguiente cambio: <span className="font-medium text-ink">{orden[siguiente].dosis}</span> el {fFecha(orden[siguiente].inicio)} ·{" "}
          <span className="tabular font-medium text-ink">{diasSiguiente === 0 ? "hoy" : diasSiguiente === 1 ? "mañana" : `en ${diasSiguiente} días`}</span>
        </p>
      )}
    </div>
  );
}

/* ── Formulario ──────────────────────────────────────────────────────── */
type Borrador = Omit<Intervencion, "id">;

function FormIntervencion({ inicial, onClose }: { inicial: Intervencion | "nuevo"; onClose: () => void }) {
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const eliminar = useSalud((s) => s.eliminar);
  const [b, setB] = useState<Borrador>(() =>
    inicial === "nuevo" ? { tipo: "farmaco", nombre: "", inicio: hoyISO(), etapas: [], notas: "" } : { ...inicial, etapas: inicial.etapas ? [...inicial.etapas] : [] },
  );
  const [borrar, setBorrar] = useState(false);
  const set = <K extends keyof Borrador>(k: K, v: Borrador[K]) => setB((x) => ({ ...x, [k]: v }));
  const etapas = b.etapas ?? [];
  const setEtapa = (i: number, c: Partial<EtapaDosis>) => set("etapas", etapas.map((e, j) => (j === i ? { ...e, ...c } : e)));
  const valido = b.nombre.trim() && b.inicio && etapas.every((e) => e.dosis.trim() && e.inicio);

  const guardar = (extra?: Partial<Borrador>) => {
    if (!valido) return;
    const limpias = b.tipo === "farmaco" ? etapas.map((e) => ({ dosis: e.dosis.trim(), inicio: e.inicio, fin: e.fin || undefined })) : [];
    const datos: Borrador = { ...b, nombre: b.nombre.trim(), fin: b.fin || undefined, notas: b.notas?.trim() || undefined, etapas: limpias.length ? limpias : undefined, ...extra };
    if (inicial === "nuevo") agregar("intervenciones", datos);
    else actualizar("intervenciones", inicial.id, datos);
    onClose();
  };

  return (
    <form className="flex flex-col gap-4" onSubmit={(e) => { e.preventDefault(); guardar(); }}>
      <div className="grid grid-cols-[1fr_2fr] gap-3">
        <Field label="Tipo">
          <Select value={b.tipo} onChange={(e) => set("tipo", e.target.value as Intervencion["tipo"])}>
            {TIPOS.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
          </Select>
        </Field>
        <Field label="Nombre"><Input value={b.nombre} onChange={(e) => set("nombre", e.target.value)} required /></Field>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <Field label="Inicio"><Input type="date" value={b.inicio} onChange={(e) => set("inicio", e.target.value)} required /></Field>
        <Field label="Fin" hint="Vacío si sigue en curso."><Input type="date" value={b.fin ?? ""} onChange={(e) => set("fin", e.target.value)} /></Field>
      </div>

      {b.tipo === "farmaco" && (
        <div className="rounded-2xl border border-line p-3">
          <p className="text-[13px] font-medium">Etapas de dosis</p>
          <p className="mb-3 text-[12px] text-faint">Opcional. Escribe la dosis y las fechas tal como las indicó el médico.</p>
          <div className="flex flex-col gap-3">
            {etapas.map((e, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} className="grid grid-cols-[28px_1fr_auto] items-start gap-2">
                <span className="mt-2.5 text-center text-[12px] font-semibold text-muted tabular">{i + 1}</span>
                <div className="grid gap-2 sm:grid-cols-3">
                  <Input aria-label="Dosis" placeholder="Dosis" value={e.dosis} onChange={(ev) => setEtapa(i, { dosis: ev.target.value })} />
                  <Input aria-label="Inicio de la etapa" type="date" value={e.inicio} onChange={(ev) => setEtapa(i, { inicio: ev.target.value })} />
                  <Input aria-label="Fin de la etapa" type="date" value={e.fin ?? ""} onChange={(ev) => setEtapa(i, { fin: ev.target.value })} />
                </div>
                <button type="button" aria-label="Quitar etapa" onClick={() => set("etapas", etapas.filter((_, j) => j !== i))} className="mt-1 rounded-full p-2 text-faint hover:bg-surface-2 hover:text-danger">
                  <Trash2 size={15} strokeWidth={1.8} />
                </button>
              </motion.div>
            ))}
          </div>
          <Button type="button" variant="ghost" className="mt-2 h-8 px-3 text-[13px]" onClick={() => set("etapas", [...etapas, { dosis: "", inicio: etapas.at(-1)?.fin ?? "" }])}>
            <Plus size={14} strokeWidth={1.8} /> Añadir etapa
          </Button>
        </div>
      )}

      <Field label="Notas"><Textarea value={b.notas ?? ""} onChange={(e) => set("notas", e.target.value)} /></Field>

      <div className="mt-1 flex flex-wrap items-center justify-between gap-2">
        <div className="flex gap-1">
          {inicial !== "nuevo" && !inicial.fin && (
            <Button type="button" variant="ghost" className="text-muted" disabled={!valido} onClick={() => guardar({ fin: hoyISO() })}>Finalizar hoy</Button>
          )}
          {inicial !== "nuevo" && (
            borrar
              ? <Button type="button" variant="danger" onClick={() => { eliminar("intervenciones", inicial.id); onClose(); }}>Confirmar</Button>
              : <Button type="button" variant="ghost" className="text-muted" onClick={() => setBorrar(true)}>Eliminar</Button>
          )}
        </div>
        <div className="flex gap-2">
          <Button type="button" variant="ghost" onClick={onClose}>Cancelar</Button>
          <Button type="submit" variant="primary" disabled={!valido}>Guardar</Button>
        </div>
      </div>
    </form>
  );
}
