import { format, parseISO } from "date-fns";
import type { Colecciones } from "@/lib/store";
import type { AtencionEps, DispensacionEps, Evento, Lugar } from "@/lib/types";
import { esLaboratorio, principioActivo, servicioPrincipal } from "@/components/historial/datos";

export type Categoria = Evento["tipo"] | "bitacora";

export const CATEGORIAS: Record<Categoria, { label: string; color: string }> = {
  cita: { label: "Cita", color: "var(--chart-1)" },
  examen: { label: "Examen", color: "var(--chart-2)" },
  medicamento: { label: "Medicamento", color: "var(--chart-3)" },
  recordatorio: { label: "Recordatorio", color: "var(--chart-4)" },
  bitacora: { label: "Bitácora", color: "var(--faint)" },
};

export const TIPOS_EVENTO: Evento["tipo"][] = ["cita", "examen", "medicamento", "recordatorio"];

export interface ItemCal {
  key: string;
  fecha: string;
  hora?: string;
  titulo: string;
  detalle?: string;
  categoria: Categoria;
  /** Evento propio (editable). Si no existe, es derivado y enlaza a `href`. */
  evento?: Evento;
  href?: string;
  origen?: string;
  lugar?: Lugar;
}

type Fuentes = Pick<Colecciones, "eventos" | "consultas" | "laboratorios" | "estudios" | "intervenciones" | "bitacora" | "lugares">
  & Partial<Pick<Colecciones, "atenciones" | "dispensaciones">>;

export function combinarEventos(f: Fuentes): ItemCal[] {
  const lugar = (id?: string) => (id ? f.lugares.find((l) => l.id === id) : undefined);
  const out: ItemCal[] = [];

  for (const e of f.eventos) {
    out.push({ key: `ev-${e.id}`, fecha: e.fecha, hora: e.hora, titulo: e.titulo, detalle: e.notas, categoria: e.tipo, evento: e, lugar: lugar(e.lugarId) });
  }
  for (const c of f.consultas) {
    out.push({
      key: `co-${c.id}`, fecha: c.fecha, titulo: `Consulta · ${c.especialidad}`, detalle: c.profesional,
      categoria: "cita", href: "/expediente", origen: "Expediente", lugar: lugar(c.lugarId),
    });
  }
  for (const l of f.laboratorios) {
    const n = l.resultados.length;
    out.push({
      key: `la-${l.id}`, fecha: l.fecha, titulo: "Laboratorios", detalle: `${n} ${n === 1 ? "resultado" : "resultados"}`,
      categoria: "examen", href: "/examenes", origen: "Exámenes", lugar: lugar(l.lugarId),
    });
  }
  for (const s of f.estudios) {
    out.push({ key: `es-${s.id}`, fecha: s.fecha, titulo: s.tipo, detalle: s.hallazgo, categoria: "examen", href: "/examenes", origen: "Exámenes", lugar: lugar(s.lugarId) });
  }
  for (const i of f.intervenciones) {
    const cat: Categoria = i.tipo === "farmaco" ? "medicamento" : "recordatorio";
    out.push({ key: `in-${i.id}`, fecha: i.inicio, titulo: `Inicio · ${i.nombre}`, categoria: cat, href: "/tratamiento", origen: "Tratamiento", lugar: lugar(i.lugarId) });
    (i.etapas ?? []).forEach((et, k) => {
      if (et.inicio === i.inicio && k === 0) return;
      out.push({ key: `in-${i.id}-${k}`, fecha: et.inicio, titulo: `${i.nombre} · ${et.dosis}`, detalle: "Cambio de dosis", categoria: cat, href: "/tratamiento", origen: "Tratamiento" });
    });
  }
  // Historial EPS: un elemento por día con atenciones y otro por día con entregas de medicamentos
  const atDia = new Map<string, AtencionEps[]>();
  for (const a of f.atenciones ?? []) atDia.set(a.fecha, [...(atDia.get(a.fecha) ?? []), a]);
  for (const [d, lista] of atDia) {
    const soloLab = lista.every(esLaboratorio);
    out.push({
      key: `eps-a-${d}`, fecha: d, titulo: servicioPrincipal(lista),
      detalle: `${lista.length} ${lista.length === 1 ? "atención reportada" : "atenciones reportadas"} por la EPS`,
      categoria: soloLab ? "examen" : "cita", href: "/historial", origen: "Historial EPS",
    });
  }
  const dispDia = new Map<string, DispensacionEps[]>();
  for (const x of f.dispensaciones ?? []) dispDia.set(x.fecha, [...(dispDia.get(x.fecha) ?? []), x]);
  for (const [d, xs] of dispDia) {
    out.push({
      key: `eps-d-${d}`, fecha: d, titulo: xs.length === 1 ? "Entrega de medicamento" : `Entrega de ${xs.length} medicamentos`,
      detalle: [...new Set(xs.map((x) => principioActivo(x.medicamento)))].join(", "),
      categoria: "medicamento", href: "/historial", origen: "Historial EPS",
    });
  }

  // Bitácora: un único elemento por día
  const dias = new Map<string, number>();
  for (const b of f.bitacora) {
    const d = format(parseISO(b.fechaHora), "yyyy-MM-dd");
    dias.set(d, (dias.get(d) ?? 0) + 1);
  }
  for (const [d, n] of dias) {
    out.push({ key: `bi-${d}`, fecha: d, titulo: n === 1 ? "1 registro de bienestar" : `${n} registros de bienestar`, categoria: "bitacora", href: "/bitacora", origen: "Bitácora" });
  }

  return out.sort((a, b) => a.fecha.localeCompare(b.fecha) || (a.hora ?? "99").localeCompare(b.hora ?? "99"));
}

export function porDia(items: ItemCal[]) {
  const m = new Map<string, ItemCal[]>();
  for (const it of items) m.set(it.fecha, [...(m.get(it.fecha) ?? []), it]);
  return m;
}

// ─── Exportación iCalendar (RFC 5545) ──────────────────────────────────────

const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Pliega líneas a 75 octetos. */
function plegar(linea: string) {
  const enc = new TextEncoder();
  if (enc.encode(linea).length <= 75) return linea;
  const partes: string[] = [];
  let actual = "";
  for (const ch of linea) {
    const lim = partes.length ? 74 : 75;
    if (enc.encode(actual + ch).length > lim) {
      partes.push(actual);
      actual = ch;
    } else actual += ch;
  }
  partes.push(actual);
  return partes.join("\r\n ");
}

const utc = (d: Date) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");

/** Colombia: UTC−5 sin horario de verano. */
function aUtcBogota(fecha: string, hora: string) {
  const [y, m, d] = fecha.split("-").map(Number);
  const [hh, mm] = hora.split(":").map(Number);
  return new Date(Date.UTC(y, m - 1, d, hh + 5, mm));
}

export function generarICS(eventos: Evento[], lugares: Lugar[]) {
  const L: string[] = [
    "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//DataSalud//Calendario//ES", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
    "X-WR-CALNAME:DataSalud", "X-WR-TIMEZONE:America/Bogota",
  ];
  const ahora = utc(new Date());
  for (const e of eventos) {
    const l = e.lugarId ? lugares.find((x) => x.id === e.lugarId) : undefined;
    L.push("BEGIN:VEVENT", `UID:${e.id}@datasalud`, `DTSTAMP:${ahora}`);
    if (e.hora) {
      const ini = aUtcBogota(e.fecha, e.hora);
      L.push(`DTSTART:${utc(ini)}`, `DTEND:${utc(new Date(ini.getTime() + 60 * 60000))}`);
    } else {
      const ini = parseISO(e.fecha);
      const fin = new Date(ini.getFullYear(), ini.getMonth(), ini.getDate() + 1);
      L.push(`DTSTART;VALUE=DATE:${e.fecha.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${format(fin, "yyyyMMdd")}`);
    }
    L.push(`SUMMARY:${esc(e.titulo)}`, `CATEGORIES:${esc(CATEGORIAS[e.tipo].label)}`);
    if (l) L.push(`LOCATION:${esc([l.nombre, l.direccion, l.ciudad].filter(Boolean).join(", "))}`);
    if (e.notas) L.push(`DESCRIPTION:${esc(e.notas)}`);
    if (e.hora) L.push("BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${esc(e.titulo)}`, "TRIGGER:-PT1H", "END:VALARM");
    L.push("END:VEVENT");
  }
  L.push("END:VCALENDAR");
  return L.map(plegar).join("\r\n") + "\r\n";
}

export function descargarICS(contenido: string, nombre = "datasalud.ics") {
  const url = URL.createObjectURL(new Blob([contenido], { type: "text/calendar;charset=utf-8" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nombre;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
