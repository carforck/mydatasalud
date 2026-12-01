"use client";
// Mi ruta de salud: RPMS (Res. 3280/2018 mod. Res. 276/2019) según el momento de curso de vida,
// más los controles del programa crónico según los diagnósticos. Lógica en src/lib/ruta.ts.
import { useMemo, useState, type ReactNode } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown, ChevronRight, ClipboardList, Info } from "lucide-react";
import { Button, Card, CardTitle, CountUp, PageHeader, Stagger, StaggerItem, ease } from "@/components/ui";
import { EsqueletoPagina } from "@/components/expediente/campos";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FECHA_CORTE, NOMBRE_CONDICION, evaluarRuta, ordenarPorEstado, resumenRuta, textoFrecuencia, type Accion, type Condicion, type Evaluada } from "@/lib/ruta";
import type { Evento } from "@/lib/types";
import { COLOR_ESTADO, Etiqueta, FilaIntervencion, IconoEstado, LineaDeVida, Subgrupo } from "./piezas";
import { DetalleSheet, DudasSheet, ListaEpsSheet, textoListaEps } from "./Hojas";
import { concepto, titulo } from "./textos";

/** Grupos de la sección "Por tu edad", en orden. */
const GRUPOS_EDAD: { titulo: string; categorias: string[]; extra?: ReactNode }[] = [
  { titulo: "Valoración integral", categorias: ["valoracion_integral"] },
  { titulo: "Salud bucal", categorias: ["salud_bucal"] },
  { titulo: "Tamizajes según riesgo", categorias: ["riesgo_cardiometabolico", "its", "salud_visual", "salud_auditiva"] },
  { titulo: "Salud mental y consumo", categorias: ["salud_mental", "consumo_sustancias"] },
  { titulo: "Salud sexual", categorias: ["salud_sexual"] },
  { titulo: "Vacunación", categorias: ["vacunacion"], extra: <Etiqueta>Confianza media</Etiqueta> },
  { titulo: "Educación para la salud", categorias: ["educacion"] },
];

export function RutaView() {
  const ok = useHidratado();
  const header = <PageHeader title="Mi ruta de salud" subtitle="Ruta de Promoción y Mantenimiento de la Salud" />;
  if (!ok) return <>{header}<EsqueletoPagina /></>;
  return <>{header}<Contenido /></>;
}

function Contenido() {
  const sp = useSearchParams();
  const perfil = useSalud((s) => s.perfil);
  const diagnosticos = useSalud((s) => s.diagnosticos);
  const atenciones = useSalud((s) => s.atenciones);
  const laboratorios = useSalud((s) => s.laboratorios);
  const estudios = useSalud((s) => s.estudios);
  const consultas = useSalud((s) => s.consultas);
  const mediciones = useSalud((s) => s.mediciones);
  const eventos = useSalud((s) => s.eventos);
  const lugares = useSalud((s) => s.lugares);
  const agregar = useSalud((s) => s.agregar);
  const [hoy] = useState(hoyISO);

  const r = useMemo(
    () => evaluarRuta(perfil, diagnosticos, { atenciones, laboratorios, estudios, consultas, mediciones, eventos }, hoy),
    [perfil, diagnosticos, atenciones, laboratorios, estudios, consultas, mediciones, eventos, hoy],
  );
  const resumen = useMemo(() => resumenRuta(r), [r]);
  const todas = useMemo(() => [...r.cronicos, ...r.porEdad, ...r.siguiente], [r]);

  const [abiertoId, setAbiertoId] = useState<string | null>(() => sp.get("i"));
  const [lista, setLista] = useState(false);
  const [dudas, setDudas] = useState(false);
  const abierto = todas.find((x) => x.item.id === abiertoId) ?? null;

  const ipsCorta = perfil.ipsPrimaria.split(/\s+[—-]\s+/)[0];
  const lugarIps = lugares.find((l) => l.nombre === perfil.ipsPrimaria || l.nombre.startsWith(ipsCorta));
  const recordar = (e: Omit<Evento, "id">) => agregar("eventos", { ...e, lugarId: lugarIps?.id });

  const paraPedir = ordenarPorEstado([...r.cronicos, ...r.porEdad].filter((x) => ["vencido", "pendiente", "sin_datos"].includes(x.estado.estado)));
  const texto = textoListaEps(paraPedir, { nombre: perfil.nombre, edad: r.edad, eps: perfil.eps, ips: perfil.ipsPrimaria, programa: perfil.programa }, hoy);
  const abrir = (x: Evaluada) => setAbiertoId(x.item.id);

  return (
    <>
      <Stagger className="mx-auto flex max-w-3xl flex-col gap-4">
        {/* Qué es + línea de vida */}
        <StaggerItem>
          <Card>
            <p className="text-[14px] leading-relaxed text-muted">
              Las atenciones que el sistema de salud debe ofrecerte para prevenir enfermedades y detectarlas a tiempo, según tu edad.
              La define la <span className="text-ink">Resolución 3280 de 2018</span>, modificada por la <span className="text-ink">Resolución 276 de 2019</span>, del Ministerio de Salud.
            </p>
            <div className="mt-5"><LineaDeVida momento={r.momento} nacimiento={perfil.nacimiento} hoy={hoy} /></div>
          </Card>
        </StaggerItem>

        {/* Resumen */}
        <StaggerItem>
          <Card className="p-0">
            <div className="grid grid-cols-4 divide-x divide-line">
              <Contador n={resumen.conteos.al_dia} label="Al día" cls="text-accent" />
              <Contador n={resumen.conteos.pendiente} label="Pendientes" cls="text-warn" />
              <Contador n={resumen.conteos.vencido} label="Vencidos" cls="text-danger" />
              <Contador n={resumen.conteos.sin_datos} label="Sin registro" cls="text-muted" />
            </div>
            <p className="border-t border-line px-4 py-2.5 text-[12.5px] text-muted md:px-5">
              <span className="tabular">{resumen.conteos.segun_riesgo}</span> atenciones más dependen de tu riesgo o del criterio médico.
            </p>
            {resumen.acciones.length > 0 && (
              <div className="border-t border-line">
                <h2 className="px-4 pt-4 text-[15px] font-semibold md:px-5">Próximas acciones</h2>
                <ol className="mt-1 divide-y divide-line/70">
                  {resumen.acciones.map((a, i) => <FilaAccion key={a.clave} a={a} n={i + 1} onClick={() => abrir(a.items[0])} />)}
                </ol>
              </div>
            )}
            <div className="border-t border-line p-4 md:px-5">
              <Button variant="primary" className="h-11 w-full" onClick={() => setLista(true)}>
                <ClipboardList size={17} strokeWidth={1.8} /> Lista para pedir en la EPS
              </Button>
            </div>
          </Card>
        </StaggerItem>

        {/* Programa crónico */}
        {r.cronicos.length > 0 && (
          <StaggerItem>
            <Card className="p-0">
              <div className="px-4 pt-5 md:px-5">
                <CardTitle hint={perfil.programa ? `${perfil.programa} · ${ipsCorta}` : "Controles por tus diagnósticos"}>Por tu condición (programa crónico)</CardTitle>
                <p className="-mt-2 mb-3 text-[12.5px] leading-relaxed text-muted">
                  Frecuencias de la Guía de Práctica Clínica de hipertensión (actualización 2025), la de obesidad (2016) y el proyecto de ruta cardio-cerebro-vascular-metabólica de 2022, que aún no es una norma adoptada.
                </p>
              </div>
              {r.condiciones.filter((c) => r.cronicos.some((x) => x.item.condicion === c)).map((c) => (
                <GrupoCondicion key={c} condicion={c} xs={r.cronicos.filter((x) => x.item.condicion === c)} onAbrir={abrir} />
              ))}
            </Card>
          </StaggerItem>
        )}

        {/* Por edad */}
        <StaggerItem>
          <Card className="p-0">
            <div className="px-4 pt-5 md:px-5">
              <CardTitle hint={`Resolución 3280 de 2018 · ${r.momento.desde} a ${r.momento.hasta} años`}>Por tu edad ({r.momento.nombre})</CardTitle>
            </div>
            {GRUPOS_EDAD.map((g) => {
              const xs = r.porEdad.filter((x) => g.categorias.includes(x.item.categoria));
              if (!xs.length) return null;
              const definidas = ordenarPorEstado(xs.filter((x) => x.estado.estado !== "segun_riesgo"));
              const criterio = xs.filter((x) => x.estado.estado === "segun_riesgo");
              return (
                <Subgrupo key={g.titulo} titulo={g.titulo} extra={g.extra}>
                  {definidas.map((x, i) => <FilaIntervencion key={x.item.id} x={x} i={i} onClick={() => abrir(x)} />)}
                  {criterio.map((x, i) => <FilaIntervencion key={x.item.id} x={x} i={definidas.length + i} onClick={() => abrir(x)} />)}
                </Subgrupo>
              );
            })}
          </Card>
        </StaggerItem>

        {/* Lo que viene */}
        {r.siguiente.length > 0 && r.momento.siguiente && (
          <StaggerItem>
            <Siguiente xs={r.siguiente} nombre={r.momento.siguiente.nombre} desde={r.momento.siguiente.edad} fecha={r.momento.siguiente.fecha} onAbrir={abrir} />
          </StaggerItem>
        )}

        {/* Aviso */}
        <StaggerItem>
          <div className="flex gap-2.5 px-1 pb-2 text-[12.5px] leading-relaxed text-muted">
            <Info size={15} strokeWidth={1.8} className="mt-0.5 shrink-0 text-faint" />
            <p>
              Información basada en la normativa del Ministerio de Salud de Colombia consultada el <span className="tabular">{FECHA_CORTE}</span>. Algunas fuentes son proyectos o guías; confirma con tu EPS.{" "}
              <button type="button" onClick={() => setDudas(true)} className="font-medium text-info underline-offset-2 hover:underline">Ver dudas y fuentes</button>
            </p>
          </div>
        </StaggerItem>
      </Stagger>

      <DetalleSheet x={abierto} onClose={() => setAbiertoId(null)} hoy={hoy} ips={ipsCorta} onRecordatorio={recordar} />
      <ListaEpsSheet open={lista} onClose={() => setLista(false)} texto={texto} />
      <DudasSheet open={dudas} onClose={() => setDudas(false)} />
    </>
  );
}

/* ─── Piezas de la vista ─────────────────────────────────────────────────── */

function Contador({ n, label, cls }: { n: number; label: string; cls: string }) {
  return (
    <div className="flex flex-col items-center gap-0.5 px-1 py-4">
      <span className={cn("font-display text-[28px] font-semibold leading-none tracking-tight", cls)}><CountUp value={n} decimals={0} /></span>
      <span className="text-center text-[11.5px] font-medium leading-tight text-muted">{label}</span>
    </div>
  );
}

const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);

function FilaAccion({ a, n, onClick }: { a: Accion; n: number; onClick: () => void }) {
  const primero = a.items[0];
  const nombre = a.clave === "laboratorio"
    ? `Exámenes de laboratorio: ${lista(a.items.map((x) => titulo(x.item).toLowerCase()))}`
    : a.clave === "odontologia" ? "Consulta de odontología" : titulo(primero.item);
  const desde = a.items.map((x) => x.estado.vencioEl ?? x.estado.proximaFecha ?? "").sort()[0];
  const origen = a.items.some((x) => x.grupo === "cronico") ? "Programa crónico" : "Ruta por edad";
  return (
    <li>
      <button type="button" onClick={onClick} className="flex w-full items-center gap-3 px-4 py-3 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2 md:px-5">
        <span className="tabular grid size-[30px] shrink-0 place-items-center rounded-full bg-surface-2 text-[13px] font-semibold text-muted">{n}</span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-medium leading-snug">{nombre}</p>
          <p className="mt-0.5 text-[13px] leading-snug">
            <span className={cn("font-medium", COLOR_ESTADO[a.estado])}>{a.estado === "vencido" ? "Vencido" : "Pendiente"}</span>
            <span className="text-faint"> · </span>
            <span className="tabular text-muted">{a.estado === "vencido" ? "desde" : "toca el"} {fFecha(desde)}</span>
            <span className="text-faint"> · </span>
            <span className="text-muted">{origen}</span>
          </p>
        </div>
        <ChevronRight size={16} strokeWidth={2} className="shrink-0 text-faint" aria-hidden />
      </button>
    </li>
  );
}

function GrupoCondicion({ condicion, xs, onAbrir }: { condicion: Condicion; xs: Evaluada[]; onAbrir: (x: Evaluada) => void }) {
  const [verMas, setVerMas] = useState(false);
  const definidas = ordenarPorEstado(xs.filter((x) => x.estado.estado !== "segun_riesgo"));
  const criterio = xs.filter((x) => x.estado.estado === "segun_riesgo");
  return (
    <Subgrupo titulo={NOMBRE_CONDICION[condicion]}>
      {definidas.map((x, i) => <FilaIntervencion key={x.item.id} x={x} i={i} mostrarFuente onClick={() => onAbrir(x)} />)}
      {criterio.length > 0 && (
        <li>
          <button type="button" onClick={() => setVerMas((v) => !v)} aria-expanded={verMas}
            className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-surface-2/60 md:px-5">
            <span className="text-[14px] text-muted">Según criterio médico <span className="tabular">({criterio.length})</span></span>
            <ChevronDown size={17} strokeWidth={1.8} className={cn("shrink-0 text-faint transition-transform duration-300", verMas && "rotate-180")} />
          </button>
          <AnimatePresence initial={false}>
            {verMas && (
              <motion.ul initial={{ height: 0, opacity: 0 }} animate={{ height: "auto", opacity: 1 }} exit={{ height: 0, opacity: 0 }}
                transition={{ duration: 0.3, ease }} className="divide-y divide-line/70 overflow-hidden border-t border-line/70">
                {criterio.map((x, i) => <FilaIntervencion key={x.item.id} x={x} i={i} mostrarFuente onClick={() => onAbrir(x)} />)}
              </motion.ul>
            )}
          </AnimatePresence>
        </li>
      )}
    </Subgrupo>
  );
}

/** Vista previa compacta del siguiente momento: un renglón por concepto, con lo que cambia. */
function Siguiente({ xs, nombre, desde, fecha, onAbrir }: { xs: Evaluada[]; nombre: string; desde: number; fecha?: string; onAbrir: (x: Evaluada) => void }) {
  const porConcepto = new Map<string, Evaluada[]>();
  for (const x of xs) {
    const k = concepto(x.item.id);
    porConcepto.set(k, [...(porConcepto.get(k) ?? []), x]);
  }
  const definidos = [...porConcepto.entries()].filter(([, g]) => g[0].item.frecuencia.tipo !== "segun_riesgo" && !g[0].item.criterio?.startsWith("Transfusión"));
  const otros = porConcepto.size - definidos.length;
  const cuando = (g: Evaluada[]) => {
    const it = g[0].item;
    if (g.length > 1 && it.categoria === "valoracion_integral") return `Una vez en cada rango: ${g.map((x) => `${x.item.edadMin}–${x.item.edadMax}`).join(", ")}`;
    return `${it.edadMin > desde ? `Desde los ${it.edadMin} · ` : ""}${textoFrecuencia(it).replace(/^Una vez$/, "Una vez en la vida")}`;
  };
  return (
    <Card className="p-0">
      <div className="px-4 pt-5 md:px-5">
        <CardTitle hint={fecha ? `Desde el ${fFecha(fecha)} · Resolución 3280, cuadro 5` : undefined}>Lo que viene en {nombre} (desde los {desde})</CardTitle>
      </div>
      <ul className="divide-y divide-line/70 border-t border-line">
        {definidos.map(([k, g]) => (
          <li key={k}>
            <button type="button" onClick={() => onAbrir(g[0])} className="flex w-full items-center gap-3 px-4 py-2.5 text-left transition-colors hover:bg-surface-2/60 active:bg-surface-2 md:px-5">
              <IconoEstado estado="no_aplica_aun" size={26} />
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-medium leading-snug">{g.length > 1 ? titulo(g[0].item).replace(/, \d+ a \d+ años$/, "") : titulo(g[0].item)}</p>
                <p className="tabular text-[12.5px] leading-snug text-muted">{cuando(g)}</p>
              </div>
              <ChevronRight size={15} strokeWidth={2} className="shrink-0 text-faint" aria-hidden />
            </button>
          </li>
        ))}
      </ul>
      {otros > 0 && <p className="border-t border-line px-4 py-2.5 text-[12.5px] text-muted md:px-5">Y <span className="tabular">{otros}</span> atenciones más según tu riesgo o el criterio médico.</p>}
    </Card>
  );
}
