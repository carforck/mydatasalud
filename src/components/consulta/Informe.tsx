"use client";
// Informe clínico para el modo consulta. Se usa en la vista previa (/consulta) y en /consulta/presentar.
import type { ReactNode } from "react";
import { motion } from "motion/react";
import { format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import {
  CartesianGrid, Legend, Line, LineChart, PolarAngleAxis, PolarGrid, PolarRadiusAxis, Radar, RadarChart,
  ReferenceArea, ReferenceLine, Tooltip, XAxis, YAxis,
} from "recharts";
import { AlertCircle, ArrowDownRight, ArrowUpRight, FileText, HelpCircle, Minus } from "lucide-react";
import { Badge, ease, toneFromLevel } from "@/components/ui";
import { cn } from "@/lib/cn";
import { edad } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import type { Informe as TInforme, SeccionId } from "./informe";
import "./informe-print.css";

const s = {
  hoja: "ds-informe-hoja", seccion: "ds-informe-seccion", grafica: "ds-informe-grafica",
  fila: "ds-informe-fila", salto: "ds-informe-salto", pie: "ds-informe-pie",
};

const ANCHO_IMPRESION = 660;
const fCorta = (t: number) => format(t, "MMM yy", { locale: es });
const fLarga = (t: number) => format(t, "d MMM yyyy", { locale: es });
const BANDA_COLOR: Record<string, string> = {
  farmaco: "var(--chart-2)", ejercicio: "var(--chart-1)", dieta: "var(--chart-3)", programa: "var(--chart-4)", otro: "var(--chart-3)",
};
const fValor = (v: number | string) =>
  typeof v === "number" ? v.toLocaleString("es-CO", { maximumFractionDigits: 2 }) : v;

export function Informe({
  datos: d, secciones, desde, hasta, generado, imprimiendo = false, vistaPrevia = false,
}: {
  datos: TInforme; secciones: SeccionId[]; desde: string; hasta: string; generado: string;
  imprimiendo?: boolean; vistaPrevia?: boolean;
}) {
  const on = (id: SeccionId) => secciones.includes(id);
  const animar = !imprimiendo;
  const { perfil } = d;

  return (
    <article className={cn(s.hoja, "@container mx-auto flex w-full max-w-4xl flex-col gap-5 text-[15px]")}>
      {/* a. Encabezado */}
      <header className={cn(s.seccion, "border-b border-line pb-5")}>
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <p className="text-[12px] font-medium uppercase tracking-[0.08em] text-muted">Informe para consulta médica</p>
            <h1 className="mt-1 font-display text-[26px] font-semibold tracking-tight md:text-[30px]">{perfil.nombre}</h1>
            <p className="mt-1 text-muted">
              {edad(perfil.nacimiento, new Date(hasta + "T12:00:00"))} años · {perfil.sexo === "M" ? "Masculino" : "Femenino"} · {fNum(perfil.estaturaM, 2)} m
              {d.docActual && <> · {d.docActual.tipo} {d.docActual.numero}</>}
            </p>
          </div>
          <div className="text-[13px] text-muted sm:text-right print:text-right">
            <p><span className="text-ink">Periodo:</span> {fFecha(desde)} – {fFecha(hasta)} ({d.dias} días)</p>
            <p>Generado el {fFecha(generado)}</p>
          </div>
        </div>
        <dl className="mt-4 grid grid-cols-1 gap-x-6 gap-y-1 text-[13px] @xl:grid-cols-3 print:grid-cols-3">
          <Dato k="EPS" v={`${perfil.eps}${perfil.regimen ? ` · ${perfil.regimen}` : ""}`} />
          <Dato k="IPS primaria" v={perfil.ipsPrimaria} />
          {perfil.programa && <Dato k="Programa" v={perfil.programa} />}
        </dl>
      </header>

      {/* b. Resumen */}
      {on("resumen") && (
        <Seccion titulo="Resumen" animar={animar}>
          <div className="grid grid-cols-2 gap-3 @2xl:grid-cols-4 print:grid-cols-4">
            <Metrica etiqueta="Peso actual" valor={d.peso.actual?.pesoKg != null ? `${fNum(d.peso.actual.pesoKg)} kg` : "—"}
              pie={d.peso.actual
                ? <span className="inline-flex flex-wrap items-center gap-1.5">{fFecha(d.peso.actual.fecha)}{d.peso.actual.porVerificar && <PorVerificar />}</span>
                : "Sin registro"} />
            <Metrica etiqueta="IMC" valor={d.peso.imc ? fNum(d.peso.imc) : "—"}
              pie={d.peso.clasificacion && <Badge tone={toneFromLevel(d.peso.clasificacion.nivel)}>{d.peso.clasificacion.etiqueta}</Badge>} />
            <Metrica etiqueta="Cambio en el periodo"
              valor={d.peso.cambio ? `${d.peso.cambio.kg > 0 ? "+" : ""}${fNum(d.peso.cambio.kg)} kg` : "—"}
              pie={d.peso.cambio
                ? <span className="inline-flex items-center gap-1"><Tendencia v={d.peso.cambio.kg} />{d.peso.cambio.pct > 0 ? "+" : ""}{fNum(d.peso.cambio.pct)} % desde {fFecha(d.peso.cambio.desdeFecha)}</span>
                : "Sin datos suficientes"} />
            <Metrica etiqueta="Última PA" valor={d.pa.ultima ? `${d.pa.ultima.sis}/${d.pa.ultima.dia}` : "—"}
              pie={d.pa.ultima && d.pa.clasificacion
                ? <span className="inline-flex flex-wrap items-center gap-1.5">{fFecha(d.pa.ultima.fecha)} <Badge tone={toneFromLevel(d.pa.clasificacion.nivel)}>{d.pa.clasificacion.etiqueta}</Badge></span>
                : "Sin registro"} />
          </div>
          <h3 className="mb-2 mt-5 text-[13px] font-semibold text-muted">Medicamentos activos</h3>
          {d.medicamentos.length ? (
            <ul className="divide-y divide-line rounded-2xl border border-line">
              {d.medicamentos.map((m) => (
                <li key={m.id} className={cn(s.fila, "flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5 px-4 py-2.5")}>
                  <span><span className="font-medium">{m.nombre}</span> <span className="text-muted">{m.concentracion}</span>
                    {m.principioActivo !== m.nombre && <span className="block text-[12px] text-faint">{m.principioActivo}</span>}</span>
                  <span className="text-[14px] text-muted">{m.posologia} · {m.via}{m.momento !== "otro" && m.momento !== "tópico" ? ` · ${m.momento}` : ""}</span>
                </li>
              ))}
            </ul>
          ) : <Vacio>Sin medicamentos activos registrados.</Vacio>}
        </Seccion>
      )}

      {/* c. Gráficas */}
      {on("graficas") && (
        <Seccion titulo="Evolución" salto animar={animar}>
          <div className={cn(s.grafica)}>
            <h3 className="mb-1 text-[13px] font-semibold text-muted">Peso (kg) con intervenciones</h3>
            {d.peso.serie.length ? (
              <>
                <Grafica alto={220} imprimiendo={imprimiendo}>
                  {(props) => (
                    <LineChart {...props} data={d.peso.serie} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
                      <CartesianGrid stroke="var(--line)" vertical={false} />
                      {d.peso.bandas.map((b) => (
                        <ReferenceArea key={b.id} x1={b.x1} x2={b.x2} fill={BANDA_COLOR[b.tipo]} fillOpacity={0.1} stroke="none" ifOverflow="hidden" />
                      ))}
                      <XAxis dataKey="t" type="number" scale="time" domain={d.peso.dominio} tickFormatter={fCorta}
                        tick={{ fontSize: 11, fill: "var(--muted)" }} stroke="var(--line)" tickLine={false} minTickGap={24} />
                      <YAxis domain={["dataMin - 3", "dataMax + 3"]} tick={{ fontSize: 11, fill: "var(--muted)" }} tickLine={false} axisLine={false}
                        tickFormatter={(v: number) => fNum(v, 0)} width={44} />
                      {d.peso.meta && <ReferenceLine y={d.peso.meta} stroke="var(--faint)" strokeDasharray="4 4"
                        label={{ value: `Meta ${d.peso.meta} kg`, position: "insideBottomRight", fontSize: 11, fill: "var(--muted)" }} ifOverflow="extendDomain" />}
                      {!imprimiendo && <Tooltip content={<TipPeso />} cursor={{ stroke: "var(--faint)", strokeWidth: 1 }} />}
                      <Line dataKey="peso" type="monotone" stroke="var(--chart-1)" strokeWidth={2} isAnimationActive={animar}
                        dot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--chart-1)" }} activeDot={{ r: 5 }} />
                    </LineChart>
                  )}
                </Grafica>
                {d.peso.serie.some((p) => p.previo) && (
                  <p className="mt-1 text-[12px] text-faint">El primer punto es el último registro previo al periodo, como referencia.</p>
                )}
                {d.peso.bandas.length > 0 && (
                  <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
                    {d.peso.bandas.map((b) => (
                      <li key={b.id} className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{ background: BANDA_COLOR[b.tipo], opacity: 0.45 }} />
                        {b.nombre} <span className="text-faint">desde {fFecha(b.inicio)}{b.fin ? ` hasta ${fFecha(b.fin)}` : ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : <Vacio>Sin registros de peso hasta esta fecha.</Vacio>}
          </div>

          <div className={cn(s.grafica, "mt-6")}>
            <h3 className="mb-1 text-[13px] font-semibold text-muted">Presión arterial (mmHg)</h3>
            {d.pa.serie.length ? (
              <Grafica alto={200} imprimiendo={imprimiendo}>
                {(props) => (
                  <LineChart {...props} data={d.pa.serie} margin={{ top: 10, right: 16, bottom: 0, left: -8 }}>
                    <CartesianGrid stroke="var(--line)" vertical={false} />
                    <ReferenceArea y1={130} y2={300} fill="var(--warn)" fillOpacity={0.05} ifOverflow="hidden" />
                    <XAxis dataKey="t" type="number" scale="time" domain={[parseISO(desde).getTime(), parseISO(hasta).getTime()]}
                      tickFormatter={fCorta} tick={{ fontSize: 11, fill: "var(--muted)" }} stroke="var(--line)" tickLine={false} minTickGap={24} />
                    <YAxis domain={[50, (max: number) => Math.max(160, max + 10)]} tick={{ fontSize: 11, fill: "var(--muted)" }}
                      tickLine={false} axisLine={false} width={44} />
                    <ReferenceLine y={130} stroke="var(--faint)" strokeDasharray="4 4" />
                    <ReferenceLine y={80} stroke="var(--faint)" strokeDasharray="4 4" />
                    {!imprimiendo && <Tooltip content={<TipPA />} cursor={{ stroke: "var(--faint)", strokeWidth: 1 }} />}
                    <Legend iconType="plainline" iconSize={14} wrapperStyle={{ fontSize: 12, color: "var(--muted)" }} />
                    <Line name="Sistólica" dataKey="sis" stroke="var(--chart-2)" strokeWidth={2} isAnimationActive={animar}
                      dot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--chart-2)" }} />
                    <Line name="Diastólica" dataKey="dia" stroke="var(--chart-3)" strokeWidth={2} isAnimationActive={animar}
                      dot={{ r: 4, strokeWidth: 2, stroke: "var(--surface)", fill: "var(--chart-3)" }} />
                  </LineChart>
                )}
              </Grafica>
            ) : (
              <Vacio>Sin tomas de PA en el periodo{d.pa.ultima ? ` · última registrada: ${d.pa.ultima.sis}/${d.pa.ultima.dia} (${fFecha(d.pa.ultima.fecha)})` : ""}.</Vacio>
            )}
          </div>
        </Seccion>
      )}

      {/* d. Diagnósticos */}
      {on("diagnosticos") && (
        <Seccion titulo="Diagnósticos activos" animar={animar}>
          {d.diagnosticos.length ? (
            <table className="w-full text-left text-[14px]">
              <thead className="text-[12px] text-muted">
                <tr className="border-b border-line"><th className="py-2 pr-3 font-medium">CIE-10</th><th className="py-2 pr-3 font-medium">Diagnóstico</th>
                  <th className="hidden py-2 pr-3 font-medium sm:table-cell print:table-cell">Desde</th><th className="py-2 font-medium">Estado</th></tr>
              </thead>
              <tbody>
                {d.diagnosticos.map((x) => (
                  <tr key={x.id} className={cn(s.fila, "border-b border-line align-top last:border-0")}>
                    <td className="py-2.5 pr-3 font-mono text-[13px] tabular">{x.cie10 ?? "—"}</td>
                    <td className="py-2.5 pr-3">{x.nombre}
                      {x.notas && <span className="block text-[12px] text-muted">{x.notas}</span>}</td>
                    <td className="hidden py-2.5 pr-3 text-muted tabular sm:table-cell print:table-cell">{x.desde ? fFecha(x.desde) : "—"}</td>
                    <td className="py-2.5"><span className="flex flex-wrap gap-1">{x.estado}{!x.verificado && <Badge>sin verificar</Badge>}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          ) : <Vacio>Sin diagnósticos activos registrados.</Vacio>}
        </Seccion>
      )}

      {/* d2. Antecedentes familiares (solo si hay datos) */}
      {on("antecedentes") && (d.antecedentes.filas.length > 0 || d.antecedentes.alertas.length > 0) && (
        <Seccion titulo="Antecedentes familiares" animar={animar}
          hint={`Referidos por el paciente · ${d.antecedentes.completitud.registrados} de ${d.antecedentes.completitud.total} familiares directos registrados`}>
          <table className="w-full text-left text-[14px]">
            <thead className="text-[12px] text-muted">
              <tr className="border-b border-line"><th className="w-[30%] py-2 pr-3 font-medium">Parentesco</th><th className="py-2 font-medium">Condiciones</th></tr>
            </thead>
            <tbody>
              {d.antecedentes.filas.map((f) => (
                <tr key={f.id} className={cn(s.fila, "border-b border-line align-top last:border-0")}>
                  <td className="py-2 pr-3 font-medium">{f.parentesco}</td>
                  <td className="py-2">
                    {f.condiciones.length ? (
                      <ul className="flex flex-col gap-0.5">
                        {f.condiciones.map((c) => (
                          <li key={c.id}>
                            {c.nombre}
                            <span className="text-[13px] text-muted">
                              {c.edad != null && ` · dx ~${c.edad} años`}
                              {c.causa ? ` · falleció por esto${c.edadFallecimiento != null ? ` (~${c.edadFallecimiento})` : ""}` : c.fallecio ? " · falleció (otra causa)" : ""}
                            </span>
                            {c.certeza !== "confirmado" && <span className="ml-1.5 text-[12px] text-faint">({c.certeza === "probable" ? "probable" : "no confirmado"})</span>}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="text-muted">{f.estado === "sin_antecedentes" ? "Sin antecedentes conocidos" : "Sin información"}</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {d.antecedentes.alertas.length > 0 && (
            <div className="mt-4 rounded-2xl bg-warn-soft px-4 py-3">
              <h3 className="text-[13px] font-semibold text-warn">Para considerar (información, no diagnóstico)</h3>
              <ul className="mt-1.5 flex flex-col gap-1.5 text-[14px]">
                {d.antecedentes.alertas.map((a) => (
                  <li key={a.id} className={s.fila}><span className="font-medium">{a.titulo}.</span> <span className="text-muted">{a.detalle}</span></li>
                ))}
              </ul>
            </div>
          )}
        </Seccion>
      )}

      {/* e. Laboratorios */}
      {on("laboratorios") && (
        <Seccion titulo="Laboratorios" salto animar={animar}
          hint={d.labsEnPeriodo ? `${d.labsEnPeriodo} toma(s) en el periodo · último frente al anterior` : "Sin tomas en el periodo; se muestran los últimos disponibles"}>
          {d.laboratorios.length ? (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[520px] text-left text-[14px]">
                <thead className="text-[12px] text-muted">
                  <tr className="border-b border-line">
                    <th className="py-2 pr-3 font-medium">Analito</th><th className="py-2 pr-3 text-right font-medium">Último</th>
                    <th className="py-2 pr-3 text-right font-medium">Anterior</th><th className="py-2 pr-3 text-right font-medium">Cambio</th>
                    <th className="py-2 font-medium">Referencia</th>
                  </tr>
                </thead>
                <tbody>
                  {d.laboratorios.map((l) => (
                    <tr key={l.analito} className={cn(s.fila, "border-b border-line align-top last:border-0")}>
                      <td className="py-2 pr-3">{l.nombre}<span className="block text-[12px] text-faint">{l.unidad}</span></td>
                      <td className="py-2 pr-3 text-right">
                        <ValorLab valor={l.ultimo.valor} fuera={l.ultimo.fuera} />
                        <span className={cn("block text-[12px]", l.ultimo.enPeriodo ? "text-muted" : "text-faint")}>
                          {fFecha(l.ultimo.fecha, "d MMM yy")}{!l.ultimo.enPeriodo && " · previo"}</span>
                        {l.ultimo.porVerificar && <PorVerificar className="mt-0.5" />}
                      </td>
                      <td className="py-2 pr-3 text-right">
                        {l.anterior ? <><ValorLab valor={l.anterior.valor} fuera={l.anterior.fuera} tenue />
                          <span className="block text-[12px] text-faint">{fFecha(l.anterior.fecha, "d MMM yy")}</span>
                          {l.anterior.porVerificar && <PorVerificar className="mt-0.5" />}</> : <span className="text-faint">—</span>}
                      </td>
                      <td className="py-2 pr-3 text-right tabular text-muted">
                        {l.delta != null ? <span className="inline-flex items-center gap-0.5"><Tendencia v={l.delta} />{l.delta > 0 ? "+" : ""}{fValor(Math.round(l.delta * 100) / 100)}</span> : "—"}
                      </td>
                      <td className="py-2 text-[13px] text-muted">{l.referencia ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-2 inline-flex items-center gap-1.5 text-[12px] text-muted">
                <AlertCircle size={13} strokeWidth={1.8} className="text-danger" /> Resaltado: fuera del rango de referencia.
              </p>
            </div>
          ) : <Vacio>Sin laboratorios registrados.</Vacio>}
        </Seccion>
      )}

      {/* f. Bienestar */}
      {on("bienestar") && (
        <Seccion titulo="Bienestar" animar={animar}
          hint={d.bienestar.registros ? `Promedio de ${d.bienestar.registros} registro(s) de bitácora · escala 1–5, más afuera es mejor` : undefined}>
          {d.bienestar.registros ? (
            <div className="grid gap-6 @2xl:grid-cols-[minmax(0,320px)_1fr] print:grid-cols-[300px_1fr]">
              <div className={s.grafica}>
                <Grafica alto={260} ancho={imprimiendo ? 300 : undefined} imprimiendo={imprimiendo}>
                  {(props) => (
                    <RadarChart {...props} data={d.bienestar.radar} outerRadius="72%">
                      <PolarGrid stroke="var(--line)" />
                      <PolarAngleAxis dataKey="dimension" tick={{ fontSize: 11, fill: "var(--muted)" }} />
                      <PolarRadiusAxis domain={[0, 5]} tickCount={6} tick={false} axisLine={false} />
                      {!imprimiendo && <Tooltip formatter={(v) => fNum(Number(v))} contentStyle={tipEstilo} />}
                      <Radar name="Promedio" dataKey="valor" stroke="var(--chart-1)" strokeWidth={2} fill="var(--chart-1)" fillOpacity={0.18}
                        isAnimationActive={animar} dot={{ r: 3, fill: "var(--chart-1)" }} />
                    </RadarChart>
                  )}
                </Grafica>
              </div>
              <div>
                <h3 className="mb-2 text-[13px] font-semibold text-muted">Novedades marcadas para el médico</h3>
                {d.bienestar.novedades.length ? (
                  <ul className="flex flex-col gap-3">
                    {d.bienestar.novedades.map((n) => (
                      <li key={n.id} className={cn(s.fila, "rounded-2xl border border-line px-4 py-3")}>
                        <p className="text-[12px] text-muted tabular">{fFecha(n.fechaHora.slice(0, 10), "EEEE d MMM yyyy")}{n.fechaHora.length > 10 && ` · ${n.fechaHora.slice(11, 16)}`}</p>
                        {n.sintomas.length > 0 && <p className="mt-1 flex flex-wrap gap-1">{n.sintomas.map((x) => <Badge key={x} tone="info">{x}</Badge>)}</p>}
                        {n.nota && <p className="mt-1.5 text-[14px]">{n.nota}</p>}
                      </li>
                    ))}
                  </ul>
                ) : <Vacio>Ninguna entrada marcada para el médico en el periodo.</Vacio>}
              </div>
            </div>
          ) : <Vacio>Sin registros de bitácora en el periodo.</Vacio>}
        </Seccion>
      )}

      {/* g. Adherencia */}
      {on("adherencia") && d.adherencia.length > 0 && (
        <Seccion titulo="Adherencia al tratamiento" animar={animar}
          hint={d.adherenciaGlobal != null ? `${fNum(d.adherenciaGlobal, 0)} % de las tomas registradas se cumplieron` : undefined}>
          <ul className="flex flex-col gap-3">
            {d.adherencia.map((a) => (
              <li key={a.id} className={s.fila}>
                <div className="mb-1 flex items-baseline justify-between gap-3 text-[14px]">
                  <span><span className="font-medium">{a.nombre}</span> <span className="text-muted">{a.posologia}</span></span>
                  <span className="tabular text-muted">{a.tomadas}/{a.registradas} · <span className="text-ink">{fNum(a.pct, 0)} %</span></span>
                </div>
                <div className="h-1.5 overflow-hidden rounded-full bg-surface-2">
                  <motion.div className={cn("h-full rounded-full", a.pct >= 80 ? "bg-accent" : a.pct >= 50 ? "bg-warn" : "bg-danger")}
                    initial={animar ? { width: 0 } : false} animate={{ width: `${a.pct}%` }} transition={{ duration: 0.7, ease }} />
                </div>
              </li>
            ))}
          </ul>
        </Seccion>
      )}

      {/* h. Consultas y procedimientos */}
      {on("consultas") && (
        <Seccion titulo="Consultas y procedimientos del periodo" animar={animar}>
          {d.actividades.length ? (
            <ol className="flex flex-col">
              {d.actividades.map((a) => (
                <li key={a.id} className={cn(s.fila, "grid grid-cols-[88px_1fr] gap-3 border-b border-line py-3 last:border-0")}>
                  <span className="pt-0.5 text-[13px] text-muted tabular">{fFecha(a.fecha, "d MMM yyyy")}</span>
                  <div>
                    <p className="flex flex-wrap items-center gap-2 font-medium">{a.titulo}
                      <Badge tone={a.tipo === "Consulta" ? "accent" : "neutral"}>{a.tipo}</Badge>
                      {a.pa && <span className="text-[12px] font-normal text-muted">PA {a.pa}</span>}</p>
                    <p className="text-[14px] text-muted">{a.detalle}</p>
                    {(a.profesional || a.lugar) && (
                      <p className="mt-0.5 text-[12px] text-faint">{[a.profesional, a.lugar].filter(Boolean).join(" · ")}</p>
                    )}
                  </div>
                </li>
              ))}
            </ol>
          ) : <Vacio>Sin consultas ni procedimientos registrados en el periodo.</Vacio>}
        </Seccion>
      )}

      {/* i. Preguntas */}
      {on("preguntas") && (
        <Seccion titulo="Preguntas para el médico" animar={animar} destacada>
          {d.preguntas.length ? (
            <ol className="flex flex-col gap-2">
              {d.preguntas.map((p, i) => (
                <li key={p.id} className={cn(s.fila, "flex gap-3 text-[16px] leading-snug")}>
                  <span className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-accent text-[12px] font-semibold text-bg tabular">{i + 1}</span>
                  <span>{p.texto}</span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="inline-flex items-center gap-2 text-muted"><HelpCircle size={16} strokeWidth={1.8} /> No hay preguntas pendientes.</p>
          )}
        </Seccion>
      )}

      {/* j. Documentos */}
      {on("documentos") && (
        <Seccion titulo="Documentos anexos" animar={animar}>
          {d.documentos.length ? (
            <ul className="divide-y divide-line">
              {d.documentos.map((x) => (
                <li key={x.id} className={cn(s.fila, "flex items-center gap-3 py-2 text-[14px]")}>
                  <FileText size={16} strokeWidth={1.8} className="shrink-0 text-muted" />
                  <span className="flex-1">{x.nombre}</span>
                  <span className="text-[12px] text-muted">{x.tipo.replace("_", " ")} · {fFecha(x.fecha, "d MMM yyyy")}</span>
                  {x.estado !== "procesado" && <Badge>sin verificar</Badge>}
                </li>
              ))}
            </ul>
          ) : <Vacio>Sin documentos cargados en el periodo.</Vacio>}
        </Seccion>
      )}

      {/* k. Historial EPS (opcional) */}
      {on("eps") && (
        <Seccion titulo="Historial EPS" hint={`Reportado por ${d.eps.fuente} (RIPS)`} animar={animar}>
          {d.eps.atenciones > 0 ? (
            <>
              <p className="text-[14px] text-muted">
                <span className="font-medium text-ink tabular">{d.eps.atenciones}</span> {d.eps.atenciones === 1 ? "atención" : "atenciones"} en{" "}
                <span className="tabular">{d.eps.dias}</span> {d.eps.dias === 1 ? "día" : "días"} del periodo
              </p>
              <ul className="mt-3 flex flex-wrap gap-1.5">
                {d.eps.servicios.map((x) => (
                  <li key={x.servicio} className="rounded-full bg-surface-2 px-3 py-1 text-[13px]">
                    {x.servicio} <span className="font-medium tabular">{x.n}</span>
                  </li>
                ))}
              </ul>
              {d.eps.diagnosticos.length > 0 && (
                <>
                  <h3 className="mb-2 mt-5 text-[13px] font-semibold text-muted">Diagnósticos CIE-10 del periodo</h3>
                  <TablaDxEps filas={d.eps.diagnosticos} />
                </>
              )}
            </>
          ) : (
            <Vacio>Sin atenciones reportadas por la EPS en el periodo.</Vacio>
          )}
          {!d.eps.cubreTodo && d.eps.rango && d.eps.antecedentes.length > 0 && (
            <>
              <h3 className="mb-2 mt-5 text-[13px] font-semibold text-muted">
                Antecedentes registrados por la EPS ({d.eps.rango.desde.slice(0, 4)}–{d.eps.rango.hasta.slice(0, 4)})
              </h3>
              <TablaDxEps filas={d.eps.antecedentes} />
            </>
          )}
        </Seccion>
      )}

      {/* l. Pie */}
      <footer className={cn(s.pie, "mt-2 border-t border-line pt-4 text-[12px] leading-relaxed text-muted")}>
        Datos registrados por el paciente; los marcados “sin verificar” provienen de consolidación automática.
        {d.porVerificar.length > 0 && (
          <span className="mt-1 block">
            <span className="font-medium text-warn">Por verificar (dato dudoso, pendiente de confirmar):</span>{" "}
            {d.porVerificar.map((x) => `${x.texto} (${fFecha(x.fecha, "d MMM yyyy")})`).join(" · ")}.
          </span>
        )}
        {!vistaPrevia && <span className="block text-faint">DataSalud · {perfil.nombre} · {fFecha(desde)} – {fFecha(hasta)}</span>}
      </footer>
    </article>
  );
}

/* ─── Piezas ──────────────────────────────────────────────────────────────── */

function Seccion({ titulo, hint, children, salto, destacada, animar }: {
  titulo: string; hint?: string; children: ReactNode; salto?: boolean; destacada?: boolean; animar: boolean;
}) {
  return (
    <motion.section
      initial={animar ? { opacity: 0, y: 10 } : false} animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.45, ease }}
      className={cn(s.seccion, salto && s.salto, "rounded-[var(--radius-card)] border p-5 md:p-6",
        destacada ? "border-accent/40 bg-accent-soft" : "border-line bg-surface shadow-[var(--shadow-card)]")}
    >
      <div className="mb-4">
        <h2 className="text-[17px] font-semibold tracking-tight">{titulo}</h2>
        {hint && <p className="text-[13px] text-muted">{hint}</p>}
      </div>
      {children}
    </motion.section>
  );
}

function TablaDxEps({ filas }: { filas: TInforme["eps"]["diagnosticos"] }) {
  const rango = (a: string, b: string) => (a.slice(0, 7) === b.slice(0, 7) ? fFecha(a, "MMM yyyy") : `${fFecha(a, "MMM yyyy")} – ${fFecha(b, "MMM yyyy")}`);
  return (
    <table className="w-full text-left text-[14px]">
      <thead className="text-[12px] text-muted">
        <tr className="border-b border-line">
          <th className="py-2 pr-3 font-medium">CIE-10</th><th className="py-2 pr-3 font-medium">Diagnóstico</th>
          <th className="py-2 pr-3 text-right font-medium">Atenc.</th><th className="hidden py-2 font-medium sm:table-cell print:table-cell">Fechas</th>
        </tr>
      </thead>
      <tbody>
        {filas.map((x) => (
          <tr key={x.codigo} className={cn(s.fila, "border-b border-line align-top last:border-0")}>
            <td className="py-2 pr-3 font-mono text-[13px] tabular">{x.codigo}</td>
            <td className="py-2 pr-3">{x.nombre}
              <span className="block text-[12px] text-muted sm:hidden print:hidden">{rango(x.primera, x.ultima)}</span></td>
            <td className="py-2 pr-3 text-right tabular">{x.conteo}</td>
            <td className="hidden whitespace-nowrap py-2 text-[13px] text-muted tabular sm:table-cell print:table-cell">{rango(x.primera, x.ultima)}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function PorVerificar({ className }: { className?: string }) {
  return <Badge tone="warn" className={cn("whitespace-nowrap px-2 py-0 text-[11px]", className)}>Por verificar</Badge>;
}

function Dato({ k, v }: { k: string; v: string }) {
  return <div><dt className="inline text-muted">{k}: </dt><dd className="inline">{v}</dd></div>;
}

function Metrica({ etiqueta, valor, pie }: { etiqueta: string; valor: string; pie?: ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface-2 px-4 py-3">
      <p className="text-[12px] font-medium text-muted">{etiqueta}</p>
      <p className="mt-0.5 font-display text-[24px] font-semibold leading-tight tracking-tight tabular">{valor}</p>
      {pie && <div className="mt-1 text-[12px] text-muted">{pie}</div>}
    </div>
  );
}

function Tendencia({ v }: { v: number }) {
  const I = v > 0 ? ArrowUpRight : v < 0 ? ArrowDownRight : Minus;
  return <I size={13} strokeWidth={1.8} className="text-muted" />;
}

function ValorLab({ valor, fuera, tenue }: { valor: number | string; fuera: boolean; tenue?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-md px-1.5 tabular",
      fuera ? "bg-danger-soft font-semibold text-danger" : tenue ? "text-muted" : "font-medium")}>
      {fuera && <AlertCircle size={12} strokeWidth={1.8} aria-label="Fuera de rango" />}
      {fValor(valor)}
    </span>
  );
}

function Vacio({ children }: { children: ReactNode }) {
  return <p className="text-[14px] text-muted">{children}</p>;
}

type PropsGrafica = { width?: number; height?: number; responsive?: boolean; style?: React.CSSProperties };
/** En pantalla, la gráfica se adapta al contenedor; al imprimir usa ancho fijo y sin animación. */
function Grafica({ alto, ancho, imprimiendo, children }: { alto: number; ancho?: number; imprimiendo: boolean; children: (p: PropsGrafica) => ReactNode }) {
  return (
    <div style={{ width: imprimiendo ? ancho ?? ANCHO_IMPRESION : "100%", height: alto }}>
      {children(imprimiendo
        ? { width: ancho ?? ANCHO_IMPRESION, height: alto }
        : { responsive: true, style: { width: "100%", height: alto } })}
    </div>
  );
}

const tipEstilo: React.CSSProperties = {
  background: "var(--surface)", border: "1px solid var(--line)", borderRadius: 12, fontSize: 12, color: "var(--ink)", boxShadow: "var(--shadow)",
};

type TipProps = { active?: boolean; payload?: { payload: Record<string, number | string> }[] };
function TipPeso({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={tipEstilo} className="px-3 py-2">
      <p className="text-muted">{fLarga(Number(p.t))}{p.previo ? " · previo" : ""}</p>
      <p className="font-medium tabular">{fNum(Number(p.peso))} kg</p>
    </div>
  );
}
function TipPA({ active, payload }: TipProps) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div style={tipEstilo} className="px-3 py-2">
      <p className="text-muted">{fLarga(Number(p.t))}</p>
      <p className="font-medium tabular">{p.sis}/{p.dia} mmHg</p>
    </div>
  );
}
