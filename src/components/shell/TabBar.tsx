"use client";
import Link from "next/link";
import { useState } from "react";
import { motion, useMotionValueEvent, useReducedMotion, useScroll } from "motion/react";
import { LayoutGrid, Plus } from "lucide-react";
import { NAV, TABS, activo } from "./nav";
import { cn } from "@/lib/cn";
import { useMontado } from "@/components/ui";

const MAS = { href: "/mas", label: "Más", icon: LayoutGrid };
const muelle = { type: "spring", bounce: 0.22, duration: 0.5 } as const;

/**
 * Tab bar móvil tipo iOS 26: cápsula de vidrio flotante con 4 pestañas y "+" central.
 * Se oculta al bajar y reaparece al subir. Indicador activo = gota de vidrio con muelle.
 */
export function TabBar({ path, onNuevo }: { path: string; onNuevo: () => void }) {
  const reducido = useReducedMotion();
  const montado = useMontado();
  const { scrollY } = useScroll();
  const [oculta, setOculta] = useState(false);
  const [pathPrevio, setPathPrevio] = useState(path);
  if (path !== pathPrevio) {
    setPathPrevio(path);
    setOculta(false);
  }

  useMotionValueEvent(scrollY, "change", (y) => {
    const dy = y - (scrollY.getPrevious() ?? 0);
    const fondo = window.innerHeight + y >= document.documentElement.scrollHeight - 24;
    if (y < 60 || dy < -6) setOculta(false);
    else if (dy > 6 && !fondo) setOculta(true);
  });

  const items = [...TABS.slice(0, 2).map((h) => NAV.find((n) => n.href === h)!), null, ...TABS.slice(2).map((h) => NAV.find((n) => n.href === h)!), MAS];
  const enTab = [...TABS, "/mas"].some((h) => activo(path, h));

  return (
    <motion.nav
      aria-label="Navegación principal"
      className="no-print fixed inset-x-0 bottom-0 z-40 flex justify-center px-4 pb-[max(env(safe-area-inset-bottom),12px)] select-none md:hidden"
      initial={false}
      animate={{ y: oculta ? 120 : 0, opacity: oculta && reducido ? 0 : 1 }}
      transition={reducido ? { duration: 0.15 } : muelle}
    >
      <div className="glass relative flex w-full max-w-md items-center rounded-full p-1.5">
        {items.map((it) => {
          if (!it)
            return (
              <div key="nuevo" className="flex flex-1 justify-center">
                <button
                  onClick={onNuevo}
                  aria-label="Registrar algo nuevo"
                  className="glass glass-acento tactil grid size-12 place-items-center rounded-full"
                >
                  <Plus size={24} strokeWidth={2.4} />
                </button>
              </div>
            );
          const on = activo(path, it.href);
          const Icon = it.icon;
          return (
            <Link
              key={it.href}
              href={it.href}
              aria-current={on ? "page" : undefined}
              className="tactil relative flex h-[52px] flex-1 flex-col items-center justify-center gap-0.5 rounded-full text-[10.5px] font-medium"
            >
              {on && (
                <motion.span layoutId="tab-gota" className="absolute inset-0" transition={reducido ? { duration: 0 } : muelle}>
                  {/* Se estira un poco al llegar y vuelve a su forma, como una gota. */}
                  <motion.span
                    key={it.href}
                    className="gota absolute inset-0 rounded-full"
                    initial={reducido || !enTab || !montado ? false : { scaleX: 1.22, scaleY: 0.88 }}
                    animate={{ scaleX: 1, scaleY: 1 }}
                    transition={{ type: "spring", bounce: 0.45, duration: 0.6 }}
                  />
                </motion.span>
              )}
              {/* Al activarse, el ícono da un pequeño salto con muelle (se remonta al cambiar `on`). */}
              <motion.span key={on ? "on" : "off"} className="relative flex"
                initial={on && montado && !reducido ? { scale: 0.72, y: 3 } : false} animate={{ scale: 1, y: 0 }}
                transition={{ type: "spring", bounce: 0.55, duration: 0.55 }}>
                <Icon size={21} strokeWidth={on ? 2.1 : 1.8} className={cn("transition-colors", on ? "text-accent" : "text-muted")} />
              </motion.span>
              <span className={cn("relative transition-colors", on ? "text-ink" : "text-muted")}>{it.label}</span>
            </Link>
          );
        })}
      </div>
    </motion.nav>
  );
}
