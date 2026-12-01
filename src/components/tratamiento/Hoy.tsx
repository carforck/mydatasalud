"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Ban, CheckCheck, ChevronRight, Clock3, Flame, PackageX, RotateCcw, Check } from "lucide-react";
import { Button, Card, Input, Sheet, ease } from "@/components/ui";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Medicamento, MomentoToma } from "@/lib/types";
import { HORA_RECORDATORIO, MOMENTOS, useMinuto, useTomasHoy, type EstadoToma } from "./tomas";
import { AnilloProgreso, CirculoToma, FilaDeslizable } from "./piezasHoy";
import { DosisSemanal } from "./DosisSemanal";

export { MOMENTOS };

type Tomas = ReturnType<typeof useTomasHoy>;

export function Hoy() {
  const t = useTomasHoy();
  const ahora = useMinuto();
  const [detalle, setDetalle] = useState<Medicamento | null>(null);

  if (!t.activos.length) {
    return (
      <div className="flex flex-col gap-4">
        <DosisSemanal />
        <Card><p className="text-[14px] text-muted">No hay medicamentos activos. Puedes añadirlos en la pestaña Medicamentos.</p></Card>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <Resumen t={t} />
      <DosisSemanal />
      <div className="grid grid-cols-1 items-start gap-4 lg:grid-cols-2">
        {t.grupos.map((g) => (
          <Grupo key={g.key} g={g} t={t} hora={ahora?.getHours() ?? null} onDetalle={setDetalle} />
        ))}
      </div>
      <p className="px-1 text-center text-[12px] text-faint">
        Desliza a la derecha para marcar · a la izquierda para omitir · toca el nombre para más opciones
      </p>

      <Sheet open={detalle != null} onClose={() => setDetalle(null)} title={detalle?.nombre ?? ""}>
        {detalle && <Opciones m={detalle} t={t} onClose={() => setDetalle(null)} />}
      </Sheet>
    </div>
  );
}

/* ── Resumen: anillo + racha ──────────────────────────────────────────── */
function Resumen({ t }: { t: Tomas }) {
  const faltan = t.total - t.hechas - t.omitidas;
  return (
    <Card className="flex items-center gap-4 p-4">
      <AnilloProgreso hechas={t.hechas} total={t.total} />
      <div className="min-w-0 flex-1">
        <p className="text-[13px] text-muted first-letter:uppercase">{fFecha(t.hoy, "EEEE d 'de' MMMM")}</p>
        <AnimatePresence mode="wait" initial={false}>
          <motion.p key={t.completo ? "c" : `${t.hechas}`} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2, ease }}
            className="font-display text-[19px] font-semibold leading-tight tracking-tight">
            {t.completo ? "Todo registrado hoy" : <><span className="tabular">{t.hechas}</span> de <span className="tabular">{t.total}</span> tomadas</>}
          </motion.p>
        </AnimatePresence>
        <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[13px] text-muted">
          {!t.completo && faltan > 0 && <span>{faltan === 1 ? "Falta 1" : `Faltan ${faltan}`}</span>}
          {t.omitidas > 0 && <span>{t.omitidas === 1 ? "1 omitida" : `${t.omitidas} omitidas`}</span>}
          {t.racha > 0 && (
            <span className="inline-flex items-center gap-1 text-accent">
              <Flame size={14} strokeWidth={2} /> <span className="tabular font-medium">{t.racha}</span> {t.racha === 1 ? "día completo" : "días seguidos"}
            </span>
          )}
        </p>
      </div>
    </Card>
  );
}

/* ── Grupo por momento ────────────────────────────────────────────────── */
function Grupo({ g, t, hora, onDetalle }: { g: Tomas["grupos"][number]; t: Tomas; hora: number | null; onDetalle: (m: Medicamento) => void }) {
  const Icon = g.icon;
  const topico = g.key === "tópico";
  const pendientes = g.items.filter((m) => t.estado(m) === "pendiente");
  const tomadas = g.items.filter((m) => t.estado(m) === "tomada").length;
  const limite = HORA_RECORDATORIO[g.key as MomentoToma];
  const recordar = !topico && limite != null && hora != null && hora >= limite && pendientes.length > 0;

  return (
    <section
      className={cn(
        "min-w-0 rounded-[var(--radius-card)] border bg-surface p-2 shadow-[var(--shadow-card)] transition-colors duration-500",
        recordar ? "border-warn/40" : "border-line",
      )}
    >
      <header className="flex min-h-11 items-center gap-2 px-2 pt-1">
        <span className={cn("flex size-7 items-center justify-center rounded-full", recordar ? "bg-warn-soft text-warn" : "bg-surface-2 text-muted")}>
          <Icon size={15} strokeWidth={1.9} />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-semibold leading-tight">{g.label}</h3>
          <p className={cn("text-[12px] leading-tight", recordar ? "text-warn" : "text-faint")}>
            {topico ? "Según indicación · marca al aplicar" : recordar ? `Aún sin registrar · son más de las ${limite}:00` : <span className="tabular">{tomadas} de {g.items.length}</span>}
          </p>
        </div>
        <AnimatePresence initial={false}>
          {!topico && g.items.length > 1 && pendientes.length > 0 && (
            <motion.button
              type="button"
              initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.9 }} transition={{ duration: 0.2 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => t.registrar(pendientes, true, { mensaje: `${g.label}: ${pendientes.length === 1 ? "1 tomada" : `${pendientes.length} tomadas`}` })}
              className="flex h-11 items-center gap-1.5 rounded-full bg-accent-soft px-3.5 text-[13px] font-semibold text-accent"
            >
              <CheckCheck size={16} strokeWidth={2.2} /> {pendientes.length === g.items.length ? "Tomé todos" : "Tomé los demás"}
            </motion.button>
          )}
        </AnimatePresence>
      </header>
      <ul className="mt-1 flex flex-col gap-1">
        {g.items.map((m) => (
          <li key={m.id}>
            <FilaToma m={m} estado={t.estado(m)} hora={t.deHoy.get(m.id)?.hora} topico={topico}
              onAlternar={() => t.alternar(m)}
              onDerecha={() => { if (t.estado(m) !== "tomada") t.registrar([m], true); }}
              onIzquierda={() => onDetalle(m)}
              onDetalle={() => onDetalle(m)} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function FilaToma({ m, estado, hora, topico, onAlternar, onDerecha, onIzquierda, onDetalle }: {
  m: Medicamento; estado: EstadoToma; hora?: string; topico: boolean;
  onAlternar: () => void; onDerecha: () => void; onIzquierda: () => void; onDetalle: () => void;
}) {
  return (
    <FilaDeslizable onDerecha={onDerecha} onIzquierda={onIzquierda} etiquetaDerecha={topico ? "Aplicado" : "Tomada"} etiquetaIzquierda="Omitir o más tarde">
      <div className="flex min-h-16 items-center gap-3 px-3 py-2">
        <CirculoToma estado={estado} onClick={onAlternar} nombre={m.nombre} />
        <button type="button" onClick={onDetalle} className="flex min-h-11 min-w-0 flex-1 items-center gap-2 text-left">
          <span className="min-w-0 flex-1">
            <span className={cn("block truncate text-[16px] font-medium transition-colors", estado !== "pendiente" && "text-muted", estado === "omitida" && "line-through decoration-faint")}>
              {m.nombre}
            </span>
            <span className="block truncate text-[13px] text-faint">{m.concentracion}{m.posologia ? ` · ${m.posologia}` : ""}</span>
          </span>
          <AnimatePresence mode="wait" initial={false}>
            {estado === "tomada" && hora && (
              <motion.span key="h" initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="tabular text-[13px] text-muted">{hora}</motion.span>
            )}
            {estado === "omitida" && (
              <motion.span key="o" initial={{ opacity: 0, x: 6 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }} className="rounded-full bg-surface-2 px-2 py-0.5 text-[12px] text-muted">Omitida</motion.span>
            )}
          </AnimatePresence>
          <ChevronRight size={16} strokeWidth={1.8} className="shrink-0 text-faint" />
        </button>
      </div>
    </FilaDeslizable>
  );
}

/* ── Hoja de opciones de un medicamento ───────────────────────────────── */
function Opciones({ m, t, onClose }: { m: Medicamento; t: Tomas; onClose: () => void }) {
  const estado = t.estado(m);
  const toma = t.deHoy.get(m.id);
  const hecho = (fn: () => void) => () => { fn(); onClose(); };

  return (
    <div className="flex flex-col gap-4">
      <div className="rounded-2xl bg-surface-2 px-4 py-3 text-[14px]">
        <p className="text-muted">{m.principioActivo} · {m.concentracion}</p>
        <p className="text-muted">{m.posologia}</p>
        <p className="mt-1 font-medium">
          {estado === "tomada" ? `Tomada hoy${toma?.hora ? ` a las ${toma.hora}` : ""}` : estado === "omitida" ? "Omitida hoy" : "Pendiente hoy"}
        </p>
      </div>

      {estado === "tomada" && toma && (
        <label className="flex items-center justify-between gap-3">
          <span className="text-[14px] text-muted">Hora de la toma</span>
          <Input type="time" className="h-11 w-32" defaultValue={toma.hora ?? ""} onChange={(e) => t.cambiarHora(m, e.target.value)} />
        </label>
      )}

      <div className="flex flex-col gap-2">
        {estado !== "tomada" && (
          <Accion icon={Check} tono="accent" onClick={hecho(() => t.registrar([m], true))}>{m.momento === "tópico" ? "Marcar como aplicado" : "Marcar como tomada"}</Accion>
        )}
        {estado === "pendiente" && (
          <Accion icon={Clock3} onClick={onClose}>Más tarde <span className="font-normal text-muted">· sigue pendiente</span></Accion>
        )}
        {estado !== "omitida" && (
          <Accion icon={Ban} onClick={hecho(() => t.registrar([m], false))}>Omitir hoy</Accion>
        )}
        {estado !== "omitida" && m.momento !== "tópico" && (
          <Accion icon={PackageX} onClick={hecho(() => t.registrar([m], false, { sinMedicamento: true }))}>
            No tenía el medicamento <span className="block text-[12px] font-normal text-muted">Queda como omitida y se anota en el calendario</span>
          </Accion>
        )}
        {estado !== "pendiente" && (
          <Accion icon={RotateCcw} onClick={hecho(() => t.quitar(m))}>Dejar sin registrar</Accion>
        )}
      </div>
      <Button variant="ghost" className="h-11" onClick={onClose}>Cerrar</Button>
    </div>
  );
}

function Accion({ icon: Icon, children, onClick, tono }: { icon: typeof Check; children: React.ReactNode; onClick: () => void; tono?: "accent" }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.98 }} onClick={onClick}
      className={cn("flex min-h-12 w-full items-center gap-3 rounded-2xl px-4 py-2.5 text-left text-[15px] font-medium",
        tono === "accent" ? "bg-accent text-surface" : "border border-line bg-surface hover:bg-surface-2")}>
      <Icon size={18} strokeWidth={2} className="shrink-0" />
      <span className="min-w-0 flex-1">{children}</span>
    </motion.button>
  );
}
