import {
  Activity, CalendarDays, History, FileText, FlaskConical, HeartPulse, Home, NotebookPen, Pill, Route, Scale, Stethoscope, Users,
} from "lucide-react";

export const NAV = [
  { href: "/", label: "Inicio", icon: Home },
  { href: "/salud", label: "Mi salud", icon: HeartPulse },
  { href: "/bitacora", label: "Bitácora", icon: NotebookPen },
  { href: "/mediciones", label: "Mediciones", icon: Activity },
  { href: "/tratamiento", label: "Tratamiento", icon: Pill },
  { href: "/examenes", label: "Exámenes", icon: FlaskConical },
  { href: "/calendario", label: "Calendario", icon: CalendarDays },
  { href: "/expediente", label: "Expediente", icon: FileText },
  { href: "/antecedentes", label: "Antecedentes", icon: Users },
  { href: "/ruta", label: "Mi ruta", icon: Route },
  { href: "/historial", label: "Historial EPS", icon: History },
  { href: "/alternativas", label: "Alternativas", icon: Scale },
  { href: "/consulta", label: "Modo consulta", icon: Stethoscope },
] as const;

/** Pestañas de la tab bar móvil (además de "Más" y el botón central "+"). */
export const TABS = ["/", "/bitacora", "/tratamiento"] as const;

export const activo = (path: string, href: string) => (href === "/" ? path === "/" : path === href || path.startsWith(href + "/"));
