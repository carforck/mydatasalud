"use client";
import { MotionConfig, motion } from "motion/react";

// Transición entre pantallas tipo iOS: fundido rápido con un leve desplazamiento.
// Con "reducir movimiento", MotionConfig anula el desplazamiento y deja solo el fundido,
// sin que el render del servidor y el del cliente difieran (evita el desajuste de hidratación).
// Al terminar, motion deja transform en "none" (no afecta a elementos fixed).
export default function Template({ children }: { children: React.ReactNode }) {
  return (
    <MotionConfig reducedMotion="user">
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ type: "spring", bounce: 0, duration: 0.32 }}
      >
        {children}
      </motion.div>
    </MotionConfig>
  );
}
