"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { Badge, Card, CountUp, StaggerItem, toneFromLevel } from "@/components/ui";
import { clasificarImc, imc, seriePeso, ultimaPA } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import type { Medicion, Perfil } from "@/lib/types";
import { AnilloMeta, PulsoLinea, Sparkline } from "./graficos";
import { BotonInfo, ValorExplicable } from "@/components/salud/ValorExplicable";
import { usePanorama } from "@/components/salud/nivel";
import type { Hallazgo } from "@/lib/interpretacion";

const signo = (v: number) => (Math.abs(v) < 0.05 ? "" : v > 0 ? "+" : "−");
const conSigno = (v: number) => signo(v) + fNum(Math.abs(v), 1);
const TONO_COLOR = { accent: "var(--accent)", info: "var(--info)", warn: "var(--warn)", danger: "var(--danger)", neutral: "var(--muted)" } as const;

function Firmado({ v, className }: { v: number; className?: string }) {
  return (
    <span className={className}>
      {signo(v)}
      <CountUp value={Math.abs(v)} decimals={1} />
    </span>
  );
}

function Unidad({ children }: { children: ReactNode }) {
  return <span className="ml-1 text-[15px] font-medium text-muted">{children}</span>;
}

/**
 * Tarjeta de métrica que lleva a Mediciones (se eleva al pasar y se hunde al presionar).
 * Con `info`, muestra un botón "i" que abre "¿Qué significa?" sin navegar: el enlace cubre la
 * tarjeta como capa (no envuelve al botón, para no anidar elementos interactivos).
 */
function Mini({ label, children, foot, extra, href = "/mediciones", info }: { label: string; children: ReactNode; foot?: ReactNode; extra?: ReactNode; href?: string; info?: Hallazgo }) {
  if (!info) {
    return (
      <Link href={href} className="block h-full rounded-[var(--radius-card)] focus-visible:outline-2 focus-visible:outline-accent">
        <Card interactive className="relative flex h-full flex-col gap-1 overflow-hidden p-4 md:p-5">
          <span className="text-[13px] font-medium text-muted">{label}</span>
          <span className="font-display text-[32px] font-semibold leading-none tracking-tight">{children}</span>
          {foot && <div className="mt-1 text-[13px] text-muted">{foot}</div>}
          {extra}
        </Card>
      </Link>
    );
  }
  return (
    <Card interactive className="relative flex h-full flex-col gap-1 overflow-hidden p-4 md:p-5">
      <Link href={href} aria-label={`${label}: ver mediciones`} className="absolute inset-0 z-0 rounded-[inherit] focus-visible:outline-2 focus-visible:outline-accent" />
      <span className="pointer-events-none flex items-start justify-between gap-1">
        <span className="text-[13px] font-medium text-muted">{label}</span>
      </span>
      <BotonInfo hallazgo={info} className="absolute right-1 top-1 z-10" />
      <span className="pointer-events-none font-display text-[32px] font-semibold leading-none tracking-tight">{children}</span>
      {foot && <div className="pointer-events-none mt-1 text-[13px] text-muted">{foot}</div>}
      {extra}
    </Card>
  );
}

export function ResumenStats({ perfil, mediciones }: { perfil: Perfil; mediciones: Medicion[] }) {
  const { hallazgos } = usePanorama();
  const hImc = hallazgos.find((h) => h.metrica === "imc");
  const hPa = hallazgos.find((h) => h.metrica === "presion");
  const serie = seriePeso(mediciones);
  const act = serie.at(-1);
  const ant = serie.at(-2);
  const ini = serie[0];
  const valorImc = act?.pesoKg ? imc(act.pesoKg, perfil.estaturaM) : null;
  const claseImc = valorImc != null ? clasificarImc(valorImc) : null;
  // Presión: promedio de las tomas del último día con registros (no la primera toma suelta).
  const pa = ultimaPA(mediciones);
  const tonoPa = pa ? toneFromLevel(pa.nivel) : "neutral";
  const meta = perfil.metaPesoKg;
  const faltan = act?.pesoKg != null && meta != null ? act.pesoKg - meta : null;
  // Progreso hacia la meta desde el peso más alto registrado.
  const maximo = serie.length ? Math.max(...serie.map((m) => m.pesoKg!)) : null;
  const progreso = faltan != null && maximo != null && meta != null ? (faltan <= 0 ? 1 : maximo > meta ? (maximo - act!.pesoKg!) / (maximo - meta) : 0) : 0;

  return (
    <>
      <StaggerItem className="[&>*]:h-full">
        <Mini label="Peso actual"
          foot={act ? (
            <span className="flex items-end justify-between gap-2">
              <span>{fFecha(act.fecha)}</span>
              {serie.length > 1 && <Sparkline valores={serie.slice(-12).map((m) => m.pesoKg!)} ancho={52} alto={20} area={false} className="shrink-0" />}
            </span>
          ) : "Sin registros"}>
          {act?.pesoKg != null ? <><CountUp value={act.pesoKg} /><Unidad>kg</Unidad></> : "—"}
        </Mini>
      </StaggerItem>
      <StaggerItem className="[&>*]:h-full">
        <Mini label="IMC" info={hImc} foot={claseImc ? (
          <ValorExplicable hallazgo={hImc} sinIcono className="pointer-events-auto relative z-10 -my-3 py-3">
            <Badge tone={toneFromLevel(claseImc.nivel)} respira={claseImc.nivel >= 4} className="whitespace-nowrap">{claseImc.etiqueta}</Badge>
          </ValorExplicable>
        ) : "Sin registros"}>
          {valorImc != null ? <CountUp value={valorImc} /> : "—"}
        </Mini>
      </StaggerItem>
      <StaggerItem className="[&>*]:h-full">
        <Mini label="Cambio vs. anterior"
          foot={ant && act ? (
            <>
              vs. <span className="tabular">{fFecha(ant.fecha)}</span>
              {ini && ini !== act && <> · <span className="font-medium text-ink tabular">{conSigno(act.pesoKg! - ini.pesoKg!)} kg</span> desde el inicio</>}
            </>
          ) : undefined}>
          {act && ant ? <><Firmado v={act.pesoKg! - ant.pesoKg!} /><Unidad>kg</Unidad></> : "—"}
        </Mini>
      </StaggerItem>
      <StaggerItem className="[&>*]:h-full">
        <Mini label="Presión arterial" info={hPa}
          foot={pa ? (
            <span className="flex flex-col gap-1">
              <span className="flex items-center gap-2">
                <ValorExplicable hallazgo={hPa} sinIcono className="pointer-events-auto relative z-10 -my-3 py-3">
                  <Badge tone={tonoPa} respira={pa.nivel >= 3} className="whitespace-nowrap">{pa.etiqueta}</Badge>
                </ValorExplicable>
                <PulsoLinea color={TONO_COLOR[tonoPa]} latidos={1} ancho={36} alto={14} className="shrink-0" />
              </span>
              <span>{pa.tomas > 1 ? `Promedio de ${pa.tomas} tomas · ` : ""}{fFecha(pa.fecha, "d MMM yy")}</span>
            </span>
          ) : "Sin registros"}>
          {pa ? (
            <>
              <CountUp value={pa.sis} decimals={0} />
              <span className="text-muted">/</span>
              <CountUp value={pa.dia} decimals={0} />
            </>
          ) : "—"}
        </Mini>
      </StaggerItem>
      <StaggerItem className="col-span-2 lg:col-span-1 [&>*]:h-full">
        {meta == null || faltan == null ? (
          <Mini label="Meta de peso" foot="Sin meta definida">—</Mini>
        ) : (
          <Link href="/mediciones" className="block h-full rounded-[var(--radius-card)]">
            <Card interactive className="flex h-full items-center gap-4 p-4 md:flex-col md:items-start md:gap-3 md:p-5 lg:flex-row lg:items-center xl:flex-col xl:items-start">
              <AnilloMeta p={progreso} size={64} grosor={6}>
                <span className="text-[13px] font-semibold tabular"><CountUp value={Math.round(progreso * 100)} decimals={0} />%</span>
              </AnilloMeta>
              <div className="min-w-0">
                <span className="text-[13px] font-medium text-muted">{faltan <= 0 ? "Meta de peso" : "Para la meta"}</span>
                {faltan <= 0 ? (
                  <p className="mt-1"><Badge tone="accent">Meta alcanzada</Badge></p>
                ) : (
                  <p className="font-display text-[26px] font-semibold leading-tight tracking-tight">
                    <span className="mr-1 text-[15px] font-medium text-muted">faltan</span><CountUp value={faltan} /><Unidad>kg</Unidad>
                  </p>
                )}
                <p className="text-[13px] text-muted">Meta: {fNum(meta, 0)} kg{maximo != null && faltan > 0 ? ` · desde ${fNum(maximo, 1)} kg` : ""}</p>
              </div>
            </Card>
          </Link>
        )}
      </StaggerItem>
    </>
  );
}
