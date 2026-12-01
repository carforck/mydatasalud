"use client";
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { axisProps, gridProps } from "@/components/mediciones/chart";
import type { porMes } from "./datos";

const SERIES = [
  { key: "consulta", label: "Consultas", color: "var(--chart-1)" },
  { key: "procedimiento", label: "Procedimientos", color: "var(--chart-2)" },
  { key: "otros", label: "Otros", color: "var(--chart-3)" },
] as const;

type Fila = ReturnType<typeof porMes>[number];

export function GraficaMensual({ datos }: { datos: Fila[] }) {
  const enero = datos.filter((d) => d.mes.endsWith("-01")).map((d) => d.mes);
  return (
    <div>
      <div className="h-[220px] w-full md:h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos} margin={{ top: 8, right: 4, bottom: 0, left: -14 }} barCategoryGap="18%">
            <CartesianGrid {...gridProps} />
            <XAxis dataKey="mes" {...axisProps} ticks={enero} interval={0} tickFormatter={(m: string) => m.slice(0, 4)} />
            <YAxis {...axisProps} allowDecimals={false} width={44} />
            <Tooltip cursor={{ fill: "var(--surface-2)" }} content={<Tip />} />
            {SERIES.map((s, i) => (
              <Bar key={s.key} dataKey={s.key} name={s.label} stackId="a" fill={s.color}
                radius={i === SERIES.length - 1 ? [3, 3, 0, 0] : 0} maxBarSize={14} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {SERIES.map((s) => (
          <span key={s.key} className="flex items-center gap-1.5">
            <span className="size-2.5 rounded-sm" style={{ background: s.color }} /> {s.label}
          </span>
        ))}
      </div>
    </div>
  );
}

type TipProps = { active?: boolean; payload?: { payload: Fila }[] };
function Tip({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null;
  const f = payload[0].payload;
  const total = f.consulta + f.procedimiento + f.otros;
  return (
    <div className="rounded-2xl border border-line bg-surface px-3.5 py-2.5 shadow-[var(--shadow-card)]">
      <p className="mb-1 text-[12px] capitalize text-muted">{format(parseISO(`${f.mes}-01`), "MMMM yyyy", { locale: es })}</p>
      {total === 0 ? (
        <p className="text-[13px] text-muted">Sin atenciones</p>
      ) : (
        <ul className="flex flex-col gap-0.5 text-[13px]">
          {SERIES.filter((s) => f[s.key] > 0).map((s) => (
            <li key={s.key} className="flex items-center justify-between gap-4">
              <span className="flex items-center gap-1.5 text-muted"><span className="size-2 rounded-sm" style={{ background: s.color }} />{s.label}</span>
              <span className="tabular font-semibold">{f[s.key]}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
