"use client";
// Celebraciones puntuales y sobrias (sin confeti ni destellos): un aviso flotante con un Lottie
// del tema. Se disparan con `celebrar(...)` desde cualquier parte; el anfitrión vive en el shell.
import { useEffect } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion } from "motion/react";
import { HeartPulse, Trophy } from "lucide-react";
import { create } from "zustand";
import { LottieTema } from "./LottieTema";
import { useMontado } from "./index";

type Tipo = "corazon" | "trofeo";
interface Aviso { id: number; tipo: Tipo; titulo: string; texto?: string }
interface EstadoCelebracion { aviso: Aviso | null; celebrar: (tipo: Tipo, titulo: string, texto?: string) => void; cerrar: () => void }

export const useCelebracion = create<EstadoCelebracion>()((set) => ({
  aviso: null,
  celebrar: (tipo, titulo, texto) => set({ aviso: { id: Date.now(), tipo, titulo, texto } }),
  cerrar: () => set({ aviso: null }),
}));

export const celebrar = (tipo: Tipo, titulo: string, texto?: string) => useCelebracion.getState().celebrar(tipo, titulo, texto);

/** Corazón que late (Lottie). Respaldo: ícono con un latido en motion. */
export function LottieCorazon({ size = 48 }: { size?: number }) {
  const icono = <span className="grid place-items-center text-accent" style={{ width: size, height: size }}><HeartPulse size={size * 0.55} strokeWidth={2} /></span>;
  return (
    <LottieTema src="/lottie/corazon.json" size={size} estatico={icono}
      fallback={<motion.span className="grid place-items-center text-accent" style={{ width: size, height: size }}
        initial={{ scale: 0 }} animate={{ scale: [0, 1, 1.1, 1] }} transition={{ duration: 0.9, times: [0, 0.35, 0.6, 1] }}>
        <HeartPulse size={size * 0.55} strokeWidth={2} /></motion.span>} />
  );
}

/** Trofeo que se dibuja y da un saltito (Lottie). */
export function LottieTrofeo({ size = 48 }: { size?: number }) {
  const icono = <span className="grid place-items-center text-accent" style={{ width: size, height: size }}><Trophy size={size * 0.5} strokeWidth={2} /></span>;
  return (
    <LottieTema src="/lottie/trofeo.json" size={size} estatico={icono}
      fallback={<motion.span className="grid place-items-center text-accent" style={{ width: size, height: size }}
        initial={{ y: 6, opacity: 0 }} animate={{ y: [6, -4, 0], opacity: 1 }} transition={{ duration: 0.7 }}>
        <Trophy size={size * 0.5} strokeWidth={2} /></motion.span>} />
  );
}

/** Anfitrión del aviso: cápsula de vidrio arriba, se va sola a los 3,5 s o al tocarla. */
export function Celebracion() {
  const montado = useMontado();
  const aviso = useCelebracion((s) => s.aviso);
  const cerrar = useCelebracion((s) => s.cerrar);

  useEffect(() => {
    if (!aviso) return;
    const t = setTimeout(cerrar, 3500);
    return () => clearTimeout(t);
  }, [aviso, cerrar]);

  if (!montado) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 top-0 z-[60] flex justify-center px-4 pt-[calc(env(safe-area-inset-top)+12px)]" aria-live="polite">
      <AnimatePresence>
        {aviso && (
          <motion.button key={aviso.id} type="button" onClick={cerrar}
            className="glass pointer-events-auto relative flex max-w-sm items-center gap-3 rounded-[22px] py-2 pl-2 pr-4 text-left"
            initial={{ opacity: 0, y: -24, scale: 0.96 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -16, scale: 0.98 }}
            transition={{ type: "spring", bounce: 0.25, duration: 0.5 }}>
            {aviso.tipo === "trofeo" ? <LottieTrofeo size={44} /> : <LottieCorazon size={44} />}
            <span className="min-w-0">
              <span className="block text-[14px] font-semibold">{aviso.titulo}</span>
              {aviso.texto && <span className="block text-[13px] text-muted">{aviso.texto}</span>}
            </span>
          </motion.button>
        )}
      </AnimatePresence>
    </div>,
    document.body,
  );
}
