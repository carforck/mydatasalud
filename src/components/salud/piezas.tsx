"use client";
// Piezas de la pantalla "Mi salud".
import { Bean, Candy, Check, CircleCheck, CircleMinus, CircleX, Clock, Droplet, Droplets, HeartPulse, Scale, TriangleAlert, type LucideIcon } from "lucide-react";
import { Badge, Card } from "@/components/ui";
import { MapaCuerpo, Organo, organoDe, organoDeCategoria, resaltadoPara } from "@/components/cuerpo";
import { CATEGORIAS, INFO, NIVEL_NUM, esProblema, preguntaPara, type CategoriaId, type Hallazgo, type MetricaId, type Panorama } from "@/lib/interpretacion";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import { BarraPresion, BarraRango } from "./BarraRango";
import { BotonPregunta, FlechaTendencia, TENDENCIA } from "./ExplicacionSheet";
import { TONO, TEXTO_TONO } from "./nivel";

export const ICONO_CATEGORIA: Record<CategoriaId, LucideIcon> = {
  corazon: HeartPulse, peso: Scale, azucar: Candy, grasas: Droplets, rinon: Bean, sangre: Droplet,
};

const FONDO_TONO = { accent: "bg-accent-soft text-accent", warn: "bg-warn-soft text-warn", danger: "bg-danger-soft text-danger" } as const;

const plural = (n: number, uno: string, varios: string) => `${n} ${n === 1 ? uno : varios}`;

/** Resumen en lenguaje simple con semáforo (sin puntaje numérico único). */
export function Semaforo({ p, compacto }: { p: Panorama; compacto?: boolean }) {
  const rojos = p.prioridades.filter((h) => h.nivel === "alto" || h.nivel === "critico").length;
  const ambar = p.prioridades.length - rojos;
  const verdes = p.resumen.bien;
  const luces = [
    { n: rojos, tono: "danger" as const, txt: "prioridad alta" },
    { n: ambar, tono: "warn" as const, txt: "a vigilar" },
    { n: verdes, tono: "accent" as const, txt: "dentro del rango" },
  ];
  const frase = p.resumen.trabajar === 0
    ? "Todos los valores registrados están dentro del rango"
    : `${plural(p.resumen.trabajar, "valor requiere", "valores requieren")} atención`;
  const sub = p.resumen.trabajar === 0 ? null : `${plural(verdes, "valor está", "valores están")} dentro del rango de referencia.`;
  const cuerpo = (
    <>
      <p className={cn("font-display font-semibold leading-tight tracking-tight", compacto ? "text-[19px]" : "text-[24px]")}>{frase}</p>
      {sub && <p className={cn("mt-0.5 text-muted tabular", compacto ? "text-[14px]" : "text-[15px]")}>{sub}</p>}
      <div className={cn("flex flex-wrap gap-2", compacto ? "mt-2.5" : "mt-4")}>
        {luces.map((l) => (
          <span key={l.tono} className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-[13px] font-medium", FONDO_TONO[l.tono], l.n === 0 && "opacity-50")}>
            <span className="size-2.5 rounded-full bg-current" aria-hidden />
            <span className="tabular">{l.n}</span> {l.txt}
          </span>
        ))}
      </div>
    </>
  );
  if (compacto) return cuerpo;
  return (
    <Card>
      {cuerpo}
      {p.riesgo && <p className="mt-4 text-[15px] leading-relaxed text-muted">{p.riesgo}</p>}
    </Card>
  );
}

function Marcas({ h }: { h: Hallazgo }) {
  const T = h.tendencia ? TENDENCIA[h.tendencia] : null;
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px]">
      <span className="text-muted">{fFecha(h.fecha)}</span>
      {h.porVerificar && <span className="inline-flex items-center gap-1 text-warn"><TriangleAlert size={13} strokeWidth={1.8} /> Por verificar</span>}
      {h.desactualizado && <span className="inline-flex items-center gap-1 text-warn"><Clock size={13} strokeWidth={1.8} /> Desactualizado</span>}
      {T && h.anterior && <span className={cn("inline-flex items-center gap-1", T.clase)}><FlechaTendencia h={h} size={13} /> {T.texto} vs. {h.anterior.texto}</span>}
    </div>
  );
}

export function TarjetaPrioridad({ h, n, onVer }: { h: Hallazgo; n: number; onVer: () => void }) {
  const info = INFO[h.metrica];
  const tono = TONO[h.nivel];
  const organo = organoDe(h.metrica);
  const Icono = ICONO_CATEGORIA[h.categoria];
  const pregunta = preguntaPara(h);
  return (
    <Card className="p-4 md:p-5">
      <button onClick={onVer} className="tactil -m-1 flex w-[calc(100%+0.5rem)] items-start gap-3 rounded-2xl p-1 text-left">
        <span className={cn("relative grid size-11 shrink-0 place-items-center rounded-2xl", !organo && FONDO_TONO[tono])}>
          {organo ? <Organo tipo={organo} tono={h.nivel} size={40} bucles={false} /> : <Icono size={19} strokeWidth={1.8} />}
          <span className="absolute -right-1.5 -top-1.5 grid size-[18px] place-items-center rounded-full bg-ink text-[11px] font-semibold text-bg tabular">{n}</span>
        </span>
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-baseline justify-between gap-x-3">
            <span className="text-[16px] font-semibold">{h.nombre}</span>
            <span className="font-display text-[22px] font-semibold tracking-tight tabular">{h.texto}<span className="ml-1 text-[13px] font-medium text-muted">{h.unidad}</span></span>
          </span>
          <span className="mt-1 flex flex-wrap items-center gap-2">
            <Badge tone={tono} respira={h.nivel === "critico"}>{h.banda.etiqueta}</Badge>
          </span>
        </span>
      </button>
      <div className="mt-3">
        {h.metrica === "presion" && h.dia != null ? <BarraPresion sis={h.valor} dia={h.dia} compacta /> : <BarraRango metrica={h.metrica} valor={h.valor} sexo={h.sexo} compacta />}
      </div>
      <p className="mt-3 text-[15px] leading-snug">{h.explicacion}</p>
      <div className="mt-2"><Marcas h={h} /></div>

      <p className="mt-3 text-[14.5px] leading-snug">
        <span className="font-semibold">Por qué importa:</span> <span className="text-muted">{info.principal.charAt(0).toUpperCase() + info.principal.slice(1)}</span>
      </p>
      <p className="mt-1.5 text-[14.5px] leading-snug">
        <span className="font-semibold text-accent">La buena noticia:</span> {info.loBueno.texto}
        {info.loBueno.fuente && <span className="text-[12px] text-faint"> · {info.loBueno.fuente}</span>}
      </p>

      {info.acciones.length > 0 && (
        <div className="mt-4">
          <p className="mb-1.5 text-[13px] font-semibold uppercase tracking-wide text-muted">Acciones recomendadas</p>
          <ul className="flex flex-col gap-1.5">
            {info.acciones.slice(0, 3).map((a) => (
              <li key={a} className="flex gap-2.5 text-[15px] leading-snug">
                <Check size={16} strokeWidth={2.2} className="mt-[3px] shrink-0 text-accent" />
                {a}
              </li>
            ))}
          </ul>
        </div>
      )}

      <div className="mt-4 rounded-2xl bg-surface-2 p-3.5">
        <p className="text-[13px] font-medium text-muted">Pregunta sugerida para el médico</p>
        <p className="mt-1 text-[14.5px] leading-snug">«{pregunta}»</p>
        <BotonPregunta texto={pregunta} className="mt-2.5 bg-surface" />
      </div>

      <button onClick={onVer} className="tactil mt-2 min-h-11 text-[14px] font-medium text-accent">Ver explicación completa</button>
    </Card>
  );
}

export function SindromeCard({ s }: { s: Panorama["sindrome"] }) {
  return (
    <Card className="border-warn/40">
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-warn-soft text-warn"><TriangleAlert size={19} strokeWidth={1.8} /></span>
        <div className="min-w-0">
          <h2 className="text-[17px] font-semibold">Patrón combinado: síndrome metabólico</h2>
          <p className="mt-1 text-[15px] leading-snug">{s.texto}</p>
          <p className="mt-1 text-[14px] leading-snug text-muted">
            No es una enfermedad aparte: es un conjunto de señales que, juntas, aumentan el riesgo de diabetes y de problemas del corazón.
          </p>
          <p className="mt-2 text-[14.5px] leading-snug"><span className="font-semibold">Si no se controla:</span> <span className="text-muted">{s.siNoSeControla}</span></p>
          <p className="mt-1.5 text-[14.5px] leading-snug">
            <span className="font-semibold text-accent">La buena noticia:</span> {s.loBueno.texto}
            <span className="text-[12px] text-faint"> · {s.loBueno.fuente}</span>
          </p>
        </div>
      </div>
      <div className="mt-4 flex justify-center">
        <MapaCuerpo resaltar={resaltadoPara("sindrome_metabolico", "atencion")} size={190} bucles={false} />
      </div>
      <ul className="mt-4 divide-y divide-line rounded-2xl border border-line">
        {s.criterios.map((c) => {
          const Icono = c.cumple == null ? CircleMinus : c.cumple ? CircleX : CircleCheck;
          return (
            <li key={c.id} className="flex items-start gap-3 px-3.5 py-2.5">
              <Icono size={18} strokeWidth={1.8} className={cn("mt-0.5 shrink-0", c.cumple == null ? "text-faint" : c.cumple ? "text-warn" : "text-accent")} />
              <div className="min-w-0 flex-1">
                <p className="text-[14.5px] font-medium">{c.nombre} <span className="font-normal text-muted">· {c.umbral}</span></p>
                <p className="text-[13px] text-muted">{c.detalle} — {c.cumple == null ? "sin dato" : c.cumple ? "cumple" : "no cumple"}</p>
              </div>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 text-[12px] text-faint">Fuente: {s.fuente}</p>
    </Card>
  );
}

const corto = (h: Hallazgo) => h.nombre.replace(/ \(.*\)$/, "").replace(/ «.*»/, "");

export function VaBien({ p, onVer }: { p: Panorama; onVer: (h: Hallazgo) => void }) {
  const items: { key: string; titulo: string; sub?: string; hs: Hallazgo[]; categoria: CategoriaId }[] = [];
  const grupales: typeof items = [];
  for (const c of CATEGORIAS) {
    const todos = p.hallazgos.filter((h) => h.categoria === c.id && !INFO[h.metrica].derivada);
    const buenos = p.bien.filter((h) => h.categoria === c.id);
    if (!buenos.length) continue;
    if (buenos.length === todos.length && buenos.length > 1) {
      grupales.push({ key: c.id, titulo: `${c.nombre}: todos los valores dentro del rango`, sub: `Mantenerlo así te protege de ${INFO[buenos[0].metrica].protegeDe}.`, hs: buenos, categoria: c.id });
    } else {
      buenos.forEach((h) => items.push({ key: h.metrica, titulo: `${corto(h)}: ${h.texto} ${h.unidad}`.trim(), sub: `${h.explicacion} Mantenerlo así te protege de ${INFO[h.metrica].protegeDe}.`, hs: [h], categoria: c.id }));
    }
  }
  items.sort((a, b) => INFO[b.hs[0].metrica].impacto - INFO[a.hs[0].metrica].impacto);
  const lista = [...items, ...grupales];

  return (
    <Card className="p-0">
      <ul className="divide-y divide-line">
        {lista.map((it) => (
          <li key={it.key} className="flex gap-3 px-4 py-3.5 md:px-5">
            <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-accent-soft text-accent"><Check size={16} strokeWidth={2.4} /></span>
            <div className="min-w-0 flex-1">
              {it.hs.length === 1 ? (
                <button onClick={() => onVer(it.hs[0])} className="tactil -my-1 block min-h-11 w-full py-1 text-left">
                  <span className="block text-[15px] font-semibold tabular">{it.titulo}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-muted">{it.sub}</span>
                </button>
              ) : (
                <>
                  <p className="text-[15px] font-semibold">{it.titulo}</p>
                  {it.sub && <p className="mt-0.5 text-[14px] leading-snug text-muted">{it.sub}</p>}
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {it.hs.map((h) => (
                      <button key={h.metrica} onClick={() => onVer(h)}
                        className="tactil inline-flex min-h-9 items-center gap-1 rounded-full border border-line px-3 text-[13px] text-muted hover:bg-surface-2">
                        {corto(h)} <span className="font-medium text-ink tabular">{h.texto}</span>
                      </button>
                    ))}
                  </div>
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
}

export function Pendientes({ p, onVer }: { p: Panorama; onVer: (m: MetricaId) => void }) {
  return (
    <Card className="p-0">
      <ul className="divide-y divide-line">
        {p.pendientes.map((x) => {
          const Icono = x.tipo === "verificar" ? TriangleAlert : Clock;
          return (
            <li key={x.id}>
              <button onClick={() => onVer(x.metricas[0])} className="tactil flex w-full gap-3 px-4 py-3.5 text-left md:px-5">
                <span className="mt-0.5 grid size-8 shrink-0 place-items-center rounded-full bg-warn-soft text-warn"><Icono size={16} strokeWidth={1.9} /></span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[15px] font-semibold">{x.titulo}</span>
                  <span className="mt-0.5 block text-[14px] leading-snug text-muted">{x.texto}</span>
                </span>
              </button>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}

function FilaMetrica({ h, onVer }: { h: Hallazgo; onVer: () => void }) {
  const tono = TONO[h.nivel];
  return (
    <button onClick={onVer} className="tactil flex w-full flex-col gap-2 px-4 py-3.5 text-left transition-colors hover:bg-surface-2/50 md:px-5">
      <span className="flex w-full items-start justify-between gap-3">
        <span className="min-w-0">
          <span className="block text-[15px] font-medium leading-snug">{h.nombre}</span>
          <span className="mt-0.5 flex flex-wrap items-center gap-x-2 text-[12.5px] text-muted">
            {fFecha(h.fecha, "MMM yyyy")}
            {h.porVerificar && <span className="inline-flex items-center gap-0.5 text-warn"><TriangleAlert size={12} strokeWidth={1.9} /> por verificar</span>}
            {h.desactualizado && <span className="inline-flex items-center gap-0.5 text-warn"><Clock size={12} strokeWidth={1.9} /> desactualizado</span>}
          </span>
          <span className="mt-0.5 block text-[12px] text-faint">Ref. {h.rango.referencia} · {h.rango.corto}</span>
        </span>
        <span className="flex shrink-0 flex-col items-end gap-1">
          <span className={cn("text-[17px] font-semibold tabular", esProblema(h.nivel) && TEXTO_TONO[tono])}>
            {h.texto}<span className="ml-1 text-[12px] font-normal text-muted">{h.unidad}</span>
          </span>
          <Badge tone={tono} className="whitespace-nowrap">{h.banda.etiqueta}</Badge>
        </span>
      </span>
      {h.metrica === "presion" && h.dia != null ? <BarraPresion sis={h.valor} dia={h.dia} compacta /> : <BarraRango metrica={h.metrica} valor={h.valor} sexo={h.sexo} compacta />}
    </button>
  );
}

export function Categorias({ p, onVer }: { p: Panorama; onVer: (h: Hallazgo) => void }) {
  return (
    <div className="flex flex-col gap-5">
      {CATEGORIAS.map((c) => {
        const hs = c.metricas.map((m) => p.hallazgos.find((h) => h.metrica === m)).filter((h): h is Hallazgo => !!h);
        if (!hs.length) return null;
        const Icono = ICONO_CATEGORIA[c.id];
        const organo = organoDeCategoria(c.nombre);
        const peor = hs.reduce((a, b) => (NIVEL_NUM[b.nivel] > NIVEL_NUM[a.nivel] ? b : a)).nivel;
        return (
          <section key={c.id}>
            <h3 className="mb-2 flex items-center gap-2.5 px-1 text-[13px] font-semibold uppercase tracking-wide text-muted">
              {organo ? <Organo tipo={organo} tono={peor} size={26} bucles={false} /> : <Icono size={15} strokeWidth={1.9} />} {c.nombre}
            </h3>
            <Card className="overflow-hidden p-0">
              <ul className="divide-y divide-line">
                {hs.map((h) => <li key={h.metrica}><FilaMetrica h={h} onVer={() => onVer(h)} /></li>)}
              </ul>
            </Card>
          </section>
        );
      })}
    </div>
  );
}
