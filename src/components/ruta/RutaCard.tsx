"use client";
// Tarjeta compacta para Inicio: estado de la Ruta de Promoción y Mantenimiento y la acción principal.
import { useMemo } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { evaluarRuta, resumenRuta } from "@/lib/ruta";
import { hoyISO, useSalud } from "@/lib/store";
import { ESTADO, titulo } from "./textos";

export function RutaCard() {
  const perfil = useSalud((s) => s.perfil);
  const diagnosticos = useSalud((s) => s.diagnosticos);
  const atenciones = useSalud((s) => s.atenciones);
  const laboratorios = useSalud((s) => s.laboratorios);
  const estudios = useSalud((s) => s.estudios);
  const consultas = useSalud((s) => s.consultas);
  const mediciones = useSalud((s) => s.mediciones);
  const eventos = useSalud((s) => s.eventos);

  const r = useMemo(() => {
    const ev = evaluarRuta(perfil, diagnosticos, { atenciones, laboratorios, estudios, consultas, mediciones, eventos }, hoyISO());
    return resumenRuta(ev, 2);
  }, [perfil, diagnosticos, atenciones, laboratorios, estudios, consultas, mediciones, eventos]);

  const c = r.conteos;
  return (
    <Link href="/ruta" className="block h-full rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-accent">
      <Card interactive className="h-full p-4 md:p-5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <span className="text-[13px] font-medium text-muted">Ruta de promoción y mantenimiento</span>
          <span className="flex items-center gap-0.5 text-[13px] font-medium text-accent">Mi ruta <ChevronRight size={15} strokeWidth={2} /></span>
        </div>
        <div className="flex flex-wrap gap-1.5 tabular">
          {c.vencido > 0 && <Badge tone="danger">{c.vencido} vencidos</Badge>}
          {c.pendiente > 0 && <Badge tone="warn">{c.pendiente} pendiente{c.pendiente > 1 ? "s" : ""}</Badge>}
          <Badge tone="accent">{c.al_dia} al día</Badge>
          {c.sin_datos > 0 && <Badge>{c.sin_datos} sin registro</Badge>}
        </div>
        {r.acciones.length > 0 && (
          <ul className="mt-3 divide-y divide-line border-t border-line">
            {r.acciones.map((a) => (
              <li key={a.clave} className="flex items-center justify-between gap-3 py-2.5">
                <span className="min-w-0 truncate text-[14.5px] font-medium">{titulo(a.items[0].item)}</span>
                <Badge tone={ESTADO[a.estado].tone} className="shrink-0">{ESTADO[a.estado].label}</Badge>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </Link>
  );
}
