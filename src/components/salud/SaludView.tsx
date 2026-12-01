"use client";
// Pantalla "Mi salud": guía educativa que interpreta los últimos datos frente a rangos de referencia.
import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { ChevronDown, Info, Siren } from "lucide-react";
import { Card, PageHeader, Stagger, StaggerItem, ease } from "@/components/ui";
import { EsqueletoPagina } from "@/components/expediente/campos";
import { AVISO, type Hallazgo } from "@/lib/interpretacion";
import { useHidratado } from "@/lib/store";
import { ExplicacionSheet } from "./ExplicacionSheet";
import { usePanorama } from "./nivel";
import { Categorias, Pendientes, Semaforo, SindromeCard, TarjetaPrioridad, VaBien } from "./piezas";

const VISIBLES = 3;

function Titulo({ children, hint }: { children: React.ReactNode; hint?: React.ReactNode }) {
  return (
    <div className="mb-3 mt-2">
      <h2 className="text-[20px] font-semibold tracking-tight">{children}</h2>
      {hint && <p className="mt-0.5 text-[14px] text-muted">{hint}</p>}
    </div>
  );
}

export function SaludView() {
  const ok = useHidratado();
  const header = (
    <PageHeader title="Mi salud" subtitle="Qué significan tus datos y qué conviene trabajar" />
  );
  if (!ok) return <>{header}<EsqueletoPagina /></>;
  return <>{header}<Contenido /></>;
}

function Contenido() {
  const p = usePanorama();
  const [sel, setSel] = useState<Hallazgo | null>(null);
  const [abierta, setAbierta] = useState(false);
  const [todas, setTodas] = useState(false);
  const ver = (h: Hallazgo) => { setSel(h); setAbierta(true); };

  const visibles = todas ? p.prioridades : p.prioridades.slice(0, VISIBLES);
  const ocultas = p.prioridades.length - VISIBLES;

  return (
    <MotionConfig reducedMotion="user">
      <p className="-mt-3 mb-6 flex items-start gap-2 text-[13px] leading-snug text-muted md:-mt-4">
        <Info size={14} strokeWidth={1.8} className="mt-[2px] shrink-0 text-faint" />
        {AVISO}
      </p>

      <Stagger className="mx-auto flex max-w-3xl flex-col gap-4">
        {p.alarmas.map((h) => (
          <StaggerItem key={h.metrica}>
            <button onClick={() => ver(h)} className="w-full text-left">
              <Card className="flex gap-3 border-danger/40 bg-danger-soft">
                <Siren size={22} strokeWidth={1.8} className="shrink-0 text-danger" />
                <div>
                  <p className="font-semibold">{h.nombre}: {h.texto} {h.unidad}</p>
                  <p className="mt-1 text-[14px] leading-snug">{h.alarma}</p>
                </div>
              </Card>
            </button>
          </StaggerItem>
        ))}

        <StaggerItem><Semaforo p={p} /></StaggerItem>

        {p.prioridades.length > 0 && (
          <StaggerItem>
            <Titulo hint="Ordenadas por gravedad, impacto en la salud y posibilidad de mejora con hábitos.">Tus prioridades</Titulo>
            <div className="flex flex-col gap-3">
              <AnimatePresence initial={false}>
                {visibles.map((h, i) => (
                  <motion.div key={h.metrica} layout="position" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }}
                    transition={{ duration: 0.3, ease, delay: i >= VISIBLES ? (i - VISIBLES) * 0.05 : 0 }}>
                    <TarjetaPrioridad h={h} n={i + 1} onVer={() => ver(h)} />
                  </motion.div>
                ))}
              </AnimatePresence>
              {ocultas > 0 && (
                <button onClick={() => setTodas((x) => !x)}
                  className="tactil flex min-h-11 items-center justify-center gap-1.5 rounded-full text-[15px] font-medium text-accent">
                  {todas ? "Ver menos" : `Ver ${ocultas} ${ocultas === 1 ? "prioridad más" : "prioridades más"}`}
                  <ChevronDown size={17} strokeWidth={2} className={todas ? "rotate-180 transition-transform" : "transition-transform"} />
                </button>
              )}
              <p className="text-center text-[13px] text-muted">
                Las preguntas que agregues aparecen en <Link href="/bitacora" className="font-medium text-accent">Bitácora</Link> y en el <Link href="/consulta" className="font-medium text-accent">Modo consulta</Link>.
              </p>
            </div>
          </StaggerItem>
        )}

        {p.sindrome.compatible && (
          <StaggerItem><SindromeCard s={p.sindrome} /></StaggerItem>
        )}

        {p.bien.length > 0 && (
          <StaggerItem>
            <Titulo hint="Valores dentro del rango de referencia.">Lo que está en rango</Titulo>
            <VaBien p={p} onVer={ver} />
          </StaggerItem>
        )}

        {p.pendientes.length > 0 && (
          <StaggerItem>
            <Titulo hint="Datos antiguos o pendientes de confirmar con el documento original.">Datos para actualizar o verificar</Titulo>
            <Pendientes p={p} onVer={(m) => { const h = p.hallazgos.find((x) => x.metrica === m); if (h) ver(h); }} />
          </StaggerItem>
        )}

        <StaggerItem>
          <Titulo hint="Cada valor abre su explicación, rango de referencia y fuente.">Por categorías</Titulo>
          <Categorias p={p} onVer={ver} />
        </StaggerItem>

        <StaggerItem>
          <p className="mt-2 text-center text-[12px] leading-snug text-faint">
            {AVISO} Nunca cambies ni suspendas un medicamento por tu cuenta: conversa con tu médico.
          </p>
        </StaggerItem>
      </Stagger>

      <ExplicacionSheet hallazgo={sel} open={abierta} onClose={() => setAbierta(false)} />
    </MotionConfig>
  );
}
