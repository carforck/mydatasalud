"use client";
import { addDays, format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import { AnimatePresence, MotionConfig, motion } from "motion/react";
import { RotateCcw } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import { Card, PageHeader, Stagger, StaggerItem } from "@/components/ui";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";
import type { EntradaBitacora } from "@/lib/types";
import { CaraEstado } from "./CaraEstado";
import { CheckIn, useBorrador } from "./CheckIn";
import { ESTADOS, estadoDeEntrada, etiquetaEstado, vibrar, type Estado } from "./dimensiones";
import { LineaTiempo } from "./LineaTiempo";
import { PreguntasCita } from "./PreguntasCita";
import { RadarBienestar } from "./RadarBienestar";
import { Tendencia } from "./Tendencia";

function Esqueleto() {
  return (
    <div className="flex animate-pulse flex-col gap-4">
      <div className="h-[168px] rounded-[var(--radius-card)] bg-surface-2" />
      <div className="h-[140px] rounded-[var(--radius-card)] bg-surface-2" />
      <div className="h-[320px] rounded-[var(--radius-card)] bg-surface-2" />
    </div>
  );
}

/** Abre el check-in si la URL trae ?nuevo=1 y limpia el parámetro. */
function AbrirDesdeURL({ onAbrir }: { onAbrir: () => void }) {
  const sp = useSearchParams();
  const router = useRouter();
  const nuevo = sp.get("nuevo") === "1";
  useEffect(() => {
    if (!nuevo) return;
    onAbrir();
    router.replace("/bitacora", { scroll: false });
  }, [nuevo, onAbrir, router]);
  return null;
}

interface Toast { n: number; texto: string; deshacer?: () => void }

export function BitacoraVista() {
  const ok = useHidratado();
  const borrador = useBorrador();
  const [abierto, setAbierto] = useState(false);
  const [toast, setToast] = useState<Toast | null>(null);
  const agregar = useSalud((s) => s.agregar);
  const eliminar = useSalud((s) => s.eliminar);

  const setB = borrador.set;
  const abrir = useCallback((estado?: Estado) => {
    if (estado) setB("estado", estado);
    setAbierto(true);
  }, [setB]);
  const abrirSinEstado = useCallback(() => setAbierto(true), []);
  const cerrarToast = useCallback(() => setToast(null), []);

  const mostrar = (texto: string, deshacer?: () => void) => setToast({ n: Date.now(), texto, deshacer });

  return (
    <MotionConfig reducedMotion="user">
      <PageHeader title="Bitácora" subtitle="Cómo te sientes, día a día." />
      {!ok ? (
        <Esqueleto />
      ) : (
        <>
          <Suspense fallback={null}>
            <AbrirDesdeURL onAbrir={abrirSinEstado} />
          </Suspense>
          <Contenido
            onAbrir={abrir}
            onEliminar={(e) => {
              vibrar(10);
              eliminar("bitacora", e.id);
              mostrar("Registro eliminado", () => agregar("bitacora", e));
            }}
          />
          <CheckIn
            open={abierto}
            onClose={() => setAbierto(false)}
            borrador={borrador}
            onGuardado={(id) => mostrar("Registro guardado", () => eliminar("bitacora", id))}
          />
        </>
      )}
      <ToastDeshacer toast={toast} onCerrar={cerrarToast} />
    </MotionConfig>
  );
}

function Contenido({ onAbrir, onEliminar }: { onAbrir: (e?: Estado) => void; onEliminar: (e: EntradaBitacora) => void }) {
  const bitacora = useSalud((s) => s.bitacora);
  const hoy = hoyISO();
  const ayer = format(addDays(parseISO(hoy), -1), "yyyy-MM-dd");
  return (
    <Stagger className="grid gap-4 md:gap-5 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:grid-rows-[auto_auto_auto_1fr] lg:items-start">
      <StaggerItem className="lg:col-start-1 lg:row-start-1"><Rapido entradas={bitacora} onAbrir={onAbrir} /></StaggerItem>
      <StaggerItem className="lg:col-start-2 lg:row-start-1"><Tendencia entradas={bitacora} hoy={hoy} /></StaggerItem>
      <StaggerItem className="lg:col-start-1 lg:row-span-3 lg:row-start-2">
        <LineaTiempo entradas={bitacora} hoy={hoy} ayer={ayer} onEliminar={onEliminar} />
      </StaggerItem>
      <StaggerItem className="lg:col-start-2 lg:row-start-2"><RadarBienestar entradas={bitacora} hoy={hoy} /></StaggerItem>
      <StaggerItem className="lg:col-start-2 lg:row-start-3"><PreguntasCita /></StaggerItem>
    </Stagger>
  );
}

/** Tarjeta de entrada: cinco caras; un toque abre el check-in con ese estado ya elegido. */
function Rapido({ entradas, onAbrir }: { entradas: EntradaBitacora[]; onAbrir: (e?: Estado) => void }) {
  const ultimo = useMemo(() => entradas.reduce<EntradaBitacora | null>((m, e) => (!m || e.fechaHora > m.fechaHora ? e : m), null), [entradas]);
  return (
    <Card className="p-4 md:p-5">
      <div className="mb-3 px-1">
        <h2 className="font-display text-[19px] font-semibold tracking-tight">¿Cómo te sientes ahora?</h2>
        <p className="truncate text-[12.5px] text-faint">
          {ultimo
            ? `Último: ${etiquetaEstado(estadoDeEntrada(ultimo)).toLowerCase()}, hace ${formatDistanceToNowStrict(parseISO(ultimo.fechaHora), { locale: es })}`
            : "Un toque para empezar."}
        </p>
      </div>
      <div className="grid grid-cols-5 gap-1">
        {ESTADOS.map((e) => (
          <motion.button
            key={e.v}
            type="button"
            onClick={() => { vibrar(10); onAbrir(e.v); }}
            whileTap={{ scale: 0.88 }}
            transition={{ type: "spring", bounce: 0.5, duration: 0.3 }}
            aria-label={`Me siento ${e.label.toLowerCase()}`}
            className="flex flex-col items-center gap-1.5 rounded-2xl py-2 outline-none focus-visible:ring-4 focus-visible:ring-accent-soft active:bg-surface-2"
          >
            <CaraEstado v={e.v} size={52} />
            <span className="text-[11.5px] font-medium text-muted">{e.label}</span>
          </motion.button>
        ))}
      </div>
    </Card>
  );
}

function ToastDeshacer({ toast, onCerrar }: { toast: Toast | null; onCerrar: () => void }) {
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(onCerrar, 5000);
    return () => clearTimeout(t);
  }, [toast, onCerrar]);

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(env(safe-area-inset-bottom)+96px)] z-[60] flex justify-center px-4 md:bottom-8">
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.n}
            role="status"
            initial={{ y: 24, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 16, opacity: 0, scale: 0.98 }}
            transition={{ type: "spring", bounce: 0.25, duration: 0.4 }}
            className="pointer-events-auto flex w-full max-w-sm items-center gap-3 rounded-2xl border border-line bg-surface py-1.5 pl-4 pr-1.5 text-ink shadow-2xl"
          >
            <span className="flex-1 text-[14px] font-medium">{toast.texto}</span>
            {toast.deshacer && (
              <button
                type="button"
                onClick={() => { toast.deshacer?.(); vibrar(); onCerrar(); }}
                className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-[14px] font-semibold text-accent active:bg-accent-soft"
              >
                <RotateCcw size={15} strokeWidth={2} /> Deshacer
              </button>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
