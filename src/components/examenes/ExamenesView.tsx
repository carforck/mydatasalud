"use client";
import { useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import Link from "next/link";
import { ArrowDownRight, ArrowRight, ArrowUpRight, History, HeartPulse, Minus, Plus, TriangleAlert, Upload } from "lucide-react";
import { Badge, Button, Card, Empty, PageHeader, Segmented, Stagger, StaggerItem, ease } from "@/components/ui";
import { EsqueletoPagina, LinkButton } from "@/components/expediente/campos";
import { useHidratado, useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import { GraficaAnalito } from "./GraficaAnalito";
import { ResultadoSheet } from "./ResultadoSheet";
import { VerificarSheet, type ObjetivoVerificar } from "./VerificarSheet";
import {
  GRUPOS, analitosPresentes, esDudosa, fValor, grupoDe, nombreAnalito, nombreLugar, numero, rangoTexto, serie, unidadAnalito,
  type GrupoId, type Punto,
} from "./datos";
import { fueraDeRango } from "@/lib/health";
import { esLaboratorio } from "@/components/historial/datos";
import { IlusCorazon, IlusFrasco } from "@/components/ui/ilustraciones";
import { BotonInfo, ValorExplicable } from "@/components/salud/ValorExplicable";
import { usePanorama } from "@/components/salud/nivel";
import { hallazgoDeValor, type Hallazgo } from "@/lib/interpretacion";
import { esMetrica } from "@/lib/rangos";

const ic = { size: 16, strokeWidth: 1.8 } as const;

export function ExamenesView() {
  const ok = useHidratado();
  const labs = useSalud((s) => s.laboratorios);
  const estudios = useSalud((s) => s.estudios);
  const lugares = useSalud((s) => s.lugares);
  const atenciones = useSalud((s) => s.atenciones);
  const [sheet, setSheet] = useState(false);
  const [grupo, setGrupo] = useState<GrupoId>("lipidos");
  const [analito, setAnalito] = useState<string>("ldl");
  const [revisar, setRevisar] = useState<ObjetivoVerificar | null>(null);
  const detalleRef = useRef<HTMLDivElement>(null);
  const { hallazgos, ctx } = usePanorama();
  const hDe = (a: string) => hallazgos.find((h) => h.metrica === a);
  /** Explicación de un valor concreto (no necesariamente el último). */
  const hValor = (a: string, n: number, fecha: string, porVerificar?: boolean): Hallazgo | undefined =>
    esMetrica(a) ? hallazgoDeValor(a, n, fecha, { ctx, porVerificar }) : undefined;

  const presentes = useMemo(() => analitosPresentes(labs), [labs]);
  const series = useMemo(() => {
    const m = new Map<string, Punto[]>();
    presentes.todos.forEach((a) => m.set(a, serie(labs, a)));
    return m;
  }, [labs, presentes]);
  const labsOrd = useMemo(() => [...labs].sort((a, b) => a.fecha.localeCompare(b.fecha)), [labs]);
  const estudiosOrd = useMemo(() => [...estudios].sort((a, b) => b.fecha.localeCompare(a.fecha)), [estudios]);
  const labsEps = useMemo(() => {
    const f = atenciones.filter(esLaboratorio).map((a) => a.fecha).sort();
    return f.length ? { n: f.length, desde: f[0].slice(0, 4), hasta: f.at(-1)!.slice(0, 4) } : null;
  }, [atenciones]);

  if (!ok) return <EsqueletoPagina />;

  const grupos = [
    ...GRUPOS.map((g) => ({ id: g.id as GrupoId, nombre: g.nombre, analitos: (g.analitos as readonly string[]).filter((a) => series.get(a)?.length) })),
    ...(presentes.otros.length ? [{ id: "otros" as GrupoId, nombre: "Otros", analitos: presentes.otros }] : []),
  ].filter((g) => g.analitos.length);

  const grupoActual = grupos.find((g) => g.id === grupo) ?? grupos[0];
  const analitoActual = grupoActual?.analitos.includes(analito) ? analito : grupoActual?.analitos[0];
  const puntos = analitoActual ? series.get(analitoActual) ?? [] : [];

  const verDetalle = (a: string) => {
    setGrupo(grupoDe(a));
    setAnalito(a);
    detalleRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const fuera = presentes.todos.filter((a) => series.get(a)?.at(-1)?.fuera).length;

  return (
    <>
      <PageHeader
        title="Exámenes"
        subtitle={labs.length ? `${labs.length} tomas de laboratorio · ${fuera} ${fuera === 1 ? "valor" : "valores"} recientes fuera del rango de referencia` : "Resultados de laboratorio y estudios"}
        actions={
          <>
            <Button onClick={() => setSheet(true)}><Plus {...ic} /> <span className="hidden sm:inline">Añadir resultado</span><span className="sm:hidden">Añadir</span></Button>
            <LinkButton href="/expediente?subir=1" primary><Upload {...ic} /> Subir examen</LinkButton>
          </>
        }
      />

      {labsEps && (
        <p className="-mt-3 mb-6 text-[13px] text-muted md:-mt-4">
          <History size={14} strokeWidth={1.8} className="mr-1.5 inline-block align-[-2px] text-faint" />
          La EPS registra <span className="tabular">{labsEps.n}</span> laboratorios entre {labsEps.desde} y {labsEps.hasta} (sin valores) —{" "}
          <Link href="/historial?servicio=laboratorio#atenciones" className="inline-flex items-center gap-0.5 font-medium text-accent">
            ver Historial EPS <ArrowRight size={13} strokeWidth={1.8} />
          </Link>
        </p>
      )}

      {labs.length === 0 ? (
        <Card>
          <Empty ilustracion={<IlusFrasco />} title="Aún no hay resultados" text="Añade un resultado manualmente o sube el PDF del laboratorio." action={<Button variant="primary" onClick={() => setSheet(true)}>Añadir resultado</Button>} />
        </Card>
      ) : (
        <div className="flex flex-col gap-10">
          {/* 1 · Resumen */}
          <section className="flex flex-col gap-6">
            {grupos.map((g) => (
              <div key={g.id}>
                <h2 className="mb-3 text-[13px] font-semibold uppercase tracking-wide text-faint">{g.nombre}</h2>
                <Stagger className="grid grid-cols-2 gap-2.5 sm:gap-3 lg:grid-cols-4">
                  {g.analitos.map((a) => (
                    <StaggerItem key={a}>
                      <TarjetaResumen analito={a} puntos={series.get(a)!} onClick={() => verDetalle(a)} activo={a === analitoActual} info={hDe(a)} />
                    </StaggerItem>
                  ))}
                </Stagger>
              </div>
            ))}
          </section>

          {/* 2 · Detalle */}
          <section ref={detalleRef} className="scroll-mt-6">
            <Card className="p-5 md:p-6">
              <div className="mb-5 flex flex-col gap-3">
                <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">
                  <div className="w-max whitespace-nowrap"><Segmented value={grupoActual.id} onChange={(v) => setGrupo(v)} options={grupos.map((g) => ({ value: g.id, label: g.nombre }))} /></div>
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {grupoActual.analitos.map((a) => (
                    <button
                      key={a}
                      onClick={() => setAnalito(a)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-[13px] font-medium transition",
                        a === analitoActual ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-surface-2",
                      )}
                    >
                      {nombreAnalito(a)}
                    </button>
                  ))}
                </div>
              </div>

              <AnimatePresence mode="wait">
                {analitoActual && (
                  <motion.div key={analitoActual} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }}>
                    <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
                      <h3 className="flex items-center text-[17px] font-semibold">{nombreAnalito(analitoActual)}<BotonInfo hallazgo={hDe(analitoActual)} className="-my-2" /></h3>
                      {rangoTexto(analitoActual) && (
                        <span className="flex items-center gap-1.5 text-[13px] text-muted">
                          <span className="inline-block h-2.5 w-4 rounded-sm bg-accent-soft" /> Referencia: {rangoTexto(analitoActual)}
                        </span>
                      )}
                    </div>
                    {puntos.length > 0 ? <GraficaAnalito analito={analitoActual} puntos={puntos} /> : null}
                    <Leyenda dudosa={puntos.some((p) => p.dudosa)} />
                    <TablaValores puntos={puntos} lugares={lugares} onRevisar={(labId) => setRevisar({ labId, analito: analitoActual })} />
                  </motion.div>
                )}
              </AnimatePresence>
            </Card>
          </section>

          {/* 3 · Tabla cruzada */}
          <section>
            <h2 className="mb-3 text-[17px] font-semibold">Todos los resultados</h2>
            <Card className="hidden overflow-hidden p-0 md:block">
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-line">
                      <th className="sticky left-0 z-10 bg-surface px-4 py-3 text-left font-medium text-muted">Analito</th>
                      {labsOrd.map((l) => (
                        <th key={l.id} className="whitespace-nowrap px-3 py-3 text-right font-medium text-muted">
                          {fFecha(l.fecha, "d MMM yy")}
                          {l.lugarId && <span className="block text-[11px] font-normal text-faint">{nombreLugar(lugares, l.lugarId)?.split(" — ")[0]}</span>}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {presentes.todos.map((a) => (
                      <tr key={a} className="border-b border-line last:border-0 hover:bg-surface-2/50">
                        <td className="sticky left-0 z-10 bg-surface px-4 py-2.5">
                          <button onClick={() => verDetalle(a)} className="text-left font-medium hover:text-accent">{nombreAnalito(a)}</button>
                          <span className="block text-[11px] text-faint">{unidadAnalito(a)}</span>
                        </td>
                        {labsOrd.map((l) => {
                          const r = l.resultados.find((x) => x.analito === a);
                          const n = r ? numero(r.valor) : null;
                          if (!r || n == null) return <td key={l.id} className="px-3 py-2.5 text-right text-faint">·</td>;
                          const f = fueraDeRango(a, n);
                          const d = esDudosa(r.interpretacion);
                          return (
                            <td key={l.id} className="px-2 py-1.5 text-right">
                              <span
                                title={d ? r.interpretacion : f ? "Fuera del rango de referencia" : undefined}
                                className={cn(
                                  "tabular inline-block rounded-lg px-2 py-1",
                                  f && "bg-warn-soft font-medium text-warn",
                                  d && "underline decoration-warn decoration-dotted underline-offset-4",
                                )}
                              >
                                {fValor(n)}
                              </span>
                              {r.porVerificar && (
                                <button onClick={() => setRevisar({ labId: l.id, analito: a })} className="block w-full text-right" title="Dato por confirmar: tocar para revisar">
                                  <Badge tone="warn" className="px-1.5 py-0 text-[10.5px]">Por verificar</Badge>
                                </button>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>

            <div className="flex flex-col gap-3 md:hidden">
              {[...labsOrd].reverse().map((l) => (
                <Card key={l.id} className="p-4">
                  <div className="mb-2 flex items-baseline justify-between gap-2">
                    <span className="font-semibold">{fFecha(l.fecha)}</span>
                    <span className="truncate text-[12px] text-muted">{nombreLugar(lugares, l.lugarId) ?? ""}</span>
                  </div>
                  <ul className="divide-y divide-line">
                    {l.resultados.map((r, i) => {
                      const n = numero(r.valor);
                      const f = n != null && fueraDeRango(r.analito, n);
                      const d = esDudosa(r.interpretacion);
                      return (
                        <li key={i} className="flex items-center justify-between gap-3 py-2 text-[14px]">
                          <span className="flex flex-wrap items-center gap-x-2 gap-y-1 text-muted">
                            {n != null && esMetrica(r.analito)
                              ? <ValorExplicable hallazgo={hValor(r.analito, n, l.fecha, r.porVerificar)} className="-my-2">{nombreAnalito(r.analito)}</ValorExplicable>
                              : nombreAnalito(r.analito)}
                            {r.porVerificar && (
                              <button onClick={() => setRevisar({ labId: l.id, analito: r.analito })} aria-label="Revisar dato por verificar">
                                <Badge tone="warn">Por verificar</Badge>
                              </button>
                            )}
                          </span>
                          <span className={cn("tabular flex items-center gap-1 rounded-lg px-2 py-0.5", f && "bg-warn-soft font-medium text-warn")}>
                            {d && <TriangleAlert size={13} strokeWidth={1.8} className="text-warn" />}
                            {n != null ? fValor(n) : String(r.valor)} <span className="text-[12px] font-normal text-faint">{r.unidad}</span>
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                </Card>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* 4 · Estudios */}
      <section className="mt-10">
        <h2 className="mb-3 text-[17px] font-semibold">Estudios</h2>
        {estudiosOrd.length === 0 ? (
          <Card><Empty ilustracion={<IlusCorazon />} title="Sin estudios registrados" /></Card>
        ) : (
          <Card className="p-0">
            <ul className="divide-y divide-line">
              {estudiosOrd.map((e) => (
                <li key={e.id} className="flex gap-4 px-5 py-4">
                  <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-surface-2 text-muted">
                    <HeartPulse size={17} strokeWidth={1.8} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                      <p className="font-medium">{e.tipo}</p>
                      <p className="text-[13px] text-muted">{fFecha(e.fecha)}</p>
                    </div>
                    <p className="mt-0.5 text-[14px] text-muted">{e.hallazgo}</p>
                    {e.lugarId && <p className="mt-1 text-[12px] text-faint">{nombreLugar(lugares, e.lugarId)}</p>}
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        )}
      </section>

      <ResultadoSheet open={sheet} onClose={() => setSheet(false)} />
      <VerificarSheet objetivo={revisar} onClose={() => setRevisar(null)} />
    </>
  );
}

function TarjetaResumen({ analito, puntos, onClick, activo, info }: { analito: string; puntos: Punto[]; onClick: () => void; activo: boolean; info?: Hallazgo }) {
  const u = puntos.at(-1)!;
  const prev = puntos.at(-2);
  const delta = prev ? u.valor - prev.valor : 0;
  const plano = !prev || Math.abs(delta) < Math.abs(prev.valor) * 0.02;
  const Flecha = plano ? Minus : delta > 0 ? ArrowUpRight : ArrowDownRight;
  // El "i" va fuera del botón de la tarjeta (no se anidan botones) y encima de ella.
  return (
    <div className="relative h-full">
    <button onClick={onClick} className="block h-full w-full text-left">
      <Card interactive className={cn("flex h-full flex-col gap-2 p-3.5 sm:p-4", activo && "border-accent/40")}>
        <div className={cn("flex items-start justify-between gap-2", info && "pr-7")}>
          <span className="text-[12.5px] font-medium leading-snug text-muted sm:text-[13px]">{nombreAnalito(analito)}</span>
          {u.dudosa && <TriangleAlert size={14} strokeWidth={1.8} className="mt-0.5 shrink-0 text-warn" aria-label="Unidad por verificar" />}
        </div>
        <div className="flex flex-wrap items-baseline gap-x-1.5">
          <span className="tabular font-display text-[22px] sm:text-[26px] font-semibold leading-none tracking-tight">{u.texto}</span>
          <span className="text-[12px] text-muted sm:text-[13px]">{u.unidad ?? unidadAnalito(analito)}</span>
        </div>
        <div className="mt-auto flex flex-wrap items-center gap-x-2 gap-y-1.5 pt-1">
          <Badge tone={u.fuera ? "warn" : "accent"}>{u.fuera ? "Fuera de rango" : "Dentro del rango"}</Badge>
          {u.porVerificar && <Badge tone="warn">Por verificar</Badge>}
          {prev && (
            <span className="tabular flex items-center gap-0.5 text-[12px] text-muted" title={`Anterior: ${prev.texto} (${fFecha(prev.fecha)})`}>
              <Flecha size={14} strokeWidth={1.8} /> {prev.texto}
            </span>
          )}
        </div>
        <span className="text-[12px] text-faint">{fFecha(u.fecha)}</span>
      </Card>
    </button>
    {info && <BotonInfo hallazgo={info} className="absolute right-0.5 top-0.5 z-10" />}
    </div>
  );
}

function Leyenda({ dudosa }: { dudosa: boolean }) {
  return (
    <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[12px] text-muted">
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-accent" /> Dentro del rango</span>
      <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full bg-warn" /> Fuera del rango</span>
      {dudosa && <span className="flex items-center gap-1.5"><span className="size-2.5 rounded-full border-2 border-dotted border-warn" /> Unidad por verificar</span>}
    </div>
  );
}

function TablaValores({ puntos, lugares, onRevisar }: { puntos: Punto[]; lugares: ReturnType<typeof useSalud.getState>["lugares"]; onRevisar: (labId: string) => void }) {
  return (
    <div className="mt-5 overflow-x-auto">
      <table className="w-full text-[14px]">
        <thead>
          <tr className="border-b border-line text-[12px] text-muted">
            <th className="py-2 pr-3 text-left font-medium">Fecha</th>
            <th className="py-2 pr-3 text-right font-medium">Valor</th>
            <th className="py-2 pr-3 text-left font-medium">Unidad</th>
            <th className="hidden py-2 text-left font-medium sm:table-cell">Lugar</th>
          </tr>
        </thead>
        <tbody>
          {[...puntos].reverse().map((p, i) => (
            <tr key={`${p.labId}-${i}`} className="border-b border-line last:border-0">
              <td className="py-2.5 pr-3">
                <span className="whitespace-nowrap">{fFecha(p.fecha)}</span>
                {p.lugarId && <span className="block text-[11px] text-faint sm:hidden">{nombreLugar(lugares, p.lugarId)}</span>}
              </td>
              <td className="py-2.5 pr-3 text-right">
                <span className={cn("tabular rounded-md px-1.5 py-0.5", p.fuera && "bg-warn-soft font-medium text-warn")}>{p.texto}</span>
                {p.porVerificar && (
                  <span className="mt-1 flex justify-end gap-1">
                    <button onClick={() => onRevisar(p.labId)} aria-label="Revisar: verificar o corregir"><Badge tone="warn">Por verificar · revisar</Badge></button>
                  </span>
                )}
              </td>
              <td className="py-2.5 pr-3">
                <span className="text-muted">{p.unidad ?? "—"}</span>
                {p.dudosa && (
                  <span className="ml-2 inline-flex items-center gap-1 text-[12px] text-warn" title={p.interpretacion}>
                    <TriangleAlert size={13} strokeWidth={1.8} /> Verificar
                  </span>
                )}
              </td>
              <td className="hidden py-2.5 text-muted sm:table-cell">{nombreLugar(lugares, p.lugarId) ?? "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
