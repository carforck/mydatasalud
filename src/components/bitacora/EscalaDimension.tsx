"use client";
import { motion } from "motion/react";
import { useRef } from "react";
import { cn } from "@/lib/cn";
import { tonoValor, vibrar, type DimMeta } from "./dimensiones";

/**
 * Control 1–5 táctil: se toca o se arrastra con un dedo a lo largo de la barra.
 * La etiqueta grande cambia en vivo; vibra levemente en cada cambio de valor.
 * `data-no-swipe` evita que el carrusel del check-in robe el gesto.
 */
export function EscalaDimension({ dim, value, onChange, pista }: { dim: DimMeta; value: number; onChange: (v: number) => void; pista?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const arrastrando = useRef(false);
  const tono = tonoValor(value, dim.inversa);

  const set = (v: number) => {
    const n = Math.min(5, Math.max(1, v));
    if (n !== value) vibrar();
    onChange(n);
  };
  const desdeX = (clientX: number) => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return;
    set(Math.floor(((clientX - r.left) / r.width) * 5) + 1);
  };

  return (
    <div className="flex flex-col items-center gap-6">
      <div className="flex h-[76px] flex-col items-center justify-end">
        <motion.span
          key={value}
          initial={{ opacity: 0, y: 8, scale: 0.96 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: "spring", bounce: 0.35, duration: 0.35 }}
          className={cn("font-display text-[34px] font-semibold leading-none tracking-tight", tono.text)}
        >
          {dim.niveles[value - 1]}
        </motion.span>
        <span className="mt-2 h-4 text-[12px] text-faint">{pista ?? (dim.inversa ? "5 = más intenso" : "")}</span>
      </div>

      <div
        ref={ref}
        data-no-swipe
        role="slider"
        tabIndex={0}
        aria-label={dim.label}
        aria-valuemin={1}
        aria-valuemax={5}
        aria-valuenow={value}
        aria-valuetext={dim.niveles[value - 1]}
        onKeyDown={(e) => {
          if (e.key === "ArrowRight" || e.key === "ArrowUp") { e.preventDefault(); e.stopPropagation(); set(value + 1); }
          if (e.key === "ArrowLeft" || e.key === "ArrowDown") { e.preventDefault(); e.stopPropagation(); set(value - 1); }
        }}
        onPointerDown={(e) => {
          arrastrando.current = true;
          e.currentTarget.setPointerCapture(e.pointerId);
          desdeX(e.clientX);
        }}
        onPointerMove={(e) => arrastrando.current && desdeX(e.clientX)}
        onPointerUp={() => (arrastrando.current = false)}
        onPointerCancel={() => (arrastrando.current = false)}
        className="grid w-full cursor-pointer touch-none select-none grid-cols-5 gap-1.5 rounded-[18px] outline-none focus-visible:ring-4 focus-visible:ring-accent-soft"
      >
        {[1, 2, 3, 4, 5].map((n) => {
          const on = n <= value;
          const actual = n === value;
          return (
            <div key={n} className="relative flex h-14 items-center justify-center overflow-hidden rounded-[14px] bg-surface-2">
              <motion.span
                className={cn("absolute inset-0 rounded-[14px]", tono.fill)}
                initial={false}
                animate={{ opacity: on ? (actual ? (pista ? 0.7 : 1) : 0.28) : 0, scale: actual ? 1 : on ? 0.96 : 0.85 }}
                transition={{ type: "spring", bounce: 0.3, duration: 0.3 }}
              />
              <span className={cn("relative text-[15px] font-semibold tabular", actual ? "text-bg" : on ? "text-ink" : "text-faint")}>{n}</span>
            </div>
          );
        })}
      </div>
      <div className="flex w-full justify-between px-1 text-[12px] text-faint">
        <span>{dim.niveles[0]}</span>
        <span>{dim.niveles[4]}</span>
      </div>
    </div>
  );
}
