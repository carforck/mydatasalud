"use client";
import { useState } from "react";
import Link from "next/link";
import { ChevronRight, ClipboardList, NotebookPen, Plus, type LucideIcon } from "lucide-react";
import { Badge, Card, CardTitle, Empty } from "@/components/ui";
import { IlusCalendario } from "@/components/ui/ilustraciones";
import { fFecha, fRelativo } from "@/lib/format";
import { hoyISO, useSalud } from "@/lib/store";
import type { Evento } from "@/lib/types";
import { MedicionSheet } from "@/components/mediciones/MedicionSheet";

const TIPO: Record<Evento["tipo"], string> = { cita: "Cita", examen: "Examen", medicamento: "Medicamento", recordatorio: "Recordatorio" };

function Accion({ icon: Icon, label, href, onClick }: { icon: LucideIcon; label: string; href?: string; onClick?: () => void }) {
  const cls = "group flex w-full items-center gap-3 rounded-xl px-2 py-2.5 text-left text-[14px] font-medium transition hover:bg-surface-2";
  const inner = (
    <>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-accent-soft text-accent"><Icon size={16} strokeWidth={1.8} /></span>
      <span className="flex-1">{label}</span>
      <ChevronRight size={16} strokeWidth={1.8} className="text-faint transition group-hover:translate-x-0.5" />
    </>
  );
  return href ? <Link href={href} className={cls}>{inner}</Link> : <button type="button" onClick={onClick} className={cls}>{inner}</button>;
}

export function ProximoCard() {
  const eventos = useSalud((s) => s.eventos);
  const lugares = useSalud((s) => s.lugares);
  const [abierto, setAbierto] = useState(false);
  const hoy = hoyISO();

  const proximo = eventos
    .filter((e) => e.fecha >= hoy)
    .sort((a, b) => (a.fecha + (a.hora ?? "")).localeCompare(b.fecha + (b.hora ?? "")))[0];
  const lugar = proximo?.lugarId ? lugares.find((l) => l.id === proximo.lugarId) : undefined;

  return (
    <Card className="flex h-full flex-col">
      <CardTitle>Próximo</CardTitle>
      {proximo ? (
        <Link href="/calendario" className="-mx-2 mb-2 flex items-start gap-3 rounded-2xl px-2 py-2 transition hover:bg-surface-2">
          <div className="flex w-12 shrink-0 flex-col items-center rounded-xl border border-line py-1.5">
            <span className="text-[11px] font-medium uppercase text-accent">{fFecha(proximo.fecha, "MMM")}</span>
            <span className="text-[20px] font-semibold leading-tight tabular">{fFecha(proximo.fecha, "d")}</span>
          </div>
          <div className="min-w-0 flex-1">
            <p className="font-medium">{proximo.titulo}</p>
            <p className="text-[13px] text-muted">
              {proximo.fecha === hoy ? "Hoy" : fRelativo(proximo.fecha)}
              {proximo.hora && ` · ${proximo.hora}`}
              {lugar && ` · ${lugar.nombre}`}
            </p>
            <Badge className="mt-1.5">{TIPO[proximo.tipo]}</Badge>
          </div>
        </Link>
      ) : (
        <div className="-mt-4">
          <Empty ilustracion={<IlusCalendario size={64} />} title="Sin eventos próximos"
            action={<Link href="/calendario" className="text-[14px] font-medium text-accent">Ir al calendario</Link>} />
        </div>
      )}
      <div className="mt-auto flex flex-col border-t border-line pt-2">
        <Accion icon={NotebookPen} label="Registrar cómo me siento" href="/bitacora" />
        <Accion icon={Plus} label="Añadir medición" onClick={() => setAbierto(true)} />
        <Accion icon={ClipboardList} label="Preparar consulta" href="/consulta" />
      </div>
      <MedicionSheet open={abierto} onClose={() => setAbierto(false)} rapido />
    </Card>
  );
}
