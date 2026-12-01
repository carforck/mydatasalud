"use client";
import { motion } from "motion/react";
import { cn } from "@/lib/cn";
import { tonoEstado } from "./dimensiones";

const BOCA: Record<number, string> = {
  1: "M16 34 Q24 26 32 34",
  2: "M17 33 Q24 30 31 33",
  3: "M17 31.5 Q24 31.5 31 31.5",
  4: "M16 29 Q24 35 32 29",
  5: "M15 28 Q24 39 33 28",
};

/**
 * Cara lineal propia (no emoji): squircle suave + ojos + boca que cambia con el estado 1..5.
 * Usa `currentColor`, así que toma el tono de `tonoEstado`.
 */
export function CaraEstado({ v, size = 48, activa = true, className }: { v: number; size?: number; activa?: boolean; className?: string }) {
  const n = Math.min(5, Math.max(1, Math.round(v)));
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" fill="none" aria-hidden className={cn(activa ? tonoEstado(n) : "text-faint", className)}>
      <rect x="3" y="3" width="42" height="42" rx="16" className="fill-current" opacity={activa ? 0.14 : 0.08} />
      <rect x="3" y="3" width="42" height="42" rx="16" stroke="currentColor" strokeWidth="1.6" opacity={activa ? 0.5 : 0.35} />
      {n === 5 ? (
        <>
          <path d="M14.5 21 Q17.5 17.5 20.5 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
          <path d="M27.5 21 Q30.5 17.5 33.5 21" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        </>
      ) : (
        <>
          <circle cx="17.5" cy="20.5" r="2.3" fill="currentColor" />
          <circle cx="30.5" cy="20.5" r="2.3" fill="currentColor" />
        </>
      )}
      {n === 1 && (
        <>
          <path d="M13.5 15 L20 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M34.5 15 L28 17" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
        </>
      )}
      <motion.path
        initial={false}
        animate={{ d: BOCA[n] }}
        transition={{ type: "spring", bounce: 0.3, duration: 0.4 }}
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
    </svg>
  );
}
