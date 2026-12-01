// Lógica pura del informe de consulta: periodo, secciones y cálculo de datos a partir del store.
import { addMonths, differenceInCalendarDays, parseISO } from "date-fns";
import { ANALITOS, clasificarImc, clasificarPA, fueraDeRango, imc } from "@/lib/health";
import type { Colecciones } from "@/lib/store";
import type { AnalitoKey, DimensionBienestar, Perfil } from "@/lib/types";
import {
  alertas as alertasFamiliares, completitud as completitudFamiliar, etiquetaFamiliar, familiaresVisibles, nombreCondicion,
} from "@/components/antecedentes/catalogo";
import {
  agruparDiagnosticos, categoriaServicio, esCodigoZ, etiquetaServicio, FUENTE_EPS, SERVICIOS,
} from "@/components/historial/datos";

export const SECCIONES = [
  { id: "resumen", label: "Resumen", hint: "Peso, IMC, PA y medicamentos activos" },
  { id: "graficas", label: "Gráficas", hint: "Peso con intervenciones y presión arterial" },
  { id: "diagnosticos", label: "Diagnósticos activos", hint: "Con código CIE-10" },
  { id: "antecedentes", label: "Antecedentes familiares", hint: "Por parentesco, con alertas de riesgo" },
  { id: "laboratorios", label: "Laboratorios", hint: "Último frente al anterior" },
  { id: "bienestar", label: "Bienestar y novedades", hint: "Promedio del periodo y notas para el médico" },
  { id: "adherencia", label: "Adherencia", hint: "Tomas registradas del periodo" },
  { id: "consultas", label: "Consultas y procedimientos", hint: "Del periodo, con lugar" },
  { id: "preguntas", label: "Preguntas pendientes", hint: "Las que aún no se han resuelto" },
  { id: "documentos", label: "Documentos anexos", hint: "Cargados en el periodo" },
  { id: "eps", label: "Historial EPS", hint: "Atenciones y diagnósticos reportados por la EPS" },
] as const;
export type SeccionId = (typeof SECCIONES)[number]["id"];
export const TODAS: SeccionId[] = SECCIONES.map((s) => s.id);
/** Secciones opcionales: no se activan por defecto. */
export const OPCIONALES: SeccionId[] = ["eps"];
export const POR_DEFECTO: SeccionId[] = TODAS.filter((s) => !OPCIONALES.includes(s));

export type PeriodoTipo = "ultima" | "3m" | "6m" | "1a" | "custom";

const iso = (d: Date) => new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);

export function ultimaConsulta(consultas: { fecha: string }[], hoy: string) {
  return consultas.map((c) => c.fecha).filter((f) => f < hoy).sort().at(-1);
}

export function calcularPeriodo(tipo: PeriodoTipo, hoy: string, consultas: { fecha: string }[], custom?: { desde: string; hasta: string }) {
  const h = parseISO(hoy);
  switch (tipo) {
    case "ultima": return { desde: ultimaConsulta(consultas, hoy) ?? iso(addMonths(h, -6)), hasta: hoy };
    case "3m": return { desde: iso(addMonths(h, -3)), hasta: hoy };
    case "6m": return { desde: iso(addMonths(h, -6)), hasta: hoy };
    case "1a": return { desde: iso(addMonths(h, -12)), hasta: hoy };
    case "custom": return custom ?? { desde: iso(addMonths(h, -6)), hasta: hoy };
  }
}

export function urlPresentar(p: { desde: string; hasta: string; secciones: SeccionId[]; imprimir?: boolean }) {
  const q = new URLSearchParams({ desde: p.desde, hasta: p.hasta, secciones: p.secciones.join(",") });
  if (p.imprimir) q.set("imprimir", "1");
  return `/consulta/presentar?${q.toString()}`;
}

const esFecha = (s: string | null): s is string => !!s && /^\d{4}-\d{2}-\d{2}$/.test(s);

export function leerParametros(sp: URLSearchParams, hoy: string) {
  const hasta = esFecha(sp.get("hasta")) ? sp.get("hasta")! : hoy;
  const desde = esFecha(sp.get("desde")) ? sp.get("desde")! : iso(addMonths(parseISO(hasta), -6));
  const crudo = sp.get("secciones");
  const secciones = crudo == null ? POR_DEFECTO : (crudo.split(",").filter((s) => (TODAS as string[]).includes(s)) as SeccionId[]);
  return { desde, hasta, secciones, imprimir: sp.get("imprimir") === "1" };
}

const enRango = (f: string, desde: string, hasta: string) => f.slice(0, 10) >= desde && f.slice(0, 10) <= hasta;

/** Dimensiones del radar: todas orientadas para que "más afuera" sea mejor. */
export const DIMENSIONES: { key: DimensionBienestar; label: string; invertida?: boolean }[] = [
  { key: "energia", label: "Energía" },
  { key: "animo", label: "Ánimo" },
  { key: "apetito", label: "Apetito" },
  { key: "sueno", label: "Sueño" },
  { key: "nauseas", label: "Sin náuseas", invertida: true },
  { key: "malestar", label: "Sin malestar", invertida: true },
];

export type Datos = Colecciones & { perfil: Perfil };

export function construirInforme(d: Datos, desde: string, hasta: string) {
  const { perfil } = d;
  const lugar = (id?: string) => (id ? d.lugares.find((l) => l.id === id)?.nombre : undefined);

  // Peso
  const pesos = d.mediciones.filter((m) => m.pesoKg != null && m.fecha <= hasta).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pesosPeriodo = pesos.filter((m) => m.fecha >= desde);
  const base = pesos.filter((m) => m.fecha < desde).at(-1) ?? pesosPeriodo[0];
  const actual = pesos.at(-1);
  const imcActual = actual?.pesoKg ? imc(actual.pesoKg, perfil.estaturaM) : null;
  const cambio = actual?.pesoKg != null && base?.pesoKg != null && base !== actual
    ? { kg: actual.pesoKg - base.pesoKg, pct: ((actual.pesoKg - base.pesoKg) / base.pesoKg) * 100, desdeFecha: base.fecha }
    : null;
  const seriePeso = (base && base.fecha < desde ? [base, ...pesosPeriodo] : pesosPeriodo).map((m) => ({
    t: parseISO(m.fecha).getTime(), fecha: m.fecha, peso: m.pesoKg!, previo: m.fecha < desde,
  }));
  const tMin = Math.min(parseISO(desde).getTime(), ...seriePeso.map((p) => p.t));
  const tMax = parseISO(hasta).getTime();
  const bandas = d.intervenciones
    .filter((i) => i.inicio <= hasta && (!i.fin || i.fin >= desde))
    .map((i) => ({
      id: i.id, nombre: i.nombre, tipo: i.tipo,
      x1: Math.max(parseISO(i.inicio).getTime(), tMin),
      x2: Math.min(i.fin ? parseISO(i.fin).getTime() : tMax, tMax),
      inicio: i.inicio, fin: i.fin,
    }));

  // Presión arterial: mediciones + consultas, sin duplicar la misma fecha
  const paTodas = [
    ...d.mediciones.filter((m) => m.paSis != null && m.paDia != null).map((m) => ({ fecha: m.fecha, sis: m.paSis!, dia: m.paDia! })),
    ...d.consultas.filter((c) => c.paSis != null && c.paDia != null).map((c) => ({ fecha: c.fecha, sis: c.paSis!, dia: c.paDia! })),
  ]
    .filter((p, i, arr) => arr.findIndex((q) => q.fecha === p.fecha) === i && p.fecha <= hasta)
    .sort((a, b) => a.fecha.localeCompare(b.fecha));
  const paPeriodo = paTodas.filter((p) => p.fecha >= desde).map((p) => ({ ...p, t: parseISO(p.fecha).getTime() }));
  const ultimaPA = paTodas.at(-1);

  // Medicamentos activos
  const medicamentos = d.medicamentos.filter((m) => m.activo);

  // Diagnósticos activos
  const diagnosticos = d.diagnosticos.filter((x) => !/resuelt|inactiv|descartad/i.test(x.estado));

  // Laboratorios: último vs anterior por analito
  const labs = d.laboratorios.filter((l) => l.fecha <= hasta).sort((a, b) => b.fecha.localeCompare(a.fecha));
  const porAnalito = new Map<string, { fecha: string; valor: number | string; unidad?: string; referencia?: string; lugar?: string; porVerificar?: boolean }[]>();
  for (const l of labs)
    for (const r of l.resultados) {
      const arr = porAnalito.get(r.analito) ?? [];
      arr.push({ fecha: l.fecha, valor: r.valor, unidad: r.unidad, referencia: r.referencia, lugar: lugar(l.lugarId), porVerificar: r.porVerificar });
      porAnalito.set(r.analito, arr);
    }
  const orden = Object.keys(ANALITOS);
  const laboratorios = [...porAnalito.entries()]
    .sort(([a], [b]) => (orden.indexOf(a) + 1 || 99) - (orden.indexOf(b) + 1 || 99))
    .map(([analito, v]) => {
      const meta = ANALITOS[analito as AnalitoKey];
      const [u, a] = v;
      const num = (x?: { valor: number | string }) => (x && typeof x.valor === "number" ? x.valor : null);
      const nu = num(u), na = num(a);
      return {
        analito,
        nombre: meta?.nombre ?? analito,
        unidad: u.unidad ?? meta?.unidad,
        referencia: u.referencia ?? refTexto(meta),
        ultimo: { ...u, fuera: nu != null && fueraDeRango(analito, nu), enPeriodo: enRango(u.fecha, desde, hasta) },
        anterior: a ? { ...a, fuera: na != null && fueraDeRango(analito, na) } : undefined,
        delta: nu != null && na != null ? nu - na : null,
      };
    });
  const labsEnPeriodo = labs.filter((l) => enRango(l.fecha, desde, hasta)).length;

  // Bienestar
  const bitacora = d.bitacora.filter((b) => enRango(b.fechaHora, desde, hasta)).sort((a, b) => b.fechaHora.localeCompare(a.fechaHora));
  const radar = bitacora.length
    ? DIMENSIONES.map((dim) => {
        const vals = bitacora.map((b) => b.dimensiones?.[dim.key]).filter((x): x is number => typeof x === "number");
        const prom = vals.length ? vals.reduce((s, x) => s + x, 0) / vals.length : 0;
        return { dimension: dim.label, valor: dim.invertida && vals.length ? 6 - prom : prom };
      })
    : [];
  const novedades = bitacora.filter((b) => b.paraMedico);

  // Adherencia
  const tomas = d.tomas.filter((t) => enRango(t.fecha, desde, hasta));
  const adherencia = d.medicamentos
    .map((m) => {
      const ts = tomas.filter((t) => t.medicamentoId === m.id);
      const tomadas = ts.filter((t) => t.tomada).length;
      return { id: m.id, nombre: m.nombre, posologia: m.posologia, registradas: ts.length, tomadas, pct: ts.length ? (tomadas / ts.length) * 100 : 0 };
    })
    .filter((x) => x.registradas > 0);
  const adherenciaGlobal = tomas.length ? (tomas.filter((t) => t.tomada).length / tomas.length) * 100 : null;

  // Consultas y procedimientos
  const actividades = [
    ...d.consultas.filter((c) => enRango(c.fecha, desde, hasta)).map((c) => ({
      id: c.id, fecha: c.fecha, tipo: "Consulta" as const, titulo: c.especialidad, detalle: c.resumen,
      profesional: c.profesional, lugar: lugar(c.lugarId), pa: c.paSis && c.paDia ? `${c.paSis}/${c.paDia}` : undefined,
    })),
    ...d.estudios.filter((e) => enRango(e.fecha, desde, hasta)).map((e) => ({
      id: e.id, fecha: e.fecha, tipo: "Procedimiento" as const, titulo: e.tipo, detalle: e.hallazgo,
      profesional: undefined, lugar: lugar(e.lugarId), pa: undefined,
    })),
  ].sort((a, b) => b.fecha.localeCompare(a.fecha));

  const preguntas = d.preguntas.filter((p) => !p.resuelta).sort((a, b) => a.creada.localeCompare(b.creada));
  const documentos = d.documentos.filter((x) => enRango(x.fecha, desde, hasta)).sort((a, b) => b.fecha.localeCompare(a.fecha));

  // Historial EPS (RIPS): atenciones del periodo por servicio y diagnósticos CIE-10
  const fechasEps = d.atenciones.map((a) => a.fecha).sort();
  const epsPeriodo = d.atenciones.filter((a) => enRango(a.fecha, desde, hasta));
  const conteoServ = new Map<string, number>();
  for (const a of epsPeriodo) conteoServ.set(categoriaServicio(a.servicio), (conteoServ.get(categoriaServicio(a.servicio)) ?? 0) + 1);
  const eps = {
    fuente: FUENTE_EPS,
    rango: fechasEps.length ? { desde: fechasEps[0], hasta: fechasEps.at(-1)! } : null,
    atenciones: epsPeriodo.length,
    dias: new Set(epsPeriodo.map((a) => a.fecha)).size,
    servicios: SERVICIOS.filter((x) => conteoServ.get(x.id)).map((x) => ({ servicio: etiquetaServicio(x.id), n: conteoServ.get(x.id)! })),
    diagnosticos: agruparDiagnosticos(epsPeriodo),
    /** El periodo no abarca todo el rango reportado por la EPS: se añaden antecedentes compactos. */
    cubreTodo: fechasEps.length > 0 && desde <= fechasEps[0] && hasta >= fechasEps.at(-1)!,
    // Diagnósticos no-Z fuera del periodo (los del periodo ya se listan arriba)
    antecedentes: agruparDiagnosticos(d.atenciones)
      .filter((g) => !esCodigoZ(g.codigo) && !epsPeriodo.some((a) => a.dxCodigo === g.codigo))
      .sort((a, b) => a.primera.localeCompare(b.primera)),
  };

  // Antecedentes familiares: una fila por familiar con datos (condiciones o estado declarado)
  const visibles = familiaresVisibles(d.familiares);
  const filasFam = visibles
    .map((f) => ({
      id: f.id,
      parentesco: etiquetaFamiliar(f, visibles),
      estado: f.estado,
      condiciones: d.antecedentesFamiliares.filter((a) => a.familiarId === f.id).map((a) => ({
        id: a.id, nombre: nombreCondicion(a), cie10: a.cie10, edad: a.edadDiagnostico, certeza: a.certeza,
        fallecio: a.fallecio, causa: a.causaFallecimiento, edadFallecimiento: a.edadFallecimiento,
      })),
    }))
    .filter((f) => f.estado || f.condiciones.length);
  const antecedentes = {
    filas: filasFam,
    alertas: alertasFamiliares(d.antecedentesFamiliares, d.familiares),
    completitud: completitudFamiliar(d.familiares, d.antecedentesFamiliares),
  };

  // Datos marcados "por verificar" (todos, sin filtrar por periodo: son pocos y relevantes)
  const porVerificar = [
    ...d.mediciones.filter((m) => m.porVerificar).map((m) => ({
      id: m.id, fecha: m.fecha,
      texto: [m.pesoKg != null && `peso ${m.pesoKg.toLocaleString("es-CO")} kg`, m.paSis != null && m.paDia != null && `PA ${m.paSis}/${m.paDia}`,
        m.cinturaCm != null && `cintura ${m.cinturaCm} cm`, m.fc != null && `FC ${m.fc}`].filter(Boolean).join(", "),
    })),
    ...d.laboratorios.flatMap((l) => l.resultados.filter((r) => r.porVerificar).map((r) => ({
      id: `${l.id}-${r.analito}`, fecha: l.fecha,
      texto: `${ANALITOS[r.analito as AnalitoKey]?.nombre ?? r.analito} ${typeof r.valor === "number" ? r.valor.toLocaleString("es-CO") : r.valor}${r.unidad ? ` ${r.unidad}` : ""}`,
    }))),
  ].sort((a, b) => a.fecha.localeCompare(b.fecha));

  const docActual = perfil.documentos.find((x) => x.tipo === "CC" && !x.hasta) ?? perfil.documentos.find((x) => x.tipo === "CC") ?? perfil.documentos.at(-1);

  return {
    perfil, docActual,
    dias: differenceInCalendarDays(parseISO(hasta), parseISO(desde)),
    peso: {
      actual, imc: imcActual, clasificacion: imcActual ? clasificarImc(imcActual) : null, cambio,
      serie: seriePeso, dominio: [tMin, tMax] as [number, number], bandas, meta: perfil.metaPesoKg,
    },
    pa: { serie: paPeriodo, ultima: ultimaPA, clasificacion: ultimaPA ? clasificarPA(ultimaPA.sis, ultimaPA.dia) : null },
    medicamentos, diagnosticos, laboratorios, labsEnPeriodo,
    bienestar: { registros: bitacora.length, radar, novedades },
    adherencia, adherenciaGlobal, actividades, preguntas, documentos, eps, antecedentes, porVerificar,
  };
}
export type Informe = ReturnType<typeof construirInforme>;

function refTexto(m?: { min?: number; max?: number; meta?: string }) {
  if (!m) return undefined;
  if (m.meta) return m.meta;
  if (m.min != null && m.max != null) return `${m.min.toLocaleString("es-CO")} – ${m.max.toLocaleString("es-CO")}`;
  if (m.max != null) return `< ${m.max.toLocaleString("es-CO")}`;
  if (m.min != null) return `> ${m.min.toLocaleString("es-CO")}`;
}
