"use client";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { AnimatePresence, MotionConfig, motion, type PanInfo } from "motion/react";
import { PageHeader, ease } from "@/components/ui";
import { useHidratado, useSalud } from "@/lib/store";
import { cn } from "@/lib/cn";
import { Hueso, Seccion } from "./comun";
import { Hoy } from "./Hoy";
import { Adherencia } from "./Adherencia";
import { Medicamentos } from "./Medicamentos";
import { Intervenciones } from "./Intervenciones";
import { EfectosSecundarios } from "./EfectosSecundarios";
import { ToastDeshacer, arrastreFila } from "./piezasHoy";

const VISTAS = [
  { key: "hoy", label: "Hoy" },
  { key: "medicamentos", label: "Medicamentos" },
  { key: "adherencia", label: "Adherencia" },
  { key: "intervenciones", label: "Intervenciones" },
  { key: "efectos", label: "Efectos" },
] as const;
type Vista = (typeof VISTAS)[number]["key"];

const subtitulo = "Lo que el médico indicó, y cómo lo vas llevando.";

export function TratamientoPantalla() {
  return (
    <MotionConfig reducedMotion="user">
      <Suspense fallback={<Esqueleto />}>
        <Contenido />
      </Suspense>
    </MotionConfig>
  );
}

function Esqueleto() {
  return (
    <div>
      <PageHeader title="Tratamiento" subtitle={subtitulo} />
      <Hueso className="mb-4 h-11" />
      <Hueso className="h-28" />
      <div className="mt-4 grid gap-4 lg:grid-cols-2"><Hueso className="h-56" /><Hueso className="h-56" /></div>
    </div>
  );
}

function Contenido() {
  const ok = useHidratado();
  const params = useSearchParams();
  const haySintomas = useSalud((s) => s.bitacora.some((b) => b.sintomas?.length));
  const vistas = VISTAS.filter((v) => v.key !== "efectos" || haySintomas);
  const deUrl = vistas.find((v) => v.key === params.get("vista"))?.key ?? "hoy";
  const [vista, setVista] = useState<Vista>(deUrl);
  const [dir, setDir] = useState(0);

  // Si la URL cambia (p. ej. el "+" del tab bar → ?vista=hoy), se sigue.
  const [urlPrevia, setUrlPrevia] = useState(deUrl);
  if (urlPrevia !== deUrl) { setUrlPrevia(deUrl); setVista(deUrl); }

  const ir = (v: Vista) => {
    if (v === vista) return;
    const i = vistas.findIndex((x) => x.key === v);
    setDir(i > vistas.findIndex((x) => x.key === vista) ? 1 : -1);
    setVista(v);
    // replaceState mantiene la URL compartible sin recargar ni añadir historial.
    const url = new URL(window.location.href);
    if (v === "hoy") url.searchParams.delete("vista"); else url.searchParams.set("vista", v);
    window.history.replaceState(null, "", url);
  };

  const idx = vistas.findIndex((x) => x.key === vista);
  const alSoltar = (_: unknown, info: PanInfo) => {
    if (arrastreFila.activo) return; // prioridad al swipe de las filas
    const { offset, velocity } = info;
    if (Math.abs(offset.x) < Math.abs(offset.y) * 1.6) return;
    const fuerte = Math.abs(offset.x) > 90 || (Math.abs(offset.x) > 40 && Math.abs(velocity.x) > 500);
    if (!fuerte) return;
    const sig = vistas[idx + (offset.x < 0 ? 1 : -1)];
    if (sig) ir(sig.key);
  };

  if (!ok) return <Esqueleto />;

  return (
    <div>
      <PageHeader title="Tratamiento" subtitle={subtitulo} />
      <Pestanas vistas={vistas} vista={vista} onIr={ir} />

      <motion.div onPanEnd={alSoltar} style={{ touchAction: "pan-y pinch-zoom" }} className="min-h-[60dvh] overflow-x-clip pt-4">
        <AnimatePresence mode="popLayout" initial={false} custom={dir}>
          <motion.div
            key={vista}
            custom={dir}
            variants={{
              entra: (d: number) => ({ opacity: 0, x: d * 40 }),
              quieto: { opacity: 1, x: 0 },
              sale: (d: number) => ({ opacity: 0, x: d * -40 }),
            }}
            initial="entra"
            animate="quieto"
            exit="sale"
            transition={{ duration: 0.28, ease }}
          >
            {vista === "hoy" && <Hoy />}
            {vista === "medicamentos" && <Medicamentos />}
            {vista === "adherencia" && <Adherencia />}
            {vista === "intervenciones" && (
              <Seccion titulo="Intervenciones" hint="Toca una intervención para editarla o finalizarla."><Intervenciones /></Seccion>
            )}
            {vista === "efectos" && (
              <Seccion titulo="Efectos secundarios" hint="Para revisar con el médico si los síntomas coinciden con los cambios de dosis."><EfectosSecundarios /></Seccion>
            )}
          </motion.div>
        </AnimatePresence>
      </motion.div>

      <ToastDeshacer />
    </div>
  );
}

/* ── Pestañas: segmentado con scroll horizontal e indicador animado ───── */
function Pestanas({ vistas, vista, onIr }: { vistas: { key: Vista; label: string }[]; vista: Vista; onIr: (v: Vista) => void }) {
  const cont = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = cont.current?.querySelector<HTMLElement>(`[data-vista="${vista}"]`);
    el?.scrollIntoView({ behavior: "smooth", block: "nearest", inline: "center" });
  }, [vista]);

  return (
    <div className="sticky top-[calc(env(safe-area-inset-top)+44px)] z-20 -mx-4 bg-bg/85 px-4 py-2 backdrop-blur-xl md:static md:mx-0 md:bg-transparent md:px-0 md:py-0 md:backdrop-blur-none">
      <div
        ref={cont}
        role="tablist"
        aria-label="Secciones de tratamiento"
        className="flex gap-1 overflow-x-auto rounded-full bg-surface-2 p-1 [scrollbar-width:none] md:inline-flex md:max-w-full [&::-webkit-scrollbar]:hidden"
      >
        {vistas.map((v) => {
          const on = v.key === vista;
          return (
            <button
              key={v.key}
              type="button"
              role="tab"
              aria-selected={on}
              data-vista={v.key}
              onClick={() => onIr(v.key)}
              className="relative flex h-11 shrink-0 items-center rounded-full px-4 text-[14px] font-medium"
            >
              {on && (
                <motion.span layoutId="tratamiento-pestana" className="absolute inset-0 rounded-full bg-surface shadow-sm"
                  transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />
              )}
              <span className={cn("relative transition-colors", on ? "text-ink" : "text-muted")}>{v.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
