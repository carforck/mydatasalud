"use client";
// Primitivas locales de formulario y carga (complementan @/components/ui sin modificarlo).
import Link from "next/link";
import type { ReactNode, SelectHTMLAttributes, TextareaHTMLAttributes } from "react";
import { cn } from "@/lib/cn";

export function Select({ className, children, ...p }: SelectHTMLAttributes<HTMLSelectElement>) {
  return (
    <select
      className={cn(
        "h-10 w-full appearance-none rounded-xl border border-line bg-surface px-3 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft",
        className,
      )}
      {...p}
    >
      {children}
    </select>
  );
}

export function Textarea({ className, ...p }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return (
    <textarea
      className={cn(
        "min-h-[88px] w-full rounded-xl border border-line bg-surface px-3 py-2 text-[15px] leading-relaxed outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft",
        className,
      )}
      {...p}
    />
  );
}

/** Enlace con apariencia de botón (mismas clases que Button). */
export function LinkButton({ href, children, primary, className }: { href: string; children: ReactNode; primary?: boolean; className?: string }) {
  return (
    <Link
      href={href}
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition active:scale-[0.97]",
        primary ? "bg-ink text-bg hover:opacity-90" : "border border-line bg-surface hover:bg-surface-2",
        className,
      )}
    >
      {children}
    </Link>
  );
}

export function Hueso({ className }: { className?: string }) {
  return <div className={cn("animate-pulse rounded-[var(--radius-card)] bg-surface-2", className)} />;
}

/** Esqueleto genérico de pantalla mientras hidrata. */
export function EsqueletoPagina() {
  return (
    <div aria-hidden className="flex flex-col gap-4">
      <Hueso className="h-10 w-48 rounded-xl" />
      <Hueso className="h-5 w-72 rounded-lg" />
      <div className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => <Hueso key={i} className="h-28" />)}
      </div>
      <Hueso className="mt-2 h-72" />
    </div>
  );
}

/** Contenedor desplazable horizontal para controles segmentados largos en móvil. */
export function Desplazable({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn("-mx-4 overflow-x-auto px-4 [scrollbar-width:none] md:mx-0 md:px-0 [&::-webkit-scrollbar]:hidden", className)}>
      {children}
    </div>
  );
}
