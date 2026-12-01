"use client";
import { Suspense, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { format } from "date-fns";
import { es } from "date-fns/locale";
import { Check, Pencil, Plus, Trash2 } from "lucide-react";
import { Badge, Button, Card, CardTitle, CountUp, Empty, PageHeader, Segmented, Sheet, Stagger, StaggerItem, ease, toneFromLevel } from "@/components/ui";
import { cinturaAltura, clasificarImc, imc, ultimaPA } from "@/lib/health";
import { BotonInfo } from "@/components/salud/ValorExplicable";
import { usePanorama } from "@/components/salud/nivel";
import type { Hallazgo } from "@/lib/interpretacion";
import { fFecha, fNum } from "@/lib/format";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";
import type { Medicion } from "@/lib/types";
import { ChartSkeleton } from "./chart";
import { MedicionSheet } from "./MedicionSheet";
import { PresionChart, SerieChart, type Referencia } from "./SerieChart";
import { FUENTES, proyectarMeta, ts } from "./util";
import { IlusCorazon, IlusGrafica } from "@/components/ui/ilustraciones";

type Metrica = "peso" | "imc" | "cintura" | "presion";
const METRICAS: { value: Metrica; label: string }[] = [
  { value: "peso", label: "Peso" },
  { value: "imc", label: "IMC" },
  { value: "cintura", label: "Cintura" },
  { value: "presion", label: "Presión" },
];

export function MedicionesView() {
  const ok = useHidratado();
  const perfil = useSalud((s) => s.perfil);
  const mediciones = useSalud((s) => s.mediciones);
  const eliminar = useSalud((s) => s.eliminar);
  const actualizar = useSalud((s) => s.actualizar);
  const [metrica, setMetrica] = useState<Metrica>("peso");
  const [form, setForm] = useState<{ open: boolean; editando: Medicion | null }>({ open: false, editando: null });
  const [borrar, setBorrar] = useState<Medicion | null>(null);
  const { hallazgos } = usePanorama();
  const hDe = (m: string) => hallazgos.find((h) => h.metrica === m);

  const asc = useMemo(() => [...mediciones].sort((a, b) => a.fecha.localeCompare(b.fecha)), [mediciones]);
  const desc = useMemo(() => [...asc].reverse(), [asc]);
  const est = perfil.estaturaM;

  const header = (
    <PageHeader title="Mediciones" subtitle="Peso, cintura y presión arterial en el tiempo"
      actions={<Button variant="primary" onClick={() => setForm({ open: true, editando: null })}><Plus size={16} strokeWidth={1.8} />Nueva medición</Button>} />
  );

  if (!ok) {
    return (
      <>
        {header}
        <Card><ChartSkeleton h={320} /></Card>
      </>
    );
  }

  const hoy = ts(hoyISO());
  const xDomain: [number, number] = [asc.length ? ts(asc[0].fecha) : hoy, hoy];
  const serie = (campo: "pesoKg" | "cinturaCm") => asc.filter((m) => m[campo] != null).map((m) => ({ t: ts(m.fecha), v: m[campo]!, f: m.fecha }));
  const peso = serie("pesoKg");
  const cintura = serie("cinturaCm");
  const imcSerie = peso.map((p) => ({ ...p, v: Math.round(imc(p.v, est) * 10) / 10 }));
  const presion = asc.filter((m) => m.paSis != null && m.paDia != null).map((m) => ({ t: ts(m.fecha), sis: m.paSis!, dia: m.paDia!, f: m.fecha }));

  const conf = {
    peso: { data: peso, unidad: "kg", dec: 1, refs: perfil.metaPesoKg != null ? [{ y: perfil.metaPesoKg, etiqueta: `Meta ${fNum(perfil.metaPesoKg, 0)} kg` }] : [] },
    imc: { data: imcSerie, unidad: "", dec: 1, refs: [{ y: 25, etiqueta: "25" }, { y: 30, etiqueta: "30" }] },
    cintura: { data: cintura, unidad: "cm", dec: 0, refs: perfil.metaCinturaCm != null ? [{ y: perfil.metaCinturaCm, etiqueta: `Meta ${perfil.metaCinturaCm} cm` }] : [] },
  } satisfies Record<Exclude<Metrica, "presion">, { data: { t: number; v: number; f: string }[]; unidad: string; dec: number; refs: Referencia[] }>;

  // Resumen de la métrica seleccionada
  let resumen: React.ReactNode = null;
  if (metrica === "presion") {
    // Mismo criterio que Inicio y Mi salud: promedio de las tomas del último día.
    const u = ultimaPA(mediciones);
    if (u) {
      resumen = (
        <Resumen fecha={u.fecha} nota={u.tomas > 1 ? `promedio de ${u.tomas} tomas` : undefined} info={hDe("presion")}
          extra={<Badge tone={toneFromLevel(u.nivel)}>{u.etiqueta}</Badge>}>
          <CountUp value={u.sis} decimals={0} /><span className="text-muted">/</span><CountUp value={u.dia} decimals={0} />
          <span className="ml-1 text-[15px] font-medium text-muted">mmHg</span>
        </Resumen>
      );
    }
  } else {
    const { data, unidad, dec } = conf[metrica];
    const u = data.at(-1);
    const p = data.at(-2);
    if (u) {
      const dif = p ? u.v - p.v : null;
      const extra = metrica === "imc" ? (
        <Badge tone={toneFromLevel(clasificarImc(u.v).nivel)}>{clasificarImc(u.v).etiqueta}</Badge>
      ) : dif != null ? (
        <span className="text-[13px] text-muted tabular">{dif > 0 ? "+" : dif < 0 ? "−" : ""}{fNum(Math.abs(dif), dec)} {unidad} vs. anterior</span>
      ) : null;
      resumen = (
        <Resumen fecha={u.f} extra={extra} info={hDe(metrica === "cintura" ? "cintura" : "imc")}>
          <CountUp value={u.v} decimals={dec} />
          {unidad && <span className="ml-1 text-[15px] font-medium text-muted">{unidad}</span>}
        </Resumen>
      );
    }
  }

  const vacio = metrica === "presion" ? presion.length === 0 : conf[metrica].data.length === 0;

  // Tarjetas resumen
  const uc = cintura.at(-1);
  const ica = uc ? cinturaAltura(uc.v, est) : null;
  const proy = proyectarMeta(asc.filter((m) => m.pesoKg != null), perfil.metaPesoKg, 6);

  return (
    <>
      {header}
      <Stagger className="flex flex-col gap-4">
        <StaggerItem>
          <Card>
            <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
              <Segmented value={metrica} onChange={setMetrica} options={METRICAS} />
              {metrica === "presion" && (
                <div className="flex items-center gap-4 text-[12px] text-muted">
                  <Leyenda color="var(--chart-1)">Sistólica</Leyenda>
                  <Leyenda color="var(--chart-2)">Diastólica</Leyenda>
                </div>
              )}
            </div>
            <AnimatePresence mode="wait" initial={false}>
              <motion.div key={metrica} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.25, ease }}>
                {resumen}
                {vacio ? (
                  <Empty ilustracion={<IlusGrafica />} title="Sin registros de esta métrica" text="Añade una medición para verla aquí." />
                ) : metrica === "presion" ? (
                  <>
                    <PresionChart data={presion} xDomain={xDomain} alto={280} />
                    <p className="mt-2 text-[12px] text-faint">Bandas tenues: 120–139 mmHg (sistólica) y 80–89 mmHg (diastólica).</p>
                  </>
                ) : (
                  <SerieChart data={conf[metrica].data} xDomain={xDomain} unidad={conf[metrica].unidad} decimales={conf[metrica].dec}
                    referencias={conf[metrica].refs} alto={280} />
                )}
              </motion.div>
            </AnimatePresence>
          </Card>
        </StaggerItem>

        <div className="grid gap-4 md:grid-cols-2">
          <StaggerItem className="[&>*]:h-full">
            <Card>
              <CardTitle hint="Cintura dividida por estatura" action={<BotonInfo hallazgo={hDe("ica")} className="-m-2.5" />}>Índice cintura-altura</CardTitle>
              {ica == null ? (
                <p className="text-[14px] text-muted">Sin registros de cintura.</p>
              ) : (
                <>
                  <div className="flex items-baseline gap-3">
                    <span className="font-display text-[32px] font-semibold leading-none tracking-tight"><CountUp value={ica} decimals={2} /></span>
                    <Badge tone={ica < 0.5 ? "accent" : ica < 0.6 ? "warn" : "danger"}>{ica < 0.5 ? "Adecuado" : "Por encima de 0,5"}</Badge>
                  </div>
                  <IndiceBarra valor={ica} />
                  <p className="mt-8 text-[12px] text-faint">
                    {fNum(uc!.v, 0)} cm de cintura · {fNum(est * 100, 0)} cm de estatura · {fFecha(uc!.f)}. Referencia habitual: menor a 0,5.
                  </p>
                </>
              )}
            </Card>
          </StaggerItem>
          <StaggerItem className="[&>*]:h-full">
            <Card>
              <CardTitle hint="Tendencia de los últimos 6 registros de peso">Proyección hacia la meta</CardTitle>
              <ProyeccionTexto proy={proy} meta={perfil.metaPesoKg} />
              <p className="mt-3 text-[12px] text-faint">
                Estimación por regresión lineal simple; no considera cambios de tratamiento ni hábitos y puede variar mucho con pocos registros.
              </p>
            </Card>
          </StaggerItem>
        </div>

        <StaggerItem>
          <Card className="px-0 pb-2">
            <div className="px-5"><CardTitle hint={`${desc.length} ${desc.length === 1 ? "registro" : "registros"}`}>Registros</CardTitle></div>
            {desc.length === 0 ? (
              <Empty ilustracion={<IlusCorazon />} title="Aún no hay mediciones" action={<Button variant="primary" onClick={() => setForm({ open: true, editando: null })}>Nueva medición</Button>} />
            ) : (
              <ul>
                <AnimatePresence initial={false}>
                  {desc.map((m) => (
                    <motion.li key={m.id} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.3, ease }} className="overflow-hidden">
                      <Fila m={m} estaturaM={est} onEditar={() => setForm({ open: true, editando: m })} onEliminar={() => setBorrar(m)}
                        onVerificar={() => actualizar("mediciones", m.id, { porVerificar: undefined })} />
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </Card>
        </StaggerItem>
      </Stagger>

      <Suspense><AbrirPorParam onAbrir={() => setForm({ open: true, editando: null })} /></Suspense>
      <MedicionSheet open={form.open} editando={form.editando} onClose={() => setForm((f) => ({ ...f, open: false }))} />

      <Sheet open={!!borrar} onClose={() => setBorrar(null)} title="Eliminar medición">
        <p className="text-[15px] text-muted">
          Se eliminará el registro del {borrar ? fFecha(borrar.fecha) : ""}. Esta acción no se puede deshacer.
        </p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={() => setBorrar(null)}>Cancelar</Button>
          <Button variant="danger" onClick={() => { if (borrar) eliminar("mediciones", borrar.id); setBorrar(null); }}>Eliminar</Button>
        </div>
      </Sheet>
    </>
  );
}

function Resumen({ fecha, extra, nota, info, children }: { fecha: string; extra?: React.ReactNode; nota?: string; info?: Hallazgo; children: React.ReactNode }) {
  return (
    <div className="mb-3">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-display text-[32px] font-semibold leading-none tracking-tight">{children}</span>
        {extra}
        {info && <BotonInfo hallazgo={info} className="-my-2 -ml-2" />}
      </div>
      <p className="mt-1 text-[13px] text-muted">Último registro · {fFecha(fecha)}{nota ? ` · ${nota}` : ""}</p>
    </div>
  );
}

function Leyenda({ color, children }: { color: string; children: React.ReactNode }) {
  return (
    <span className="flex items-center gap-1.5">
      <span className="size-2 rounded-full" style={{ background: color }} />
      {children}
    </span>
  );
}

/** Barra 0,35–0,75 con marca en 0,5 y posición del valor. */
function IndiceBarra({ valor }: { valor: number }) {
  const min = 0.35, max = 0.75;
  const pos = (v: number) => `${Math.min(100, Math.max(0, ((v - min) / (max - min)) * 100))}%`;
  return (
    <div className="relative mt-5 h-1.5 rounded-full bg-surface-2">
      <div className="absolute inset-y-0 left-0 rounded-full bg-accent-soft" style={{ width: pos(0.5) }} />
      <div className="absolute -top-1 h-3.5 w-px bg-faint" style={{ left: pos(0.5) }} />
      <motion.div className="absolute -top-[5px] size-4 -translate-x-1/2 rounded-full border-2 border-surface bg-ink shadow"
        initial={{ left: pos(0.5) }} animate={{ left: pos(valor) }} transition={{ duration: 0.9, ease }} />
      <div className="absolute top-3 text-[11px] text-faint tabular" style={{ left: pos(0.5), transform: "translateX(-50%)" }}>0,5</div>
    </div>
  );
}

function ProyeccionTexto({ proy, meta }: { proy: ReturnType<typeof proyectarMeta>; meta?: number }) {
  const ritmo = (k: number) => `${k > 0 ? "+" : k < 0 ? "−" : ""}${fNum(Math.abs(k), 1)} kg/mes`;
  switch (proy.estado) {
    case "sin-meta":
      return <p className="text-[14px] text-muted">No hay una meta de peso definida.</p>;
    case "sin-datos":
      return <p className="text-[14px] text-muted">Se necesitan al menos dos registros de peso.</p>;
    case "alcanzada":
      return <p className="text-[15px] font-medium">El último peso registrado está en la meta o por debajo.</p>;
    case "no-se-acerca":
      return (
        <div className="flex flex-col gap-1">
          <p className="text-[15px] font-medium">La tendencia actual no se acerca a la meta de {fNum(meta!, 0)} kg.</p>
          <p className="text-[13px] text-muted tabular">Ritmo reciente: {ritmo(proy.kgPorMes)}</p>
        </div>
      );
    case "estimada":
      return (
        <div className="flex flex-col gap-1">
          <p className="font-display text-[26px] font-semibold leading-tight tracking-tight">
            {proy.dias > 3650 ? "Más de 10 años" : format(proy.fecha, "MMMM yyyy", { locale: es })}
          </p>
          <p className="text-[13px] text-muted tabular">Fecha estimada para {fNum(meta!, 0)} kg · ritmo {ritmo(proy.kgPorMes)}</p>
        </div>
      );
  }
}

function Fila({ m, estaturaM, onEditar, onEliminar, onVerificar }: { m: Medicion; estaturaM: number; onEditar: () => void; onEliminar: () => void; onVerificar: () => void }) {
  const f = FUENTES[m.fuente];
  const datos: [string, string][] = [];
  if (m.pesoKg != null) {
    datos.push(["Peso", `${fNum(m.pesoKg, 1)} kg`]);
    datos.push(["IMC", fNum(imc(m.pesoKg, estaturaM), 1)]);
  }
  if (m.cinturaCm != null) datos.push(["Cintura", `${fNum(m.cinturaCm, 0)} cm`]);
  if (m.paSis != null && m.paDia != null) datos.push(["PA", `${m.paSis}/${m.paDia}`]);
  if (m.fc != null) datos.push(["FC", `${m.fc} lpm`]);
  if (m.grasaPct != null) datos.push(["Grasa", `${fNum(m.grasaPct, 1)} %`]);

  return (
    <div className="group flex items-start gap-3 border-t border-line px-5 py-3.5">
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-[14px] font-semibold tabular">{fFecha(m.fecha)}</span>
          <Badge tone={f.tone}>{f.label}</Badge>
          {m.porVerificar && <Badge tone="warn">Por verificar</Badge>}
        </div>
        <dl className="mt-1.5 flex flex-wrap gap-x-4 gap-y-1 text-[13px]">
          {datos.map(([k, v]) => (
            <div key={k} className="flex gap-1">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium tabular">{v}</dd>
            </div>
          ))}
        </dl>
        {m.nota && <p className="mt-1 text-[13px] text-muted">{m.nota}</p>}
        {m.porVerificar && (
          <div className="mt-1.5 flex flex-wrap gap-1.5">
            <Button variant="ghost" className="h-8 px-2.5 text-[13px] text-accent" onClick={onVerificar}><Check size={15} strokeWidth={1.8} /> Marcar verificado</Button>
            <Button variant="ghost" className="h-8 px-2.5 text-[13px] text-muted" onClick={onEditar}><Pencil size={14} strokeWidth={1.8} /> Corregir</Button>
          </div>
        )}
      </div>
      <div className="flex shrink-0 gap-0.5">
        <button onClick={onEditar} className="rounded-full p-2 text-muted hover:bg-surface-2 hover:text-ink" aria-label="Editar"><Pencil size={15} strokeWidth={1.8} /></button>
        <button onClick={onEliminar} className="rounded-full p-2 text-muted hover:bg-danger-soft hover:text-danger" aria-label="Eliminar"><Trash2 size={15} strokeWidth={1.8} /></button>
      </div>
    </div>
  );
}

/** `/mediciones?nuevo=1` (acción rápida "+") abre el formulario y limpia el parámetro. */
function AbrirPorParam({ onAbrir }: { onAbrir: () => void }) {
  const params = useSearchParams();
  const router = useRouter();
  const path = usePathname();
  const nuevo = params.get("nuevo") === "1";
  useEffect(() => {
    if (!nuevo) return;
    onAbrir();
    router.replace(path, { scroll: false });
  }, [nuevo, onAbrir, router, path]);
  return null;
}
