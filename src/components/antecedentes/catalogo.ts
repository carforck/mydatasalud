// Lógica pura de antecedentes familiares: parentescos, catálogo de condiciones, alertas y resúmenes.
// La usan la pantalla /antecedentes y el informe del modo consulta.
import type { AntecedenteFamiliar, Familiar, Parentesco } from "@/lib/types";

/* ─── Parentescos ─────────────────────────────────────────────────────────── */

export const PARENTESCOS: Record<Parentesco, { label: string; sexo?: "M" | "F"; primerGrado?: boolean; multiple?: boolean; lado?: "materno" | "paterno" }> = {
  madre: { label: "Madre", sexo: "F", primerGrado: true },
  padre: { label: "Padre", sexo: "M", primerGrado: true },
  hermano: { label: "Hermano", sexo: "M", primerGrado: true, multiple: true },
  hermana: { label: "Hermana", sexo: "F", primerGrado: true, multiple: true },
  hijo: { label: "Hijo", sexo: "M", primerGrado: true, multiple: true },
  hija: { label: "Hija", sexo: "F", primerGrado: true, multiple: true },
  abuelo_materno: { label: "Abuelo materno", sexo: "M", lado: "materno" },
  abuela_materna: { label: "Abuela materna", sexo: "F", lado: "materno" },
  abuelo_paterno: { label: "Abuelo paterno", sexo: "M", lado: "paterno" },
  abuela_paterna: { label: "Abuela paterna", sexo: "F", lado: "paterno" },
  tio_materno: { label: "Tío materno", sexo: "M", multiple: true, lado: "materno" },
  tia_materna: { label: "Tía materna", sexo: "F", multiple: true, lado: "materno" },
  tio_paterno: { label: "Tío paterno", sexo: "M", multiple: true, lado: "paterno" },
  tia_paterna: { label: "Tía paterna", sexo: "F", multiple: true, lado: "paterno" },
  primo: { label: "Primo/a", multiple: true },
  otro: { label: "Otro familiar", multiple: true },
};

/** Familiares que siempre aparecen en el árbol (aunque no se hayan registrado). */
export const BASE: Parentesco[] = ["abuelo_materno", "abuela_materna", "abuelo_paterno", "abuela_paterna", "madre", "padre"];

export const idFamiliar = (p: Parentesco, orden = 1) => `${p}-${orden}`;

/** Familiares visibles: los base (virtuales si no están guardados) + los agregados. */
export function familiaresVisibles(guardados: Familiar[]): Familiar[] {
  const base = BASE.map((p) => guardados.find((f) => f.id === idFamiliar(p)) ?? { id: idFamiliar(p), parentesco: p, orden: 1 });
  const extra = guardados.filter((f) => !base.some((b) => b.id === f.id)).sort((a, b) => a.orden - b.orden);
  return [...base, ...extra];
}

/** Etiqueta sin nombres: "Madre", "Hermano 2", "Tía materna 1", o el parentesco libre si es "otro". */
export function etiquetaFamiliar(f: Pick<Familiar, "id" | "parentesco" | "orden" | "nombreParentesco">, todos?: Familiar[]) {
  const base = f.parentesco === "otro" && f.nombreParentesco?.trim() ? capital(f.nombreParentesco.trim()) : PARENTESCOS[f.parentesco].label;
  if (!PARENTESCOS[f.parentesco].multiple || !todos) return base;
  const mismos = todos.filter((x) => x.parentesco === f.parentesco).sort((a, b) => a.orden - b.orden);
  if (mismos.length <= 1) return base;
  return `${base} ${mismos.findIndex((x) => x.id === f.id) + 1}`;
}

const capital = (t: string) => t.charAt(0).toUpperCase() + t.slice(1);
const minus = (t: string) => t.charAt(0).toLowerCase() + t.slice(1);

/* ─── Condiciones ─────────────────────────────────────────────────────────── */

export type Grupo = "cardio" | "metabolico" | "renal" | "cancer" | "otro";
export const GRUPO_COLOR: Record<Grupo, string> = {
  cardio: "bg-danger",
  metabolico: "bg-warn",
  renal: "bg-info",
  cancer: "bg-[var(--chart-4)]",
  otro: "bg-accent",
};
export const GRUPO_LABEL: Record<Grupo, string> = {
  cardio: "Corazón y vasos", metabolico: "Metabólico", renal: "Riñón y tiroides", cancer: "Cáncer", otro: "Otros",
};

export const CONDICIONES = [
  { id: "hipertension", label: "Hipertensión", cie10: "I10X", grupo: "cardio" },
  { id: "diabetes2", label: "Diabetes tipo 2", cie10: "E119", grupo: "metabolico" },
  { id: "prediabetes", label: "Prediabetes", cie10: "R730", grupo: "metabolico" },
  { id: "obesidad", label: "Obesidad", cie10: "E669", grupo: "metabolico" },
  { id: "dislipidemia", label: "Colesterol o triglicéridos altos", corto: "Colesterol/TG altos", cie10: "E785", grupo: "metabolico" },
  { id: "coronaria", label: "Infarto o enfermedad coronaria", corto: "Infarto / coronaria", cie10: "I259", grupo: "cardio" },
  { id: "acv", label: "ACV (derrame cerebral)", corto: "ACV", cie10: "I64X", grupo: "cardio" },
  { id: "muerte_subita", label: "Muerte súbita", cie10: "I461", grupo: "cardio" },
  { id: "insuf_cardiaca", label: "Insuficiencia cardiaca", cie10: "I509", grupo: "cardio" },
  { id: "erc", label: "Enfermedad renal crónica", corto: "Enf. renal crónica", cie10: "N189", grupo: "renal" },
  { id: "tiroides", label: "Enfermedad tiroidea", corto: "Tiroides", cie10: "E079", grupo: "renal" },
  { id: "apnea", label: "Apnea del sueño", cie10: "G473", grupo: "otro" },
  { id: "psoriasis", label: "Psoriasis", cie10: "L409", grupo: "otro" },
  { id: "higado_graso", label: "Hígado graso", cie10: "K760", grupo: "metabolico" },
  { id: "cancer", label: "Cáncer", cie10: "C80X", grupo: "cancer" },
] as const satisfies readonly { id: string; label: string; corto?: string; cie10: string; grupo: Grupo }[];

export type CondicionId = (typeof CONDICIONES)[number]["id"];
export const condicionDe = (c: string) => CONDICIONES.find((x) => x.id === c);

export function nombreCondicion(a: Pick<AntecedenteFamiliar, "condicion" | "detalle">, corto = false) {
  const c = condicionDe(a.condicion);
  if (!c) return a.condicion;
  const base = corto && "corto" in c ? c.corto : c.label;
  return c.id === "cancer" && a.detalle?.trim() ? `${base} (${a.detalle.trim()})` : base;
}
export const grupoDe = (condicion: string): Grupo => condicionDe(condicion)?.grupo ?? "otro";

export const CERTEZAS = [
  { value: "confirmado", label: "Confirmado" },
  { value: "probable", label: "Probable" },
  { value: "no_se", label: "No sé" },
] as const;

/* ─── Resumen, completitud y alertas ──────────────────────────────────────── */

/** "Hipertensión: madre, abuelo paterno" — en el orden del catálogo; las "otras" al final. */
export function resumenPorCondicion(antecedentes: AntecedenteFamiliar[], familiares: Familiar[]) {
  const visibles = familiaresVisibles(familiares);
  const etiqueta = (id: string) => {
    const f = visibles.find((x) => x.id === id);
    return f ? etiquetaFamiliar(f, visibles) : id;
  };
  const claves = [...new Set(antecedentes.map((a) => (condicionDe(a.condicion) ? a.condicion : `otra:${a.condicion.trim().toLowerCase()}`)))];
  const orden = (k: string) => { const i = CONDICIONES.findIndex((c) => c.id === k); return i < 0 ? 99 : i; };
  return claves.sort((a, b) => orden(a) - orden(b)).map((k) => {
    const items = antecedentes.filter((a) => (condicionDe(a.condicion) ? a.condicion : `otra:${a.condicion.trim().toLowerCase()}`) === k);
    const c = condicionDe(k);
    return {
      clave: k,
      nombre: c ? c.label : capital(items[0].condicion.trim()),
      grupo: grupoDe(k),
      familiares: [...new Set(items.map((a) => minus(etiqueta(a.familiarId))))],
    };
  });
}

/** Registrado = tiene al menos un antecedente o un estado ("sin antecedentes" / "no sé"). */
export function completitud(familiares: Familiar[], antecedentes: AntecedenteFamiliar[]) {
  const visibles = familiaresVisibles(familiares);
  const directos = visibles.filter((f) => BASE.includes(f.parentesco) || ["hermano", "hermana", "hijo", "hija"].includes(f.parentesco));
  const registrado = (f: Familiar) => !!f.estado || antecedentes.some((a) => a.familiarId === f.id);
  const hechos = directos.filter(registrado);
  return { total: directos.length, registrados: hechos.length, faltan: directos.filter((f) => !registrado(f)).map((f) => etiquetaFamiliar(f, visibles)) };
}

export interface Alerta { id: string; titulo: string; detalle: string }

/** Información para conversar con el médico; no es un diagnóstico. Se excluyen los de certeza "no sé". */
export function alertas(antecedentes: AntecedenteFamiliar[], familiares: Familiar[]): Alerta[] {
  const visibles = familiaresVisibles(familiares);
  const etiqueta = (id: string) => { const f = visibles.find((x) => x.id === id); return f ? minus(etiquetaFamiliar(f, visibles)) : id; };
  const fiables = antecedentes.filter((a) => a.certeza !== "no_se");
  const primer = (a: AntecedenteFamiliar) => !!PARENTESCOS[a.parentesco].primerGrado;
  const out: Alerta[] = [];

  // Enfermedad cardiovascular prematura: hombre < 55, mujer < 65 (al diagnóstico o al evento).
  const cv = fiables.filter((a) => primer(a) && ["coronaria", "acv", "muerte_subita"].includes(a.condicion));
  const prematuras = cv.filter((a) => {
    const limite = PARENTESCOS[a.parentesco].sexo === "F" ? 65 : 55;
    const edad = a.edadDiagnostico ?? (a.causaFallecimiento ? a.edadFallecimiento : undefined);
    return edad != null && edad < limite;
  });
  if (prematuras.length)
    out.push({
      id: "cv-prematura",
      titulo: "Enfermedad cardiovascular prematura en familiar de primer grado",
      detalle: prematuras.map((a) => `${capital(etiqueta(a.familiarId))}: ${minus(nombreCondicion(a, true))} a los ${a.edadDiagnostico ?? a.edadFallecimiento} años`).join(" · ")
        + ". Es un factor de riesgo cardiovascular reconocido (hombre < 55 años, mujer < 65).",
    });
  else if (cv.some((a) => a.edadDiagnostico == null && a.edadFallecimiento == null))
    out.push({
      id: "cv-sin-edad",
      titulo: "Enfermedad cardiovascular en familiar de primer grado",
      detalle: "Falta la edad en que ocurrió: si fue antes de los 55 (hombre) o 65 (mujer) se considera prematura. Vale la pena preguntarla.",
    });

  const dm = fiables.filter((a) => primer(a) && a.condicion === "diabetes2");
  if (dm.length)
    out.push({
      id: "dm2",
      titulo: "Diabetes tipo 2 en familiar de primer grado",
      detalle: `${capital([...new Set(dm.map((a) => etiqueta(a.familiarId)))].join(", "))}. Aumenta el riesgo de diabetes; relevante junto con tu prediabetes.`,
    });

  const hta = (p: Parentesco) => fiables.some((a) => a.parentesco === p && a.condicion === "hipertension");
  if (hta("madre") && hta("padre"))
    out.push({ id: "hta-padres", titulo: "Hipertensión en ambos padres", detalle: "Se asocia a mayor riesgo de hipertensión de inicio temprano." });

  const ms = fiables.filter((a) => a.condicion === "muerte_subita");
  if (ms.length)
    out.push({
      id: "muerte-subita",
      titulo: "Muerte súbita en la familia",
      detalle: `${capital([...new Set(ms.map((a) => etiqueta(a.familiarId)))].join(", "))}. Coméntalo con tu médico: a veces se estudian causas hereditarias.`,
    });

  return out;
}

/** Lista breve para preguntar en casa (sin nombres). */
export function textoPreguntas(faltan: string[]) {
  const lineas = [
    "Preguntas sobre la salud de la familia (no hace falta dar nombres):",
    "",
    "1. ¿Alguien tiene o tuvo presión alta? ¿A qué edad empezó?",
    "2. ¿Diabetes o «azúcar alta»? ¿Usa pastillas o insulina?",
    "3. ¿Infartos, anginas, cirugías del corazón o derrames cerebrales (ACV)? ¿A qué edad?",
    "4. ¿Alguien murió de repente o muy joven sin causa clara?",
    "5. ¿Colesterol o triglicéridos altos?",
    "6. ¿Obesidad, hígado graso o problemas de riñón (diálisis)?",
    "7. ¿Problemas de tiroides?",
    "8. ¿Alguien ronca fuerte o tiene apnea del sueño?",
    "9. ¿Psoriasis u otra enfermedad de la piel crónica?",
    "10. ¿Algún cáncer? ¿De qué tipo y a qué edad?",
  ];
  if (faltan.length) lineas.push("", `Me falta saber sobre: ${faltan.map(minus).join(", ")}.`);
  return lineas.join("\n");
}
