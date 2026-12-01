// Guía de interpretación educativa ("¿Qué significa?"). Lógica pura, sin React.
// NO es un diagnóstico: compara cada valor con rangos de guías reconocidas (rangos.ts) y explica
// qué es, por qué importa y qué hábitos generales ayudan. Nunca sugiere cambiar medicamentos.
import { differenceInCalendarDays, parseISO } from "date-fns";
import { cinturaAltura, edad as edadDe, imc, ultimaPA, ultimo } from "./health";
import {
  DEPENDE, NIVEL_NUM, RANGOS, bandaDe, clasificarPresion, esMetrica, esProblema, posicionEn, referenciaDe,
  type Banda, type MetricaId, type Nivel, type Sexo,
} from "./rangos";
import type { Estudio, Laboratorio, Medicamento, Medicion, Perfil } from "./types";

export { NIVEL_NUM, RANGOS, esProblema, type Banda, type MetricaId, type Nivel };

export const AVISO = "Guía educativa basada en rangos de referencia. No reemplaza a tu médico, que puede fijarte metas distintas.";

/* ─── Categorías ─────────────────────────────────────────────────────────── */

export type CategoriaId = "corazon" | "peso" | "azucar" | "grasas" | "rinon" | "sangre";

export const CATEGORIAS: { id: CategoriaId; nombre: string; metricas: MetricaId[] }[] = [
  { id: "corazon", nombre: "Corazón y presión", metricas: ["presion", "fc"] },
  { id: "peso", nombre: "Peso y medidas", metricas: ["imc", "cintura", "ica"] },
  { id: "azucar", nombre: "Azúcar", metricas: ["glucosa", "hba1c"] },
  { id: "grasas", nombre: "Grasas en sangre", metricas: ["ldl", "hdl", "trigliceridos", "colesterol_total"] },
  { id: "rinon", nombre: "Riñón", metricas: ["tfg", "rac", "creatinina", "microalbuminuria", "creatinuria"] },
  { id: "sangre", nombre: "Sangre", metricas: ["hemoglobina", "hematocrito", "plaquetas", "leucocitos"] },
];

export const categoriaDe = (m: MetricaId): CategoriaId =>
  m === "pas" || m === "pad" ? "corazon" : CATEGORIAS.find((c) => c.metricas.includes(m))!.id;

/* ─── Contexto ───────────────────────────────────────────────────────────── */

export interface Contexto {
  /** Toma algún medicamento para la presión. */
  antihipertensivo?: boolean;
  /** Nombre del betabloqueador activo (baja la frecuencia cardiaca), si hay. */
  betabloqueador?: string;
  estatina?: boolean;
  /** Meta de LDL que figura en sus resultados (p. ej. 100 si dice "< 100"). */
  metaLdl?: number;
  /** Edad en años cumplidos (calculada con la fecha de hoy) y sexo del perfil: eligen las bandas. */
  edad?: number;
  sexo?: Sexo;
}

const RE_BETA = /olol\b|nebivolol|carvedilol|labetalol/i;
const RE_ESTATINA = /statina|vastatin/i;

export function contextoDe(medicamentos: Medicamento[], laboratorios: Laboratorio[] = []): Contexto {
  const activos = medicamentos.filter((m) => m.activo);
  const beta = activos.find((m) => RE_BETA.test(m.principioActivo) || RE_BETA.test(m.nombre));
  let metaLdl: number | undefined;
  for (const l of [...laboratorios].sort((a, b) => b.fecha.localeCompare(a.fecha))) {
    const r = l.resultados.find((x) => x.analito === "ldl" && x.referencia);
    const m = r?.referencia?.match(/<\s*(\d+(?:[.,]\d+)?)/);
    if (m) { metaLdl = parseFloat(m[1].replace(",", ".")); break; }
  }
  return {
    antihipertensivo: activos.some((m) => m.categoria === "cardiovascular"),
    betabloqueador: beta?.nombre,
    estatina: activos.some((m) => RE_ESTATINA.test(m.principioActivo)),
    metaLdl,
  };
}

/* ─── Textos por métrica ─────────────────────────────────────────────────── */

export interface Ayuda { texto: string; fuente?: string }

export interface InfoMetrica {
  /** Sujeto de la frase-resumen ("Tu presión", "Tus triglicéridos"). */
  sujeto: string;
  plural?: boolean;
  queEs: string;
  porQueImporta: string;
  queAyuda: Ayuda[];
  comoSeMideBien?: string[];
  fuente: string;
  /** 2–3 acciones concretas para la lista de prioridades. */
  acciones: string[];
  /** 0–20: cuánto pesa en el riesgo cardiometabólico. */
  impacto: number;
  /** ¿Mejora con hábitos? */
  modificable: boolean;
  /** Grupo para avisos de "dato desactualizado" (se agrupan los del mismo examen). */
  panel: string;
  /** Las métricas derivadas no se repiten en prioridades (p. ej. el índice cintura-estatura). */
  derivada?: boolean;
  /** 2–4 consecuencias a largo plazo si se mantiene fuera de rango (lenguaje simple, sin alarmismo). */
  siNoSeControla: string[];
  /** Consecuencia principal en una frase (tarjetas de prioridad). */
  principal: string;
  /** Cuánto mejora al controlarlo, con su fuente. */
  loBueno: Ayuda;
  /** Para valores en buen rango: "Mantenerlo así te protege de …". */
  protegeDe: string;
}

type Riesgo = Pick<InfoMetrica, "siNoSeControla" | "principal" | "loBueno" | "protegeDe">;

const R_PRESION: Riesgo = {
  siNoSeControla: [
    "Derrame cerebral (ACV) e infarto.",
    "Insuficiencia cardiaca y engrosamiento del músculo del corazón (hipertrofia ventricular izquierda).",
    "Daño en los riñones y en la retina (la vista).",
    "Deterioro de la memoria por daño en los vasos del cerebro (deterioro cognitivo vascular).",
  ],
  principal: "con los años aumenta el riesgo de derrame cerebral, infarto y daño en el corazón y los riñones.",
  loBueno: { texto: "Bajar unos 10 mmHg la presión sistólica reduce cerca de 20 % los eventos cardiovasculares mayores y cerca de 27 % los derrames cerebrales.", fuente: "Ettehad y cols., Lancet 2016 (metaanálisis)" },
  protegeDe: "derrame cerebral, infarto y daño en el corazón y los riñones",
};
const R_PESO: Riesgo = {
  siNoSeControla: [
    "Diabetes tipo 2 y presión más difícil de controlar.",
    "Apnea del sueño e hígado graso.",
    "Desgaste de rodillas y caderas.",
    "Más riesgo de infarto y derrame cerebral.",
  ],
  principal: "favorece la diabetes tipo 2, la apnea del sueño, el hígado graso y hace más difícil controlar la presión.",
  loBueno: { texto: "Perder entre 5 y 10 % del peso mejora la presión, la glucosa y los triglicéridos.", fuente: "Guía AHA/ACC/TOS 2013 de obesidad" },
  protegeDe: "diabetes tipo 2, apnea del sueño, hígado graso y desgaste de las articulaciones",
};
const R_CINTURA: Riesgo = {
  siNoSeControla: [
    "Diabetes tipo 2: la grasa del abdomen es la más ligada a la resistencia a la insulina.",
    "Presión más difícil de controlar e hígado graso.",
    "Más riesgo de infarto y derrame cerebral.",
  ],
  principal: "la grasa abdominal es la más ligada a diabetes tipo 2, hígado graso y problemas del corazón.",
  loBueno: { texto: "Perder entre 5 y 10 % del peso mejora la presión, la glucosa y los triglicéridos, que van de la mano con la cintura.", fuente: "Guía AHA/ACC/TOS 2013 de obesidad" },
  protegeDe: "diabetes tipo 2, hígado graso y problemas del corazón",
};
const R_AZUCAR: Riesgo = {
  siNoSeControla: [
    "Puede avanzar a diabetes tipo 2.",
    "Con los años, la diabetes daña los ojos, los riñones, los nervios y los vasos sanguíneos.",
  ],
  principal: "puede avanzar a diabetes tipo 2, que con los años daña ojos, riñones, nervios y vasos.",
  loBueno: { texto: "Es reversible: en el estudio DPP, perder cerca de 7 % del peso y hacer 150 minutos de actividad por semana redujo 58 % el paso a diabetes.", fuente: "Diabetes Prevention Program, NEJM 2002" },
  protegeDe: "la diabetes tipo 2 y sus daños en ojos, riñones, nervios y vasos",
};
const R_LDL: Riesgo = {
  siNoSeControla: [
    "Formación de placas que estrechan las arterias (aterosclerosis).",
    "Infarto y derrame cerebral.",
  ],
  principal: "el exceso forma placas en las arterias (aterosclerosis), que llevan a infarto y derrame cerebral.",
  loBueno: { texto: "Cada 39 mg/dL (1 mmol/L) menos de LDL reduce cerca de 22 % los eventos vasculares mayores.", fuente: "CTT Collaboration, Lancet 2010" },
  protegeDe: "placas en las arterias, infarto y derrame cerebral",
};
const R_RINON: Riesgo = {
  siNoSeControla: [
    "Enfermedad renal crónica, que puede avanzar con los años sin dar síntomas.",
    "En etapas avanzadas, necesidad de diálisis.",
  ],
  principal: "puede indicar una enfermedad renal crónica que avanza en silencio.",
  loBueno: { texto: "Mantener la presión y el azúcar controlados protege los riñones.", fuente: "KDIGO 2024" },
  protegeDe: "la enfermedad renal crónica",
};

const RIESGO: Record<MetricaId, Riesgo> = {
  presion: R_PRESION, pas: R_PRESION, pad: R_PRESION,
  fc: {
    siNoSeControla: [
      "Una frecuencia alta y sostenida en reposo se asocia con más riesgo del corazón.",
      "Si es baja y da mareo o desmayos, puede causar caídas: eso merece consulta.",
    ],
    principal: "una frecuencia alta y sostenida en reposo se asocia con más riesgo del corazón.",
    loBueno: { texto: "La actividad física regular suele bajar el pulso en reposo con el tiempo.", fuente: "OMS 2020" },
    protegeDe: "sobrecargar el corazón",
  },
  imc: R_PESO, cintura: R_CINTURA, ica: R_CINTURA,
  glucosa: R_AZUCAR, hba1c: R_AZUCAR,
  ldl: R_LDL,
  colesterol_total: {
    siNoSeControla: [
      "Si el exceso es de LDL, se forman placas en las arterias (aterosclerosis).",
      "Con los años, más riesgo de infarto y derrame cerebral.",
    ],
    principal: "si el exceso es de LDL, favorece placas en las arterias, infarto y derrame cerebral.",
    loBueno: { texto: "Lo que más pesa es el LDL: cada 39 mg/dL (1 mmol/L) menos de LDL reduce cerca de 22 % los eventos vasculares mayores.", fuente: "CTT Collaboration, Lancet 2010" },
    protegeDe: "placas en las arterias, infarto y derrame cerebral",
  },
  hdl: {
    siNoSeControla: [
      "Menos protección para el corazón y las arterias.",
      "El riesgo pesa más si se suma a triglicéridos altos o a una cintura grande.",
    ],
    principal: "con un HDL bajo, las arterias tienen menos protección.",
    loBueno: { texto: "El ejercicio aeróbico, no fumar y perder peso ayudan a subirlo.", fuente: "AHA/ACC 2019" },
    protegeDe: "problemas del corazón (el HDL ayuda a limpiar las arterias)",
  },
  trigliceridos: {
    siNoSeControla: [
      "Más riesgo cardiovascular, sobre todo junto con cintura grande y azúcar alta.",
      "Si llegan a ser muy altos (500 o más, y sobre todo más de 1000), riesgo de inflamación del páncreas (pancreatitis).",
    ],
    principal: "suman riesgo cardiovascular y, si llegan a ser muy altos, pueden inflamar el páncreas.",
    loBueno: { texto: "Responden bien y rápido a bajar el alcohol, el azúcar y las harinas refinadas, y a perder peso.", fuente: "AHA 2011 (triglicéridos)" },
    protegeDe: "problemas del corazón y del páncreas",
  },
  creatinina: R_RINON, tfg: R_RINON, rac: R_RINON, microalbuminuria: R_RINON, creatinuria: R_RINON,
  hemoglobina: {
    siNoSeControla: ["Si está baja (anemia): cansancio, falta de aire y menos rendimiento.", "Si está alta, conviene buscar la causa (por ejemplo, cigarrillo o apnea del sueño)."],
    principal: "fuera de rango puede causar cansancio o indicar otra condición que conviene buscar.",
    loBueno: { texto: "Casi siempre se corrige al encontrar y tratar la causa.", fuente: "Práctica clínica habitual" },
    protegeDe: "el cansancio por anemia",
  },
  hematocrito: {
    siNoSeControla: ["Bajo: suele acompañar a la anemia (cansancio, falta de aire).", "Alto: puede reflejar deshidratación u otra causa que conviene buscar."],
    principal: "fuera de rango suele acompañar a una anemia o a deshidratación.",
    loBueno: { texto: "Casi siempre se corrige al encontrar y tratar la causa.", fuente: "Práctica clínica habitual" },
    protegeDe: "el cansancio por anemia",
  },
  plaquetas: {
    siNoSeControla: ["Muy bajas: más facilidad para sangrar.", "Muy altas: más riesgo de coágulos."],
    principal: "muy bajas facilitan sangrados y muy altas, coágulos.",
    loBueno: { texto: "Encontrar la causa suele permitir corregirlas.", fuente: "Práctica clínica habitual" },
    protegeDe: "sangrados y coágulos",
  },
  leucocitos: {
    siNoSeControla: ["Altos: suelen indicar una infección o inflamación.", "Bajos: más facilidad para infecciones."],
    principal: "fuera de rango suelen indicar una infección, una inflamación u otra causa que conviene buscar.",
    loBueno: { texto: "Suelen normalizarse al tratar la causa.", fuente: "Práctica clínica habitual" },
    protegeDe: "infecciones",
  },
};

const SAL: Ayuda = { texto: "Reducir la sal a menos de 5 g al día (una cucharadita), contando la que traen embutidos, enlatados y paquetes.", fuente: "OMS 2012 (ingesta de sodio)" };
const ACTIVIDAD: Ayuda = { texto: "Moverte al menos 150 minutos a la semana con actividad moderada (caminar rápido, bicicleta, nadar) y hacer ejercicios de fuerza 2 días por semana.", fuente: "OMS 2020" };
const DASH: Ayuda = { texto: "Comer al estilo DASH o mediterráneo: más verduras, frutas, legumbres, granos integrales, pescado y aceite de oliva; menos ultraprocesados, frituras y carnes procesadas.", fuente: "AHA/ACC 2017; AHA/ACC 2019" };
const SUENO: Ayuda = { texto: "Dormir 7 a 9 horas. Si roncas fuerte o te levantas cansado, coméntalo: la apnea del sueño eleva la presión y la glucosa.", fuente: "AASM/SRS 2015" };
const NO_FUMAR: Ayuda = { texto: "No fumar ni vapear, y limitar el alcohol.", fuente: "AHA/ACC 2019 (prevención primaria)" };
const ADHERENCIA: Ayuda = { texto: "Tomar los medicamentos todos los días como te los formularon, aunque te sientas bien. Si te faltan o te caen mal, conversa con tu médico antes de cambiar algo." };
const PESO_5: Ayuda = { texto: "Bajar entre 5 y 10 % del peso ya mejora la presión, la glucosa y los lípidos en sangre.", fuente: "AHA/ACC/TOS 2013" };
const AYUNO = ["Ayuno de 8 a 12 horas (solo agua).", "Evita el alcohol y el ejercicio muy intenso el día anterior.", "Si un valor sale raro, se repite antes de sacar conclusiones."];

const INFO_BASE: Record<MetricaId, Omit<InfoMetrica, keyof Riesgo>> = {
  presion: {
    sujeto: "Tu presión",
    queEs: "Es la fuerza con la que la sangre empuja las paredes de las arterias. Se anota con dos números: la sistólica (la alta, cuando el corazón late) y la diastólica (la baja, cuando descansa entre latidos).",
    porQueImporta: "Cuando se mantiene alta por años desgasta en silencio el corazón, el cerebro, los riñones y los ojos, aunque no se sienta nada. Bajarla reduce el riesgo de infarto y de derrame cerebral. La meta habitual en tratamiento es menor de 130/80; en Colombia muchas guías usan menos de 140/90 como meta mínima. Tu médico define la tuya.",
    queAyuda: [SAL, ACTIVIDAD, DASH, { texto: "Bajar de peso: por cada kilo menos la presión suele bajar cerca de 1 mmHg.", fuente: "AHA/ACC 2017" }, NO_FUMAR, SUENO, ADHERENCIA],
    comoSeMideBien: [
      "Descansa 5 minutos sentado antes de medir.",
      "Sin café, cigarrillo ni ejercicio en los 30 minutos previos; con la vejiga vacía.",
      "Espalda apoyada, pies en el piso y piernas sin cruzar; no hables durante la toma.",
      "Brazalete sobre la piel, con el brazo apoyado a la altura del corazón.",
      "Haz 2 tomas con 1 minuto entre ellas y anota el promedio. Mejor aún: mañana y noche varios días antes de un control.",
    ],
    fuente: "AHA/ACC 2017 (clasificación y técnica de medición); OMS 2012 (sodio) y OMS 2020 (actividad física).",
    acciones: ["Registrar la presión en casa con técnica correcta, mañana y noche, durante 7 días.", "Reducir la sal: limitar embutidos, sopas de sobre y productos empaquetados.", "Tomar el tratamiento todos los días a la misma hora."],
    impacto: 20, modificable: true, panel: "presion",
  },
  pas: {
    sujeto: "Tu presión sistólica",
    queEs: "El número de arriba: la presión cuando el corazón se contrae y empuja la sangre.",
    porQueImporta: "Es el número que más se relaciona con el riesgo de infarto y derrame cerebral en adultos.",
    queAyuda: [], fuente: "AHA/ACC 2017", acciones: [], impacto: 20, modificable: true, panel: "presion", derivada: true,
  },
  pad: {
    sujeto: "Tu presión diastólica",
    queEs: "El número de abajo: la presión cuando el corazón descansa entre latidos.",
    porQueImporta: "En adultos jóvenes suele subir primero y también indica cuánto trabajan las arterias.",
    queAyuda: [], fuente: "AHA/ACC 2017", acciones: [], impacto: 18, modificable: true, panel: "presion", derivada: true,
  },
  fc: {
    sujeto: "Tu frecuencia cardiaca",
    queEs: "Cuántas veces late tu corazón por minuto estando en reposo.",
    porQueImporta: "Una frecuencia alta en reposo de forma sostenida se asocia con más riesgo del corazón. Una baja suele ser normal en personas activas y también es esperable con betabloqueadores como el nebivolol; solo merece revisión si da mareo, cansancio extremo o desmayos.",
    queAyuda: [{ texto: "Actividad aeróbica regular: con el tiempo el corazón late más lento en reposo.", fuente: "OMS 2020" }, { texto: "Moderar el café, las bebidas energizantes y el alcohol." }, NO_FUMAR, SUENO],
    comoSeMideBien: ["En reposo de al menos 5 minutos, sentado.", "La mayoría de tensiómetros la muestra junto a la presión (\"pulso\")."],
    fuente: "Valor de referencia clínico habitual en adultos (60–100 lpm).",
    acciones: ["Registrar el pulso junto con la presión.", "Consultar si hay palpitaciones, mareo o desmayo."],
    impacto: 4, modificable: true, panel: "presion",
  },
  imc: {
    sujeto: "Tu IMC",
    queEs: "Relaciona el peso con la estatura (peso ÷ estatura²). Es una forma rápida de estimar si el peso está en un rango saludable; no distingue músculo de grasa, por eso se complementa con la cintura.",
    porQueImporta: "Un IMC en rango de obesidad se asocia con presión alta, azúcar alta, grasas alteradas, apnea del sueño, hígado graso y dolor de articulaciones. No hace falta llegar al peso «ideal» para ganar salud: bajar 5–10 % ya mejora varios de estos valores.",
    queAyuda: [PESO_5, { texto: "Plato saludable: la mitad verduras, un cuarto proteína (pollo, pescado, huevo, legumbres) y un cuarto almidones, mejor integrales.", fuente: "Harvard T.H. Chan, Plato para comer saludable (2011)" }, { texto: "Cambiar gaseosas, jugos y bebidas azucaradas por agua.", fuente: "OMS 2015 (azúcares libres)" }, ACTIVIDAD, SUENO],
    comoSeMideBien: ["Pésate en la mañana, en ayunas y después de ir al baño.", "Con poca ropa, siempre en la misma báscula, sobre piso firme.", "Una vez por semana basta: el peso varía de un día a otro."],
    fuente: "OMS 2000 (clasificación del IMC en adultos).",
    acciones: ["Meta inicial: reducir entre 5 y 10 % del peso en 6 meses.", "Reemplazar las bebidas azucaradas por agua.", "Alcanzar 150 minutos semanales de actividad moderada."],
    impacto: 18, modificable: true, panel: "peso",
  },
  cintura: {
    sujeto: "Tu cintura",
    queEs: "La medida alrededor del abdomen. Refleja la grasa que se acumula dentro de la barriga, alrededor de los órganos.",
    porQueImporta: "La grasa abdominal es la más relacionada con resistencia a la insulina, diabetes, presión alta y enfermedad del corazón, incluso más que el peso total. Para hombres latinoamericanos se usa 90 cm como punto de alerta.",
    queAyuda: [ACTIVIDAD, { texto: "Reducir azúcar, harinas refinadas y alcohol: son los que más se acumulan en el abdomen.", fuente: "OMS 2015 (azúcares libres)" }, PESO_5, SUENO],
    comoSeMideBien: ["De pie, relajado, al final de una exhalación normal.", "Cinta horizontal en el punto medio entre la última costilla y el borde de la cadera (cerca del ombligo).", "Ajustada sin apretar la piel; mide dos veces y promedia."],
    fuente: "IDF 2006 (90 cm para hombres de Latinoamérica); OMS 2008 y NCEP ATP III, 2002 (102 cm).",
    acciones: ["Medir la cintura una vez al mes con la misma técnica.", "Reducir azúcar, harinas refinadas y alcohol.", "Combinar actividad aeróbica con ejercicios de fuerza."],
    impacto: 12, modificable: true, panel: "medidas",
  },
  ica: {
    sujeto: "Tu índice cintura-estatura",
    queEs: "Tu cintura dividida por tu estatura. Regla sencilla: la cintura debería medir menos de la mitad de tu estatura.",
    porQueImporta: "Predice el riesgo del corazón y la diabetes tan bien o mejor que el IMC, porque mira la grasa del abdomen.",
    queAyuda: [ACTIVIDAD, PESO_5],
    fuente: "NICE 2022 (punto de corte 0,5); Ashwell y cols., 2012.",
    acciones: [], impacto: 10, modificable: true, panel: "medidas", derivada: true,
  },
  glucosa: {
    sujeto: "Tu glucosa en ayunas",
    queEs: "El nivel de azúcar en la sangre después de 8 a 12 horas sin comer.",
    porQueImporta: "Entre 100 y 125 indica que el cuerpo empieza a tener dificultad para manejar el azúcar (rango de prediabetes). Es una etapa reversible: con hábitos se puede evitar o retrasar la diabetes. Un valor de 126 o más necesita confirmarse con otra prueba.",
    queAyuda: [{ texto: "Bajar 5–7 % del peso y hacer 150 minutos de actividad por semana redujo cerca de 58 % el paso a diabetes en el estudio DPP.", fuente: "DPP, NEJM 2002; ADA 2025" }, { texto: "Cambiar bebidas azucaradas por agua; preferir granos integrales, legumbres y verduras.", fuente: "ADA 2025" }, SUENO],
    comoSeMideBien: AYUNO,
    fuente: "ADA, Standards of Care in Diabetes 2025.",
    acciones: ["Suspender las bebidas azucaradas.", "Caminar 10 a 15 minutos después de las comidas principales.", "Repetir la glucosa o medir la HbA1c si el médico lo indica."],
    impacto: 14, modificable: true, panel: "glucosa",
  },
  hba1c: {
    sujeto: "Tu hemoglobina glicada (HbA1c)",
    queEs: "Muestra el promedio de azúcar en la sangre de los últimos 2 a 3 meses. No requiere ayuno.",
    porQueImporta: "Complementa la glucosa en ayunas: es más estable y sirve para confirmar o descartar prediabetes y diabetes.",
    queAyuda: [PESO_5, ACTIVIDAD, { texto: "Reducir azúcar y harinas refinadas.", fuente: "ADA 2025" }],
    fuente: "ADA, Standards of Care in Diabetes 2025.",
    acciones: ["Consultar si corresponde repetirla (con prediabetes suele controlarse una vez al año).", "Reducir azúcar y harinas refinadas."],
    impacto: 14, modificable: true, panel: "hba1c",
  },
  colesterol_total: {
    sujeto: "Tu colesterol total",
    queEs: "La suma del colesterol que circula en la sangre (LDL, HDL y otros).",
    porQueImporta: "Da un panorama general, pero en las decisiones pesa más el LDL. Un total algo alto con el LDL en meta preocupa menos.",
    queAyuda: [DASH, { texto: "Menos grasas saturadas: frituras, embutidos, piel del pollo, mantequilla.", fuente: "AHA/ACC 2018" }, ACTIVIDAD],
    comoSeMideBien: AYUNO,
    fuente: "NCEP ATP III, 2002.",
    acciones: ["Preferir preparaciones asadas, horneadas o al vapor en lugar de fritas.", "Repetir el perfil de lípidos en el próximo control."],
    impacto: 6, modificable: true, panel: "lipidos",
  },
  ldl: {
    sujeto: "Tu LDL",
    queEs: "El colesterol «malo»: el que se deposita en las paredes de las arterias y las va estrechando.",
    porQueImporta: "Es el principal objetivo para prevenir infartos. Con presión alta, dislipidemia y estatina, la meta la fija tu médico; en tu resultado de jun 2026 figura una meta menor de 100 mg/dL.",
    queAyuda: [{ texto: "Menos grasas saturadas: frituras, embutidos, piel del pollo, mantequilla.", fuente: "AHA/ACC 2018" }, { texto: "Más fibra soluble: avena, legumbres, frutas.", fuente: "AHA/ACC 2018" }, ACTIVIDAD, { texto: "Tomar la estatina todos los días. Si notas dolores musculares, conversa con tu médico en lugar de suspenderla." }],
    comoSeMideBien: AYUNO,
    fuente: "NCEP ATP III, 2002; AHA/ACC 2018 (colesterol).",
    acciones: ["Tomar la estatina todos los días, como fue formulada.", "Incluir avena, legumbres y pescado."],
    impacto: 14, modificable: true, panel: "lipidos",
  },
  hdl: {
    sujeto: "Tu HDL",
    queEs: "El colesterol «bueno»: ayuda a retirar colesterol de las arterias.",
    porQueImporta: "Por debajo de 40 en hombres protege menos al corazón. Por encima de 60 se considera protector.",
    queAyuda: [ACTIVIDAD, NO_FUMAR, { texto: "Grasas saludables: aceite de oliva, aguacate, nueces.", fuente: "AHA/ACC 2019" }, PESO_5],
    comoSeMideBien: AYUNO,
    fuente: "NCEP ATP III, 2002.",
    acciones: ["Actividad aeróbica la mayoría de los días.", "Incluir aceite de oliva, aguacate y nueces."],
    impacto: 8, modificable: true, panel: "lipidos",
  },
  trigliceridos: {
    sujeto: "Tus triglicéridos", plural: true,
    queEs: "Otro tipo de grasa en la sangre. Suben mucho con el azúcar, las harinas refinadas y el alcohol.",
    porQueImporta: "Altos se asocian con riesgo del corazón y suelen ir de la mano con la grasa abdominal y la resistencia a la insulina. Muy altos (500 o más) pueden inflamar el páncreas.",
    queAyuda: [{ texto: "Reducir azúcar, gaseosas, jugos, dulces y harinas refinadas.", fuente: "AHA 2011" }, { texto: "Limitar el alcohol.", fuente: "AHA 2011 (triglicéridos)" }, { texto: "Pescado graso (sardina, atún, salmón) 2 veces por semana.", fuente: "AHA 2011 (triglicéridos)" }, ACTIVIDAD, PESO_5],
    comoSeMideBien: AYUNO,
    fuente: "NCEP ATP III, 2002; AHA 2011 (triglicéridos).",
    acciones: ["Reducir gaseosas, jugos y dulces.", "Limitar el alcohol.", "Incluir pescado 2 veces por semana."],
    impacto: 10, modificable: true, panel: "lipidos",
  },
  creatinina: {
    sujeto: "Tu creatinina",
    queEs: "Un desecho de los músculos que los riñones eliminan. Si sube, puede indicar que los riñones filtran menos.",
    porQueImporta: "Con ella se calcula la filtración glomerular (TFG), el principal dato de función de los riñones.",
    queAyuda: [{ texto: "Tomar suficiente agua." }, { texto: "Controlar la presión y el azúcar: son los que más dañan los riñones.", fuente: "KDIGO 2024" }, { texto: "No automedicarte con antiinflamatorios (ibuprofeno, naproxeno); pregunta antes a tu médico.", fuente: "KDIGO 2024" }],
    fuente: "Rango de referencia de tu laboratorio (hombre: 0,67–1,17 mg/dL).",
    acciones: ["Comentarlo en el próximo control.", "Evitar la automedicación con antiinflamatorios."],
    impacto: 6, modificable: false, panel: "rinon",
  },
  tfg: {
    sujeto: "Tu filtración renal (TFG)",
    queEs: "Estima cuánta sangre filtran los riñones por minuto. Se calcula con la creatinina, la edad y el sexo (fórmula CKD-EPI).",
    porQueImporta: "Junto con la albúmina en orina, dice cómo están los riñones. La presión alta y la diabetes son sus principales enemigos, por eso se revisa al menos una vez al año. Valores muy altos (más de 130) a veces se ven en personas con obesidad porque los riñones trabajan de más (hiperfiltración): no es una alarma, pero es algo para comentar.",
    queAyuda: [{ texto: "Mantener la presión y el azúcar en meta.", fuente: "KDIGO 2024" }, { texto: "No automedicarte con antiinflamatorios; pregunta antes a tu médico.", fuente: "KDIGO 2024" }, PESO_5],
    fuente: "KDIGO 2024 (categorías G1 a G5).",
    acciones: ["Comentarlo en el próximo control.", "Mantener la presión en meta."],
    impacto: 8, modificable: false, panel: "rinon",
  },
  rac: {
    sujeto: "Tu albúmina en orina (RAC)",
    queEs: "Mide si se escapa albúmina (una proteína) por la orina. Es la señal más temprana de daño en los riñones por presión alta o diabetes.",
    porQueImporta: "Si sube, indica que los filtros del riñón se están afectando, a veces años antes de que cambie la creatinina.",
    queAyuda: [{ texto: "Mantener la presión y el azúcar en meta.", fuente: "KDIGO 2024" }, SAL],
    comoSeMideBien: ["Mejor con la primera orina de la mañana.", "Evita el ejercicio intenso el día anterior.", "No la tomes con fiebre o infección urinaria."],
    fuente: "KDIGO 2024 (categorías A1 a A3).",
    acciones: ["Comentarlo en el próximo control.", "Mantener la presión en meta."],
    impacto: 8, modificable: false, panel: "rinon",
  },
  microalbuminuria: {
    sujeto: "Tu microalbuminuria",
    queEs: "La cantidad de albúmina en una muestra de orina. Es menos precisa que la RAC porque depende de qué tan concentrada esté la orina.",
    porQueImporta: "Sirve como tamizaje de daño renal temprano; se interpreta mejor junto con la RAC.",
    queAyuda: [{ texto: "Mantener la presión y el azúcar en meta.", fuente: "KDIGO 2024" }],
    fuente: "Rango de referencia de tu laboratorio (hasta 20 mg/L).",
    acciones: ["Comentarlo en el próximo control."],
    impacto: 4, modificable: false, panel: "rinon",
  },
  creatinuria: {
    sujeto: "Tu creatinuria",
    queEs: "La creatinina presente en la orina. Se usa sobre todo para calcular la RAC.",
    porQueImporta: "Por sí sola tiene poca importancia: indica qué tan concentrada estaba la muestra.",
    queAyuda: [{ texto: "Tomar suficiente agua." }],
    fuente: "Rango de referencia de tu laboratorio (40–278 mg/dL).",
    acciones: ["Comentarlo en el próximo control."],
    impacto: 1, modificable: false, panel: "rinon",
  },
  hemoglobina: {
    sujeto: "Tu hemoglobina",
    queEs: "La proteína de los glóbulos rojos que lleva el oxígeno a todo el cuerpo. Baja indica anemia.",
    porQueImporta: "La anemia causa cansancio y falta de aire; una hemoglobina alta puede verse con el cigarrillo o la apnea del sueño.",
    queAyuda: [{ texto: "Alimentación variada con hierro: carnes, legumbres, verduras de hoja verde." }, NO_FUMAR],
    fuente: "Rango de referencia habitual de laboratorio (hombre adulto).",
    acciones: ["Comentarlo en el próximo control."], impacto: 3, modificable: false, panel: "hemograma",
  },
  hematocrito: {
    sujeto: "Tu hematocrito",
    queEs: "El porcentaje de la sangre formado por glóbulos rojos.",
    porQueImporta: "Se mueve junto con la hemoglobina; ayuda a detectar anemia o deshidratación.",
    queAyuda: [{ texto: "Tomar suficiente agua y comer variado." }],
    fuente: "Rango de referencia habitual de laboratorio (hombre adulto).",
    acciones: ["Comentarlo en el próximo control."], impacto: 2, modificable: false, panel: "hemograma",
  },
  plaquetas: {
    sujeto: "Tus plaquetas", plural: true,
    queEs: "Células pequeñas que ayudan a que la sangre coagule cuando hay una herida.",
    porQueImporta: "Muy bajas aumentan el riesgo de sangrado; muy altas, de coágulos.",
    queAyuda: [{ texto: "Suelen depender poco de los hábitos; se revisan en el hemograma de control." }],
    fuente: "Rango de referencia habitual de laboratorio (adulto).",
    acciones: ["Comentarlo en el próximo control."], impacto: 2, modificable: false, panel: "hemograma",
  },
  leucocitos: {
    sujeto: "Tus leucocitos", plural: true,
    queEs: "Los glóbulos blancos: las defensas del cuerpo contra infecciones.",
    porQueImporta: "Suben con infecciones o inflamación y bajan con algunas enfermedades o medicamentos.",
    queAyuda: [{ texto: "Suelen depender poco de los hábitos; se revisan en el hemograma de control." }],
    fuente: "Rango de referencia habitual de laboratorio (adulto).",
    acciones: ["Comentarlo en el próximo control."], impacto: 2, modificable: false, panel: "hemograma",
  },
};

export const INFO = Object.fromEntries(
  (Object.keys(INFO_BASE) as MetricaId[]).map((m) => [m, { ...INFO_BASE[m], ...RIESGO[m] }]),
) as Record<MetricaId, InfoMetrica>;

/* ─── Rango según edad y sexo ───────────────────────────────────────────── */

export interface RangoPersona {
  /** Referencia en texto según el sexo ("menor de 90 cm (hombre)"). */
  referencia: string;
  /** Contexto del rango ("Rango para hombres adultos (tu edad: 27 años)"). */
  contexto: string;
  /** Versión corta para filas ("hombres adultos", "todos los adultos"). */
  corto: string;
  /** Datos útiles que sí cambian con la edad (TFG esperada, zonas de pulso). */
  segunEdad: string[];
}

export function rangoPersona(m: MetricaId, ctx: Contexto = {}): RangoPersona {
  const sexo = ctx.sexo ?? "M";
  const tuEdad = ctx.edad != null ? ` (tu edad: ${ctx.edad} años)` : "";
  const quien = sexo === "F" ? "mujeres adultas" : "hombres adultos";
  const dep = DEPENDE[m];
  const segunEdad: string[] = [];
  let contexto: string;
  let corto: string;
  if (dep === "sexo") {
    contexto = `Rango para ${quien}${tuEdad}. En adultos no cambia con la edad.`;
    corto = quien;
  } else {
    contexto = `Este rango es el mismo para todos los adultos${tuEdad}.`;
    corto = "todos los adultos";
  }
  if (m === "imc") {
    contexto = `Tabla de la OMS para adultos (18 años o más)${tuEdad}: es la misma para todos los adultos.`;
    if (ctx.edad != null && ctx.edad < 18) segunEdad.push("Antes de los 18 años el IMC se interpreta con tablas por edad y sexo, no con esta tabla.");
  }
  if (m === "tfg") {
    contexto = `La categoría (G1 a G5) es la misma para todos los adultos${tuEdad}, pero lo esperado cambia con la edad.`;
    corto = "adultos · varía con la edad";
    if (ctx.edad != null && ctx.edad >= 20 && ctx.edad < 30) segunEdad.push("Entre los 20 y 29 años el promedio ronda 116 mL/min/1,73 m².");
    else segunEdad.push("En adultos jóvenes (20–29 años) el promedio ronda 116 mL/min/1,73 m².");
    segunEdad.push("Con los años baja de forma natural: cerca de 1 punto por año desde los 40.");
  }
  if (m === "fc" && ctx.edad != null) {
    const max = 220 - ctx.edad;
    const z = (f: number) => Math.round(max * f);
    contexto = `El rango en reposo (60–100) es el mismo para todos los adultos${tuEdad}.`;
    corto = "todos los adultos";
    segunEdad.push(`Frecuencia cardiaca máxima estimada: 220 − ${ctx.edad} = ${max} lpm.`);
    segunEdad.push(`Zona de ejercicio moderado (50–70 %): unos ${z(0.5)}–${z(0.7)} lpm, útil como guía en el gimnasio.`);
    if (ctx.betabloqueador) segunEdad.push(`${ctx.betabloqueador} es un betabloqueador: baja la frecuencia, así que estas zonas pueden no aplicarte. Pregúntale a tu médico cómo guiar el esfuerzo (por ejemplo, por sensación de esfuerzo).`);
  }
  return { referencia: referenciaDe(m, sexo), contexto, corto, segunEdad };
}

/* ─── Formato ────────────────────────────────────────────────────────────── */

const FIJOS = new Set<MetricaId>(["imc", "ica", "hba1c", "hemoglobina"]);

export function fValorMetrica(m: MetricaId, v: number) {
  const d = RANGOS[m].decimales;
  return v.toLocaleString("es-CO", { maximumFractionDigits: d, minimumFractionDigits: FIJOS.has(m) ? d : 0 });
}

const MESES = ["ene", "feb", "mar", "abr", "may", "jun", "jul", "ago", "sep", "oct", "nov", "dic"];
const fCorta = (iso: string) => {
  const [y, mo, d] = iso.split("-").map(Number);
  return d ? `${d} ${MESES[mo - 1]} ${y}` : `${MESES[mo - 1]} ${y}`;
};
const fMes = (iso: string) => { const [y, mo] = iso.split("-").map(Number); return `${MESES[mo - 1]} ${y}`; };
/** Primera letra en minúscula ("Obesidad grado II" → "obesidad grado II"). */
const minus = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

export function hace(dias: number) {
  if (dias <= 0) return "hoy";
  if (dias === 1) return "ayer";
  if (dias < 60) return `hace ${dias} días`;
  const meses = Math.round(dias / 30.44);
  if (meses < 18) return `hace ${meses} ${meses === 1 ? "mes" : "meses"}`;
  const a = Math.round((dias / 365.25) * 2) / 2;
  return `hace ${String(a).replace(".", ",")} años`;
}

/* ─── interpretar ────────────────────────────────────────────────────────── */

export type ValorPA = { sis: number; dia: number };

export interface Interpretacion {
  banda: Banda;
  nivel: Nivel;
  /** Frase-resumen en lenguaje simple. */
  explicacion: string;
  /** 0–1 en la escala de la barra (para la presión, la sistólica). */
  posicion: number;
  /** Solo presión: posición de cada barra. */
  posiciones?: { pas: number; pad: number };
}

const COMENTARIO: Record<Nivel, string> = {
  optimo: "dentro del rango recomendado.",
  aceptable: "dentro de un rango aceptable.",
  atencion: "fuera del rango recomendado; conviene vigilarlo y mejorarlo.",
  alto: "claramente fuera del rango recomendado; es prioritario.",
  critico: "valor de alarma; requiere consulta médica pronto.",
};

function comentario(m: MetricaId, banda: Banda, v: number, ctx: Contexto, pa?: ValorPA): string {
  if (m === "presion" && pa) {
    if (banda.nivel === "critico") return "valor de alarma. Si tienes síntomas, ve a urgencias.";
    const enMeta = pa.sis < 130 && pa.dia < 80;
    if (ctx.antihipertensivo) return enMeta ? "dentro de la meta habitual en tratamiento (menor de 130/80)." : "por encima de la meta habitual en tratamiento (menor de 130/80).";
    return enMeta && banda.nivel !== "optimo" ? "conviene vigilarla." : COMENTARIO[banda.nivel];
  }
  if (m === "fc" && v < 60) {
    return ctx.betabloqueador
      ? `esperable con ${ctx.betabloqueador} (un betabloqueador que baja el pulso), salvo que tengas mareo o desmayos.`
      : "puede ser normal en personas activas; si tienes mareo o desmayos, consulta.";
  }
  if (m === "tfg" && v > 130) return "no es una alarma; en personas con obesidad puede reflejar que los riñones trabajan de más (hiperfiltración). Algo para comentar en tu control.";
  if (m === "ldl" && ctx.metaLdl != null && banda.nivel !== "alto") {
    return v < ctx.metaLdl
      ? `dentro de la meta de menos de ${ctx.metaLdl} que figura en tu resultado.`
      : `por encima de la meta de menos de ${ctx.metaLdl} que figura en tu resultado.`;
  }
  if (m === "glucosa" && banda.nivel === "alto") return "un solo valor no confirma diabetes: se necesita otra prueba. Coméntalo con tu médico.";
  if (m === "hdl" && banda.nivel === "aceptable") return "por encima de 60 protegería más.";
  if (m === "creatinina" && v < 0.67) return "suele deberse a menos masa muscular y rara vez preocupa; coméntalo en tu control.";
  return COMENTARIO[banda.nivel];
}

export function interpretar(metrica: MetricaId, valor: number | ValorPA, ctx: Contexto = {}): Interpretacion {
  const info = INFO[metrica];
  const verbo = info.plural ? "están" : "está";
  if (typeof valor !== "number") {
    const banda = clasificarPresion(valor.sis, valor.dia);
    return {
      banda, nivel: banda.nivel,
      explicacion: `${info.sujeto} ${verbo} ${banda.frase}: ${comentario("presion", banda, valor.sis, ctx, valor)}`,
      posicion: posicionEn("pas", valor.sis),
      posiciones: { pas: posicionEn("pas", valor.sis), pad: posicionEn("pad", valor.dia) },
    };
  }
  const banda = bandaDe(metrica, valor, ctx.sexo);
  return {
    banda, nivel: banda.nivel,
    explicacion: `${info.sujeto} ${verbo} ${banda.frase}: ${comentario(metrica, banda, valor, ctx)}`,
    posicion: posicionEn(metrica, valor),
  };
}

/* ─── Hallazgos ──────────────────────────────────────────────────────────── */

export type Tendencia = "mejora" | "empeora" | "igual";

export interface Hallazgo extends Interpretacion {
  metrica: MetricaId;
  categoria: CategoriaId;
  nombre: string;
  unidad: string;
  valor: number;
  /** Solo presión: diastólica. */
  dia?: number;
  /** Valor formateado ("149/93", "38,0"). */
  texto: string;
  fecha: string;
  dias: number;
  desactualizado: boolean;
  porVerificar: boolean;
  /** Detalle del origen ("Promedio de 3 tomas", "112,5 kg · 1,72 m"). */
  detalle?: string;
  anterior?: { valor: number; dia?: number; texto: string; fecha: string };
  tendencia?: Tendencia;
  /** Mayor = más urgente. 0 si no es un problema. */
  prioridad: number;
  /** Mensaje de alarma (nivel crítico y dato reciente). */
  alarma?: string;
  /** Sexo con el que se eligieron las bandas. */
  sexo: Sexo;
  /** Referencia y contexto según edad y sexo. */
  rango: RangoPersona;
  /** Nota sobria ligada a otro dato del usuario (p. ej. una lectura de ECG). */
  notaPersonal?: string;
}

export interface EstadoSalud {
  perfil: Perfil;
  mediciones: Medicion[];
  laboratorios: Laboratorio[];
  medicamentos: Medicamento[];
  estudios?: Estudio[];
}

const ALARMA: Partial<Record<MetricaId, (v: number) => string>> = {
  presion: () => "Presión en rango de crisis (180/120 o más). Si tienes dolor de pecho, falta de aire, dolor de cabeza fuerte, visión borrosa, debilidad o dificultad para hablar, ve a urgencias ya. Si no tienes síntomas, repite la toma tras 5 minutos de reposo y comunícate hoy con tu médico.",
  glucosa: (v) => v < 70
    ? "Glucosa baja (menos de 70). Si tienes temblor, sudor, confusión o mareo, toma algo con azúcar y consulta. Coméntalo con tu médico."
    : "Glucosa muy alta (250 o más). Consulta pronto, sobre todo si tienes mucha sed, orinas mucho o te sientes mal.",
  trigliceridos: () => "Triglicéridos muy altos (500 o más): aumentan el riesgo de inflamación del páncreas. Consulta pronto con tu médico.",
  tfg: () => "Filtración renal muy baja. Consulta pronto con tu médico.",
};

const numero = (v: number | string): number | null => {
  if (typeof v === "number") return Number.isFinite(v) ? v : null;
  const n = parseFloat(v.replace(/\s/g, "").replace(",", "."));
  return Number.isFinite(n) ? n : null;
};

/** Distancia al rango óptimo (0 si está dentro). Para métricas "rango". */
function distanciaOptima(m: MetricaId, v: number) {
  const bs = RANGOS[m].bandas;
  let desde = -Infinity;
  let min = Infinity;
  for (const x of bs) {
    const hasta = x.hasta ?? Infinity;
    if (x.nivel === "optimo") {
      if (v >= desde && v <= hasta) return 0;
      min = Math.min(min, Math.abs(v - desde), Math.abs(v - hasta));
    }
    desde = hasta;
  }
  return min;
}

export function tendenciaDe(m: MetricaId, actual: number, anterior: number, diaAct?: number, diaAnt?: number): Tendencia {
  const dir = RANGOS[m].direccion;
  const a = m === "presion" ? actual + (diaAct ?? 0) : actual;
  const p = m === "presion" ? anterior + (diaAnt ?? 0) : anterior;
  if (dir === "rango") {
    const [lo, hi] = RANGOS[m].escala;
    const d1 = distanciaOptima(m, a), d0 = distanciaOptima(m, p);
    if (Math.abs(d1 - d0) < (hi - lo) * 0.02) return "igual";
    return d1 < d0 ? "mejora" : "empeora";
  }
  if (Math.abs(a - p) < Math.abs(p) * 0.02) return "igual";
  const sube = a > p;
  return (dir === "subir") === sube ? "mejora" : "empeora";
}

function calcularPrioridad(h: Pick<Hallazgo, "metrica" | "nivel" | "porVerificar" | "desactualizado">) {
  if (!esProblema(h.nivel)) return 0;
  const info = INFO[h.metrica];
  return NIVEL_NUM[h.nivel] * 30 + info.impacto + (info.modificable ? 10 : 0) - (h.porVerificar ? 5 : 0) - (h.desactualizado ? 3 : 0);
}

interface Crudo { valor: number; dia?: number; fecha: string; porVerificar?: boolean; detalle?: string }

function armar(m: MetricaId, act: Crudo, ant: Crudo | undefined, ctx: Contexto, hoy: string): Hallazgo {
  const def = RANGOS[m];
  const it = interpretar(m, m === "presion" ? { sis: act.valor, dia: act.dia! } : act.valor, ctx);
  const dias = differenceInCalendarDays(parseISO(hoy), parseISO(act.fecha.length === 7 ? act.fecha + "-01" : act.fecha));
  const texto = m === "presion" ? `${act.valor}/${act.dia}` : fValorMetrica(m, act.valor);
  const base = {
    ...it, metrica: m, categoria: categoriaDe(m), nombre: def.nombre, unidad: def.unidad,
    valor: act.valor, dia: act.dia, texto, fecha: act.fecha, dias,
    desactualizado: dias > def.vigenciaDias, porVerificar: !!act.porVerificar, detalle: act.detalle,
    anterior: ant ? { valor: ant.valor, dia: ant.dia, fecha: ant.fecha, texto: m === "presion" ? `${ant.valor}/${ant.dia}` : fValorMetrica(m, ant.valor) } : undefined,
    tendencia: ant ? tendenciaDe(m, act.valor, ant.valor, act.dia, ant.dia) : undefined,
  };
  const alarma = it.nivel === "critico" && !base.desactualizado ? ALARMA[m]?.(act.valor) : undefined;
  return { ...base, alarma, sexo: ctx.sexo ?? "M", rango: rangoPersona(m, ctx), prioridad: calcularPrioridad(base) };
}

/** Hallazgo para un valor suelto (p. ej. una celda de Exámenes o un registro de Mediciones), sin tendencia. */
export function hallazgoDeValor(m: MetricaId, valor: number | ValorPA, fecha: string, opts: { ctx?: Contexto; porVerificar?: boolean; detalle?: string; hoy?: string } = {}): Hallazgo {
  const crudo: Crudo = typeof valor === "number"
    ? { valor, fecha, porVerificar: opts.porVerificar, detalle: opts.detalle }
    : { valor: valor.sis, dia: valor.dia, fecha, porVerificar: opts.porVerificar, detalle: opts.detalle };
  return armar(m, crudo, undefined, opts.ctx ?? {}, opts.hoy ?? hoyLocal());
}

const hoyLocal = () => {
  const d = new Date();
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
};

/** Promedio por día de un campo de mediciones: [{fecha, valor, n, porVerificar}] ascendente. */
function porDia(ms: Medicion[], campo: "fc") {
  const g = new Map<string, Medicion[]>();
  ms.filter((x) => x[campo] != null).forEach((x) => g.set(x.fecha, [...(g.get(x.fecha) ?? []), x]));
  return [...g.entries()].sort(([a], [b]) => a.localeCompare(b)).map(([fecha, xs]) => ({
    fecha, valor: Math.round(xs.reduce((s, x) => s + x[campo]!, 0) / xs.length), n: xs.length, porVerificar: xs.some((x) => x.porVerificar),
  }));
}

/** Último valor de cada métrica con su interpretación, tendencia y prioridad. */
/** Contexto con medicamentos, metas y la edad calculada con la fecha de hoy (no fija). */
export function contextoCompleto(estado: EstadoSalud, hoy = hoyLocal()): Contexto {
  return {
    ...contextoDe(estado.medicamentos, estado.laboratorios),
    edad: estado.perfil.nacimiento ? edadDe(estado.perfil.nacimiento, new Date(hoy + "T00:00:00")) : undefined,
    sexo: estado.perfil.sexo,
  };
}

/** Nota sobria si un estudio menciona hipertrofia (lo que la presión alta sostenida puede causar). */
function notaHipertrofia(estudios: Estudio[] = []): string | undefined {
  const e = [...estudios].sort((a, b) => b.fecha.localeCompare(a.fecha)).find((x) => /hipertrofia/i.test(x.hallazgo));
  if (!e) return undefined;
  const automatica = /autom[aá]tica/i.test(e.hallazgo);
  return `En tu ${e.tipo.toLowerCase()} del ${fCorta(e.fecha)}, ${automatica ? "la lectura automática del equipo (solo referencial) mencionó una posible hipertrofia por voltaje; la lectura médica no la mencionó" : "se mencionó una posible hipertrofia"}. Eso no confirma que la tengas, pero el engrosamiento del corazón es justo lo que se vigila cuando la presión sigue alta: es una buena pregunta para tu médico.`;
}

export function evaluarTodo(estado: EstadoSalud, hoy = hoyLocal()): Hallazgo[] {
  const { perfil, mediciones, laboratorios } = estado;
  const ctx = contextoCompleto(estado, hoy);
  const out: Hallazgo[] = [];

  // Presión: promedio de las tomas del último día (ultimaPA) frente al día anterior con tomas.
  const pa = ultimaPA(mediciones);
  if (pa) {
    const delDia = mediciones.filter((x) => x.fecha === pa.fecha && x.paSis != null);
    const prev = ultimaPA(mediciones.filter((x) => x.fecha < pa.fecha));
    out.push(armar("presion",
      { valor: pa.sis, dia: pa.dia, fecha: pa.fecha, porVerificar: delDia.some((x) => x.porVerificar), detalle: pa.tomas > 1 ? `Promedio de ${pa.tomas} tomas` : "Una sola toma" },
      prev ? { valor: prev.sis, dia: prev.dia, fecha: prev.fecha } : undefined, ctx, hoy));
    const nota = notaHipertrofia(estado.estudios);
    if (nota) out[out.length - 1].notaPersonal = nota;
  }

  const fcs = porDia(mediciones, "fc");
  const fcU = fcs.at(-1);
  if (fcU) {
    const fcA = fcs.at(-2);
    out.push(armar("fc", { ...fcU, detalle: fcU.n > 1 ? `Promedio de ${fcU.n} tomas` : undefined }, fcA, ctx, hoy));
  }

  // IMC: último peso con la estatura del perfil.
  const pesos = [...mediciones].filter((x) => x.pesoKg != null).sort((a, b) => a.fecha.localeCompare(b.fecha));
  const pU = ultimo(mediciones, "pesoKg");
  if (pU?.pesoKg != null && perfil.estaturaM) {
    const pA = [...pesos].reverse().find((x) => x.fecha < pU.fecha);
    const v = (kg: number) => Math.round(imc(kg, perfil.estaturaM) * 100) / 100;
    out.push(armar("imc",
      { valor: v(pU.pesoKg), fecha: pU.fecha, porVerificar: pU.porVerificar, detalle: `${fValor1(pU.pesoKg)} kg · ${fValor2(perfil.estaturaM)} m` },
      pA ? { valor: v(pA.pesoKg!), fecha: pA.fecha } : undefined, ctx, hoy));
  }

  const cU = ultimo(mediciones, "cinturaCm");
  if (cU?.cinturaCm != null) {
    const cA = [...mediciones].filter((x) => x.cinturaCm != null && x.fecha < cU.fecha).sort((a, b) => b.fecha.localeCompare(a.fecha))[0];
    out.push(armar("cintura", { valor: cU.cinturaCm, fecha: cU.fecha, porVerificar: cU.porVerificar }, cA ? { valor: cA.cinturaCm!, fecha: cA.fecha } : undefined, ctx, hoy));
    if (perfil.estaturaM) {
      const r = (c: number) => Math.round(cinturaAltura(c, perfil.estaturaM) * 1000) / 1000;
      out.push(armar("ica",
        { valor: r(cU.cinturaCm), fecha: cU.fecha, porVerificar: cU.porVerificar, detalle: `${cU.cinturaCm} cm ÷ ${Math.round(perfil.estaturaM * 100)} cm` },
        cA ? { valor: r(cA.cinturaCm!), fecha: cA.fecha } : undefined, ctx, hoy));
    }
  }

  // Laboratorios: último y penúltimo valor numérico por analito.
  const labs = [...laboratorios].sort((a, b) => a.fecha.localeCompare(b.fecha));
  for (const c of CATEGORIAS) {
    for (const m of c.metricas) {
      if (m === "presion" || m === "fc" || m === "imc" || m === "cintura" || m === "ica") continue;
      const serie: Crudo[] = [];
      for (const l of labs) {
        const r = l.resultados.find((x) => x.analito === m);
        const n = r ? numero(r.valor) : null;
        if (r && n != null) serie.push({ valor: n, fecha: l.fecha, porVerificar: !!r.porVerificar || /verificar/i.test(r.interpretacion ?? "") });
      }
      const u = serie.at(-1);
      if (u) out.push(armar(m, u, serie.at(-2), ctx, hoy));
    }
  }
  return out;
}

const fValor1 = (n: number) => n.toLocaleString("es-CO", { maximumFractionDigits: 1 });
const fValor2 = (n: number) => n.toLocaleString("es-CO", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Hallazgos a trabajar (atención o peor), de mayor a menor prioridad, sin métricas derivadas. */
export function prioridades(hs: Hallazgo[]) {
  return hs.filter((h) => h.prioridad > 0 && !INFO[h.metrica].derivada).sort((a, b) => b.prioridad - a.prioridad);
}

/** Pregunta sugerida para el médico a partir de un hallazgo. */
export function preguntaPara(h: Hallazgo): string {
  const f = fCorta(h.fecha);
  switch (h.metrica) {
    case "presion": return `Mi presión promedio fue ${h.texto} mmHg el ${f}. ¿Cuál es mi meta de presión y cómo vamos con el tratamiento actual?`;
    case "imc": return `Mi IMC es ${h.texto} (rango de ${minus(h.banda.etiqueta)}). ¿Qué plan para bajar de peso me recomienda y con qué apoyo (nutrición, actividad física)?`;
    case "cintura": return `Mi cintura mide ${h.texto} cm. ¿Qué meta de cintura me recomienda y cómo la vigilamos?`;
    case "glucosa": return `Mi glucosa en ayunas fue ${h.texto} mg/dL (${f}). ¿Conviene repetirla o hacer una hemoglobina glicada (HbA1c)?`;
    case "hba1c": return `Mi HbA1c fue ${h.texto} %. ¿Cada cuánto debo repetirla?`;
    case "trigliceridos": return `Mis triglicéridos fueron ${h.texto} mg/dL (${fMes(h.fecha)}). ¿Cuándo repito el perfil de lípidos y qué cambios de alimentación me ayudan más?`;
    case "colesterol_total": return `Mi colesterol total fue ${h.texto} mg/dL. Con mi LDL actual, ¿es algo que deba vigilar?`;
    case "ldl": return `Mi LDL fue ${h.texto} mg/dL. ¿Cuál es mi meta de LDL?`;
    case "hdl": return `Mi HDL fue ${h.texto} mg/dL. ¿Qué me recomienda para subirlo?`;
    case "fc": return `Mi pulso en reposo fue ${h.texto} lpm. ¿Es esperable con mi tratamiento?`;
    case "tfg": return `Mi filtración renal (TFG) fue ${h.texto}. ¿Hay que vigilar hiperfiltración por el peso?`;
    default: return `${INFO[h.metrica].sujeto.replace(/^Tus? /, (x) => (x === "Tus " ? "Mis " : "Mi "))} ${INFO[h.metrica].plural ? "fueron" : "fue"} ${h.texto} ${h.unidad} (${minus(h.banda.etiqueta)}). ¿Qué significa en mi caso?`;
  }
}

/* ─── Datos desactualizados o por verificar ─────────────────────────────── */

const PANEL: Record<string, { nombre: string; sujeto: string; accion: string }> = {
  presion: { nombre: "Presión y pulso", sujeto: "Tu última presión registrada", accion: "Conviene medirla de nuevo en casa con técnica correcta." },
  peso: { nombre: "Peso", sujeto: "Tu último peso", accion: "Conviene pesarse de nuevo." },
  medidas: { nombre: "Cintura", sujeto: "Tu última medida de cintura", accion: "Conviene medirla de nuevo." },
  glucosa: { nombre: "Glucosa en ayunas", sujeto: "Tu última glucosa en ayunas", accion: "Conviene solicitar control en la próxima cita." },
  hba1c: { nombre: "Hemoglobina glicada (HbA1c)", sujeto: "Tu última HbA1c", accion: "Conviene consultar si corresponde repetirla." },
  lipidos: { nombre: "Perfil de lípidos", sujeto: "Tu último perfil de lípidos", accion: "Conviene solicitar control." },
  rinon: { nombre: "Función renal", sujeto: "Tu último control renal", accion: "Conviene solicitar control." },
  hemograma: { nombre: "Hemograma", sujeto: "Tu último hemograma", accion: "Conviene solicitar control en la próxima cita." },
};

/** Nombre corto en minúscula para listas ("HDL, triglicéridos y colesterol total"). */
const CORTO: Partial<Record<MetricaId, string>> = {
  ldl: "LDL", hdl: "HDL", trigliceridos: "triglicéridos", colesterol_total: "colesterol total",
  hemoglobina: "hemoglobina", hematocrito: "hematocrito", plaquetas: "plaquetas", leucocitos: "leucocitos",
  creatinina: "creatinina", tfg: "TFG", rac: "RAC", microalbuminuria: "microalbuminuria", creatinuria: "creatinuria",
};
const enLista = (xs: string[]) => (xs.length > 1 ? `${xs.slice(0, -1).join(", ")} y ${xs.at(-1)}` : xs[0]);

export interface Pendiente { id: string; tipo: "desactualizado" | "verificar"; titulo: string; texto: string; metricas: MetricaId[] }

export function pendientes(hs: Hallazgo[]): Pendiente[] {
  const out: Pendiente[] = [];
  // Por verificar: uno por dato.
  for (const h of hs) {
    if (!h.porVerificar || INFO[h.metrica].derivada) continue;
    const esPeso = h.metrica === "imc";
    out.push({
      id: `v-${h.metrica}`, tipo: "verificar", metricas: [h.metrica],
      titulo: esPeso ? "Peso por verificar" : `${h.nombre}: por verificar`,
      texto: esPeso
        ? `El peso del ${fCorta(h.fecha)}${h.detalle ? ` (${h.detalle.split(" · ")[0]})` : ""} está marcado por verificar. Conviene confirmarlo con el documento original o con un nuevo pesaje antes de sacar conclusiones.`
        : `El dato de ${h.nombre.toLowerCase()} (${h.texto} ${h.unidad}, ${fCorta(h.fecha)}) está marcado por verificar. Conviene confirmarlo con el documento original o en el próximo control antes de sacar conclusiones.`,
    });
  }
  // Desactualizados: agrupados por examen/panel.
  const grupos = new Map<string, Hallazgo[]>();
  for (const h of hs) {
    if (!h.desactualizado || INFO[h.metrica].derivada) continue;
    const p = INFO[h.metrica].panel;
    grupos.set(p, [...(grupos.get(p) ?? []), h]);
  }
  for (const [p, xs] of grupos) {
    const masNuevo = xs.reduce((a, b) => (b.fecha > a.fecha ? b : a));
    const info = PANEL[p] ?? { nombre: masNuevo.nombre, sujeto: `Tu último dato de ${masNuevo.nombre.toLowerCase()}`, accion: "Conviene solicitar control." };
    const cortos = xs.map((x) => CORTO[x.metrica]).filter((x): x is string => !!x);
    const cuales = cortos.length === xs.length && (p === "lipidos" || p === "hemograma" || p === "rinon") ? ` (${enLista(cortos)})` : "";
    out.push({
      id: `d-${p}`, tipo: "desactualizado", metricas: xs.map((x) => x.metrica),
      titulo: info.nombre,
      texto: `${info.sujeto}${cuales} es de ${fMes(masNuevo.fecha)}, ${hace(masNuevo.dias)}. ${info.accion}`,
    });
  }
  return out;
}

/* ─── Patrones combinados ───────────────────────────────────────────────── */

export interface CriterioSM { id: string; nombre: string; umbral: string; cumple: boolean | null; detalle: string }

/**
 * Síndrome metabólico — criterios armonizados 2009 (IDF/AHA/NHLBI), cintura de 90 cm para
 * hombres latinoamericanos. Usa el último dato de cada criterio (aunque esté desactualizado).
 */
export function sindromeMetabolico(hs: Hallazgo[], ctx: Contexto) {
  const h = (m: MetricaId) => hs.find((x) => x.metrica === m);
  const cin = h("cintura"), tg = h("trigliceridos"), hdl = h("hdl"), pa = h("presion"), glu = h("glucosa");
  const umbralCin = ctx.sexo === "F" ? 80 : 90;
  const umbralHdl = ctx.sexo === "F" ? 50 : 40;
  const dato = (x?: Hallazgo) => (x ? `${x.texto} ${x.unidad} (${fMes(x.fecha)})` : "Sin dato");
  const criterios: CriterioSM[] = [
    // Cintura: 90 cm en hombres y 80 cm en mujeres de Latinoamérica (IDF).
    { id: "cintura", nombre: "Cintura", umbral: `${umbralCin} cm o más`, cumple: cin ? cin.valor >= umbralCin : null, detalle: dato(cin) },
    { id: "tg", nombre: "Triglicéridos", umbral: "150 mg/dL o más", cumple: tg ? tg.valor >= 150 : null, detalle: dato(tg) },
    { id: "hdl", nombre: "HDL", umbral: `menos de ${umbralHdl} mg/dL`, cumple: hdl ? hdl.valor < umbralHdl : null, detalle: dato(hdl) },
    {
      id: "pa", nombre: "Presión", umbral: "130/85 o más, o tratamiento para la presión",
      cumple: pa ? pa.valor >= 130 || (pa.dia ?? 0) >= 85 || !!ctx.antihipertensivo : ctx.antihipertensivo ? true : null,
      detalle: [pa ? `${pa.texto} mmHg (${fMes(pa.fecha)})` : null, ctx.antihipertensivo ? "en tratamiento" : null].filter(Boolean).join(" · ") || "Sin dato",
    },
    { id: "glucosa", nombre: "Glucosa en ayunas", umbral: "100 mg/dL o más", cumple: glu ? glu.valor >= 100 : null, detalle: dato(glu) },
  ];
  const cumple = criterios.filter((c) => c.cumple).length;
  const sinDato = criterios.filter((c) => c.cumple == null).length;
  return {
    criterios, cumple, sinDato, compatible: cumple >= 3,
    texto: cumple >= 3
      ? `Cumples ${cumple} de 5 criterios: compatible con síndrome metabólico. Coméntalo con tu médico.`
      : `Cumples ${cumple} de 5 criterios${sinDato ? ` (${sinDato} sin dato)` : ""}: por ahora no es compatible con síndrome metabólico (se necesitan 3).`,
    fuente: "Criterios armonizados 2009 (IDF, AHA/NHLBI); cintura de 90 cm para hombres de Latinoamérica.",
    siNoSeControla: "Este conjunto de señales aproximadamente duplica el riesgo cardiovascular y multiplica cerca de 5 veces el riesgo de diabetes tipo 2.",
    loBueno: { texto: "Mejora con los mismos hábitos: cada criterio que vuelve a su rango reduce el riesgo (actividad física, alimentación, pérdida de peso y sueño).", fuente: "Alberti y cols., Circulation 2009" },
  };
}

/** Riesgo cardiometabólico agregado: solo texto sencillo (no se calcula un puntaje a 10 años). */
export function riesgoAgregado(hs: Hallazgo[]): string | null {
  const nombres: Partial<Record<MetricaId, string>> = {
    presion: "presión por encima de la meta", imc: "peso en rango de obesidad", cintura: "grasa abdominal",
    glucosa: "azúcar en rango de prediabetes", hba1c: "azúcar en rango de prediabetes", trigliceridos: "triglicéridos altos",
    hdl: "HDL bajo", ldl: "LDL por encima de la meta",
  };
  const vistos = new Set<string>();
  for (const h of prioridades(hs)) {
    let n = nombres[h.metrica];
    if (!n) continue;
    if (h.metrica === "imc" && !h.banda.etiqueta.startsWith("Obesidad")) n = "sobrepeso";
    if ((h.metrica === "glucosa" || h.metrica === "hba1c") && h.banda.etiqueta !== "Rango de prediabetes") n = "azúcar alta";
    vistos.add(n);
  }
  const l = [...vistos];
  if (l.length < 2) return null;
  return `Se suman varios factores de riesgo cardiometabólico: ${enLista(l)}. Su efecto es acumulativo. Los mismos hábitos (actividad física, alimentación, sueño y adherencia al tratamiento) actúan sobre todos ellos a la vez.`;
}

/* ─── Panorama (lo que consume la pantalla "Mi salud") ───────────────────── */

export function panorama(estado: EstadoSalud, hoy = hoyLocal()) {
  const hallazgos = evaluarTodo(estado, hoy);
  const ctx = contextoCompleto(estado, hoy);
  const visibles = hallazgos.filter((h) => !INFO[h.metrica].derivada);
  const prio = prioridades(hallazgos);
  // "Va bien": en buen rango y no demasiado viejo (hasta el doble de su vigencia).
  const bien = visibles.filter((h) => !esProblema(h.nivel) && h.dias <= RANGOS[h.metrica].vigenciaDias * 2);
  return {
    hallazgos, ctx, prioridades: prio, bien,
    alarmas: hallazgos.filter((h) => h.alarma),
    pendientes: pendientes(hallazgos),
    sindrome: sindromeMetabolico(hallazgos, ctx),
    riesgo: riesgoAgregado(hallazgos),
    resumen: { trabajar: prio.length, bien: bien.length },
  };
}

export type Panorama = ReturnType<typeof panorama>;

export { esMetrica };
