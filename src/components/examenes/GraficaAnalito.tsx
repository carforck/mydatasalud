"use client";
import { CartesianGrid, Line, LineChart, ReferenceArea, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ANALITOS } from "@/lib/health";
import type { AnalitoKey } from "@/lib/types";
import { fFecha } from "@/lib/format";
import { RevelarGrafica } from "@/components/ui";
import { fValor, type Punto } from "./datos";

interface PuntoProps { cx?: number; cy?: number; payload?: Punto }

function Marca({ cx, cy, payload }: PuntoProps) {
  if (cx == null || cy == null || !payload) return null;
  const color = payload.fuera ? "var(--warn)" : "var(--chart-1)";
  if (payload.dudosa) {
    return <circle cx={cx} cy={cy} r={5} fill="var(--surface)" stroke="var(--warn)" strokeWidth={2} strokeDasharray="2 2" />;
  }
  return <circle cx={cx} cy={cy} r={4.5} fill={color} stroke="var(--surface)" strokeWidth={2} />;
}

function Globo({ active, payload }: { active?: boolean; payload?: { payload: Punto }[] }) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="rounded-xl border border-line bg-surface px-3 py-2 text-[13px] shadow-[var(--shadow-card)]">
      <p className="text-muted">{fFecha(p.fecha)}</p>
      <p className="tabular font-semibold">
        {p.texto} <span className="font-normal text-muted">{p.unidad}</span>
      </p>
      {p.dudosa && <p className="text-warn">Unidad por verificar</p>}
    </div>
  );
}

function pasoBonito(x: number) {
  const m = Math.pow(10, Math.floor(Math.log10(x || 1)));
  const f = x / m;
  return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * m;
}

export function GraficaAnalito({ analito, puntos }: { analito: string; puntos: Punto[] }) {
  const def = ANALITOS[analito as AnalitoKey];
  const vals = puntos.map((p) => p.valor);
  const lo = Math.min(...vals, def?.min ?? Infinity);
  const hi = Math.max(...vals, def?.max ?? -Infinity);
  const pad = (hi - lo || Math.abs(hi) || 1) * 0.15;
  const paso = pasoBonito((hi - lo + 2 * pad) / 4);
  const y0 = Math.max(0, Math.floor((lo - pad) / paso) * paso);
  const y1 = Math.ceil((hi + pad) / paso) * paso;
  const ticks = Array.from({ length: Math.round((y1 - y0) / paso) + 1 }, (_, i) => y0 + i * paso);
  const datos = puntos.map((p) => ({ ...p, etiqueta: fFecha(p.fecha, "MMM yy") }));

  return (
    <RevelarGrafica clave={analito} className="h-56 w-full md:h-64">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={datos} margin={{ top: 10, right: 12, bottom: 0, left: 0 }}>
          <CartesianGrid vertical={false} stroke="var(--line)" strokeDasharray="0" />
          {def && (def.min != null || def.max != null) && (
            <ReferenceArea
              y1={def.min ?? y0}
              y2={def.max ?? y1}
              fill="var(--accent)"
              fillOpacity={0.08}
              stroke="none"
              ifOverflow="hidden"
            />
          )}
          <XAxis dataKey="etiqueta" tickLine={false} axisLine={false} tick={{ fill: "var(--faint)", fontSize: 12 }} interval="preserveStartEnd" padding={{ left: 12, right: 12 }} />
          <YAxis
            domain={[y0, y1]}
            ticks={ticks}
            tickLine={false}
            axisLine={false}
            width={48}
            tick={{ fill: "var(--faint)", fontSize: 12 }}
            tickFormatter={(v: number) => (Math.abs(v) >= 1000 ? `${Math.round(v / 1000)} mil` : fValor(Math.round(v * 100) / 100))}
          />
          <Tooltip content={<Globo />} cursor={{ stroke: "var(--line)" }} />
          <Line
            type="monotone"
            dataKey="valor"
            stroke="var(--chart-1)"
            strokeWidth={2}
            dot={(p: { cx?: number; cy?: number; index?: number; payload?: unknown }) => (
              <Marca key={`m-${p.index}`} cx={p.cx} cy={p.cy} payload={p.payload as Punto} />
            )}
            activeDot={{ r: 6, fill: "var(--chart-1)", stroke: "var(--surface)", strokeWidth: 2 }}
            isAnimationActive={false}
            animationDuration={700}
          />
        </LineChart>
      </ResponsiveContainer>
    </RevelarGrafica>
  );
}
