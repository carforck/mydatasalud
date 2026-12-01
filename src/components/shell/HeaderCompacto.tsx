"use client";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useTitulo } from "@/lib/titulo";

/**
 * Móvil: franja de la barra de estado (en modo standalone) y barra superior compacta
 * con el título centrado cuando el título grande de PageHeader sale de vista.
 * Tocarla sube al inicio, como en iOS.
 */
export function HeaderCompacto() {
  const titulo = useTitulo((s) => s.titulo);
  const compacto = useTitulo((s) => s.compacto);
  const reducido = useReducedMotion();
  const visible = !!titulo && compacto;

  return (
    <div className="no-print md:hidden">
      {/* Fondo bajo la barra de estado (altura 0 fuera de standalone). */}
      <div className="fixed inset-x-0 top-0 z-30 h-[env(safe-area-inset-top)] bg-bg/85 backdrop-blur-xl" aria-hidden />
      <AnimatePresence>
        {visible && (
          <motion.button
            type="button"
            onClick={() => window.scrollTo({ top: 0, behavior: reducido ? "auto" : "smooth" })}
            className="glass glass-flat fixed inset-x-0 top-0 z-30 block select-none pt-[env(safe-area-inset-top)]"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            aria-label={`${titulo}. Subir al inicio`}
          >
            <motion.span
              className="flex h-11 items-center justify-center px-16 text-[17px] font-semibold tracking-tight"
              initial={reducido ? false : { y: 6, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{ type: "spring", bounce: 0.1, duration: 0.35 }}
            >
              <span className="truncate">{titulo}</span>
            </motion.span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>
  );
}
