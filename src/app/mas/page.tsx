"use client";
import Link from "next/link";
import { ChevronRight, HardDrive, Info, Lock } from "lucide-react";
import type { ReactNode } from "react";
import { NAV } from "@/components/shell/AppShell";
import { TABS } from "@/components/shell/nav";
import { Marca } from "@/components/shell/Marca";
import { SelectorTema } from "@/components/shell/SelectorTema";
import { PageHeader, Stagger, StaggerItem } from "@/components/ui";
import { cn } from "@/lib/cn";

type Item = (typeof NAV)[number];

// Secciones agrupadas (lo que no está en la tab bar).
const GRUPOS: { titulo: string; hrefs: string[]; tono: string }[] = [
  { titulo: "Seguimiento", hrefs: ["/salud", "/ruta", "/mediciones", "/examenes", "/calendario"], tono: "bg-accent-soft text-accent" },
  { titulo: "Documentos", hrefs: ["/expediente", "/antecedentes", "/historial"], tono: "bg-info-soft text-info" },
  { titulo: "Herramientas", hrefs: ["/alternativas", "/consulta"], tono: "bg-warn-soft text-warn" },
];

const fuera = new Set<string>(TABS);

function Grupo({ titulo, pie, children }: { titulo?: string; pie?: string; children: ReactNode }) {
  return (
    <section className="mb-7">
      {titulo && <h2 className="mb-1.5 px-4 text-[13px] font-medium uppercase tracking-wide text-muted">{titulo}</h2>}
      <div className="overflow-hidden rounded-[18px] border border-line bg-surface shadow-[var(--shadow-card)]">{children}</div>
      {pie && <p className="mt-1.5 px-4 text-[13px] leading-snug text-muted">{pie}</p>}
    </section>
  );
}

function Cuadro({ tono, children }: { tono: string; children: ReactNode }) {
  return <span className={cn("grid size-[30px] shrink-0 place-items-center rounded-[8px]", tono)}>{children}</span>;
}

function Fila({ item, tono }: { item: Item; tono: string }) {
  const Icon = item.icon;
  return (
    <Link href={item.href} className="group flex min-h-12 items-center gap-3 pl-4 transition-colors select-none active:bg-surface-2 hover:bg-surface-2/60">
      <Cuadro tono={tono}><Icon size={17} strokeWidth={2} /></Cuadro>
      <span className="flex flex-1 items-center gap-2 border-b border-line py-3 pr-4 group-last:border-b-0">
        <span className="flex-1 text-[16px]">{item.label}</span>
        <ChevronRight size={18} className="text-faint" />
      </span>
    </Link>
  );
}

export default function Mas() {
  return (
    <div className="mx-auto max-w-xl">
      <PageHeader title="Más" />
      <Stagger>
        {GRUPOS.map((g) => {
          const items = g.hrefs.filter((h) => !fuera.has(h)).map((h) => NAV.find((n) => n.href === h)).filter((n): n is Item => !!n);
          return (
            <StaggerItem key={g.titulo}>
              <Grupo titulo={g.titulo}>
                {items.map((it) => <Fila key={it.href} item={it} tono={g.tono} />)}
              </Grupo>
            </StaggerItem>
          );
        })}

        <StaggerItem>
          <Grupo titulo="Apariencia" pie="«Sistema» sigue el modo claro u oscuro de tu dispositivo.">
            <div className="p-3">
              <SelectorTema id="tema-mas" />
            </div>
          </Grupo>
        </StaggerItem>

        <StaggerItem>
          <Grupo titulo="Acerca de" pie="DataSalud no envía tu información a ningún servidor: todo vive en el almacenamiento de este navegador. Si borras los datos del sitio, se borran también tus registros.">
            <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
              <Marca size={40} />
              <div className="flex-1">
                <p className="text-[16px] font-semibold">DataSalud</p>
                <p className="text-[13px] text-muted">Seguimiento personal de salud</p>
              </div>
            </div>
            <div className="flex min-h-12 items-center gap-3 pl-4">
              <Cuadro tono="bg-accent-soft text-accent"><Lock size={16} strokeWidth={2} /></Cuadro>
              <span className="flex flex-1 items-center border-b border-line py-3 pr-4 text-[16px]">Datos solo en este dispositivo</span>
            </div>
            <div className="flex min-h-12 items-center gap-3 pl-4">
              <Cuadro tono="bg-surface-2 text-muted"><HardDrive size={16} strokeWidth={2} /></Cuadro>
              <span className="flex flex-1 items-center justify-between border-b border-line py-3 pr-4 text-[16px]">
                Almacenamiento <span className="text-[15px] text-muted">Local</span>
              </span>
            </div>
            <div className="flex min-h-12 items-center gap-3 pl-4">
              <Cuadro tono="bg-surface-2 text-muted"><Info size={16} strokeWidth={2} /></Cuadro>
              <span className="flex flex-1 items-center justify-between py-3 pr-4 text-[16px]">
                Versión <span className="tabular text-[15px] text-muted">0.1.0</span>
              </span>
            </div>
          </Grupo>
        </StaggerItem>
      </Stagger>
    </div>
  );
}
