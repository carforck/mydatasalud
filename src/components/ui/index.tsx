"use client";
// Componentes base compartidos. Reutilízalos en todas las pantallas para mantener coherencia.
import { motion, useMotionValue, useTransform, animate, AnimatePresence, useDragControls, useInView, useReducedMotion, type PanInfo } from "motion/react";
import { useEffect, useRef, useSyncExternalStore, type ReactNode, type ButtonHTMLAttributes, type InputHTMLAttributes } from "react";
import { createPortal } from "react-dom";
import { X } from "lucide-react";
import { cn } from "@/lib/cn";
import { nuevoDueno, useTitulo } from "@/lib/titulo";

export const ease = [0.22, 1, 0.36, 1] as const;

/** Muelle por defecto: suave, casi sin rebote (sensación iOS). */
export const spring = { type: "spring", bounce: 0.15, duration: 0.45 } as const;

const nada = () => () => {};
/** true solo en el cliente ya montado (seguro para SSR). */
export function useMontado() {
  return useSyncExternalStore(nada, () => true, () => false);
}

/** Suscripción a una media query (false en el servidor). */
export function useMedia(q: string) {
  return useSyncExternalStore(
    (f) => {
      const m = window.matchMedia(q);
      m.addEventListener("change", f);
      return () => m.removeEventListener("change", f);
    },
    () => window.matchMedia(q).matches,
    () => false,
  );
}

/**
 * Encabezado de pantalla: título grande tipo iOS + subtítulo + acciones.
 * En móvil, al desplazarse el título grande se "compacta" en una barra superior
 * con blur (la dibuja el shell). Pasa `compactable={false}` para desactivarlo.
 */
export function PageHeader({ title, subtitle, actions, icono, compactable = true }: { title: string; subtitle?: string; actions?: ReactNode; icono?: ReactNode; compactable?: boolean }) {
  const ref = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    if (!compactable || !ref.current) return;
    const yo = nuevoDueno();
    useTitulo.setState({ titulo: title, compacto: false, dueno: yo });
    const io = new IntersectionObserver(
      ([e]) => {
        if (useTitulo.getState().dueno !== yo) return;
        useTitulo.setState({ compacto: !e.isIntersecting && e.boundingClientRect.top < 80 });
      },
      { rootMargin: "-56px 0px 0px 0px", threshold: 0 },
    );
    io.observe(ref.current);
    return () => {
      io.disconnect();
      if (useTitulo.getState().dueno === yo) useTitulo.setState({ titulo: null, compacto: false });
    };
  }, [title, compactable]);

  return (
    <header className="mb-6 flex flex-wrap items-end justify-between gap-3 md:mb-8">
      <div className="min-w-0">
        {icono && <div className="mb-1.5">{icono}</div>}
        <h1 ref={ref} className="font-display text-[32px] font-bold leading-tight tracking-tight md:text-[34px] md:font-semibold">{title}</h1>
        {subtitle && <p className="mt-1 text-[15px] text-muted">{subtitle}</p>}
      </div>
      {actions && <div className="flex items-center gap-2">{actions}</div>}
    </header>
  );
}

export function Card({ className, children, interactive, ...rest }: { className?: string; children: ReactNode; interactive?: boolean } & React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-card)] border border-line bg-surface p-5 shadow-[var(--shadow-card)]",
        // Elevación al pasar y leve hundimiento al presionar (sin movimiento si se prefiere reducido).
        interactive && "cursor-pointer transition-[transform,box-shadow] duration-200 ease-[var(--ios-ease)] hover:-translate-y-0.5 hover:shadow-[var(--float-shadow)] active:translate-y-0 active:scale-[0.985] motion-reduce:transform-none",
        className,
      )}
      {...rest}
    >
      {children}
    </div>
  );
}

export function CardTitle({ children, hint, action }: { children: ReactNode; hint?: string; action?: ReactNode }) {
  return (
    <div className="mb-4 flex items-start justify-between gap-2">
      <div>
        <h2 className="text-[15px] font-semibold">{children}</h2>
        {hint && <p className="text-[13px] text-muted">{hint}</p>}
      </div>
      {action}
    </div>
  );
}

/** Número que cuenta hasta su valor al aparecer. */
export function CountUp({ value, decimals = 1, className }: { value: number; decimals?: number; className?: string }) {
  const mv = useMotionValue(0);
  const txt = useTransform(mv, (v) => v.toLocaleString("es-CO", { minimumFractionDigits: decimals, maximumFractionDigits: decimals }));
  useEffect(() => {
    const c = animate(mv, value, { duration: 0.9, ease });
    return () => c.stop();
  }, [value, mv]);
  return <motion.span className={cn("tabular", className)}>{txt}</motion.span>;
}

type Tone = "neutral" | "accent" | "warn" | "danger" | "info";
const toneCls: Record<Tone, string> = {
  neutral: "bg-surface-2 text-muted",
  accent: "bg-accent-soft text-accent",
  warn: "bg-warn-soft text-warn",
  danger: "bg-danger-soft text-danger",
  info: "bg-info-soft text-info",
};
/** `respira`: halo lento que se expande y desvanece (solo estados críticos). */
export function Badge({ tone = "neutral", children, className, respira }: { tone?: Tone; children: ReactNode; className?: string; respira?: boolean }) {
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[12px] font-medium", toneCls[tone], respira && "relative isolate", className)}>
      {respira && <Halo />}
      {children}
    </span>
  );
}

/** Halo del badge crítico: solo transform/opacity, en pausa fuera de vista y apagado con movimiento reducido. */
function Halo() {
  const ref = useRef<HTMLSpanElement>(null);
  const visible = useInView(ref);
  const reducido = useReducedMotion();
  const montado = useMontado();
  const corre = montado && visible && !reducido;
  return (
    <motion.span ref={ref} aria-hidden className="pointer-events-none absolute inset-0 -z-10 rounded-[inherit] bg-current"
      initial={false}
      animate={corre ? { scaleX: [1, 1.3], scaleY: [1, 1.6], opacity: [0.22, 0] } : { scaleX: 1, scaleY: 1, opacity: 0 }}
      transition={corre ? { duration: 2.2, ease, repeat: Infinity, repeatDelay: 0.6 } : { duration: 0.2 }} />
  );
}
/** Nivel 0..4 (normal → crítico) a tono. */
export const toneFromLevel = (n: number): Tone => (n <= 0 ? "accent" : n === 1 ? "info" : n === 2 ? "warn" : "danger");

/** Tarjeta de métrica: etiqueta, valor grande, unidad, pie. */
export function Stat({ label, value, decimals = 1, unit, foot, tone }: { label: string; value: number | null; decimals?: number; unit?: string; foot?: ReactNode; tone?: Tone }) {
  return (
    <Card className="flex flex-col gap-1">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      <span className="font-display text-[32px] font-semibold leading-none tracking-tight">
        {value == null ? "—" : <CountUp value={value} decimals={decimals} />}
        {unit && <span className="ml-1 text-[15px] font-medium text-muted">{unit}</span>}
      </span>
      {foot && <div className="mt-1 text-[13px]">{tone ? <Badge tone={tone}>{foot}</Badge> : <span className="text-muted">{foot}</span>}</div>}
    </Card>
  );
}

type BtnVariant = "primary" | "secondary" | "ghost" | "danger";
export function Button({ variant = "secondary", className, ...p }: ButtonHTMLAttributes<HTMLButtonElement> & { variant?: BtnVariant }) {
  const v: Record<BtnVariant, string> = {
    primary: "bg-ink text-bg hover:opacity-90",
    secondary: "bg-surface border border-line hover:bg-surface-2",
    ghost: "hover:bg-surface-2",
    danger: "bg-danger-soft text-danger hover:opacity-90",
  };
  return (
    <button
      className={cn(
        "inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-4 text-[14px] font-medium transition active:scale-[0.97] disabled:opacity-40",
        v[variant],
        className,
      )}
      {...p}
    />
  );
}

export function Input({ className, ...p }: InputHTMLAttributes<HTMLInputElement>) {
  return (
    <input
      className={cn(
        "h-10 w-full rounded-xl border border-line bg-surface px-3 text-[15px] outline-none transition focus:border-accent focus:ring-4 focus:ring-accent-soft",
        className,
      )}
      {...p}
    />
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="flex flex-col gap-1.5">
      <span className="text-[13px] font-medium text-muted">{label}</span>
      {children}
      {hint && <span className="text-[12px] text-faint">{hint}</span>}
    </label>
  );
}

/** Control segmentado tipo macOS. */
export function Segmented<T extends string>({ value, onChange, options }: { value: T; onChange: (v: T) => void; options: { value: T; label: string }[] }) {
  return (
    <div className="inline-flex rounded-full bg-surface-2 p-1">
      {options.map((o) => (
        <button key={o.value} onClick={() => onChange(o.value)} className="relative rounded-full px-3 py-1 text-[13px] font-medium">
          {value === o.value && (
            <motion.span layoutId={`seg-${options.map((x) => x.value).join("")}`} className="absolute inset-0 rounded-full bg-surface shadow-sm" transition={{ type: "spring", bounce: 0.15, duration: 0.4 }} />
          )}
          <span className={cn("relative", value === o.value ? "text-ink" : "text-muted")}>{o.label}</span>
        </button>
      ))}
    </div>
  );
}

// Bloqueo de scroll del body con contador (hojas anidadas).
let bloqueos = 0;
function useBloquearScroll() {
  useEffect(() => {
    const b = document.body;
    if (bloqueos++ === 0) {
      b.dataset.overflowPrevio = b.style.overflow;
      b.style.overflow = "hidden";
    }
    return () => {
      if (--bloqueos === 0) b.style.overflow = b.dataset.overflowPrevio ?? "";
    };
  }, []);
}

/**
 * Hoja modal. Móvil: panel inferior con "grabber", arrastrable hacia abajo para cerrar
 * (por distancia o velocidad) y velo que se aclara con el arrastre. Escritorio: diálogo centrado.
 */
export function Sheet({ open, onClose, title, children }: { open: boolean; onClose: () => void; title: string; children: ReactNode }) {
  const montado = useMontado();
  if (!montado) return null;
  return createPortal(<AnimatePresence>{open && <PanelHoja key="hoja" onClose={onClose} title={title}>{children}</PanelHoja>}</AnimatePresence>, document.body);
}

function PanelHoja({ onClose, title, children }: { onClose: () => void; title: string; children: ReactNode }) {
  const movil = useMedia("(max-width: 767px)");
  const reducido = useReducedMotion();
  const controles = useDragControls();
  const alto = typeof window === "undefined" ? 800 : window.innerHeight;
  const y = useMotionValue(movil && !reducido ? alto : 0);
  const velo = useTransform(y, [0, alto * 0.6], [1, 0]);
  useBloquearScroll();

  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", k);
    return () => window.removeEventListener("keydown", k);
  }, [onClose]);

  const soltar = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
    else animate(y, 0, { type: "spring", bounce: 0.2, duration: 0.4 });
  };

  const hojaMovil = movil && !reducido;
  const transicion = reducido ? { duration: 0.15 } : { type: "spring" as const, bounce: 0.12, duration: 0.5 };

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center md:items-center" role="dialog" aria-modal="true" aria-label={title}>
      <motion.div
        className="absolute inset-0 bg-scrim"
        style={hojaMovil ? { opacity: velo } : undefined}
        initial={hojaMovil ? false : { opacity: 0 }}
        animate={hojaMovil ? undefined : { opacity: 1 }}
        exit={hojaMovil ? undefined : { opacity: 0 }}
        transition={{ duration: 0.2 }}
        onClick={onClose}
      />
      <motion.div
        className="glass-strong relative flex max-h-[92dvh] w-full flex-col rounded-t-[28px] md:max-h-[85dvh] md:max-w-lg md:rounded-[28px]"
        style={hojaMovil ? { y } : undefined}
        initial={hojaMovil ? undefined : reducido ? { opacity: 0 } : { opacity: 0, scale: 0.96, y: 12 }}
        animate={hojaMovil ? { y: 0 } : { opacity: 1, scale: 1, y: 0 }}
        exit={hojaMovil ? { y: alto } : reducido ? { opacity: 0 } : { opacity: 0, scale: 0.97, y: 8 }}
        transition={transicion}
        drag={hojaMovil ? "y" : false}
        dragListener={false}
        dragControls={controles}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0.04, bottom: 1 }}
        onDragEnd={soltar}
      >
        <div
          className="shrink-0 touch-none select-none px-6 pb-3 pt-2 md:pt-6"
          onPointerDown={(e) => hojaMovil && controles.start(e)}
        >
          <div className="mx-auto mb-3 h-[5px] w-9 rounded-full bg-faint/50 md:hidden" aria-hidden />
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-[17px] font-semibold">{title}</h3>
            <button onClick={onClose} className="tactil grid size-8 place-items-center rounded-full bg-surface-2 text-muted" aria-label="Cerrar"><X size={16} strokeWidth={2.2} /></button>
          </div>
        </div>
        <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-6 pb-[calc(env(safe-area-inset-bottom)+1.5rem)] pt-2 md:pb-6">
          {children}
        </div>
      </motion.div>
    </div>
  );
}

/** Indicador de actividad estilo iOS (barras radiales, CSS puro, color = currentColor). */
export function Spinner({ size = "md", className, label = "Cargando" }: { size?: "sm" | "md"; className?: string; label?: string }) {
  const px = size === "sm" ? 16 : 24;
  return (
    <span role="status" aria-label={label} className={cn("ios-spinner text-muted", className)} style={{ width: px, height: px }}>
      {Array.from({ length: 10 }, (_, i) => (
        <span key={i} style={{ transform: `rotate(${i * 36}deg)`, animationDelay: `${(i - 10) / 10}s` }} />
      ))}
    </span>
  );
}

/** Bloque de carga con brillo muy sutil (sin animación si se prefiere menos movimiento). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={cn("skeleton rounded-xl", className)} />;
}

/** Estado vacío. `ilustracion` (ver ./ilustraciones) tiene prioridad sobre `icon`. */
export function Empty({ icon, ilustracion, title, text, action }: { icon?: ReactNode; ilustracion?: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center gap-2 py-10 text-center">
      {ilustracion ? <div className="mb-1">{ilustracion}</div> : icon && <div className="mb-1 text-faint">{icon}</div>}
      <p className="font-medium">{title}</p>
      {text && <p className="max-w-sm text-[14px] text-muted">{text}</p>}
      {action && <div className="mt-2">{action}</div>}
    </div>
  );
}

/** Contenedor que escalona la entrada de sus hijos. */
export function Stagger({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} initial="hidden" animate="show" variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}>
      {children}
    </motion.div>
  );
}
export function StaggerItem({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <motion.div className={className} variants={{ hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration: 0.45, ease } } }}>
      {children}
    </motion.div>
  );
}

/**
 * Revela una gráfica de izquierda a derecha con una máscara (clip-path) al entrar en vista.
 * Sustituye la animación de recharts donde no funciona bien; la gráfica se dibuja completa desde el inicio.
 * Cambia `clave` para repetir el revelado (p. ej. al cambiar de periodo).
 */
export function RevelarGrafica({ children, clave, className, style }: { children: ReactNode; clave?: string | number; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null);
  const visto = useInView(ref, { once: true, amount: 0.25 });
  const reducido = useReducedMotion();
  const p = useMotionValue(reducido ? 100 : 0);
  // Al completar se quita la máscara para no recortar tooltips que sobresalgan.
  const clip = useTransform(p, (v) => (v >= 100 ? "none" : `inset(-8px ${100 - v}% -8px -8px)`));
  useEffect(() => {
    if (reducido) { p.set(100); return; }
    if (!visto) return;
    p.set(0);
    const c = animate(p, 100, { duration: 0.9, ease });
    return () => c.stop();
  }, [visto, clave, reducido, p]);
  // Se observa un envoltorio sin máscara: con clip-path total el propio elemento no "intersecta".
  return (
    <div ref={ref} className={className} style={style}>
      <motion.div className="size-full" style={{ clipPath: clip }}>{children}</motion.div>
    </div>
  );
}
