// Ruta de Promoción y Mantenimiento de la Salud (RPMS, Res. 3280 de 2018 mod. Res. 276 de 2019)
// y controles del programa crónico. Lógica pura (sin React): qué aplica según edad, sexo y
// diagnósticos, y en qué estado está cada intervención según el historial guardado.
//
// Principio: solo se marca "vencido" cuando hay un registro previo y ya pasó el intervalo.
// Si no hay ningún registro que lo pruebe, el estado es "sin_datos" (pregunta en tu EPS),
// porque los datos de la app son parciales (el extracto de la EPS cubre 2020-06 → 2023-07).
import { addDays, addMonths, addYears, differenceInCalendarDays, format, parseISO } from "date-fns";
import { es } from "date-fns/locale";
import rpms from "@/data/rpms.json";
import { edad as edadDe, imc } from "./health";
import type { AnalitoKey, AtencionEps, Consulta, Diagnostico, Estudio, Evento, Laboratorio, Medicion, Perfil } from "./types";

/* ─── Datos de la matriz ─────────────────────────────────────────────────── */

export type TipoFrecuencia = "unica" | "anual" | "cada_n_anios" | "cada_n_meses" | "segun_riesgo";
export type Condicion = "hta" | "obesidad" | "prediabetes" | "pa_elevada" | "riesgo_dm";
export type MomentoId = "primera_infancia" | "infancia" | "adolescencia" | "juventud" | "adultez" | "vejez";

export interface ItemRuta {
  id: string;
  momento: "juventud" | "adultez" | "juventud_adultez";
  nombre: string;
  categoria: string;
  sexo: "ambos" | "M" | "F";
  edadMin: number;
  edadMax: number;
  frecuencia: { tipo: TipoFrecuencia; n?: number };
  criterio?: string;
  responsable: string;
  cups?: string[];
  fuente: string;
  cita: string;
  enConsulta?: boolean;
  estatusFuente?: "proyecto" | "GPC" | "proyecto+GPC" | "lineamiento";
  confianza?: "alta" | "media" | "baja";
  condicion?: Condicion;
  aplicaEn18a59?: boolean;
}

export const RPMS = rpms as unknown as { meta: { fechaCorte: string; fuentes: Record<string, string>; notas: string[] }; intervenciones: ItemRuta[]; controlesCronicos: ItemRuta[] };
export const FECHA_CORTE = RPMS.meta.fechaCorte;

/* ─── Momentos de curso de vida (Res. 3280/2018) ─────────────────────────── */

export const MOMENTOS: { id: MomentoId; nombre: string; desde: number; hasta: number | null }[] = [
  { id: "primera_infancia", nombre: "Primera infancia", desde: 0, hasta: 5 },
  { id: "infancia", nombre: "Infancia", desde: 6, hasta: 11 },
  { id: "adolescencia", nombre: "Adolescencia", desde: 12, hasta: 17 },
  { id: "juventud", nombre: "Juventud", desde: 18, hasta: 28 },
  { id: "adultez", nombre: "Adultez", desde: 29, hasta: 59 },
  { id: "vejez", nombre: "Vejez", desde: 60, hasta: null },
];

export interface MomentoVida {
  id: MomentoId;
  nombre: string;
  desde: number;
  hasta: number | null;
  indice: number;
  /** Siguiente momento y la fecha en que empieza (si se conoce la fecha de nacimiento). */
  siguiente?: { id: MomentoId; nombre: string; edad: number; fecha?: string };
}

/** Momento de curso de vida para una edad en años cumplidos. Con `nacimiento` calcula la fecha de transición. */
export function momentoDeVida(edad: number, nacimiento?: string): MomentoVida {
  const i = Math.max(0, MOMENTOS.findIndex((m) => edad >= m.desde && (m.hasta == null || edad <= m.hasta)));
  const m = MOMENTOS[i];
  const sig = MOMENTOS[i + 1];
  return {
    ...m,
    indice: i,
    siguiente: sig && { id: sig.id, nombre: sig.nombre, edad: sig.desde, fecha: nacimiento ? cumple(nacimiento, sig.desde) : undefined },
  };
}

/* ─── Fechas ─────────────────────────────────────────────────────────────── */

const iso = (d: Date) => format(d, "yyyy-MM-dd");
/** Fecha en que se cumplen `anios` años. */
export const cumple = (nacimiento: string, anios: number) => iso(addYears(parseISO(nacimiento), anios));
const fCorta = (f: string) => format(parseISO(f), "d MMM yyyy", { locale: es });

/** Intervalo en meses de una frecuencia periódica (null si no es periódica). */
export function mesesDe(f: ItemRuta["frecuencia"]): number | null {
  if (f.tipo === "anual") return 12;
  if (f.tipo === "cada_n_anios") return 12 * (f.n ?? 1);
  if (f.tipo === "cada_n_meses") return f.n ?? 12;
  return null;
}

/** Frecuencia en palabras. */
export function textoFrecuencia(it: ItemRuta): string {
  const f = it.frecuencia;
  if (f.tipo === "anual") return "Una vez al año";
  if (f.tipo === "cada_n_anios") return f.n === 1 ? "Una vez al año" : `Una vez cada ${f.n} años`;
  if (f.tipo === "cada_n_meses") return f.n === 12 ? "Una vez al año" : `Cada ${f.n} meses (${Math.round(12 / (f.n ?? 12))} al año)`;
  if (f.tipo === "unica") {
    if (it.categoria === "valoracion_integral") return `Una vez entre los ${it.edadMin} y los ${it.edadMax} años`;
    if (it.id.endsWith("edu-grupal")) return "Al menos 2 ciclos en el momento de vida";
    return "Una vez";
  }
  return it.enConsulta ? "Dentro de la consulta de valoración" : "Según criterio médico";
}

/* ─── Condiciones del usuario ────────────────────────────────────────────── */

/**
 * Condiciones crónicas a partir de los diagnósticos (CIE-10 o nombre). Ignora los descartados o resueltos.
 * - hta: I10–I15 o "hipertensión"
 * - obesidad: E66 o "obesidad"
 * - prediabetes: R73 o "prediabetes" / "glucosa alterada"
 */
export function condicionesDe(diagnosticos: Diagnostico[]): Condicion[] {
  const activos = diagnosticos.filter((d) => !/descart|resuelt|inactiv/i.test(d.estado));
  const hay = (cie: RegExp, nombre: RegExp) =>
    activos.some((d) => (d.cie10 && cie.test(d.cie10.toUpperCase())) || nombre.test(d.nombre));
  const out: Condicion[] = [];
  if (hay(/^I1[0-5]/, /hipertensi[oó]n/i)) out.push("hta");
  if (hay(/^E66/, /obesidad/i)) out.push("obesidad");
  if (hay(/^R73/, /prediabetes|glucosa alterada|intolerancia a la glucosa/i)) out.push("prediabetes");
  return out;
}

export const NOMBRE_CONDICION: Record<Condicion, string> = {
  hta: "Hipertensión arterial",
  obesidad: "Obesidad",
  prediabetes: "Prediabetes",
  pa_elevada: "Presión arterial elevada",
  riesgo_dm: "Riesgo de diabetes",
};

/* ─── Qué aplica ─────────────────────────────────────────────────────────── */

export interface Aplicables {
  momento: MomentoVida;
  edad: number;
  /** Controles del programa crónico según sus condiciones. */
  cronicos: ItemRuta[];
  /** RPMS del momento actual (incluye rangos ya cerrados del mismo momento, p. ej. la consulta 18–23). */
  porEdad: ItemRuta[];
  /** RPMS del siguiente momento (vista previa). */
  siguiente: ItemRuta[];
}

const deSexo = (it: ItemRuta, sexo: Perfil["sexo"]) => it.sexo === "ambos" || it.sexo === sexo;
const enMomento = (it: ItemRuta, m: MomentoId) => it.momento === m || (it.momento === "juventud_adultez" && (m === "juventud" || m === "adultez"));

export function intervencionesAplicables(perfil: Pick<Perfil, "nacimiento" | "sexo">, condiciones: Condicion[], hoy: string): Aplicables {
  const e = edadDe(perfil.nacimiento, parseISO(hoy));
  const momento = momentoDeVida(e, perfil.nacimiento);
  const valida = (it: ItemRuta) => deSexo(it, perfil.sexo) && it.aplicaEn18a59 !== false;

  const cronicos = RPMS.controlesCronicos.filter((it) =>
    valida(it) && it.condicion && condiciones.includes(it.condicion) && e >= it.edadMin && e <= it.edadMax);

  const porEdad = RPMS.intervenciones.filter((it) =>
    valida(it) && enMomento(it, momento.id) && e >= it.edadMin
    // Lo que ya cerró solo se muestra si era de una sola vez en rango (queda como historial del momento).
    && (e <= it.edadMax || (it.frecuencia.tipo === "unica" && it.momento === momento.id)));

  const sig = momento.siguiente?.id;
  const siguiente = sig
    ? RPMS.intervenciones.filter((it) => valida(it) && it.momento === sig)
    : [];

  return { momento, edad: e, cronicos, porEdad, siguiente };
}

/* ─── Historial y evidencia ──────────────────────────────────────────────── */

export interface Historial {
  nacimiento: string;
  estaturaM?: number;
  atenciones: AtencionEps[];
  laboratorios: Laboratorio[];
  estudios: Estudio[];
  consultas: Consulta[];
  mediciones?: Medicion[];
  eventos?: Evento[];
}

export type FuenteEvidencia = "eps" | "laboratorio" | "estudio" | "consulta" | "medicion";

export interface Evidencia {
  fecha: string;
  fuente: FuenteEvidencia;
  /** Descripción sin la fecha, p. ej. "Laboratorio con creatinina". */
  texto: string;
  porVerificar?: boolean;
}

export type Estado = "al_dia" | "pendiente" | "vencido" | "segun_riesgo" | "no_aplica_aun" | "sin_datos";

export interface EstadoRuta {
  estado: Estado;
  ultimaVez?: { fecha: string; fuente: FuenteEvidencia };
  /** Fecha sugerida para la próxima vez (hoy si está vencido o falta). */
  proximaFecha?: string;
  /** Fecha en que se venció (solo "vencido"). */
  vencioEl?: string;
  /** Fin de la ventana de edad (consultas de una vez en un rango). */
  limite?: string;
  evidencia: Evidencia[];
  /** Aclaración en lenguaje simple (cobertura de datos, criterio, dudas). */
  nota?: string;
  /** Evento futuro ya agendado para esta intervención. */
  agendado?: Evento;
}

/**
 * Cómo se verifica cada intervención con los datos de la app. Reglas explícitas:
 * - `cups`: códigos a buscar en `atenciones[].cups` (si se omite se usan los `cups` de la matriz).
 *   Un código de menos de 6 dígitos (p. ej. "9901", "993") se compara como prefijo.
 * - `analitos`: conjuntos de analitos; el laboratorio cuenta si contiene TODOS los de alguno de los conjuntos.
 * - `estudio`: expresión sobre `estudios[].tipo`.
 * - `especialidad`: expresión sobre `consultas[].especialidad` (consultas registradas a mano o por documentos).
 * - `mediciones`: campos de `mediciones` que deben estar presentes.
 * - `minRegistros`: cuántos registros hacen falta (educación grupal: 2 ciclos).
 * - `condicional`: aunque tenga frecuencia, solo aplica si se cumple el criterio (se muestra "según riesgo").
 */
interface Regla {
  cups?: string[];
  analitos?: AnalitoKey[][];
  estudio?: RegExp;
  especialidad?: RegExp;
  mediciones?: (keyof Medicion)[];
  minRegistros?: number;
  condicional?: boolean;
  nota?: string;
}

const LIPIDOS: AnalitoKey[] = ["colesterol_total", "hdl", "ldl", "trigliceridos"];
const MED_GENERAL = /medicina general|medicina familiar/i;
const MED_CONTROL = /medicina general|medicina familiar|medicina interna/i;
const ODONTO = /odontolog/i;
const NUTRICION = /nutrici/i;

const REGLAS: Record<string, Regla> = {
  // Valoración integral: CUPS 890201 o consulta de medicina general registrada (regla acordada).
  "juv-med-18-23": { especialidad: MED_GENERAL },
  "juv-med-24-28": { especialidad: MED_GENERAL },
  "juv-odonto": { especialidad: ODONTO },
  "juv-profilaxis": {},
  "juv-rcv-lab": { analitos: [["glucosa", "creatinina", ...LIPIDOS]],
    nota: "Por tu hipertensión, estos exámenes ya se piden en los controles del programa crónico." },
  // La asesoría en anticoncepción comparte CUPS con cualquier consulta de medicina: no sirve como evidencia.
  "juv-anticoncepcion": { cups: [] },
  "juv-hepb": { nota: "El texto de la norma la indica para nacidos antes de 1996. Tú naciste después; consulta la lista de dudas." },
  "juv-hepc": { condicional: true },
  "juv-edu-grupal": { minRegistros: 2, cups: ["990101", "990102", "990103", "990104", "990105", "990106"] },
  "juv-edu-individual": { cups: ["9902"] },
  "juv-edu-familia": { cups: [] },
  "vac-fiebre-amarilla": { condicional: true },
  "vac-influenza-riesgo": { condicional: true },

  // Programa crónico
  "hta-control-medico": { especialidad: MED_CONTROL, cups: ["890301", "890101", "890363", "890366", "890266"] },
  "hta-control-enfermeria": { especialidad: /enfermer/i },
  "hta-nutricion": { especialidad: NUTRICION, cups: ["890206", "890306"] },
  "hta-creatinina-tfge": { analitos: [["creatinina"]], cups: ["903825", "903895"] },
  "hta-potasio-sodio": { cups: ["903859", "903864"] },
  "hta-glucemia": { analitos: [["glucosa"]] },
  "hta-acido-urico": {},
  "hta-perfil-lipidico": { analitos: [LIPIDOS], cups: ["903818"],
    nota: "Con dislipidemia, la guía pide repetirlo cada 3 meses hasta llegar a la meta; tu LDL más reciente estaba en meta." },
  "hta-uroanalisis": {},
  "hta-rac": { analitos: [["rac"], ["microalbuminuria", "creatinuria"]] },
  "hta-ecg": { estudio: /electrocardiograma|\bECG\b/i },
  "hta-ecocardiograma": { estudio: /ecocardiograma/i },
  "hta-oftalmologia": { especialidad: /oftalmolog/i },
  "hta-riesgo-cv": {},
  "hta-medicina-interna": { especialidad: /medicina interna/i, cups: ["890266", "890366"] },
  "hta-paraclinicos-iniciales": { analitos: [["glucosa", "creatinina", ...LIPIDOS]], cups: ["903895"] },
  "hta-mapa": { estudio: /MAPA|presi[oó]n ambulatoria/i, cups: ["896101"] },
  "hta-odontologia": { especialidad: ODONTO },
  "obe-antropometria": { mediciones: ["pesoKg", "cinturaCm"] },
  "obe-lab-inicial": { analitos: [["glucosa", "creatinina", "hemoglobina", ...LIPIDOS]],
    nota: "Tus laboratorios registrados no incluyen transaminasas (pruebas del hígado)." },
  "obe-nutricion": { especialidad: NUTRICION },
  "obe-influenza": { condicional: true },
  "pre-control-glucemico": { analitos: [["hba1c"], ["glucosa"]] },
  "pre-educacion": { cups: ["9901", "9902"] },
};

/** Busca la regla del id; las de adultez reutilizan la de juventud con el mismo concepto. */
function reglaDe(id: string): Regla {
  if (REGLAS[id]) return REGLAS[id];
  if (id.startsWith("adu-med-")) return REGLAS["juv-med-24-28"];
  const par = id.replace(/^adu-/, "juv-");
  return REGLAS[par] ?? {};
}

const coincideCups = (codigo: string | null, lista: string[]) =>
  !!codigo && lista.some((c) => (c.length < 6 ? codigo.startsWith(c) : codigo === c));

const NOMBRE_ANALITO: Partial<Record<AnalitoKey, string>> = {
  glucosa: "glucosa", hba1c: "HbA1c", colesterol_total: "colesterol total", hdl: "HDL", ldl: "LDL", trigliceridos: "triglicéridos",
  creatinina: "creatinina", microalbuminuria: "microalbuminuria", creatinuria: "creatinina en orina", rac: "RAC", hemoglobina: "hemoglobina",
};
const lista = (xs: string[]) => (xs.length <= 1 ? xs.join("") : `${xs.slice(0, -1).join(", ")} y ${xs[xs.length - 1]}`);
const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

/** Toda la evidencia del historial para una intervención, de la más reciente a la más antigua. */
export function evidenciaDe(it: ItemRuta, h: Historial): Evidencia[] {
  const r = reglaDe(it.id);
  const out: Evidencia[] = [];
  const cups = r.cups ?? it.cups ?? [];

  if (cups.length) {
    for (const a of h.atenciones) {
      if (!coincideCups(a.cups, cups)) continue;
      out.push({ fecha: a.fecha, fuente: "eps", texto: `${capital(a.procedimiento ?? a.servicio)} (CUPS ${a.cups})` });
    }
  }
  if (r.analitos) {
    for (const l of h.laboratorios) {
      const presentes = new Set(l.resultados.map((x) => x.analito));
      const conjunto = r.analitos.find((c) => c.every((a) => presentes.has(a)));
      if (!conjunto) continue;
      const dudoso = l.resultados.some((x) => conjunto.includes(x.analito as AnalitoKey) && x.porVerificar);
      const nombres = conjunto.length >= 6 ? ["perfil completo (glucosa, lípidos y creatinina)"] : conjunto.map((a) => NOMBRE_ANALITO[a] ?? a);
      out.push({ fecha: l.fecha, fuente: "laboratorio", texto: `Laboratorio que incluye ${lista(nombres)}`, porVerificar: dudoso || undefined });
    }
  }
  if (r.estudio) {
    for (const e of h.estudios) if (r.estudio.test(e.tipo)) out.push({ fecha: e.fecha, fuente: "estudio", texto: e.tipo });
  }
  if (r.especialidad) {
    for (const c of h.consultas) if (r.especialidad.test(c.especialidad)) out.push({ fecha: c.fecha, fuente: "consulta", texto: `Consulta de ${c.especialidad}` });
  }
  if (r.mediciones && h.mediciones) {
    const campos = r.mediciones;
    for (const m of h.mediciones) {
      if (campos.every((k) => m[k] != null)) out.push({ fecha: m.fecha, fuente: "medicion", texto: "Peso y cintura registrados", porVerificar: m.porVerificar || undefined });
    }
  }
  // Una sola entrada por fecha y texto (la EPS repite la misma atención con varios diagnósticos).
  const vistos = new Set<string>();
  return out
    .filter((e) => { const k = e.fecha + e.texto; if (vistos.has(k)) return false; vistos.add(k); return true; })
    .sort((a, b) => b.fecha.localeCompare(a.fecha));
}

/** Cobertura del extracto de la EPS (para explicar por qué algo antiguo puede no estar al día). */
function finEps(h: Historial) {
  return h.atenciones.reduce((f, a) => (a.fecha > f ? a.fecha : f), "");
}

/** Días antes del vencimiento en que algo pasa a "pendiente" (toca pronto). */
export const VENTANA_PENDIENTE = 60;

export function estadoDe(it: ItemRuta, h: Historial, hoy: string): EstadoRuta {
  const r = reglaDe(it.id);
  const e = edadDe(h.nacimiento, parseISO(hoy));
  const agendado = (h.eventos ?? [])
    .filter((ev) => ev.fecha >= hoy && ev.notas?.includes(`ruta:${it.id}`))
    .sort((a, b) => a.fecha.localeCompare(b.fecha))[0];
  const base = { agendado };

  if (e < it.edadMin) {
    return { ...base, estado: "no_aplica_aun", proximaFecha: cumple(h.nacimiento, it.edadMin), evidencia: [], nota: r.nota };
  }

  let evidencia = evidenciaDe(it, h);
  const f = it.frecuencia;

  // Una vez dentro de un rango de edad: cuenta solo lo hecho dentro del rango.
  if (f.tipo === "unica" && it.categoria === "valoracion_integral") {
    const ini = cumple(h.nacimiento, it.edadMin);
    const fin = cumple(h.nacimiento, it.edadMax + 1);
    evidencia = evidencia.filter((x) => x.fecha >= ini && x.fecha < fin);
    const limite = iso(addDays(parseISO(fin), -1));
    const ultima = evidencia[0];
    const soloControles = evidencia.length > 0 && evidencia.every((x) => x.fuente === "consulta");
    const nota = soloControles
      ? "Cuenta como hecha porque tuviste consulta de medicina general en este rango de edad. La valoración integral es una consulta aparte con tamizajes (visión, audición, salud mental, riesgo cardiovascular): confirma en tu IPS que quedó registrada."
      : r.nota;
    if (ultima) return { ...base, estado: "al_dia", ultimaVez: { fecha: ultima.fecha, fuente: ultima.fuente }, limite, evidencia, nota };
    if (hoy >= fin) return { ...base, estado: "sin_datos", limite, evidencia, nota: "No hay registro de esta consulta en el rango de edad. Ya pasó; se hace la del siguiente rango." };
    return { ...base, estado: differenceInCalendarDays(parseISO(limite), parseISO(hoy)) <= 180 ? "pendiente" : "sin_datos", proximaFecha: hoy, limite, evidencia, nota: r.nota };
  }

  const ultima = evidencia[0];
  const ultimaVez = ultima && { fecha: ultima.fecha, fuente: ultima.fuente };

  if (f.tipo === "segun_riesgo" || r.condicional) {
    return { ...base, estado: "segun_riesgo", ultimaVez, evidencia, nota: r.nota };
  }

  if (f.tipo === "unica") {
    const n = r.minRegistros ?? 1;
    if (evidencia.length >= n) return { ...base, estado: "al_dia", ultimaVez, evidencia, nota: r.nota };
    return { ...base, estado: "sin_datos", ultimaVez, evidencia,
      nota: evidencia.length ? `Hay ${evidencia.length} de ${n} registros. ${r.nota ?? ""}`.trim() : r.nota };
  }

  // Periódicas: anual, cada n años, cada n meses.
  const meses = mesesDe(f)!;
  if (!ultima) return { ...base, estado: "sin_datos", evidencia, nota: r.nota };
  const vence = iso(addMonths(parseISO(ultima.fecha), meses));
  if (vence <= hoy) {
    const eps = finEps(h);
    const cobertura = ultima.fuente === "eps" && eps
      ? `El último registro es del extracto de la EPS, que llega hasta ${fCorta(eps)}. Si te lo hicieron después, agrégalo en Exámenes o Expediente.`
      : undefined;
    return { ...base, estado: "vencido", ultimaVez, vencioEl: vence, proximaFecha: hoy, evidencia, nota: [cobertura, r.nota].filter(Boolean).join(" ") || undefined };
  }
  const dias = differenceInCalendarDays(parseISO(vence), parseISO(hoy));
  return { ...base, estado: dias <= VENTANA_PENDIENTE ? "pendiente" : "al_dia", ultimaVez, proximaFecha: vence, evidencia, nota: r.nota };
}

/* ─── Ajustes por datos del usuario ──────────────────────────────────────── */

/** IMC más reciente (para el criterio de influenza con IMC ≥ 40). */
export function imcReciente(h: Historial): number | null {
  if (!h.estaturaM || !h.mediciones) return null;
  const ult = [...h.mediciones].filter((m) => m.pesoKg != null).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
  return ult ? imc(ult.pesoKg!, h.estaturaM) : null;
}

/* ─── Resultado completo y resumen ───────────────────────────────────────── */

export interface Evaluada {
  item: ItemRuta;
  estado: EstadoRuta;
  grupo: "cronico" | "edad" | "siguiente";
}

export function evaluarRuta(perfil: Pick<Perfil, "nacimiento" | "sexo" | "estaturaM">, diagnosticos: Diagnostico[], h: Omit<Historial, "nacimiento" | "estaturaM">, hoy: string) {
  const hist: Historial = { ...h, nacimiento: perfil.nacimiento, estaturaM: perfil.estaturaM };
  const condiciones = condicionesDe(diagnosticos);
  const ap = intervencionesAplicables(perfil, condiciones, hoy);
  const ev = (item: ItemRuta, grupo: Evaluada["grupo"]): Evaluada => {
    const estado = estadoDe(item, hist, hoy);
    if (item.id === "obe-influenza") {
      const v = imcReciente(hist);
      if (v != null) estado.nota = v >= 40
        ? `Tu IMC más reciente es ${v.toFixed(1).replace(".", ",")}: te corresponde la vacuna cada año.`
        : `Aplica solo con IMC de 40 o más. Tu IMC más reciente es ${v.toFixed(1).replace(".", ",")}: por ahora no te corresponde.`;
    }
    return { item, estado, grupo };
  };
  return {
    ...ap,
    condiciones,
    cronicos: ap.cronicos.map((i) => ev(i, "cronico")),
    porEdad: ap.porEdad.map((i) => ev(i, "edad")),
    siguiente: ap.siguiente.map((i) => ev(i, "siguiente")),
  };
}

export type RutaEvaluada = ReturnType<typeof evaluarRuta>;

const PRIORIDAD: Record<Estado, number> = { vencido: 0, pendiente: 1, sin_datos: 2, al_dia: 3, segun_riesgo: 4, no_aplica_aun: 5 };
export const ordenarPorEstado = (xs: Evaluada[]) =>
  [...xs].sort((a, b) => PRIORIDAD[a.estado.estado] - PRIORIDAD[b.estado.estado]
    || (a.estado.vencioEl ?? a.estado.proximaFecha ?? "9").localeCompare(b.estado.vencioEl ?? b.estado.proximaFecha ?? "9"));

/** Una acción sugerida: una o varias intervenciones que se piden juntas (p. ej. una sola orden de laboratorio). */
export interface Accion {
  clave: string;
  items: Evaluada[];
  estado: "vencido" | "pendiente";
  grupo: Evaluada["grupo"];
}

/** Agrupa lo que se resuelve con una misma solicitud: laboratorios en una orden; odontología en una consulta. */
const claveAccion = (x: Evaluada) =>
  x.item.categoria === "laboratorio" ? "laboratorio" : /odonto/.test(x.item.id) ? "odontologia" : x.item.id;
/** Peso clínico dentro del mismo rango: consultas de control, luego exámenes, luego lo demás. */
const PESO: Record<string, number> = { control: 0, valoracion_integral: 0, laboratorio: 1, cardiologico: 1, organo_blanco: 2, riesgo_cardiometabolico: 2, salud_bucal: 3 };

/**
 * Conteos por estado (crónicos + momento actual) y las acciones más importantes (3 por defecto):
 * 1) vencido del programa crónico, 2) vencido de la RPMS, 3) pendiente de la RPMS,
 * 4) pendiente del programa crónico. Dentro de cada rango: consultas de control, exámenes y luego lo demás;
 * a igual peso, lo que lleva más tiempo vencido. Lo que se pide junto (laboratorios, odontología) es una sola acción.
 */
export function resumenRuta(r: Pick<RutaEvaluada, "cronicos" | "porEdad">, n = 3) {
  const todas = [...r.cronicos, ...r.porEdad];
  const conteos: Record<Estado, number> = { al_dia: 0, pendiente: 0, vencido: 0, sin_datos: 0, segun_riesgo: 0, no_aplica_aun: 0 };
  for (const x of todas) conteos[x.estado.estado]++;
  const rango = (x: Evaluada) => {
    const s = x.estado.estado;
    if (s === "vencido") return x.grupo === "cronico" ? 0 : 1;
    if (s === "pendiente") return x.grupo === "edad" ? 2 : 3;
    return 9;
  };
  const fecha = (x: Evaluada) => x.estado.vencioEl ?? x.estado.proximaFecha ?? "";
  const ordenadas = todas
    .filter((x) => rango(x) < 9)
    .sort((a, b) => rango(a) - rango(b) || (PESO[a.item.categoria] ?? 4) - (PESO[b.item.categoria] ?? 4) || fecha(a).localeCompare(fecha(b)));
  const porClave = new Map<string, Accion>();
  for (const x of ordenadas) {
    const k = claveAccion(x);
    const a = porClave.get(k);
    if (a) a.items.push(x);
    else porClave.set(k, { clave: k, items: [x], estado: x.estado.estado as Accion["estado"], grupo: x.grupo });
  }
  const acciones = [...porClave.values()].slice(0, n);
  return { conteos, acciones, total: todas.length };
}

/* ─── Recordatorio ───────────────────────────────────────────────────────── */

/** Evento para agregar a `eventos`: tipo examen para laboratorios y estudios, recordatorio para lo demás. */
export function eventoRecordatorio(it: ItemRuta, est: EstadoRuta, titulo: string, hoy: string, lugarId?: string): Omit<Evento, "id"> {
  // Si ya toca (vencido, sin datos o pendiente hoy), una semana para pedir la cita.
  const sugerida = est.proximaFecha && est.proximaFecha > hoy ? est.proximaFecha : iso(addDays(parseISO(hoy), 7));
  const examen = ["laboratorio", "cardiologico"].includes(it.categoria) || it.id === "juv-rcv-lab" || it.id === "adu-rcv-lab";
  return {
    fecha: sugerida,
    tipo: examen ? "examen" : "recordatorio",
    titulo: `Solicitar: ${titulo}`,
    lugarId,
    notas: [
      it.cups?.length ? `CUPS ${it.cups.join(", ")}.` : null,
      `Respaldo: ${it.fuente}.`,
      `Ruta de salud (ruta:${it.id}).`,
    ].filter(Boolean).join(" "),
  };
}
