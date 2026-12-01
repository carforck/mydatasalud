"use client";
import { AnimatePresence, motion } from "motion/react";
import { Marca } from "./Marca";
import { Spinner, useMontado } from "@/components/ui";

/**
 * Pantalla de arranque breve: cubre el instante en que las vistas aún no leen
 * localStorage (solo en la primera carga; en navegaciones ya está montado).
 * Si el JS fallara, la animación CSS .splash la retira sola a los 4 s.
 */
export function Splash() {
  const montado = useMontado();
  return (
    <AnimatePresence>
      {!montado && (
        <motion.div
          key="splash"
          className="splash no-print fixed inset-0 z-[60] grid place-items-center bg-bg"
          exit={{ opacity: 0 }}
          transition={{ duration: 0.25 }}
          aria-hidden
        >
          <div className="flex flex-col items-center gap-5">
            <Marca size={64} />
            <Spinner size="sm" className="text-faint" />
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
