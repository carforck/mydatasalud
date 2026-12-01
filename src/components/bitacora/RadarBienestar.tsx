"use client";
import { addDays, format, parseISO } from "date-fns";
import { useMemo } from "react";
import { PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart, ResponsiveContainer, Tooltip } from "recharts";
import { Card, CardTitle, Empty } from "@/components/ui";
import { fNum } from "@/lib/format";
import type { EntradaBitacora } from "@/lib/types";
import { DIMENSIONES, diaLocal, normalizar } from "./dimensiones";
import { IlusGrafica } from "@/components/ui/ilustraciones";

function promedios(entradas: EntradaBitacora[]) {
  if (!entradas.length) return null;
  return Object.fromEntries(
    DIMENSIONES.map((d) => [d.key, entradas.reduce((s, e) => s + normalizar(e.dimensiones[d.key] ?? 3, d.inversa), 0) / entradas.length]),
  ) as Record<string, number>;
}

export function RadarBienestar({ entradas, hoy }: { entradas: EntradaBitacora[]; hoy: string }) {
  const { data, nAct, nPrev } = useMemo(() => {
    const h = parseISO(hoy);
    const iniAct = format(addDays(h, -6), "yyyy-MM-dd");
    const iniPrev = format(addDays(h, -13), "yyyy-MM-dd");
    const act = entradas.filter((e) => { const d = diaLocal(e); return d >= iniAct && d <= hoy; });
    const prev = entradas.filter((e) => { const d = diaLocal(e); return d >= iniPrev && d < iniAct; });
    const pa = promedios(act);
    const pp = promedios(prev);
    return {
      nAct: act.length,
      nPrev: prev.length,
      data: pa
        ? DIMENSIONES.map((d) => ({
            dim: d.label + (d.inversa ? "*" : ""),
            actual: +pa[d.key].toFixed(2),
            previa: pp ? +pp[d.key].toFixed(2) : undefined,
          }))
        : [],
    };
  }, [entradas, hoy]);

  return (
    <Card className="flex h-full flex-col">
      <CardTitle hint="Promedio de los últimos 7 días frente a los 7 anteriores">Cómo vas</CardTitle>
      {!data.length ? (
        <Empty ilustracion={<IlusGrafica />} title="Aún no hay registros esta semana" text="Cuando registres cómo te sientes, aquí verás tu perfil de bienestar." />
      ) : (
        <>
          <div className="-mx-2 h-[260px] md:h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={data} outerRadius="72%" margin={{ top: 8, right: 24, bottom: 8, left: 24 }}>
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="dim" tick={{ fill: "var(--muted)", fontSize: 12 }} />
                <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
                {nPrev > 0 && (
                  <Radar name="7 días anteriores" dataKey="previa" stroke="var(--chart-2)" strokeDasharray="4 3" strokeWidth={1.5}
                    fill="var(--chart-2)" fillOpacity={0.06} isAnimationActive animationDuration={700} />
                )}
                <Radar name="Últimos 7 días" dataKey="actual" stroke="var(--chart-1)" strokeWidth={2} fill="var(--chart-1)" fillOpacity={0.22}
                  dot={{ r: 2.5, fill: "var(--chart-1)", strokeWidth: 0 }} isAnimationActive animationDuration={700} />
                <Tooltip
                  cursor={false}
                  content={({ active, payload, label }) =>
                    active && payload?.length ? (
                      <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[12px] shadow-[var(--shadow-card)]">
                        <p className="mb-1 font-medium">{String(label).replace("*", "")}</p>
                        {payload.map((p) => (
                          <p key={String(p.dataKey)} className="flex items-center gap-1.5 text-muted">
                            <span className="size-2 rounded-full" style={{ background: p.dataKey === "actual" ? "var(--chart-1)" : "var(--chart-2)" }} />
                            {p.name}: <span className="tabular text-ink">{p.value != null ? fNum(Number(p.value), 1) : "—"}</span>
                          </p>
                        ))}
                      </div>
                    ) : null
                  }
                />
              </RadarChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
            <span className="flex items-center gap-1.5"><span className="h-[2px] w-4 rounded bg-accent" /> Últimos 7 días ({nAct})</span>
            {nPrev > 0 && (
              <span className="flex items-center gap-1.5"><span className="w-4 border-t-[1.5px] border-dashed border-info" /> 7 días anteriores ({nPrev})</span>
            )}
          </div>
          <p className="mt-2 text-[11.5px] leading-snug text-faint">Más afuera = mejor en todos los ejes. *Náuseas y malestar están invertidos: afuera significa menos intensidad.</p>
        </>
      )}
    </Card>
  );
}
