"use client";
import { AnimatePresence, motion, useMotionValue, useTransform } from "motion/react";
import { ChevronLeft, FileAudio, Loader2, Mic, Trash2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { cn } from "@/lib/cn";
import { vibrar } from "./dimensiones";

export interface AudioNota {
  blob: Blob;
  url: string;
  mime: string;
}

const MAX_SEG = 120; // mantiene el audio liviano para el almacenamiento local
const BARRAS = 28;
const UMBRAL_CANCELAR = 90; // px a la izquierda para cancelar
const MIN_SEG = 0.6; // toques más cortos se descartan

const mm = (s: number) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, "0")}`;

function mimePreferido() {
  if (typeof MediaRecorder === "undefined") return "";
  for (const t of ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"]) {
    if (MediaRecorder.isTypeSupported(t)) return t;
  }
  return "";
}

type EstadoRec = "idle" | "pidiendo" | "grabando";

/** Lógica de grabación con MediaRecorder + medidor de nivel (AudioContext). */
function useGrabadora(onAudio: (a: AudioNota) => void) {
  const [estado, setEstado] = useState<EstadoRec>("idle");
  const [seg, setSeg] = useState(0);
  const [niveles, setNiveles] = useState<number[]>(() => Array(BARRAS).fill(0));
  const [aviso, setAviso] = useState<string | null>(null);
  const rec = useRef<MediaRecorder | null>(null);
  const stream = useRef<MediaStream | null>(null);
  const ctx = useRef<AudioContext | null>(null);
  const raf = useRef(0);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const t0 = useRef(0);
  const cancelar = useRef(false);
  const soltado = useRef(false);
  const onAudioRef = useRef(onAudio);
  useEffect(() => { onAudioRef.current = onAudio; }, [onAudio]);

  const limpiar = useCallback(() => {
    cancelAnimationFrame(raf.current);
    if (timer.current) clearInterval(timer.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    ctx.current?.close().catch(() => {});
    stream.current = null;
    ctx.current = null;
    setNiveles(Array(BARRAS).fill(0));
  }, []);

  useEffect(() => () => {
    cancelar.current = true;
    if (rec.current?.state === "recording") rec.current.stop();
    limpiar();
  }, [limpiar]);

  const terminar = useCallback((cancel: boolean) => {
    soltado.current = true;
    cancelar.current = cancel || (Date.now() - t0.current) / 1000 < MIN_SEG;
    if (rec.current?.state === "recording") rec.current.stop();
    else limpiar();
    setEstado("idle");
  }, [limpiar]);

  const iniciar = useCallback(async () => {
    setAviso(null);
    if (!navigator.mediaDevices?.getUserMedia || typeof MediaRecorder === "undefined") {
      setAviso("Este navegador no permite grabar audio.");
      return;
    }
    soltado.current = false;
    setEstado("pidiendo");
    try {
      const s = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (soltado.current) {
        // Soltó mientras se pedía el permiso (p. ej. primera vez): no grabamos nada.
        s.getTracks().forEach((t) => t.stop());
        setEstado("idle");
        setAviso("Listo. Ahora mantén presionado para grabar.");
        return;
      }
      stream.current = s;
      const mime = mimePreferido();
      const r = new MediaRecorder(s, mime ? { mimeType: mime } : undefined);
      const partes: BlobPart[] = [];
      r.ondataavailable = (e) => { if (e.data.size) partes.push(e.data); };
      r.onstop = () => {
        const tipo = r.mimeType || mime || "audio/webm";
        const blob = new Blob(partes, { type: tipo });
        limpiar();
        if (cancelar.current) return;
        if (blob.size) onAudioRef.current({ blob, url: URL.createObjectURL(blob), mime: tipo });
      };
      rec.current = r;

      const ac = new AudioContext();
      ctx.current = ac;
      const an = ac.createAnalyser();
      an.fftSize = 512;
      ac.createMediaStreamSource(s).connect(an);
      const buf = new Uint8Array(an.fftSize);
      let ultimo = 0;
      const loop = (t: number) => {
        if (t - ultimo > 70) {
          ultimo = t;
          an.getByteTimeDomainData(buf);
          let sum = 0;
          for (const v of buf) sum += ((v - 128) / 128) ** 2;
          const n = Math.min(1, Math.sqrt(sum / buf.length) * 4);
          setNiveles((xs) => [...xs.slice(1), n]);
        }
        raf.current = requestAnimationFrame(loop);
      };
      raf.current = requestAnimationFrame(loop);

      t0.current = Date.now();
      setSeg(0);
      timer.current = setInterval(() => {
        const s2 = (Date.now() - t0.current) / 1000;
        setSeg(s2);
        if (s2 >= MAX_SEG) terminar(false);
      }, 200);
      cancelar.current = false;
      r.start();
      setEstado("grabando");
      vibrar(12);
    } catch {
      limpiar();
      setEstado("idle");
      setAviso("No se pudo acceder al micrófono. Revisa el permiso del navegador.");
    }
  }, [limpiar, terminar]);

  return { estado, seg, niveles, aviso, setAviso, iniciar, terminar };
}

/**
 * Nota de voz "mantener para grabar" (tipo WhatsApp): mantener presionado graba,
 * soltar termina, deslizar a la izquierda cancela. Con teclado: mantener Espacio/Enter.
 */
export function NotaVoz({
  audio, onAudio, onInterpretar, interpretando,
}: {
  audio: AudioNota | null;
  onAudio: (a: AudioNota | null) => void;
  onInterpretar?: () => void;
  interpretando?: boolean;
}) {
  const g = useGrabadora((a) => {
    if (audio) URL.revokeObjectURL(audio.url);
    onAudio(a);
  });
  const x = useMotionValue(0);
  const inicioX = useRef(0);
  const [armadoCancelar, setArmadoCancelar] = useState(false);
  const opCancelar = useTransform(x, [-UMBRAL_CANCELAR, -10], [1, 0.45]);
  const activo = g.estado !== "idle";
  const toqueCorto = useRef(0);

  const soltar = (cancel: boolean) => {
    const corto = Date.now() - toqueCorto.current < 350;
    g.terminar(cancel);
    if (cancel && !corto) vibrar(20);
    if (corto && !cancel) g.setAviso("Mantén presionado para grabar.");
    x.set(0);
    setArmadoCancelar(false);
  };

  const descartar = () => {
    if (audio) URL.revokeObjectURL(audio.url);
    onAudio(null);
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center gap-3">
        <div className="relative min-w-0 flex-1">
          <AnimatePresence mode="popLayout" initial={false}>
            {g.estado === "grabando" ? (
              <motion.div key="rec" initial={{ opacity: 0, x: 12 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0 }}
                className="flex h-14 items-center gap-2.5 rounded-2xl bg-surface-2 px-3">
                <motion.span className="size-2 shrink-0 rounded-full bg-danger" animate={{ opacity: [1, 0.3, 1] }} transition={{ duration: 1.2, repeat: Infinity }} />
                <span className="tabular w-9 shrink-0 text-[13px] font-medium">{mm(g.seg)}</span>
                <div className="flex h-8 min-w-0 flex-1 items-center gap-[2px]" aria-hidden>
                  {g.niveles.map((n, i) => (
                    <span key={i} className={cn("w-[3px] flex-1 rounded-full transition-[height] duration-100", armadoCancelar ? "bg-faint" : "bg-danger/70")}
                      style={{ height: `${Math.max(10, n * 100)}%` }} />
                  ))}
                </div>
                <motion.span style={{ opacity: opCancelar }} className={cn("flex shrink-0 items-center text-[12px] font-medium", armadoCancelar ? "text-danger" : "text-muted")}>
                  <ChevronLeft size={14} strokeWidth={2} />{armadoCancelar ? "Suelta" : "Cancelar"}
                </motion.span>
              </motion.div>
            ) : audio ? (
              <motion.div key="audio" initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="flex items-center gap-1">
                <audio src={audio.url} controls className="h-11 min-w-0 flex-1" />
                <button type="button" onClick={descartar} aria-label="Descartar audio"
                  className="flex size-11 shrink-0 items-center justify-center rounded-full text-muted active:bg-surface-2">
                  <Trash2 size={18} strokeWidth={1.8} />
                </button>
              </motion.div>
            ) : (
              <motion.div key="idle" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="flex h-14 flex-col justify-center">
                <span className="text-[15px] font-medium">Nota de voz</span>
                <span className="text-[12.5px] text-muted">{g.estado === "pidiendo" ? "Pidiendo micrófono…" : "Mantén presionado el micrófono"}</span>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        <motion.button
          type="button"
          data-no-swipe
          aria-label={activo ? "Grabando: suelta para terminar" : audio ? "Mantén presionado para grabar de nuevo" : "Mantén presionado para grabar"}
          style={{ x, WebkitTouchCallout: "none" }}
          animate={{ scale: g.estado === "grabando" ? 1.18 : 1 }}
          transition={{ type: "spring", bounce: 0.4, duration: 0.35 }}
          onContextMenu={(e) => e.preventDefault()}
          onPointerDown={(e) => {
            e.currentTarget.setPointerCapture(e.pointerId);
            inicioX.current = e.clientX;
            toqueCorto.current = Date.now();
            void g.iniciar();
          }}
          onPointerMove={(e) => {
            if (!activo) return;
            const dx = Math.min(0, e.clientX - inicioX.current);
            x.set(Math.max(dx, -UMBRAL_CANCELAR - 30));
            const armado = dx < -UMBRAL_CANCELAR;
            if (armado !== armadoCancelar) { setArmadoCancelar(armado); vibrar(armado ? 15 : 6); }
          }}
          onPointerUp={() => soltar(armadoCancelar)}
          onPointerCancel={() => soltar(false)}
          onKeyDown={(e) => {
            if ((e.key === " " || e.key === "Enter") && !e.repeat && !activo) { e.preventDefault(); toqueCorto.current = 0; void g.iniciar(); }
          }}
          onKeyUp={(e) => {
            if (e.key === " " || e.key === "Enter") { e.preventDefault(); soltar(false); }
            if (e.key === "Escape") soltar(true);
          }}
          className={cn(
            "relative flex size-14 shrink-0 touch-none select-none items-center justify-center rounded-full outline-none focus-visible:ring-4 focus-visible:ring-accent-soft",
            g.estado === "grabando" ? (armadoCancelar ? "bg-surface-2 text-muted" : "bg-danger text-bg") : "bg-accent-soft text-accent",
          )}
        >
          {g.estado === "grabando" && !armadoCancelar && (
            <motion.span className="absolute inset-0 rounded-full bg-danger" animate={{ scale: 1 + (g.niveles[BARRAS - 1] ?? 0) * 0.5, opacity: 0.22 }} transition={{ duration: 0.1 }} />
          )}
          {g.estado === "pidiendo" ? <Loader2 size={22} strokeWidth={1.8} className="animate-spin" /> : <Mic size={22} strokeWidth={1.9} className="relative" />}
        </motion.button>
      </div>

      {audio && onInterpretar && g.estado === "idle" && (
        <button type="button" onClick={onInterpretar} disabled={interpretando}
          className="inline-flex h-11 items-center gap-2 self-start rounded-full bg-surface-2 px-4 text-[13.5px] font-medium disabled:opacity-60">
          {interpretando ? <Loader2 size={16} strokeWidth={1.8} className="animate-spin" /> : <FileAudio size={16} strokeWidth={1.8} />}
          {interpretando ? "Interpretando…" : "Completar con lo que dije"}
        </button>
      )}
      <AnimatePresence>
        {g.aviso && (
          <motion.p initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
            className="text-[12.5px] text-muted">{g.aviso}</motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}

export function blobADataUrl(b: Blob): Promise<string> {
  return new Promise((res, rej) => {
    const fr = new FileReader();
    fr.onload = () => res(String(fr.result));
    fr.onerror = () => rej(fr.error);
    fr.readAsDataURL(b);
  });
}
