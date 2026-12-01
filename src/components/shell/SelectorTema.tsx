"use client";
import { motion } from "motion/react";
import { Monitor, Moon, Sun } from "lucide-react";
import { useTema, type Tema } from "@/lib/tema";
import { cn } from "@/lib/cn";
import { spring } from "@/components/ui";

const OPCIONES: { value: Tema; label: string; icon: typeof Sun }[] = [
  { value: "sistema", label: "Sistema", icon: Monitor },
  { value: "claro", label: "Claro", icon: Sun },
  { value: "oscuro", label: "Oscuro", icon: Moon },
];

/** Control segmentado Sistema / Claro / Oscuro. `soloIconos` para espacios estrechos. */
export function SelectorTema({ soloIconos, id = "tema", className }: { soloIconos?: boolean; id?: string; className?: string }) {
  const [tema, setTema] = useTema();
  return (
    <div role="radiogroup" aria-label="Tema" className={cn("flex rounded-full bg-surface-2 p-1", className)}>
      {OPCIONES.map(({ value, label, icon: Icon }) => {
        const on = tema === value;
        return (
          <button
            key={value}
            role="radio"
            aria-checked={on}
            title={label}
            onClick={() => setTema(value)}
            className="tactil relative flex flex-1 items-center justify-center gap-1.5 rounded-full px-2.5 py-1.5 text-[13px] font-medium"
          >
            {on && <motion.span layoutId={`${id}-on`} className="absolute inset-0 rounded-full bg-surface shadow-sm" transition={spring} />}
            <Icon size={15} strokeWidth={1.9} className={cn("relative", on ? "text-ink" : "text-muted")} />
            {!soloIconos && <span className={cn("relative", on ? "text-ink" : "text-muted")}>{label}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Un solo botón que rota entre los tres temas (barra lateral colapsada). */
export function BotonTema({ className }: { className?: string }) {
  const [tema, setTema] = useTema();
  const i = OPCIONES.findIndex((o) => o.value === tema);
  const { icon: Icon, label } = OPCIONES[i];
  const sig = OPCIONES[(i + 1) % OPCIONES.length];
  return (
    <button
      onClick={() => setTema(sig.value)}
      title={`Tema: ${label} (cambiar a ${sig.label.toLowerCase()})`}
      aria-label={`Tema: ${label}. Cambiar a ${sig.label.toLowerCase()}`}
      className={cn("tactil grid size-10 place-items-center rounded-xl text-muted hover:bg-surface-2", className)}
    >
      <Icon size={18} strokeWidth={1.8} />
    </button>
  );
}
