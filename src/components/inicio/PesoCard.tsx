"use client";
import { useMemo, useState } from "react";
import { subMonths, subYears } from "date-fns";
import { Badge, Card, CardTitle, Segmented, toneFromLevel } from "@/components/ui";
import { seriePeso, ultimaPA } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import { hoyISO } from "@/lib/store";
import type { Intervencion, Medicion } from "@/lib/types";
import { PresionChart, SerieChart, type Banda } from "@/components/mediciones/SerieChart";
import { ts } from "@/components/mediciones/util";

type Periodo = "6m" | "1a" | "todo";
type Metrica = "peso" | "presion";
const COLOR: Record<Intervencion["tipo"], string> = {
  farmaco: "var(--chart-2)",
  programa: "var(--chart-3)",
  ejercicio: "var(--chart-1)",
  dieta: "var(--chart-1)",
  otro: "var(--faint)",
};

export function PesoCard({ mediciones, intervenciones, meta }: { mediciones: Medicion[]; intervenciones: Intervencion[]; meta?: number }) {
  const [periodo, setPeriodo] = useState<Periodo>("1a");
  const [metrica, setMetrica] = useState<Metrica>("peso");
  const hoy = ts(hoyISO());

  const data = useMemo(() => seriePeso(mediciones).map((m) => ({ t: ts(m.fecha), v: m.pesoKg! })), [mediciones]);
  const presion = useMemo(
    () => mediciones.filter((m) => m.paSis != null && m.paDia != null).sort((a, b) => a.fecha.localeCompare(b.fecha))
      .map((m) => ({ t: ts(m.fecha), f: m.fecha, sis: m.paSis!, dia: m.paDia! })),
    [mediciones],
  );
  const primera = metrica === "peso" ? data[0]?.t : presion[0]?.t;
  const inicio = periodo === "6m" ? subMonths(hoy, 6).getTime() : periodo === "1a" ? subYears(hoy, 1).getTime() : (primera ?? hoy);
  const xDomain: [number, number] = [inicio, hoy];

  const ordenadas = [...intervenciones].sort((a, b) => a.inicio.localeCompare(b.inicio));
  const bandas: Banda[] = ordenadas
    .map((i) => ({ id: i.id, x1: ts(i.inicio), x2: i.fin ? ts(i.fin) : hoy, etiqueta: i.nombre, color: COLOR[i.tipo] }))
    .filter((b) => b.x2 >= inicio);
  const visiblesPeso = data.filter((d) => d.t >= inicio).length;
  const presionVisible = presion.filter((d) => d.t >= inicio);
  // Igual que la tarjeta del resumen: promedio de las tomas del último día (la gráfica sigue mostrando tomas sueltas).
  const ultPA = useMemo(() => ultimaPA(mediciones), [mediciones]);

  return (
    <Card className="h-full">
      <CardTitle
        hint={metrica === "peso"
          ? (meta != null ? `Meta: ${fNum(meta, 0)} kg` : undefined)
          : (ultPA ? (ultPA.tomas > 1
            ? `Promedio ${fFecha(ultPA.fecha, "d MMM")}: ${ultPA.sis}/${ultPA.dia} mmHg (${ultPA.tomas} tomas)`
            : `Última: ${ultPA.sis}/${ultPA.dia} mmHg · ${fFecha(ultPA.fecha)}`) : undefined)}
        action={
          <div className="flex flex-wrap justify-end gap-2">
            <Segmented value={metrica} onChange={setMetrica} options={[{ value: "peso", label: "Peso" }, { value: "presion", label: "Presión" }]} />
            <Segmented value={periodo} onChange={setPeriodo} options={[{ value: "6m", label: "6M" }, { value: "1a", label: "1A" }, { value: "todo", label: "Todo" }]} />
          </div>
        }
      >
        {metrica === "peso" ? "Peso en el tiempo" : "Presión arterial"}
      </CardTitle>
      {metrica === "presion" ? (
        presionVisible.length === 0 ? (
          <p className="py-16 text-center text-[14px] text-muted">
            {presion.length === 0 ? "Aún no hay registros de presión." : "No hay tomas de presión en este periodo."}
          </p>
        ) : (
          <>
            <PresionChart data={presionVisible} xDomain={xDomain} />
            <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1 text-[12px] text-muted">
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: "var(--chart-1)" }} />Sistólica</span>
              <span className="inline-flex items-center gap-1.5"><span className="size-2 rounded-full" style={{ background: "var(--chart-2)" }} />Diastólica</span>
              <span className="text-faint">Franja tenue: rango elevado</span>
              {ultPA && <Badge tone={toneFromLevel(ultPA.nivel)} respira={ultPA.nivel >= 3} className="ml-auto">{ultPA.etiqueta}</Badge>}
            </div>
          </>
        )
      ) : data.length === 0 ? (
        <p className="py-16 text-center text-[14px] text-muted">Aún no hay registros de peso.</p>
      ) : (
        <>
          <SerieChart data={data} xDomain={xDomain} unidad="kg" bandas={bandas}
            referencias={meta != null ? [{ y: meta, etiqueta: `Meta ${fNum(meta, 0)} kg` }] : []} />
          {visiblesPeso < 2 && (
            <p className="mt-2 text-[12px] text-faint">Pocos registros en este periodo; la línea parte del registro anterior.</p>
          )}
        </>
      )}
      {bandas.length > 0 && (
        <ul className="mt-4 flex flex-col gap-1.5 border-t border-line pt-3">
          {bandas.map((b, i) => {
            const it = ordenadas.find((x) => x.id === b.id)!;
            return (
              <li key={b.id} className="flex items-start gap-2.5 text-[13px]">
                <span className="mt-[3px] inline-flex size-4 shrink-0 items-center justify-center rounded-[5px] text-[10px] font-semibold text-muted"
                  style={{ background: `color-mix(in srgb, ${b.color} 18%, transparent)` }}>{i + 1}</span>
                <span className="min-w-0 flex-1 text-ink">{it.nombre}</span>
                <span className="shrink-0 text-muted tabular">desde {fFecha(it.inicio, "MMM yyyy")}{it.fin ? ` hasta ${fFecha(it.fin, "MMM yyyy")}` : ""}</span>
              </li>
            );
          })}
        </ul>
      )}
    </Card>
  );
}
