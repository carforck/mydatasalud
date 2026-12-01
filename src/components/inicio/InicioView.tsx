"use client";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { MotionConfig } from "motion/react";
import { Stagger, StaggerItem } from "@/components/ui";
import { useHidratado, useSalud } from "@/lib/store";
import { useMinuto } from "@/components/tratamiento/tomas";
import { DatoDelDia } from "./DatoDelDia";
import { Encabezado, momentoDe } from "./Encabezado";
import { HoyCard } from "./HoyCard";
import { LabCard } from "./LabCard";
import { PesoCard } from "./PesoCard";
import { ProximoCard } from "./ProximoCard";
import { ResumenStats } from "./ResumenStats";
import { TuEstadoCard } from "@/components/salud/TuEstadoCard";
import { RutaCard } from "@/components/ruta/RutaCard";

function Esqueleto() {
  const b = "animate-pulse rounded-[var(--radius-card)] bg-surface-2";
  return (
    <div aria-hidden>
      <div className="mb-8 h-24 w-64 animate-pulse rounded-2xl bg-surface-2" />
      <div className={`${b} mb-4 h-[76px]`} />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-5">
        {Array.from({ length: 5 }, (_, i) => <div key={i} className={`${b} h-[118px] ${i === 4 ? "col-span-2 lg:col-span-1" : ""}`} />)}
      </div>
      <div className="mt-4 grid gap-4 lg:grid-cols-12">
        <div className={`${b} h-[380px] lg:col-span-8`} />
        <div className={`${b} h-[380px] lg:col-span-4`} />
      </div>
    </div>
  );
}

export function InicioView() {
  const ok = useHidratado();
  const ahora = useMinuto();
  const perfil = useSalud((s) => s.perfil);
  const mediciones = useSalud((s) => s.mediciones);
  const intervenciones = useSalud((s) => s.intervenciones);
  const laboratorios = useSalud((s) => s.laboratorios);
  const eventos = useSalud((s) => s.eventos);

  if (!ok || !ahora) return <Esqueleto />;

  const corto = perfil.nombre.trim().split(/\s+/)[0] || "";
  const fecha = format(ahora, "EEEE, d 'de' MMMM", { locale: es });

  return (
    <MotionConfig reducedMotion="user">
      <Encabezado nombre={corto} fecha={fecha.charAt(0).toUpperCase() + fecha.slice(1)} momento={momentoDe(ahora.getHours())} />
      <Stagger className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <StaggerItem className="col-span-full">
          <DatoDelDia mediciones={mediciones} eventos={eventos} laboratorios={laboratorios} />
        </StaggerItem>
        <div className="col-span-full grid grid-cols-2 gap-4 lg:grid-cols-5">
          <ResumenStats perfil={perfil} mediciones={mediciones} />
        </div>
        <StaggerItem className="lg:col-span-7">
          <TuEstadoCard />
        </StaggerItem>
        <StaggerItem className="lg:col-span-5">
          <RutaCard />
        </StaggerItem>
        <StaggerItem className="lg:col-span-8">
          <PesoCard mediciones={mediciones} intervenciones={intervenciones} meta={perfil.metaPesoKg} />
        </StaggerItem>
        <StaggerItem className="lg:col-span-4">
          <HoyCard />
        </StaggerItem>
        <StaggerItem className="lg:col-span-5">
          <ProximoCard />
        </StaggerItem>
        <StaggerItem className="lg:col-span-7">
          <LabCard laboratorios={laboratorios} />
        </StaggerItem>
      </Stagger>
    </MotionConfig>
  );
}
