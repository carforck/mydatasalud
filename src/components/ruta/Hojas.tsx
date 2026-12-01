"use client";
// Hojas de la ruta: detalle de una intervención, lista para pedir en la EPS y dudas de la investigación.
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { BellPlus, CalendarCheck2, ClipboardCopy, ExternalLink, Share2 } from "lucide-react";
import { Button, Sheet } from "@/components/ui";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import { FECHA_CORTE, RPMS, eventoRecordatorio, textoFrecuencia, type Evaluada } from "@/lib/ruta";
import type { Evento } from "@/lib/types";
import { COLOR_ESTADO, FuenteChips, IconoEstado, lineaEstado } from "./piezas";
import { DUDAS, normaParaPedir, queEs, titulo } from "./textos";

const FUENTE_EVIDENCIA = { eps: "EPS", laboratorio: "Laboratorio", estudio: "Estudio", consulta: "Consulta", medicion: "Medición" } as const;

function Bloque({ label, children, className }: { label: string; children: ReactNode; className?: string }) {
  return (
    <section className={cn("border-t border-line py-3.5", className)}>
      <h4 className="mb-1 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">{label}</h4>
      <div className="text-[14.5px] leading-relaxed">{children}</div>
    </section>
  );
}

const aQuien = (x: Evaluada) => {
  const it = x.item;
  const sexo = it.sexo === "M" ? "Hombres" : it.sexo === "F" ? "Mujeres" : "Hombres y mujeres";
  const edad = it.edadMin === it.edadMax ? `${it.edadMin} años` : `de ${it.edadMin} a ${it.edadMax} años`;
  return `${sexo} ${edad}${it.condicion ? " con la condición del programa" : ""}.`;
};

/* ─── Detalle ────────────────────────────────────────────────────────────── */

export function DetalleSheet({ x, onClose, hoy, ips, onRecordatorio }: {
  x: Evaluada | null; onClose: () => void; hoy: string; ips: string; onRecordatorio: (e: Omit<Evento, "id">) => void;
}) {
  return (
    <Sheet open={!!x} onClose={onClose} title={x ? titulo(x.item) : ""}>
      {x && <Detalle x={x} hoy={hoy} ips={ips} onRecordatorio={onRecordatorio} />}
    </Sheet>
  );
}

function Detalle({ x, hoy, ips, onRecordatorio }: { x: Evaluada; hoy: string; ips: string; onRecordatorio: (e: Omit<Evento, "id">) => void }) {
  const it = x.item;
  const e = x.estado;
  const { estado, detalle } = lineaEstado(x);
  const evento = eventoRecordatorio(it, e, titulo(it), hoy);
  const sugerida = e.estado === "vencido" || e.estado === "sin_datos" ? "Lo antes posible" : e.proximaFecha ? fFecha(e.proximaFecha) : null;

  return (
    <div className="pb-2">
      <p className="text-[13px] leading-snug text-muted">{it.nombre}</p>
      <div className="mt-3 flex items-center gap-3 rounded-2xl bg-surface-2/70 px-3.5 py-3">
        <IconoEstado estado={e.estado} size={34} />
        <div className="min-w-0">
          <p className={cn("text-[15px] font-semibold", COLOR_ESTADO[e.estado])}>{estado}</p>
          <p className="tabular text-[13px] text-muted">{detalle}</p>
        </div>
      </div>
      {e.nota && <p className="mt-2.5 text-[13px] leading-relaxed text-muted">{e.nota}</p>}
      {e.estado === "sin_datos" && <p className="mt-2.5 text-[13px] leading-relaxed text-muted">No hay registro en tus datos; pregunta en tu EPS si ya te lo hicieron.</p>}

      <div className="mt-4">
        <Bloque label="Qué es">{queEs(it)}</Bloque>
        <Bloque label="A quién aplica">
          {aQuien(x)}
          {it.criterio && <span className="mt-1 block text-[13.5px] text-muted">Criterio: {it.criterio}</span>}
        </Bloque>
        <div className="grid grid-cols-2 gap-x-4 border-t border-line">
          <Bloque label="Frecuencia" className="border-t-0">{textoFrecuencia(it)}</Bloque>
          <Bloque label="Quién la hace" className="border-t-0">{it.responsable}</Bloque>
        </div>
        {it.cups?.length ? (
          <Bloque label="Códigos CUPS">
            <div className="flex flex-wrap gap-1.5">
              {it.cups.map((c) => <span key={c} className="tabular rounded-lg bg-surface-2 px-2 py-0.5 text-[13px] font-medium">{c}</span>)}
            </div>
          </Bloque>
        ) : null}
        <Bloque label="Última vez">
          {e.evidencia.length === 0 ? (
            <span className="text-muted">Sin registro en tus datos.</span>
          ) : (
            <ul className="flex flex-col gap-2">
              {e.evidencia.slice(0, 4).map((v, i) => (
                <li key={i} className="flex gap-3">
                  <span className="tabular w-[92px] shrink-0 text-[13.5px] font-medium">{fFecha(v.fecha)}</span>
                  <span className="min-w-0 text-[13.5px] text-muted">
                    <span className="text-ink">{FUENTE_EVIDENCIA[v.fuente]}.</span> {v.texto}{v.porVerificar ? " (dato por verificar)" : ""}
                  </span>
                </li>
              ))}
              {e.evidencia.length > 4 && <li className="text-[12.5px] text-faint">y {e.evidencia.length - 4} registros anteriores</li>}
            </ul>
          )}
        </Bloque>
        {sugerida && e.estado !== "segun_riesgo" && (
          <Bloque label="Próxima fecha sugerida"><span className="tabular">{sugerida}</span>{e.limite && e.estado !== "al_dia" && <span className="tabular text-muted"> · límite {fFecha(e.limite)}</span>}</Bloque>
        )}
        <Bloque label="Qué dice la norma">
          <blockquote className="border-l-2 border-line pl-3 text-[13.5px] italic leading-relaxed text-muted">“{it.cita}”</blockquote>
          <p className="mt-2 text-[12.5px] leading-snug text-faint">{it.fuente}</p>
          <div className="mt-2"><FuenteChips x={x} /></div>
        </Bloque>
        <p className="rounded-2xl bg-info-soft/60 px-3.5 py-3 text-[13.5px] leading-relaxed">
          Puedes solicitarla en tu IPS ({ips}) citando {normaParaPedir(it)}.
        </p>
      </div>

      {e.estado !== "no_aplica_aun" && (
        <div className="mt-4 flex flex-col gap-2">
          {e.agendado ? (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-line px-3.5 py-2.5">
              <span className="flex items-center gap-2 text-[14px]"><CalendarCheck2 size={17} strokeWidth={1.8} className="text-accent" />Recordatorio el <span className="tabular font-medium">{fFecha(e.agendado.fecha)}</span></span>
              <Link href="/calendario" className="text-[13.5px] font-medium text-info">Ver</Link>
            </div>
          ) : (
            <Button variant="primary" className="h-11 w-full" onClick={() => onRecordatorio(evento)}>
              <BellPlus size={17} strokeWidth={1.8} /> Agregar recordatorio · <span className="tabular">{fFecha(evento.fecha, "d MMM")}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

/* ─── Lista para la EPS ──────────────────────────────────────────────────── */

export function textoListaEps(xs: Evaluada[], paciente: { nombre: string; edad: number; eps: string; ips: string; programa?: string }, hoy: string) {
  const linea = (x: Evaluada) => {
    const e = x.estado;
    const cuando = e.estado === "vencido" ? `vencido desde ${fFecha(e.vencioEl!)}` : e.estado === "pendiente" ? (e.limite ? `antes del ${fFecha(e.limite)}` : `toca el ${fFecha(e.proximaFecha!)}`) : "sin registro";
    const cups = x.item.cups?.length ? ` · CUPS ${x.item.cups.join(", ")}` : "";
    return `• ${x.item.nombre} (${cuando})${cups}\n  Respaldo: ${x.item.fuente}`;
  };
  const cron = xs.filter((x) => x.grupo === "cronico" && x.estado.estado !== "sin_datos");
  const edad = xs.filter((x) => x.grupo === "edad" && x.estado.estado !== "sin_datos");
  const confirmar = xs.filter((x) => x.estado.estado === "sin_datos");
  const partes = [
    "Solicitud de servicios de salud",
    `${paciente.nombre} · ${paciente.edad} años · ${paciente.eps}`,
    `IPS: ${paciente.ips} · Fecha: ${fFecha(hoy)}`,
    "",
  ];
  if (cron.length) partes.push(`Controles de mi condición crónica${paciente.programa ? ` (${paciente.programa})` : ""}:`, ...cron.map(linea), "");
  if (edad.length) partes.push("Ruta de Promoción y Mantenimiento de la Salud (Res. 3280 de 2018, modificada por la Res. 276 de 2019):", ...edad.map(linea), "");
  if (confirmar.length) partes.push("Para confirmar si ya se realizaron (no tengo registro):", ...confirmar.map(linea), "");
  partes.push("Fuentes consultadas el " + fFecha(FECHA_CORTE) + ". Algunas son proyectos normativos o guías de práctica clínica.");
  return partes.join("\n");
}

export function ListaEpsSheet({ open, onClose, texto }: { open: boolean; onClose: () => void; texto: string }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado al portapapeles");
    } catch {
      setAviso("No se pudo copiar; selecciona el texto manualmente");
    }
    setTimeout(() => setAviso(null), 2200);
  };
  const compartir = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Solicitud de servicios de salud", text: texto });
        return;
      } catch (err) {
        if ((err as Error)?.name === "AbortError") return;
      }
    }
    await copiar();
  };
  return (
    <Sheet open={open} onClose={onClose} title="Lista para pedir en la EPS">
      <p className="mb-3 text-[14px] text-muted">Lo vencido, lo pendiente y lo que no aparece en tus datos, con sus códigos CUPS y la norma que lo respalda.</p>
      <pre className="tabular max-h-[46dvh] select-text overflow-y-auto whitespace-pre-wrap rounded-2xl bg-surface-2 p-4 font-sans text-[13.5px] leading-relaxed">{texto}</pre>
      <div className="mt-4 flex items-center justify-end gap-2">
        <AnimatePresence>
          {aviso && <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mr-auto text-[13px] text-accent" role="status">{aviso}</motion.span>}
        </AnimatePresence>
        <Button onClick={copiar}><ClipboardCopy size={16} strokeWidth={1.8} /> Copiar</Button>
        <Button variant="primary" onClick={compartir}><Share2 size={16} strokeWidth={1.8} /> Compartir</Button>
      </div>
    </Sheet>
  );
}

/* ─── Dudas y fuentes ────────────────────────────────────────────────────── */

const FUENTES: [string, string][] = [
  ["Resolución 3280 de 2018", "res3280"],
  ["Resolución 276 de 2019", "res276"],
  ["Normograma Supersalud (vigencia)", "normogramaSupersalud"],
  ["GPC de hipertensión, actualización 2025", "gpcHta2025"],
  ["Proyecto de ruta cardio-cerebro-vascular-metabólica (2022)", "proyectoCcvm"],
  ["GPC de sobrepeso y obesidad (2016)", "gpcObesidad"],
  ["GPC de diabetes tipo 2 (2015)", "gpcDm2"],
  ["Lineamientos PAI 2026", "pai2026"],
  ["Lineamiento de influenza 2025", "influenza2025"],
];

export function DudasSheet({ open, onClose }: { open: boolean; onClose: () => void }) {
  return (
    <Sheet open={open} onClose={onClose} title="Dudas y fuentes">
      <p className="text-[14px] leading-relaxed text-muted">
        Puntos que la investigación normativa no pudo confirmar (corte: <span className="tabular">{fFecha(FECHA_CORTE)}</span>). Conviene tenerlos en cuenta al hablar con tu EPS.
      </p>
      <ol className="mt-3 flex flex-col">
        {DUDAS.map((d, i) => (
          <li key={d.titulo} className="flex gap-3 border-t border-line py-3">
            <span className="tabular w-5 shrink-0 text-[13px] font-medium text-faint">{i + 1}</span>
            <div>
              <p className="text-[14.5px] font-medium">{d.titulo}</p>
              <p className="mt-0.5 text-[13.5px] leading-relaxed text-muted">{d.texto}</p>
            </div>
          </li>
        ))}
      </ol>
      <h4 className="mb-1 mt-4 text-[11.5px] font-semibold uppercase tracking-[0.08em] text-faint">Fuentes oficiales</h4>
      <ul className="flex flex-col">
        {FUENTES.map(([nombre, k]) => RPMS.meta.fuentes[k] && (
          <li key={k} className="border-t border-line">
            <a href={RPMS.meta.fuentes[k]} target="_blank" rel="noopener noreferrer" className="flex items-center justify-between gap-3 py-2.5 text-[14px] text-info">
              {nombre}<ExternalLink size={14} strokeWidth={1.8} className="shrink-0" />
            </a>
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
