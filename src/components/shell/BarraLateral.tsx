"use client";
import Link from "next/link";
import { useEffect, useSyncExternalStore } from "react";
import { motion, useReducedMotion } from "motion/react";
import { PanelLeftClose, PanelLeftOpen, Plus } from "lucide-react";
import { NAV, activo } from "./nav";
import { Marca } from "./Marca";
import { BotonTema, SelectorTema } from "./SelectorTema";
import { spring, useMontado } from "@/components/ui";
import { useNavMini } from "@/lib/tema";
import { cn } from "@/lib/cn";

const nada = () => () => {};
const editable = (t: EventTarget | null) =>
  t instanceof HTMLElement && (t.isContentEditable || ["INPUT", "TEXTAREA", "SELECT"].includes(t.tagName));

/**
 * Barra lateral de escritorio. El ancho lo controla CSS con html[data-nav="mini"]
 * (fijado antes de pintar por el script de tema), así no parpadea al cargar.
 * Cmd/Ctrl+B alterna; el estado se guarda en localStorage.
 */
export function BarraLateral({ path, onNuevo }: { path: string; onNuevo: () => void }) {
  const [mini, setMini] = useNavMini();
  const reducido = useReducedMotion();
  const montado = useMontado();

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && !e.altKey && !e.shiftKey && e.key.toLowerCase() === "b" && !editable(e.target)) {
        e.preventDefault();
        setMini(document.documentElement.getAttribute("data-nav") !== "mini");
      }
    };
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [setMini]);

  const atajo = useSyncExternalStore(nada, () => (/Mac|iP/.test(navigator.platform) ? "⌘B" : "Ctrl+B"), () => "Ctrl+B");

  return (
    <aside className="barra-lateral no-print sticky top-0 hidden h-dvh shrink-0 flex-col overflow-hidden border-r border-line bg-surface/60 px-3 py-5 select-none backdrop-blur-xl md:flex">
      <div className="mb-6 flex h-10 items-center gap-2.5 px-2">
        <Marca size={28} />
        <span className="nav-etiqueta flex-1 font-display text-[18px] font-semibold tracking-tight">DataSalud</span>
        <button
          onClick={() => setMini(true)}
          title={`Contraer barra (${atajo})`}
          aria-label="Contraer barra lateral"
          className="solo-expandida tactil grid size-8 place-items-center rounded-lg text-muted hover:bg-surface-2"
        >
          <PanelLeftClose size={17} strokeWidth={1.8} />
        </button>
      </div>

      <button
        onClick={onNuevo}
        title={mini ? "Registrar" : undefined}
        className="tactil mb-4 flex h-10 items-center gap-3 rounded-xl bg-accent px-[13px] text-[14px] font-semibold text-bg hover:opacity-90"
      >
        <Plus size={18} strokeWidth={2.3} className="shrink-0" />
        <span className="nav-etiqueta">Registrar</span>
      </button>

      <nav className="flex flex-col gap-0.5" aria-label="Secciones">
        {NAV.map(({ href, label, icon: Icon }) => {
          const on = activo(path, href);
          return (
            <Link
              key={href}
              href={href}
              title={mini ? label : undefined}
              aria-label={label}
              aria-current={on ? "page" : undefined}
              className="relative flex h-10 items-center gap-3 rounded-xl px-[13px] text-[14px] font-medium hover:bg-surface-2/60"
            >
              {on && <motion.span layoutId="nav-on" className="absolute inset-0 rounded-xl bg-surface-2" transition={spring} />}
              <motion.span key={on ? "on" : "off"} className="relative flex shrink-0"
                initial={on && montado && !reducido ? { scale: 0.7, rotate: -8 } : false} animate={{ scale: 1, rotate: 0 }}
                transition={{ type: "spring", bounce: 0.55, duration: 0.55 }}>
                <Icon size={18} className={on ? "text-accent" : "text-muted"} strokeWidth={1.8} />
              </motion.span>
              <span className={cn("nav-etiqueta relative", on ? "text-ink" : "text-muted")}>{label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex flex-col gap-3 pt-4">
        <SelectorTema soloIconos id="tema-barra" className="solo-expandida" />
        <div className="solo-mini flex flex-col items-center gap-1">
          <BotonTema />
          <button
            onClick={() => setMini(false)}
            title={`Expandir barra (${atajo})`}
            aria-label="Expandir barra lateral"
            className="tactil grid size-10 place-items-center rounded-xl text-muted hover:bg-surface-2"
          >
            <PanelLeftOpen size={18} strokeWidth={1.8} />
          </button>
        </div>
        <p className="solo-expandida px-1.5 text-[11px] leading-snug text-faint">Datos guardados solo en este dispositivo.</p>
      </div>
    </aside>
  );
}
