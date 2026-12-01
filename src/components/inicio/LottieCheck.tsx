"use client";
import { motion } from "motion/react";
import { Check } from "lucide-react";
import { LottieTema } from "@/components/ui/LottieTema";

/** Confirmación animada (círculo que se dibuja + check) con el acento del tema. Si Lottie falla, usa un SVG con motion. */
export function LottieCheck({ size = 56 }: { size?: number }) {
  return (
    <LottieTema src="/lottie/check.json" size={size} fallback={<SvgCheck size={size} />}
      estatico={<span className="flex items-center justify-center text-accent" style={{ width: size, height: size }}><Check size={size * 0.55} strokeWidth={2.2} /></span>} />
  );
}

function SvgCheck({ size }: { size: number }) {
  const t = { duration: 0.5, ease: [0.22, 1, 0.36, 1] as const };
  return (
    <svg width={size} height={size} viewBox="0 0 120 120" fill="none" aria-hidden className="text-accent">
      <motion.circle cx="60" cy="60" r="46" stroke="currentColor" strokeWidth="5" strokeLinecap="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={t} style={{ rotate: -90, originX: "50%", originY: "50%" }} />
      <motion.path d="M41 61 L54 74 L80 47" stroke="currentColor" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round"
        initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ ...t, delay: 0.4 }} />
    </svg>
  );
}
