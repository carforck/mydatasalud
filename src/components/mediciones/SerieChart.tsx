"use client";
import { useId } from "react";
import {
  Area, AreaChart, CartesianGrid, Line, LineChart, ReferenceArea, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from "recharts";
import { fNum } from "@/lib/format";
import { RevelarGrafica } from "@/components/ui";
import { axisProps, fechaTick, gridProps, Punto, TooltipCard } from "./chart";

export interface Banda { id: string; x1: number; x2: number; etiqueta: string; color: string }
export interface Referencia { y: number; etiqueta: string }

type TipProps = { active?: boolean; payload?: readonly { value?: unknown; payload?: Record<string, number> }[] };

function ticksEntre(a: number, b: number, n = 4) {
  if (b <= a) return [a];
  return Array.from({ length: n }, (_, i) => Math.round(a + ((b - a) * (i + 0.5)) / n));
}

/** Serie temporal de una métrica, con bandas (intervenciones) y líneas de referencia opcionales. */
export function SerieChart({ data, xDomain, unidad, decimales = 1, bandas = [], referencias = [], alto = 260 }: {
  data: { t: number; v: number }[];
  xDomain: [number, number];
  unidad: string;
  decimales?: number;
  bandas?: Banda[];
  referencias?: Referencia[];
  alto?: number;
}) {
  const gid = useId().replace(/:/g, "");
  // Dominio Y con los puntos visibles (más el inmediatamente anterior) y las referencias.
  const visibles = data.filter((d, i) => d.t >= xDomain[0] || data[i + 1]?.t >= xDomain[0]);
  const ys = [...visibles.map((d) => d.v), ...referencias.map((r) => r.y)];
  const pad = Math.max(1, (Math.max(...ys) - Math.min(...ys)) * 0.12);
  const yDomain: [number, number] = ys.length ? [Math.floor(Math.min(...ys) - pad), Math.ceil(Math.max(...ys) + pad)] : [0, 1];

  return (
    <RevelarGrafica clave={xDomain.join("-")} style={{ height: alto }} className="-ml-2 w-[calc(100%+8px)]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 18, right: 12, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={`g${gid}`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" style={{ stopColor: "var(--chart-1)", stopOpacity: 0.16 }} />
              <stop offset="100%" style={{ stopColor: "var(--chart-1)", stopOpacity: 0 }} />
            </linearGradient>
          </defs>
          <CartesianGrid {...gridProps} />
          {bandas.map((b, i) => (
            <ReferenceArea key={b.id} x1={Math.max(b.x1, xDomain[0])} x2={b.x2} ifOverflow="hidden"
              fill={b.color} fillOpacity={0.06} strokeOpacity={0}
              label={{ value: String(i + 1), position: "insideTopLeft", fill: "var(--muted)", fontSize: 11, offset: 6 }} />
          ))}
          <XAxis dataKey="t" type="number" scale="time" domain={xDomain} allowDataOverflow ticks={ticksEntre(...xDomain)}
            tickFormatter={fechaTick} {...axisProps} dy={6} />
          <YAxis domain={yDomain} allowDataOverflow width={40} tickCount={4} {...axisProps}
            tickFormatter={(v: number) => fNum(v, 0)} />
          {referencias.map((r) => (
            <ReferenceLine key={r.etiqueta} y={r.y} stroke="var(--faint)" strokeDasharray="4 4"
              label={{ value: r.etiqueta, position: "insideBottomRight", fill: "var(--muted)", fontSize: 11 }} />
          ))}
          <Tooltip cursor={{ stroke: "var(--line)" }}
            content={(p: TipProps) =>
              p.active && p.payload?.length ? (
                <TooltipCard fecha={p.payload[0].payload!.t}>
                  <span>{fNum(Number(p.payload[0].value), decimales)} <span className="font-medium text-muted">{unidad}</span></span>
                </TooltipCard>
              ) : null
            } />
          <Area type="monotone" dataKey="v" stroke="var(--chart-1)" strokeWidth={2} fill={`url(#g${gid})`}
            dot={(p: { cx?: number; cy?: number; index?: number }) => <Punto key={p.index} cx={p.cx} cy={p.cy} color="var(--chart-1)" />}
            activeDot={{ r: 5, fill: "var(--chart-1)", stroke: "var(--surface)", strokeWidth: 2 }}
            isAnimationActive={false} />{/* La animación de recharts recorta mal la curva con allowDataOverflow: se revela con una máscara (RevelarGrafica). */}
        </AreaChart>
      </ResponsiveContainer>
    </RevelarGrafica>
  );
}

/** Presión arterial: sistólica y diastólica con bandas de referencia tenues. */
export function PresionChart({ data, xDomain, alto = 260 }: {
  data: { t: number; sis: number; dia: number }[];
  xDomain: [number, number];
  alto?: number;
}) {
  const ys = data.flatMap((d) => [d.sis, d.dia]);
  const yDomain: [number, number] = [Math.min(60, ...ys) - 5, Math.max(150, ...ys) + 10];
  return (
    <div style={{ height: alto }} className="-ml-2 w-[calc(100%+8px)]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 18, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid {...gridProps} />
          <ReferenceArea y1={120} y2={139} fill="var(--warn)" fillOpacity={0.06} strokeOpacity={0} />
          <ReferenceArea y1={80} y2={89} fill="var(--warn)" fillOpacity={0.06} strokeOpacity={0} />
          <XAxis dataKey="t" type="number" scale="time" domain={xDomain} ticks={ticksEntre(...xDomain)}
            tickFormatter={fechaTick} {...axisProps} dy={6} />
          <YAxis domain={yDomain} width={40} tickCount={5} {...axisProps} />
          <Tooltip cursor={{ stroke: "var(--line)" }}
            content={(p: TipProps) =>
              p.active && p.payload?.length ? (
                <TooltipCard fecha={p.payload[0].payload!.t}>
                  <span>{p.payload[0].payload!.sis}/{p.payload[0].payload!.dia} <span className="font-medium text-muted">mmHg</span></span>
                </TooltipCard>
              ) : null
            } />
          <Line type="monotone" dataKey="sis" name="Sistólica" stroke="var(--chart-1)" strokeWidth={2}
            dot={(p: { cx?: number; cy?: number; index?: number }) => <Punto key={`s${p.index}`} cx={p.cx} cy={p.cy} color="var(--chart-1)" />}
            activeDot={{ r: 5, fill: "var(--chart-1)", stroke: "var(--surface)", strokeWidth: 2 }} animationDuration={700} />
          <Line type="monotone" dataKey="dia" name="Diastólica" stroke="var(--chart-2)" strokeWidth={2}
            dot={(p: { cx?: number; cy?: number; index?: number }) => <Punto key={`d${p.index}`} cx={p.cx} cy={p.cy} color="var(--chart-2)" />}
            activeDot={{ r: 5, fill: "var(--chart-2)", stroke: "var(--surface)", strokeWidth: 2 }} animationDuration={700} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
