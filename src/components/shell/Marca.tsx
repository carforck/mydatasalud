import { PULSO } from "@/lib/pulso";
import { cn } from "@/lib/cn";

/** Ícono de la app en pequeño (cuadro salvia con trazo de pulso). */
export function Marca({ size = 28, className }: { size?: number; className?: string }) {
  return (
    <span className={cn("grid shrink-0 place-items-center bg-accent text-bg", className)} style={{ width: size, height: size, borderRadius: size * 0.27 }} aria-hidden>
      <svg width={size * 0.78} height={size * 0.78} viewBox="0 0 100 100">
        <path d={PULSO} fill="none" stroke="currentColor" strokeWidth={8} strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}
