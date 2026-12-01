"use client";
import { useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { Button } from "@/components/ui";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";
import { construirInforme, leerParametros } from "@/components/consulta/informe";
import { Informe } from "@/components/consulta/Informe";
import { useImpresion } from "@/components/consulta/useImpresion";

export function Presentacion() {
  const ok = useHidratado();
  // La fecha de hoy y el store solo se leen en el navegador (evita valores congelados en el prerender).
  if (!ok) return <div className="min-h-dvh bg-bg" />;
  return <Vista />;
}

function Vista() {
  const sp = useSearchParams();
  const estado = useSalud();
  const hoy = hoyISO();
  const { desde, hasta, secciones, imprimir } = leerParametros(new URLSearchParams(sp.toString()), hoy);
  const imprimiendo = useImpresion(imprimir);
  const datos = construirInforme(estado, desde, hasta);

  // "Exportar PDF": abre esta vista y lanza el diálogo de impresión una vez renderizada.
  useEffect(() => {
    if (!imprimir) return;
    const t = setTimeout(() => window.print(), 500);
    return () => clearTimeout(t);
  }, [imprimir]);

  return (
    <div className="min-h-dvh bg-bg print:min-h-0 print:bg-transparent">
      <div className="no-print sticky top-0 z-30 border-b border-line bg-bg/80 backdrop-blur-xl">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-3 md:px-6">
          <Link href="/consulta" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-muted hover:text-ink">
            <ArrowLeft size={16} strokeWidth={1.8} /> Volver
          </Link>
          <span className="font-display text-[15px] font-semibold tracking-tight">DataSalud</span>
          <Button onClick={() => window.print()}><Printer size={16} strokeWidth={1.8} /> Imprimir</Button>
        </div>
      </div>
      <main className="px-4 py-8 md:px-6 md:py-12 print:p-0">
        <Informe datos={datos} secciones={secciones} desde={desde} hasta={hasta} generado={hoy} imprimiendo={imprimiendo} />
      </main>
    </div>
  );
}
