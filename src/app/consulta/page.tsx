"use client";
import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { FileDown, MonitorPlay, QrCode } from "lucide-react";
import { Button, Card, CardTitle, Field, Input, PageHeader, ease } from "@/components/ui";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import {
  POR_DEFECTO, SECCIONES, TODAS, calcularPeriodo, construirInforme, ultimaConsulta, urlPresentar,
  type PeriodoTipo, type SeccionId,
} from "@/components/consulta/informe";
import { Informe } from "@/components/consulta/Informe";

const PERIODOS: { value: PeriodoTipo; label: string }[] = [
  { value: "ultima", label: "Desde la última consulta" },
  { value: "3m", label: "3 meses" },
  { value: "6m", label: "6 meses" },
  { value: "1a", label: "1 año" },
  { value: "custom", label: "Personalizado" },
];

export default function ConsultaPage() {
  const ok = useHidratado();
  // La fecha de hoy y el store solo se leen en el navegador (evita valores congelados en el prerender).
  if (!ok) return <PageHeader title="Modo consulta" subtitle="Prepara lo que vas a mostrarle al médico." />;
  return <Preparar />;
}

function Preparar() {
  const router = useRouter();
  const estado = useSalud();
  const hoy = hoyISO();

  const [tipo, setTipo] = useState<PeriodoTipo>("ultima");
  const [custom, setCustom] = useState<{ desde: string; hasta: string } | null>(null);
  const [secciones, setSecciones] = useState<SeccionId[]>(POR_DEFECTO);

  const base = calcularPeriodo(tipo, hoy, estado.consultas, custom ?? undefined);
  const { desde, hasta } = base.desde <= base.hasta ? base : { desde: base.hasta, hasta: base.desde };
  const ultima = ultimaConsulta(estado.consultas, hoy);

  const datos = construirInforme(estado, desde, hasta);

  const alternar = (id: SeccionId) =>
    setSecciones((s) => (s.includes(id) ? s.filter((x) => x !== id) : TODAS.filter((x) => x === id || s.includes(x))));
  const elegirTipo = (t: PeriodoTipo) => {
    if (t === "custom" && !custom) setCustom({ desde, hasta });
    setTipo(t);
  };
  const ir = (imprimir: boolean) => router.push(urlPresentar({ desde, hasta, secciones, imprimir }));

  return (
    <div>
      <PageHeader
        title="Modo consulta"
        subtitle="Prepara lo que vas a mostrarle al médico."
        actions={
          <>
            <Button onClick={() => ir(true)}><FileDown size={16} strokeWidth={1.8} /> Exportar PDF</Button>
            <Button variant="primary" onClick={() => ir(false)}><MonitorPlay size={16} strokeWidth={1.8} /> Presentar</Button>
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
        <div className="flex flex-col gap-4 lg:sticky lg:top-8 lg:self-start">
          <Card>
            <CardTitle hint={`${fFecha(desde)} – ${fFecha(hasta)}`}>Periodo</CardTitle>
            <div className="flex flex-col gap-1">
              {PERIODOS.map((p) => (
                <button key={p.value} onClick={() => elegirTipo(p.value)}
                  className="relative flex items-center justify-between rounded-xl px-3 py-2 text-left text-[14px]">
                  {tipo === p.value && (
                    <motion.span layoutId="periodo-on" className="absolute inset-0 rounded-xl bg-surface-2" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />
                  )}
                  <span className={cn("relative font-medium", tipo === p.value ? "text-ink" : "text-muted")}>{p.label}</span>
                  {p.value === "ultima" && ultima && <span className="relative text-[12px] text-faint">{fFecha(ultima)}</span>}
                </button>
              ))}
            </div>
            {tipo === "custom" && custom && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} transition={{ duration: 0.3, ease }}
                className="mt-3 grid grid-cols-2 gap-3 overflow-hidden">
                <Field label="Desde"><Input type="date" value={custom.desde} max={hoy} onChange={(e) => e.target.value && setCustom({ ...custom, desde: e.target.value })} /></Field>
                <Field label="Hasta"><Input type="date" value={custom.hasta} max={hoy} onChange={(e) => e.target.value && setCustom({ ...custom, hasta: e.target.value })} /></Field>
              </motion.div>
            )}
          </Card>

          <Card>
            <CardTitle hint="Encabezado y pie siempre se incluyen" action={
              <button className="text-[13px] font-medium text-accent" onClick={() => setSecciones(secciones.length === TODAS.length ? [] : TODAS)}>
                {secciones.length === TODAS.length ? "Ninguna" : "Todas"}
              </button>
            }>Secciones</CardTitle>
            <ul className="flex flex-col">
              {SECCIONES.map((x) => (
                <li key={x.id}>
                  <Interruptor activo={secciones.includes(x.id)} onChange={() => alternar(x.id)} label={x.label} hint={x.hint} />
                </li>
              ))}
            </ul>
          </Card>

          <Card className="flex flex-col gap-2">
            <Button disabled className="w-full" title="Disponible al conectar Supabase">
              <QrCode size={16} strokeWidth={1.8} /> Compartir enlace temporal (QR)
            </Button>
            <p className="text-center text-[12px] text-faint">Disponible al conectar Supabase</p>
          </Card>
        </div>

        <div>
          <div className="mb-3 flex items-center justify-between">
            <p className="text-[13px] font-medium text-muted">Vista previa</p>
            <Link href={urlPresentar({ desde, hasta, secciones })} className="text-[13px] font-medium text-accent">Abrir a pantalla completa</Link>
          </div>
          <div className="rounded-[24px] border border-line bg-bg p-4 md:p-6">
            <Informe datos={datos} secciones={secciones} desde={desde} hasta={hasta} generado={hoy} vistaPrevia />
          </div>
        </div>
      </div>
    </div>
  );
}

function Interruptor({ activo, onChange, label, hint }: { activo: boolean; onChange: () => void; label: string; hint: string }) {
  return (
    <button role="switch" aria-checked={activo} onClick={onChange} className="flex w-full items-center gap-3 rounded-xl px-1 py-2 text-left hover:bg-surface-2/60">
      <span className="min-w-0 flex-1">
        <span className="block text-[14px] font-medium">{label}</span>
        <span className="block truncate text-[12px] text-muted">{hint}</span>
      </span>
      <span className={cn("relative h-[22px] w-[38px] shrink-0 rounded-full transition-colors", activo ? "bg-accent" : "bg-line")}>
        <motion.span className="absolute top-[2px] h-[18px] w-[18px] rounded-full bg-surface shadow-sm"
          animate={{ left: activo ? 18 : 2 }} transition={{ type: "spring", bounce: 0.2, duration: 0.3 }} />
      </span>
    </button>
  );
}
