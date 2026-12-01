// Lógica pura del Historial EPS (atenciones RIPS y dispensaciones de Mutual SER).
// Se reutiliza en /historial, el calendario, el modo consulta y /examenes.
import type { AtencionEps, Diagnostico, DispensacionEps } from "@/lib/types";

export const FUENTE_EPS = "Mutual SER EPS";

/* ─── Texto ──────────────────────────────────────────────────────────────── */

// Los reportes RIPS llegan sin tildes; se corrigen solo para mostrar.
const TILDES: Record<string, string> = {
  anticoncepcion: "anticoncepción", atencion: "atención", busqueda: "búsqueda", calorias: "calorías",
  canalizacion: "canalización", clinico: "clínico", comun: "común", comunicacion: "comunicación", cronico: "crónico",
  deteccion: "detección", diagnostico: "diagnóstico", dietetica: "dietética", educacion: "educación",
  electronica: "electrónica", endocrinologia: "endocrinología", enfermeria: "enfermería", enzimatico: "enzimático",
  especifica: "específica", farmaceutico: "farmacéutico", hipertension: "hipertensión", identificacion: "identificación",
  indices: "índices", informacion: "información", ionico: "iónico", medico: "médico", metodo: "método",
  morfologia: "morfología", nutricion: "nutrición", observacion: "observación", obstruccion: "obstrucción",
  odontologia: "odontología", odontologico: "odontológico", poblacion: "población", presion: "presión",
  prevencion: "prevención", promocion: "promoción", proteccion: "protección", psicologia: "psicología",
  semiautomatico: "semiautomático", automatico: "automático", sistemica: "sistémica", telemetria: "telemetría",
  trigliceridos: "triglicéridos", uroanalisis: "uroanálisis", champu: "champú", activ: "actividad",
};

export function conTildes(s: string) {
  return s.replace(/[A-Za-zÁÉÍÓÚáéíóúÑñ]+\.?/g, (w) => {
    const punto = w.endsWith(".");
    const base = punto ? w.slice(0, -1) : w;
    const t = TILDES[base.toLowerCase()];
    if (!t) return w;
    const r = base[0] === base[0].toUpperCase() ? t[0].toUpperCase() + t.slice(1) : t;
    return punto && base.toLowerCase() !== "activ" ? r + "." : r;
  });
}

/** "Ce medicina general" → "Medicina general" (Ce = consulta externa). */
export function nombreServicio(s: string) {
  const sin = s.replace(/^ce\s+/i, "");
  const t = conTildes(sin);
  return t.charAt(0).toUpperCase() + t.slice(1);
}

export const sinTildes = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/* ─── Servicios ──────────────────────────────────────────────────────────── */

export const SERVICIOS = [
  { id: "laboratorio", label: "Laboratorio", re: /laborator/i },
  { id: "medicina", label: "Medicina general", re: /medicina general/i },
  { id: "enfermeria", label: "Enfermería", re: /enfermer/i },
  { id: "psicologia", label: "Psicología", re: /psicolog/i },
  { id: "nutricion", label: "Nutrición", re: /nutrici/i },
  { id: "cardiovascular", label: "Cardiovascular", re: /vascular/i },
  { id: "urgencias", label: "Urgencias", re: /urgencia|hospitalari/i },
  { id: "otros", label: "Otros", re: /.*/ },
] as const;
export type ServicioId = (typeof SERVICIOS)[number]["id"];

export const categoriaServicio = (servicio: string): ServicioId =>
  SERVICIOS.find((x) => x.re.test(sinTildes(servicio)))!.id;
export const etiquetaServicio = (id: ServicioId) => SERVICIOS.find((x) => x.id === id)!.label;

export const esLaboratorio = (a: AtencionEps) => categoriaServicio(a.servicio) === "laboratorio";

/* ─── Diagnósticos ───────────────────────────────────────────────────────── */

/** Z00–Z99: motivos administrativos o preventivos. */
export const esCodigoZ = (c?: string | null) => !!c && /^Z\d/i.test(c);

export interface GrupoDx {
  codigo: string;
  nombre: string;
  conteo: number;
  primera: string;
  ultima: string;
}

export function agruparDiagnosticos(atenciones: AtencionEps[]): GrupoDx[] {
  const m = new Map<string, GrupoDx>();
  for (const a of atenciones) {
    if (!a.dxCodigo) continue;
    const g = m.get(a.dxCodigo);
    if (g) {
      g.conteo++;
      if (a.fecha < g.primera) g.primera = a.fecha;
      if (a.fecha > g.ultima) g.ultima = a.fecha;
    } else {
      m.set(a.dxCodigo, { codigo: a.dxCodigo, nombre: conTildes(a.dxNombre ?? a.dxCodigo), conteo: 1, primera: a.fecha, ultima: a.fecha });
    }
  }
  return [...m.values()].sort((a, b) => b.conteo - a.conteo || a.primera.localeCompare(b.primera));
}

const VACIAS = new Set([
  "otros", "otras", "especificada", "especificadas", "especificado", "aguda", "agudo", "cronica", "cronico", "primaria",
  "secundaria", "debida", "exceso", "general", "sospecha", "control", "examen", "grado",
]);
const claves = (s: string) =>
  sinTildes(s).split(/[^a-z0-9]+/).filter((w) => w.length >= 5 && !VACIAS.has(w));

/** Busca el diagnóstico del perfil equivalente: mismo código (o misma categoría de 3 caracteres);
 *  para diagnósticos del perfil sin código, coincidencia aproximada por nombre. */
export function diagnosticoEnPerfil(g: Pick<GrupoDx, "codigo" | "nombre">, perfil: Diagnostico[]): Diagnostico | undefined {
  const cod = g.codigo.toUpperCase();
  const exacto = perfil.find((d) => d.cie10?.toUpperCase() === cod);
  if (exacto) return exacto;
  const cat = perfil.find((d) => d.cie10 && d.cie10.toUpperCase().slice(0, 3) === cod.slice(0, 3));
  if (cat) return cat;
  const k = new Set(claves(g.nombre));
  return perfil.find((d) => !d.cie10 && claves(d.nombre).some((w) => k.has(w)));
}

export function diagnosticoDesdeEps(g: GrupoDx): Omit<Diagnostico, "id"> {
  return {
    cie10: g.codigo, nombre: g.nombre, desde: g.primera, estado: "Registrado por la EPS",
    notas: `Fuente: RIPS ${FUENTE_EPS.replace(" EPS", "")}`, verificado: true,
  };
}

/* ─── Agregados ──────────────────────────────────────────────────────────── */

export function resumen(atenciones: AtencionEps[], dispensaciones: DispensacionEps[]) {
  const fechas = atenciones.map((a) => a.fecha).sort();
  return {
    atenciones: atenciones.length,
    dias: new Set(fechas).size,
    servicios: new Set(atenciones.map((a) => a.servicio)).size,
    entregas: dispensaciones.length,
    valor: atenciones.reduce((s, a) => s + (a.valorCop || 0), 0),
    desde: fechas[0],
    hasta: fechas.at(-1),
  };
}

export type TipoBarra = "consulta" | "procedimiento" | "otros";
export const tipoBarra = (t: string): TipoBarra => (/consulta/i.test(t) ? "consulta" : /procedim/i.test(t) ? "procedimiento" : "otros");

/** Conteo mensual apilado por tipo, para todos los meses de los años presentes. */
export function porMes(atenciones: AtencionEps[]) {
  const annos = [...new Set(atenciones.map((a) => Number(a.fecha.slice(0, 4))))].sort();
  if (!annos.length) return [];
  const filas: { mes: string; consulta: number; procedimiento: number; otros: number }[] = [];
  for (let y = annos[0]; y <= annos.at(-1)!; y++)
    for (let m = 1; m <= 12; m++) filas.push({ mes: `${y}-${String(m).padStart(2, "0")}`, consulta: 0, procedimiento: 0, otros: 0 });
  const idx = new Map(filas.map((f, i) => [f.mes, i]));
  for (const a of atenciones) {
    const i = idx.get(a.fecha.slice(0, 7));
    if (i != null) filas[i][tipoBarra(a.tipo)]++;
  }
  return filas;
}

/** Servicio principal de un día: el más frecuente (prioriza consultas sobre laboratorio en empate). */
export function servicioPrincipal(atenciones: AtencionEps[]) {
  const c = new Map<string, number>();
  for (const a of atenciones) c.set(a.servicio, (c.get(a.servicio) ?? 0) + (tipoBarra(a.tipo) === "consulta" ? 1.1 : 1));
  const top = [...c.entries()].sort((a, b) => b[1] - a[1])[0]?.[0];
  return top ? nombreServicio(top) : "Atención EPS";
}

/* ─── Medicamentos entregados ────────────────────────────────────────────── */

const PRINCIPIOS = [
  { id: "losartan", nombre: "Losartán", re: /losart/i },
  { id: "amlodipino", nombre: "Amlodipino", re: /amlodip/i },
  { id: "rosuvastatina", nombre: "Rosuvastatina", re: /rosuvast/i },
  { id: "hidrocortisona", nombre: "Hidrocortisona", re: /hidrocort/i },
  { id: "ketoconazol", nombre: "Ketoconazol", re: /ketocon/i },
  { id: "clotrimazol", nombre: "Clotrimazol / neomicina / betametasona", re: /clotrim/i },
];

/** Nombre normalizado del principio activo ("Losartan Potasico Tab…" → "Losartán"). */
export const principioActivo = (med: string) =>
  PRINCIPIOS.find((x) => x.re.test(med))?.nombre ?? med.split(/\s+/)[0];

export function concentracion(med: string) {
  const mg = med.match(/(\d+(?:[.,]\d+)?)\s*mg\b/i);
  if (mg) return `${mg[1].replace(".", ",")} mg`;
  const pct = med.match(/(\d+(?:[.,]\d+)?(?:\s*\+\s*\d+(?:[.,]\d+)?)*)\s*%/);
  if (pct) return `${pct[1].replace(/\s+/g, "").replace(/\./g, ",").replace(/\+/g, " + ")} %`;
  return "—";
}

function forma(med: string) {
  if (/crema/i.test(med)) return "Crema";
  if (/champ/i.test(med)) return "Champú";
  if (/c[aá]psula|tab/i.test(med)) return "Tableta";
  return undefined;
}

export interface GrupoMed {
  id: string;
  nombre: string;
  forma?: string;
  tipo: string; // Crónico / Agudo
  entregas: (DispensacionEps & { conc: string })[];
  concentraciones: { conc: string; primera: string; ultima: string; n: number }[];
}

export function agruparDispensaciones(ds: DispensacionEps[]): GrupoMed[] {
  const m = new Map<string, GrupoMed>();
  for (const d of [...ds].sort((a, b) => a.fecha.localeCompare(b.fecha))) {
    const p = PRINCIPIOS.find((x) => x.re.test(d.medicamento));
    const id = p?.id ?? sinTildes(d.medicamento.split(/\s+/)[0]);
    const nombre = p?.nombre ?? d.medicamento.split(/\s+/)[0];
    const g = m.get(id) ?? { id, nombre, forma: forma(d.medicamento), tipo: d.tipo, entregas: [], concentraciones: [] };
    const conc = concentracion(d.medicamento);
    g.entregas.push({ ...d, conc });
    const c = g.concentraciones.find((x) => x.conc === conc);
    if (c) { c.ultima = d.fecha; c.n++; } else g.concentraciones.push({ conc, primera: d.fecha, ultima: d.fecha, n: 1 });
    m.set(id, g);
  }
  return [...m.values()].sort((a, b) =>
    (a.tipo === b.tipo ? 0 : /cr[oó]nico/i.test(a.tipo) ? -1 : 1) || a.entregas[0].fecha.localeCompare(b.entregas[0].fecha));
}

export const tipoMed = (t: string) => (/cr[oó]nico/i.test(t) ? "Crónico" : /agudo/i.test(t) ? "Agudo" : t);
