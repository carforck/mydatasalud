"use client";
import { useMemo } from "react";
import { startOfWeek, parseISO } from "date-fns";
import { Bar, BarChart, CartesianGrid, ReferenceLine, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { Card, CardTitle } from "@/components/ui";
import { useSalud, hoyISO } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { isoDe, sumarDias, TooltipCaja } from "./comun";
import { estadoEtapas } from "./Intervenciones";

const COLORES = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
const semana = (iso: string) => isoDe(startOfWeek(parseISO(iso), { weekStartsOn: 1 }));
const MAX_SEMANAS = 26;

/** Síntomas registrados en la bitácora por semana, con los cambios de dosis marcados. */
export function EfectosSecundarios() {
  const bitacora = useSalud((s) => s.bitacora);
  const intervenciones = useSalud((s) => s.intervenciones);

  const datos = useMemo(() => {
    const conSintomas = bitacora.filter((b) => b.sintomas?.length);
    if (!conSintomas.length) return null;

    // Intervención con etapas más reciente (la que más interesa contrastar).
    const conEtapas = intervenciones.filter((i) => i.etapas?.length).sort((a, b) => b.inicio.localeCompare(a.inicio))[0];
    const etapas = conEtapas ? estadoEtapas(conEtapas.etapas!).orden : [];

    // Síntomas más frecuentes (3) + resto.
    const cuenta = new Map<string, number>();
    for (const b of conSintomas) for (const s of b.sintomas) cuenta.set(s, (cuenta.get(s) ?? 0) + 1);
    const top = [...cuenta.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3).map(([s]) => s);
    const series = cuenta.size > 3 ? [...top, "Otros"] : top;

    const hoy = hoyISO();
    const fechas = [...conSintomas.map((b) => b.fechaHora.slice(0, 10)), ...etapas.map((e) => e.inicio).filter((d) => d <= hoy)];
    let desde = semana(fechas.reduce((m, d) => (d < m ? d : m), hoy));
    const ultima = semana(hoy);
    const minimo = sumarDias(ultima, -7 * (MAX_SEMANAS - 1));
    if (desde < minimo) desde = minimo;

    const filas: Record<string, number | string>[] = [];
    for (let w = desde; w <= ultima; w = sumarDias(w, 7)) {
      const f: Record<string, number | string> = { semana: w };
      for (const s of series) f[s] = 0;
      filas.push(f);
    }
    const idx = new Map(filas.map((f, i) => [f.semana as string, i]));
    for (const b of conSintomas) {
      const i = idx.get(semana(b.fechaHora.slice(0, 10)));
      if (i == null) continue;
      for (const s of b.sintomas) {
        const k = top.includes(s) ? s : "Otros";
        filas[i][k] = (filas[i][k] as number) + 1;
      }
    }
    const marcas = etapas.map((e) => ({ x: semana(e.inicio), dosis: e.dosis })).filter((m) => idx.has(m.x));
    return { filas, series, marcas, nombre: conEtapas?.nombre };
  }, [bitacora, intervenciones]);

  if (!datos) return null;

  return (
    <Card>
      <CardTitle hint={datos.marcas.length ? `Líneas verticales: cambios de dosis${datos.nombre ? ` de ${datos.nombre}` : ""}.` : "Registros de síntomas de la bitácora por semana."}>
        Síntomas por semana
      </CardTitle>
      <div className="h-56 w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={datos.filas} margin={{ top: 16, right: 8, bottom: 0, left: -24 }}>
            <CartesianGrid vertical={false} stroke="var(--line)" />
            <XAxis dataKey="semana" tickFormatter={(v: string) => fFecha(v, "d MMM")} tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} minTickGap={16} />
            <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: "var(--faint)" }} axisLine={false} tickLine={false} />
            <Tooltip
              cursor={{ fill: "var(--surface-2)" }}
              content={({ active, payload, label }) =>
                active && payload?.length ? (
                  <TooltipCaja
                    titulo={`Semana del ${fFecha(String(label), "d MMM")}`}
                    filas={payload.map((p) => ({ label: String(p.name), valor: String(p.value), color: String(p.color) }))}
                  />
                ) : null
              }
            />
            {datos.series.map((s, i) => (
              <Bar key={s} dataKey={s} stackId="s" fill={COLORES[i]} radius={i === datos.series.length - 1 ? [4, 4, 0, 0] : 0} maxBarSize={28} />
            ))}
            {datos.marcas.map((m) => (
              <ReferenceLine key={m.x + m.dosis} x={m.x} stroke="var(--accent)" strokeDasharray="3 3" label={{ value: m.dosis, position: "top", fontSize: 10, fill: "var(--muted)" }} />
            ))}
          </BarChart>
        </ResponsiveContainer>
      </div>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
        {datos.series.map((s, i) => (
          <span key={s} className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full" style={{ background: COLORES[i] }} />{s}</span>
        ))}
      </div>
    </Card>
  );
}
