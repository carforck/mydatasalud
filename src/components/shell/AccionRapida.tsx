"use client";
import Link from "next/link";
import { motion, useReducedMotion } from "motion/react";
import { Activity, FileUp, Pill, Smile } from "lucide-react";
import { Sheet, ease } from "@/components/ui";
import { cn } from "@/lib/cn";

const ACCIONES = [
  { href: "/bitacora?nuevo=1", label: "Cómo me siento", hint: "Ánimo, síntomas, notas", icon: Smile, tono: "bg-accent-soft text-accent" },
  { href: "/tratamiento?vista=hoy", label: "Tomé medicamentos", hint: "Marcar las tomas de hoy", icon: Pill, tono: "bg-info-soft text-info" },
  { href: "/mediciones?nuevo=1", label: "Nueva medición", hint: "Peso, cintura, presión", icon: Activity, tono: "bg-warn-soft text-warn" },
  { href: "/expediente?subir=1", label: "Subir documento", hint: "Resultados, fórmulas", icon: FileUp, tono: "bg-surface-2 text-ink" },
] as const;

/** Hoja de acción rápida (botón "+"): cuatro acciones grandes. */
export function AccionRapida({ open, onClose }: { open: boolean; onClose: () => void }) {
  const reducido = useReducedMotion();
  return (
    <Sheet open={open} onClose={onClose} title="Registrar">
      <div className="grid grid-cols-2 gap-3">
        {ACCIONES.map(({ href, label, hint, icon: Icon, tono }, i) => (
          <motion.div
            key={href}
            initial={reducido ? false : { opacity: 0, y: 14 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.06 + i * 0.04, duration: 0.4, ease }}
          >
            <Link
              href={href}
              onClick={onClose}
              className="tactil flex h-full min-h-32 flex-col justify-between gap-4 rounded-[22px] border border-line bg-surface p-4 hover:bg-surface-2"
            >
              <span className={cn("grid size-11 place-items-center rounded-[14px]", tono)}>
                <Icon size={22} strokeWidth={1.9} />
              </span>
              <span>
                <span className="block text-[16px] font-semibold leading-tight">{label}</span>
                <span className="mt-0.5 block text-[13px] text-muted">{hint}</span>
              </span>
            </Link>
          </motion.div>
        ))}
      </div>
    </Sheet>
  );
}
