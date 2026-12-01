"use client";
import { useMemo } from "react";
import { useSearchParams } from "next/navigation";
import { Badge, Card, CardTitle, PageHeader, Stat, Stagger, StaggerItem } from "@/components/ui";
import { EsqueletoPagina } from "@/components/expediente/campos";
import { useHidratado, useSalud } from "@/lib/store";
import { fCop } from "@/lib/format";
import { DiagnosticosEps } from "./DiagnosticosEps";
import { GraficaMensual } from "./GraficaMensual";
import { LineaTiempoEps } from "./LineaTiempoEps";
import { MedicamentosEps } from "./MedicamentosEps";
import { FUENTE_EPS, SERVICIOS, porMes, resumen, type ServicioId } from "./datos";

export function HistorialView() {
  const ok = useHidratado();
  const atenciones = useSalud((s) => s.atenciones);
  const dispensaciones = useSalud((s) => s.dispensaciones);
  const sp = useSearchParams();
  const servParam = sp.get("servicio");
  const servicioInicial = SERVICIOS.some((s) => s.id === servParam) ? (servParam as ServicioId) : undefined;

  const r = useMemo(() => resumen(atenciones, dispensaciones), [atenciones, dispensaciones]);
  const mensual = useMemo(() => porMes(atenciones), [atenciones]);

  if (!ok) return <EsqueletoPagina />;

  const annoIni = r.desde?.slice(0, 4);
  const annoFin = [r.hasta, ...dispensaciones.map((d) => d.fecha)].filter(Boolean).sort().at(-1)?.slice(0, 4);

  return (
    <>
      <PageHeader
        title="Historial EPS"
        subtitle={`${FUENTE_EPS} · reportes de ${annoIni ?? "—"} a ${annoFin ?? "—"}`}
        actions={<Badge tone="info">Datos de la EPS</Badge>}
      />

      <div className="flex flex-col gap-10">
        <Stagger className="grid grid-cols-2 gap-2.5 sm:gap-3 md:grid-cols-3 lg:grid-cols-5">
          <StaggerItem><Stat label="Atenciones" value={r.atenciones} decimals={0} /></StaggerItem>
          <StaggerItem><Stat label="Días con atención" value={r.dias} decimals={0} /></StaggerItem>
          <StaggerItem><Stat label="Servicios distintos" value={r.servicios} decimals={0} /></StaggerItem>
          <StaggerItem><Stat label="Entregas de medicamentos" value={r.entregas} decimals={0} /></StaggerItem>
          <StaggerItem className="col-span-2 md:col-span-2 lg:col-span-1">
            <Card className="flex h-full flex-col gap-1">
              <span className="text-[13px] font-medium text-muted">Valor total</span>
              <span className="tabular font-display text-[26px] font-semibold leading-none tracking-tight lg:text-[22px] xl:text-[26px]">{fCop(r.valor)}</span>
              <span className="mt-1 text-[13px] text-muted">Valor reportado a la EPS</span>
            </Card>
          </StaggerItem>
        </Stagger>

        <section>
          <Card className="p-5 md:p-6">
            <CardTitle hint="Por mes y tipo de atención">Atenciones por mes</CardTitle>
            <GraficaMensual datos={mensual} />
          </Card>
        </section>

        <section>
          <DiagnosticosEps atenciones={atenciones} />
        </section>

        <section id="atenciones" className="scroll-mt-6">
          <h2 className="mb-3 text-[17px] font-semibold">Atenciones</h2>
          <LineaTiempoEps atenciones={atenciones} servicioInicial={servicioInicial} />
        </section>

        <section>
          <h2 className="mb-3 text-[17px] font-semibold">Medicamentos entregados</h2>
          <MedicamentosEps dispensaciones={dispensaciones} />
        </section>

        <p className="text-[12px] leading-relaxed text-faint">
          Información tomada de los reportes de prestación de servicios (RIPS) y de dispensación de {FUENTE_EPS}. Se muestra tal como la reporta la EPS.
        </p>
      </div>
    </>
  );
}
