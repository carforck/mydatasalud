"use client";
import { Bar, BarChart, ResponsiveContainer, Tooltip, XAxis } from "recharts";
import { Pencil } from "lucide-react";
import { Badge, Button, Card } from "@/components/ui";
import { useSalud, hoyISO } from "@/lib/store";
import { seriePeso } from "@/lib/health";
import { fCop, fFecha, fNum } from "@/lib/format";
import type { Alternativa, Intervencion, Medicion } from "@/lib/types";
import { TooltipCaja } from "@/components/tratamiento/comun";

export const FUENTE_PRECIOS = "SISMED 2026, precio promedio de venta reportado; no es precio de farmacia.";

const TONO_INVIMA = {
  vigente: "accent",
  "sin registro": "danger",
  "por verificar": "warn",
  "no aplica": "neutral",
} as const;

const VIA: Record<Alternativa["via"], string> = {
  oral: "Oral", inyectable: "Inyectable", "no farmacológica": "No farmacológica", "quirúrgica": "Quirúrgica",
};

export const costoMes = (precioCop: number, rindeDias: number) => (precioCop / Math.max(rindeDias, 1)) * 30;

/** Cambio de peso entre el inicio y el fin (u hoy) de una intervención. */
export function resultadoReal(i: Intervencion, mediciones: Medicion[]) {
  const s = seriePeso(mediciones);
  const fin = i.fin ?? hoyISO();
  const antes = s.filter((m) => m.fecha <= i.inicio).at(-1);
  const dentro = s.filter((m) => m.fecha >= i.inicio && m.fecha <= fin);
  const a = antes ?? dentro[0];
  const b = dentro.at(-1);
  if (!a || !b || a.id === b.id) return null;
  return { delta: b.pesoKg! - a.pesoKg!, desde: a, hasta: b, enCurso: !i.fin };
}

export function TarjetaAlternativa({ a, onEditar }: { a: Alternativa; onEditar: () => void }) {
  const intervencion = useSalud((s) => (a.intervencionId ? s.intervenciones.find((i) => i.id === a.intervencionId) : undefined));
  const mediciones = useSalud((s) => s.mediciones);
  const res = intervencion ? resultadoReal(intervencion, mediciones) : null;
  const escalado = a.precios.length > 1;

  return (
    <Card className="flex h-full flex-col">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <h3 className="text-[17px] font-semibold leading-tight">{a.nombre}</h3>
          <p className="mt-0.5 text-[13px] text-muted">{a.principioActivo !== "—" ? `${a.principioActivo} · ` : ""}{VIA[a.via]}</p>
        </div>
        <Badge tone={TONO_INVIMA[a.estadoInvima]} className="shrink-0">
          {a.estadoInvima === "vigente" ? "INVIMA vigente" : a.estadoInvima === "no aplica" ? "INVIMA no aplica" : a.estadoInvima === "sin registro" ? "Sin registro INVIMA" : "INVIMA por verificar"}
        </Badge>
      </div>

      <dl className="mt-4 flex flex-col gap-2.5 text-[13px]">
        <div>
          <dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Indicación</dt>
          <dd className="mt-0.5">{a.indicacion}</dd>
        </div>
        {a.registroInvima && (
          <div>
            <dt className="text-[11px] font-medium uppercase tracking-wide text-faint">Registro</dt>
            <dd className="mt-0.5 tabular">{a.registroInvima}</dd>
          </div>
        )}
      </dl>

      {a.precios.length > 0 && (
        <div className="mt-4 rounded-2xl bg-surface-2 p-3">
          <p className="mb-2 text-[11px] font-medium uppercase tracking-wide text-faint">Costo estimado de 30 días</p>
          <ul className="flex flex-col gap-1.5">
            {a.precios.map((p) => (
              <li key={p.presentacion} className="flex items-baseline justify-between gap-3 text-[13px]">
                <span className="min-w-0 text-muted">{p.presentacion}</span>
                <span className="tabular shrink-0 font-medium">{fCop(costoMes(p.precioCop, p.rindeDias))}</span>
              </li>
            ))}
          </ul>
          {escalado && <MiniCostos a={a} />}
          <p className="mt-2 text-[11px] leading-snug text-faint">{FUENTE_PRECIOS}</p>
        </div>
      )}

      {a.notas && <p className="mt-3 text-[13px] text-muted">{a.notas}</p>}

      {intervencion && (
        <div className="mt-3 rounded-2xl border border-line p-3">
          <p className="text-[11px] font-medium uppercase tracking-wide text-faint">Resultado real · {intervencion.nombre}</p>
          {res ? (
            <p className="mt-1 text-[13px]">
              <span className="font-display text-[20px] font-semibold tabular">{res.delta > 0 ? "+" : res.delta < 0 ? "−" : ""}{fNum(Math.abs(res.delta))} kg</span>{" "}
              <span className="text-muted">{res.delta < 0 ? "perdidos" : res.delta > 0 ? "ganados" : ""} entre {fFecha(res.desde.fecha)} y {fFecha(res.hasta.fecha)}{res.enCurso ? " (en curso)" : ""}</span>
            </p>
          ) : (
            <p className="mt-1 text-[13px] text-muted">Faltan mediciones de peso al inicio y durante la intervención.</p>
          )}
        </div>
      )}

      <div className="mt-auto flex justify-end pt-4">
        <Button variant="ghost" className="h-8 px-3 text-[13px]" onClick={onEditar}><Pencil size={14} strokeWidth={1.8} /> Editar</Button>
      </div>
    </Card>
  );
}

function MiniCostos({ a }: { a: Alternativa }) {
  const datos = a.precios.map((p) => ({ etapa: p.presentacion.split("×")[0].trim(), costo: Math.round(costoMes(p.precioCop, p.rindeDias)) }));
  return (
    <div className="mt-3 h-24">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={datos} margin={{ top: 4, right: 0, bottom: 0, left: 0 }}>
          <XAxis dataKey="etapa" tick={{ fontSize: 10, fill: "var(--faint)" }} axisLine={false} tickLine={false} interval={0} />
          <Tooltip
            cursor={{ fill: "var(--line)", opacity: 0.4 }}
            content={({ active, payload, label }) =>
              active && payload?.length ? <TooltipCaja titulo={String(label)} filas={[{ label: "30 días", valor: fCop(Number(payload[0].value)) }]} /> : null
            }
          />
          <Bar dataKey="costo" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={32} isAnimationActive={false} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
