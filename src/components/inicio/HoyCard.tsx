"use client";
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { Check, Flame } from "lucide-react";
import { Card, CountUp, Empty, ease } from "@/components/ui";
import { IlusPastilla } from "@/components/ui/ilustraciones";
import { LottieTrofeo } from "@/components/ui/celebracion";
import { cn } from "@/lib/cn";
import { HORA_RECORDATORIO, useMinuto, useTomasHoy } from "@/components/tratamiento/tomas";
import { AnilloProgreso, CirculoToma, ToastDeshacer } from "@/components/tratamiento/piezasHoy";
import { DosisSemanalLinea } from "@/components/tratamiento/DosisSemanal";
import { LottieCheck } from "./LottieCheck";

/** Tarjeta compacta del inicio: misma lógica que Tratamiento → Hoy (toca para marcar, con deshacer). */
export function HoyCard() {
  const t = useTomasHoy();
  const ahora = useMinuto();
  // La confirmación solo se anima si se completa durante esta visita.
  const [interactuo, setInteractuo] = useState(false);
  const grupos = t.grupos.filter((g) => g.key !== "tópico");

  return (
    <MotionConfig reducedMotion="user">
      <Card className="h-full">
        <div className="mb-4 flex items-center gap-3">
          <AnilloProgreso hechas={t.hechas} total={t.total} size={48} grosor={5} compacto />
          <div className="min-w-0 flex-1">
            <h2 className="text-[15px] font-semibold">Hoy</h2>
            <p className="flex flex-wrap items-center gap-x-2 text-[13px] text-muted">
              {t.total ? <span><CountUp value={t.hechas} decimals={0} /> de <span className="tabular">{t.total}</span> tomas</span> : null}
              {t.racha > 0 && (
                <span className="inline-flex items-center gap-0.5 text-accent"><Flame size={13} strokeWidth={2} /><span className="tabular">{t.racha}</span> d</span>
              )}
            </p>
          </div>
          <Link href="/tratamiento?vista=hoy" className="flex h-11 items-center px-1 text-[13px] font-medium text-accent">Ver todo</Link>
        </div>

        {grupos.length === 0 ? (
          <Empty ilustracion={<IlusPastilla size={64} />} title="Sin medicamentos de mañana o noche" text="Puedes gestionarlos en Tratamiento." />
        ) : (
          <div className="flex flex-col gap-3">
            <DosisSemanalLinea />
            {grupos.map(({ key, label, icon: Icon, items }) => {
              const limite = HORA_RECORDATORIO[key];
              const pendientes = items.filter((m) => t.estado(m) === "pendiente");
              const recordar = limite != null && ahora != null && ahora.getHours() >= limite && pendientes.length > 0;
              return (
                <div key={key}>
                  <p className={cn("mb-0.5 flex items-center gap-1.5 text-[12px] font-medium uppercase tracking-wide", recordar ? "text-warn" : "text-faint")}>
                    <Icon size={13} strokeWidth={1.8} /> {label}
                    {recordar && <span className="font-normal normal-case tracking-normal">· aún sin registrar</span>}
                  </p>
                  <ul className="flex flex-col">
                    {items.map((m) => {
                      const estado = t.estado(m);
                      const alternar = () => { t.alternar(m); setInteractuo(true); };
                      return (
                        <li key={m.id}>
                          <div onClick={alternar}
                            className="-mx-2 flex min-h-12 cursor-pointer items-center gap-3 rounded-xl px-2 py-1 transition hover:bg-surface-2 active:bg-surface-2">
                            <CirculoToma estado={estado} onClick={alternar} nombre={m.nombre} size={22} />
                            <span className="min-w-0 flex-1">
                              <span className={cn("block truncate text-[14px] font-medium transition-colors", estado !== "pendiente" && "text-muted", estado === "omitida" && "line-through decoration-faint")}>{m.nombre}</span>
                              <span className="block truncate text-[12px] text-muted">{m.concentracion}</span>
                            </span>
                            {estado === "tomada" && <span className="text-[12px] text-faint tabular">{t.deHoy.get(m.id)?.hora}</span>}
                            {estado === "omitida" && <span className="text-[12px] text-faint">Omitida</span>}
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              );
            })}

            <AnimatePresence initial={false}>
              {t.completo && (
                <motion.div key="ok" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.35, ease }}
                  className="overflow-hidden">
                  <div className="flex items-center gap-3 rounded-2xl bg-accent-soft px-3 py-2.5">
                    {/* Racha de 2+ días: trofeo; si no, check. Solo se anima si se completó en esta visita. */}
                    {interactuo ? (t.racha >= 2 ? <LottieTrofeo size={40} /> : <LottieCheck size={40} />) : <span className="flex size-10 items-center justify-center text-accent"><Check size={22} strokeWidth={2.2} /></span>}
                    <p className="text-[13px] font-medium text-accent">
                      Tomas del día registradas
                      {t.racha >= 2 && <span className="block font-normal">Racha de <span className="tabular">{t.racha}</span> días completos</span>}
                    </p>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}
      </Card>
      <ToastDeshacer />
    </MotionConfig>
  );
}
