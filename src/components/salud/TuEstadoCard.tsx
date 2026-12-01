"use client";
// Tarjeta compacta para Inicio: semáforo y las 2 prioridades principales, enlazada a /salud.
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { cn } from "@/lib/cn";
import { Organo, organoDe } from "@/components/cuerpo";
import { TONO, usePanorama } from "./nivel";
import { ICONO_CATEGORIA, Semaforo } from "./piezas";

export function TuEstadoCard() {
  const p = usePanorama();
  const top = p.prioridades.slice(0, 2);
  return (
    <Link href="/salud" className="block h-full rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-accent">
      <Card interactive className="h-full p-4 md:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-muted">Tu estado</span>
          <span className="flex items-center gap-0.5 text-[13px] font-medium text-accent">Mi salud <ChevronRight size={15} strokeWidth={2} /></span>
        </div>
        <Semaforo p={p} compacto />
        {top.length > 0 && (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {top.map((h, i) => {
              const Icono = ICONO_CATEGORIA[h.categoria];
              const tono = TONO[h.nivel];
              const organo = organoDe(h.metrica);
              return (
                <li key={h.metrica} className="flex items-center gap-3 py-2.5">
                  {organo ? <Organo tipo={organo} tono={h.nivel} size={30} bucles={false} /> : (
                    <span className={cn("grid size-8 shrink-0 place-items-center rounded-full", tono === "danger" ? "bg-danger-soft text-danger" : "bg-warn-soft text-warn")}>
                      <Icono size={16} strokeWidth={1.9} />
                    </span>
                  )}
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[14.5px] font-medium">{i + 1}. {h.nombre.replace(/ \(.*\)$/, "")}</span>
                    <span className="block text-[12.5px] text-muted tabular">{h.texto} {h.unidad}</span>
                  </span>
                  <Badge tone={tono} className="shrink-0 whitespace-nowrap">{h.banda.etiqueta}</Badge>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </Link>
  );
}
