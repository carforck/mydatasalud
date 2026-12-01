"use client";
// Envolturas tocables que abren la hoja "¿Qué significa?".
// La hoja se monta dentro de un <span> que corta la propagación de eventos de React: como el
// Sheet usa un portal, sus clics "suben" por el árbol de React y, sin esto, podrían activar un
// Link o un botón que envuelva al valor.
import { useState, type MouseEvent, type ReactNode } from "react";
import { Info } from "lucide-react";
import type { Hallazgo } from "@/lib/interpretacion";
import { cn } from "@/lib/cn";
import { ExplicacionSheet } from "./ExplicacionSheet";

function Aislado({ children }: { children: ReactNode }) {
  const parar = (e: { stopPropagation: () => void }) => e.stopPropagation();
  return <span className="contents" onClick={parar} onPointerDown={parar} onKeyDown={parar}>{children}</span>;
}

function useHoja() {
  const [open, setOpen] = useState(false);
  const abrir = (e: MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setOpen(true);
  };
  return { open, abrir, cerrar: () => setOpen(false) };
}

/** Botón "i" pequeño (área táctil de 44 px) que abre la explicación de un hallazgo. */
export function BotonInfo({ hallazgo, className, etiqueta = "¿Qué significa?" }: { hallazgo?: Hallazgo | null; className?: string; etiqueta?: string }) {
  const { open, abrir, cerrar } = useHoja();
  if (!hallazgo) return null;
  return (
    <>
      <button type="button" onClick={abrir} aria-label={`${etiqueta} ${hallazgo.nombre}`}
        className={cn("tactil group/i grid size-11 shrink-0 place-items-center rounded-full", className)}>
        <span className="grid size-[22px] place-items-center rounded-full bg-surface-2 text-muted transition-colors group-hover/i:bg-accent-soft group-hover/i:text-accent">
          <Info size={14} strokeWidth={2.2} />
        </span>
      </button>
      <Aislado><ExplicacionSheet hallazgo={hallazgo} open={open} onClose={cerrar} /></Aislado>
    </>
  );
}

/** Envuelve cualquier valor para que, al tocarlo, abra su explicación. */
export function ValorExplicable({ hallazgo, children, className, sinIcono }: { hallazgo?: Hallazgo | null; children: ReactNode; className?: string; sinIcono?: boolean }) {
  const { open, abrir, cerrar } = useHoja();
  if (!hallazgo) return <>{children}</>;
  return (
    <>
      <button type="button" onClick={abrir} aria-label={`¿Qué significa? ${hallazgo.nombre}`}
        className={cn("tactil inline-flex min-h-11 items-center gap-1.5 rounded-xl text-left", className)}>
        {children}
        {!sinIcono && <Info size={14} strokeWidth={2} className="shrink-0 text-faint" aria-hidden />}
      </button>
      <Aislado><ExplicacionSheet hallazgo={hallazgo} open={open} onClose={cerrar} /></Aislado>
    </>
  );
}
