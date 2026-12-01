"use client";
// Hoja "¿Qué significa?": valor, barra de rango, frase-resumen y la guía educativa de la métrica.
import type { ReactNode } from "react";
import { ArrowDownRight, ArrowUpRight, CalendarHeart, Check, ChevronRight, CircleCheck, Clock, Minus, MessageCircleQuestion, ShieldCheck, Siren, TriangleAlert, Users } from "lucide-react";
import { MapaCuerpo, Organo, afectadosDetalle, organoDe, resaltadoPara } from "@/components/cuerpo";
import { Badge, Button, Sheet } from "@/components/ui";
import { AVISO, INFO, RANGOS, esProblema, hace, preguntaPara, type Hallazgo } from "@/lib/interpretacion";
import { fFecha } from "@/lib/format";
import { hoyISO, useSalud } from "@/lib/store";
import { cn } from "@/lib/cn";
import { BarraPresion, BarraRango } from "./BarraRango";
import { CAJA, TONO } from "./nivel";

export const TENDENCIA = {
  mejora: { texto: "mejoró", clase: "text-accent" },
  empeora: { texto: "empeoró", clase: "text-warn" },
  igual: { texto: "se mantiene", clase: "text-muted" },
} as const;

/** Flecha según hacia dónde se movió el valor (el color lo da la tendencia: mejora o empeora). */
export function FlechaTendencia({ h, size }: { h: Hallazgo; size: number }) {
  const p = { size, strokeWidth: 2, className: "shrink-0" };
  if (!h.anterior || h.tendencia === "igual") return <Minus {...p} />;
  const a = h.valor + (h.dia ?? 0), b = h.anterior.valor + (h.anterior.dia ?? 0);
  return a > b ? <ArrowUpRight {...p} /> : <ArrowDownRight {...p} />;
}

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="mt-5">
      <h4 className="mb-1.5 text-[13px] font-semibold uppercase tracking-wide text-muted">{titulo}</h4>
      <div className="text-[15px] leading-relaxed">{children}</div>
    </section>
  );
}

/** Botón que guarda la pregunta sugerida en "Preguntas para el médico" (colección `preguntas`). */
export function BotonPregunta({ texto, className }: { texto: string; className?: string }) {
  const preguntas = useSalud((s) => s.preguntas);
  const agregar = useSalud((s) => s.agregar);
  const ya = preguntas.some((p) => p.texto === texto && !p.resuelta);
  return (
    <Button
      variant={ya ? "ghost" : "secondary"}
      disabled={ya}
      onClick={() => agregar("preguntas", { texto, creada: hoyISO(), resuelta: false })}
      className={cn("min-h-11 h-auto py-2 text-left text-[14px] disabled:opacity-100", ya && "text-accent", className)}
    >
      {ya ? <Check size={16} strokeWidth={2} /> : <MessageCircleQuestion size={16} strokeWidth={1.8} />}
      {ya ? "En tus preguntas para el médico" : "Agregar a preguntas para el médico"}
    </Button>
  );
}

export function ExplicacionSheet({ hallazgo: h, open, onClose }: { hallazgo: Hallazgo | null | undefined; open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open && !!h} onClose={onClose} title={h ? `¿Qué significa? · ${h.nombre.replace(/ \(.*\)$/, "")}` : "¿Qué significa?"}>
      {h && <Contenido h={h} />}
    </Sheet>
  );
}

function Contenido({ h }: { h: Hallazgo }) {
  const info = INFO[h.metrica];
  const def = RANGOS[h.metrica];
  const tono = TONO[h.nivel];
  const T = h.tendencia ? TENDENCIA[h.tendencia] : null;
  const problema = esProblema(h.nivel);
  const organo = organoDe(h.metrica);
  const detalle = afectadosDetalle(h.metrica);

  return (
    <div className="pb-2">
      {/* Valor */}
      <div className="flex items-center gap-3.5">
        {organo && <Organo tipo={organo} tono={h.nivel} size={44} />}
        <div className="flex min-w-0 flex-wrap items-end gap-x-3 gap-y-1">
          <span className="font-display text-[40px] font-semibold leading-none tracking-tight tabular">
            {h.texto}
            {h.unidad && <span className="ml-1.5 text-[16px] font-medium text-muted">{h.unidad}</span>}
          </span>
          <Badge tone={tono} respira={h.nivel === "critico"} className="mb-1 text-[13px]">{h.banda.etiqueta}</Badge>
        </div>
      </div>
      {h.detalle && <p className="mt-1.5 text-[13px] text-muted">{h.detalle}</p>}

      {/* Barra */}
      <div className="mt-5">
        {h.metrica === "presion" && h.dia != null ? <BarraPresion sis={h.valor} dia={h.dia} /> : <BarraRango metrica={h.metrica} valor={h.valor} sexo={h.sexo} />}
        <p className="mt-1 text-[13px] text-muted">Rango de referencia: {h.rango.referencia}</p>
        <p className="mt-1 flex items-start gap-1.5 text-[12.5px] leading-snug text-muted">
          <Users size={13} strokeWidth={1.8} className="mt-[2px] shrink-0 text-faint" />
          {h.rango.contexto}
        </p>
      </div>

      {h.rango.segunEdad.length > 0 && (
        <div className="mt-3 rounded-2xl border border-line px-4 py-3">
          <p className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold text-muted"><CalendarHeart size={14} strokeWidth={1.8} /> Según tu edad</p>
          <ul className="flex flex-col gap-1 text-[14px] leading-snug">
            {h.rango.segunEdad.map((t) => <li key={t}>{t}</li>)}
          </ul>
        </div>
      )}

      {/* Frase-resumen */}
      <p className={cn("mt-4 rounded-2xl px-4 py-3 text-[15px] font-medium leading-snug", CAJA[tono])}>{h.explicacion}</p>

      {h.alarma && (
        <p className="mt-3 flex gap-2.5 rounded-2xl border border-danger/40 bg-danger-soft px-4 py-3 text-[14px] leading-snug">
          <Siren size={18} strokeWidth={1.8} className="mt-0.5 shrink-0 text-danger" />
          <span>{h.alarma}</span>
        </p>
      )}

      {/* Fecha, vigencia y tendencia */}
      <div className="mt-4 flex flex-col gap-2 text-[14px]">
        <p className="flex items-center gap-2 text-muted">
          <Clock size={15} strokeWidth={1.8} className="shrink-0" />
          Dato del {fFecha(h.fecha)} · {hace(h.dias)}
        </p>
        {h.desactualizado && (
          <p className="flex items-start gap-2 text-warn">
            <TriangleAlert size={15} strokeWidth={1.8} className="mt-0.5 shrink-0" />
            Dato desactualizado (se recomienda revisarlo al menos cada {def.vigenciaDias >= 365 ? "año" : def.vigenciaDias >= 180 ? "6 meses" : def.vigenciaDias >= 60 ? "2 meses" : "mes"}). Puede que ya no refleje cómo estás hoy.
          </p>
        )}
        {h.porVerificar && (
          <p className="flex items-start gap-2 text-warn">
            <TriangleAlert size={15} strokeWidth={1.8} className="mt-0.5 shrink-0" />
            Dato por verificar: confírmalo con el documento original antes de sacar conclusiones.
          </p>
        )}
        {T && h.anterior && (
          <p className={cn("flex items-center gap-2", T.clase)}>
            <FlechaTendencia h={h} size={15} />
            <span>
              Frente al anterior ({h.anterior.texto}, {fFecha(h.anterior.fecha, "MMM yyyy")}) {T.texto}.
            </span>
          </p>
        )}
      </div>

      <Seccion titulo="Qué es">{info.queEs}</Seccion>
      <Seccion titulo="Por qué importa">{info.porQueImporta}</Seccion>
      {problema ? (
        <>
          <Seccion titulo="Si no se controla">
            <p className="mb-2 text-[14px] text-muted">Si se mantiene así por años, con el tiempo aumenta la probabilidad de:</p>
            <ul className="flex flex-col gap-1.5">
              {info.siNoSeControla.map((c) => (
                <li key={c} className="flex gap-2">
                  <ChevronRight size={16} strokeWidth={1.8} className="mt-[3px] shrink-0 text-faint" />
                  <span>{c}</span>
                </li>
              ))}
            </ul>
            {h.notaPersonal && <p className="mt-3 rounded-2xl bg-surface-2 px-4 py-3 text-[14px] leading-snug">{h.notaPersonal}</p>}
            {detalle.length > 0 && (
              <div className="mt-4 rounded-2xl border border-line">
                <p className="px-4 pt-3 text-[13px] font-medium text-muted">Órganos que se ven afectados</p>
                <div className="flex justify-center px-2 pb-1 pt-3">
                  <MapaCuerpo resaltar={resaltadoPara(h.metrica, h.nivel)} size={210} bucles={false} />
                </div>
                <ul className="divide-y divide-line border-t border-line">
                  {detalle.map((a) => (
                    <li key={a.organo} className="flex items-center gap-3 px-4 py-2.5">
                      <Organo tipo={a.organo} tono={h.nivel} size={24} bucles={false} />
                      <span className="text-[14px] leading-snug">{a.nota}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </Seccion>
          <section className="mt-3 rounded-2xl bg-accent-soft px-4 py-3">
            <h4 className="mb-1 flex items-center gap-1.5 text-[13px] font-semibold uppercase tracking-wide text-accent">
              <CircleCheck size={15} strokeWidth={2} /> La buena noticia
            </h4>
            <p className="text-[15px] leading-relaxed">{info.loBueno.texto}</p>
            {info.loBueno.fuente && <p className="mt-1 text-[12px] text-muted">Fuente: {info.loBueno.fuente}</p>}
          </section>
        </>
      ) : (
        <p className="mt-4 flex items-center gap-3 rounded-2xl bg-accent-soft px-4 py-3 text-[15px] leading-snug">
          {organo
            ? <Organo tipo={organo} tono="optimo" size={30} bucles={false} />
            : <ShieldCheck size={17} strokeWidth={1.8} className="shrink-0 text-accent" />}
          <span>Mantenerlo así te protege de {info.protegeDe}.</span>
        </p>
      )}
      {info.queAyuda.length > 0 && (
        <Seccion titulo="Qué te ayuda">
          <ul className="flex flex-col gap-2">
            {info.queAyuda.map((a) => (
              <li key={a.texto} className="flex gap-2.5">
                <span className="mt-[9px] size-1.5 shrink-0 rounded-full bg-accent" aria-hidden />
                <span>{a.texto}{a.fuente && <span className="text-[12px] text-faint"> · {a.fuente}</span>}</span>
              </li>
            ))}
          </ul>
        </Seccion>
      )}
      {info.comoSeMideBien && (
        <Seccion titulo="Cómo medirlo bien">
          <ol className="flex flex-col gap-1.5">
            {info.comoSeMideBien.map((c, i) => (
              <li key={c} className="flex gap-2.5">
                <span className="grid size-5 shrink-0 place-items-center rounded-full bg-surface-2 text-[11px] font-semibold text-muted tabular">{i + 1}</span>
                <span>{c}</span>
              </li>
            ))}
          </ol>
        </Seccion>
      )}

      {problema && (
        <div className="mt-5 rounded-2xl border border-line p-4">
          <p className="text-[13px] font-medium text-muted">Pregunta sugerida para tu médico</p>
          <p className="mt-1 text-[15px] leading-snug">«{preguntaPara(h)}»</p>
          <BotonPregunta texto={preguntaPara(h)} className="mt-3" />
        </div>
      )}
      <p className="mt-3 text-[13px] text-muted">Si tomas medicamentos, no los cambies ni los suspendas por tu cuenta: conversa con tu médico.</p>

      <p className="mt-5 text-[12px] text-faint">Fuente: {info.fuente}</p>
      <p className="mt-1 text-[12px] text-faint">{AVISO}</p>
    </div>
  );
}
