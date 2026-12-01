// Textos en lenguaje simple para la ruta de salud. El nombre oficial y la cita textual vienen de rpms.json.
import type { Estado, ItemRuta } from "@/lib/ruta";

/** Concepto común entre juventud y adultez: "juv-odonto" y "adu-odonto" → "odonto"; rangos de consulta → "med". */
export const concepto = (id: string) => id.replace(/^(juv|adu)-/, "").replace(/^med-\d+-\d+$/, "med").replace(/^hepc-(riesgo|50)$/, "hepc");

const SIMPLE: Record<string, [titulo: string, que: string]> = {
  med: ["Consulta de valoración integral", "Una consulta completa con medicina general para revisar tu salud en general: peso, cintura y presión, visión, audición, ánimo, salud sexual y riesgo cardiovascular. Es distinta a los controles de una enfermedad."],
  odonto: ["Consulta de odontología", "Revisión de dientes y encías por un odontólogo."],
  profilaxis: ["Limpieza dental", "Limpieza para retirar la placa bacteriana de los dientes (profilaxis)."],
  detartraje: ["Retiro de sarro", "Limpieza más profunda para quitar el sarro endurecido (detartraje). Se hace si el odontólogo lo encuentra."],
  "rcv-escalas": ["Cálculo del riesgo cardiovascular", "Dentro de la consulta, el médico usa cuestionarios y tablas para estimar tu probabilidad de tener un infarto, un derrame cerebral o diabetes."],
  "rcv-lab": ["Exámenes de riesgo cardiovascular", "Glucosa, colesterol y triglicéridos, creatinina y parcial de orina."],
  sifilis: ["Prueba rápida de sífilis", "Prueba de sangre con resultado en minutos."],
  vih: ["Prueba rápida de VIH", "Prueba de sangre con asesoría antes y después del resultado."],
  hepb: ["Prueba rápida de hepatitis B", "Prueba de sangre para detectar el virus de la hepatitis B."],
  hepc: ["Prueba rápida de hepatitis C", "Prueba de sangre para detectar el virus de la hepatitis C."],
  visual: ["Revisión de la vista", "Dentro de la consulta: lectura de la tabla de letras y revisión del fondo del ojo. Si la visión está por debajo de 20/50, te remiten a optometría."],
  auditiva: ["Revisión del oído", "Dentro de la consulta: revisión del oído con otoscopio y preguntas sobre cómo escuchas."],
  mental: ["Preguntas sobre ánimo y ansiedad", "Preguntas cortas para detectar a tiempo depresión o ansiedad."],
  sustancias: ["Consumo de alcohol y otras sustancias", "Cuestionarios cortos (AUDIT y ASSIST) si hay consumo."],
  zarit: ["Carga del cuidador", "Si cuidas a otra persona, mide si esa tarea te está afectando."],
  tabaco: ["Apoyo para dejar de fumar", "Orientación y acompañamiento si fumas."],
  epoc: ["Cuestionario de los pulmones", "Para personas que fuman o fumaron, o que se exponen al humo de leña o carbón."],
  anticoncepcion: ["Asesoría en anticoncepción", "Orientación sobre métodos de planificación. Se pide cuando la necesites."],
  vasectomia: ["Vasectomía", "Método de planificación definitivo para hombres. Se hace por solicitud propia."],
  preservativos: ["Entrega de condones", "Se entregan cuando los solicites."],
  vacunacion: ["Vacunas del esquema vigente", "Revisión de tu carné y aplicación de las vacunas que te correspondan según el Programa Ampliado de Inmunizaciones (PAI)."],
  "edu-individual": ["Educación en salud individual", "Sesiones con un profesional sobre hábitos y cuidado según lo que encuentren en tu consulta."],
  "edu-familia": ["Educación en salud para la familia", "Sesiones para tu familia cuando el profesional lo considere."],
  "edu-grupal": ["Educación en salud en grupo", "Talleres en grupo. La norma pide al menos dos ciclos en cada etapa de la vida."],
  psa: ["Examen de próstata en sangre (PSA)", "Prueba de sangre para buscar cáncer de próstata. Se decide con el médico después de explicar riesgos y beneficios."],
  "tacto-rectal": ["Examen físico de próstata", "Examen que hace el médico (tacto rectal) junto con el PSA."],
  "prostata-riesgo": ["Riesgo de cáncer de próstata", "Desde los 40 años, si hay antecedentes familiares u otros factores, el médico evalúa el riesgo."],
  "colon-fit": ["Sangre oculta en materia fecal", "Prueba en una muestra de materia fecal para detectar a tiempo el cáncer de colon."],
  colonoscopia: ["Colonoscopia", "Revisión del colon con una cámara. Se hace si la prueba de sangre oculta sale positiva."],
  "vac-fiebre-amarilla": ["Vacuna de fiebre amarilla", "Dosis única si no la tienes y vives o viajas a zonas de riesgo."],
  "vac-influenza-riesgo": ["Vacuna de la influenza", "Cada año, solo para personas con ciertas enfermedades de riesgo (antes de los 60 años)."],
  "vac-hepb-priorizados": ["Vacuna de hepatitis B", "Para grupos priorizados por cada territorio; no es para todos los adultos."],
  "vac-td-hombre": ["Vacuna de tétanos y difteria (Td)", "Para hombres no hay un esquema de rutina confirmado; depende de las dosis que ya tengas."],
  "vac-covid": ["Vacuna de COVID-19", "Según el lineamiento vigente del Ministerio. Los grupos de 2026 no están confirmados."],
  // Programa crónico
  "hta-control-medico": ["Control médico de la presión", "Consulta de seguimiento de tu hipertensión: revisan la presión, los medicamentos y los exámenes."],
  "hta-control-enfermeria": ["Control de enfermería", "Seguimiento con enfermería: toma de presión, adherencia a los medicamentos y educación."],
  "hta-nutricion": ["Control con nutrición", "Plan de alimentación con nutricionista, según la valoración inicial."],
  "hta-creatinina-tfge": ["Creatinina y función de los riñones", "Mide qué tan bien filtran tus riñones. La presión alta puede afectarlos con los años."],
  "hta-potasio-sodio": ["Potasio y sodio en sangre", "Sales de la sangre que algunos medicamentos para la presión pueden alterar."],
  "hta-glucemia": ["Glucosa en ayunas", "Azúcar en sangre en ayunas."],
  "hta-acido-urico": ["Ácido úrico", "Sustancia de la sangre que algunos medicamentos para la presión pueden subir."],
  "hta-perfil-lipidico": ["Perfil de colesterol", "Colesterol total, HDL, LDL y triglicéridos."],
  "hta-uroanalisis": ["Parcial de orina", "Examen general de la orina (uroanálisis)."],
  "hta-rac": ["Proteína en la orina (RAC)", "Busca pequeñas pérdidas de proteína por la orina, una señal temprana de daño en los riñones."],
  "hta-ecg": ["Electrocardiograma", "Registro de la actividad eléctrica del corazón. Muestra si la presión alta está engrosando el corazón."],
  "hta-ecocardiograma": ["Ecocardiograma", "Ecografía del corazón. Se pide si el electrocardiograma muestra algo anormal o el riesgo es alto."],
  "hta-oftalmologia": ["Fondo de ojo", "Revisión de la retina por oftalmología: la presión alta puede afectar sus vasos sanguíneos."],
  "hta-riesgo-cv": ["Cálculo anual del riesgo cardiovascular", "El médico estima tu riesgo de infarto o derrame con una escala (SCORE2) para ajustar el tratamiento."],
  "hta-medicina-interna": ["Valoración por medicina interna", "Revisión anual con especialista cuando el seguimiento lo hace medicina general."],
  "hta-paraclinicos-iniciales": ["Exámenes iniciales de la hipertensión", "Paquete de exámenes que se pide una vez, al diagnóstico."],
  "hta-mapa": ["Presión de 24 horas (MAPA)", "Un aparato mide tu presión durante un día completo."],
  "hta-itb": ["Índice tobillo-brazo", "Compara la presión del brazo y del tobillo para revisar la circulación de las piernas."],
  "hta-cognitivo": ["Prueba de memoria y atención", "Cuestionario corto. La guía no fija cada cuánto."],
  "hta-farmaceutica": ["Consulta con químico farmacéutico", "Revisión de tus medicamentos, horarios e interacciones. Al menos una vez."],
  "hta-odontologia": ["Odontología del programa crónico", "Revisión de la boca dentro del programa de hipertensión."],
  "obe-antropometria": ["Peso y cintura en cada consulta", "Medición del índice de masa corporal y el perímetro de cintura."],
  "obe-lab-inicial": ["Exámenes iniciales por obesidad", "Glucosa, colesterol, hemograma, creatinina y pruebas del hígado (transaminasas), al diagnóstico."],
  "obe-nutricion": ["Valoración por nutrición", "Consulta con nutricionista dentro de un programa integral."],
  "obe-multicomponente": ["Programa de manejo del peso", "Alimentación, actividad física y apoyo psicológico. Meta: bajar al menos 5 % del peso en 6 a 12 meses."],
  "obe-influenza": ["Vacuna de la influenza por obesidad", "Cada año, solo con índice de masa corporal de 40 o más."],
  "pre-control-glucemico": ["Control del azúcar", "Hemoglobina glicosilada (HbA1c) o glucosa en ayunas."],
  "pre-programa": ["Programa de prevención de diabetes", "Acompañamiento en hábitos para evitar que la prediabetes pase a diabetes."],
  "pre-educacion": ["Educación sobre prediabetes", "Sesiones individuales o en grupo sobre alimentación y actividad física."],
};

export const titulo = (it: ItemRuta) => {
  const t = SIMPLE[it.id]?.[0] ?? SIMPLE[concepto(it.id)]?.[0] ?? it.nombre;
  return it.categoria === "valoracion_integral" ? `${t}, ${it.edadMin} a ${it.edadMax} años` : t;
};
export const queEs = (it: ItemRuta) => SIMPLE[it.id]?.[1] ?? SIMPLE[concepto(it.id)]?.[1] ?? it.nombre;

export const ESTADO: Record<Estado, { label: string; tone: "accent" | "info" | "warn" | "danger" | "neutral" }> = {
  al_dia: { label: "Al día", tone: "accent" },
  pendiente: { label: "Pendiente", tone: "warn" },
  vencido: { label: "Vencido", tone: "danger" },
  sin_datos: { label: "Sin registro", tone: "neutral" },
  segun_riesgo: { label: "Según criterio", tone: "neutral" },
  no_aplica_aun: { label: "Más adelante", tone: "neutral" },
};

/** Estatus de la fuente en palabras (badge discreto). Sin estatus = norma vigente (Res. 3280). */
export function estatusFuente(it: ItemRuta): string {
  switch (it.estatusFuente) {
    case "proyecto": return "Proyecto normativo";
    case "GPC": return "Guía de práctica clínica";
    case "proyecto+GPC": return "Proyecto normativo y GPC";
    case "lineamiento": return "Lineamiento MinSalud";
    default: return it.id.startsWith("vac-") ? "Lineamiento PAI" : "Norma vigente";
  }
}

/** Confianza de la información: la de la matriz, o media si viene de un proyecto o es vacunación. */
export function confianza(it: ItemRuta): "alta" | "media" | "baja" {
  if (it.confianza) return it.confianza;
  if (it.categoria === "vacunacion" || it.estatusFuente === "proyecto") return "media";
  return "alta";
}

/** Con qué norma pedirla en la IPS. */
export function normaParaPedir(it: ItemRuta): string {
  const f = it.fuente;
  if (it.id.startsWith("vac-")) return /influenza/i.test(f) ? "el lineamiento de vacunación contra influenza 2025 del Ministerio de Salud" : "los lineamientos del PAI 2026 del Ministerio de Salud";
  if (!it.estatusFuente) return /276/.test(f) ? "las resoluciones 3280 de 2018 y 276 de 2019" : "la Resolución 3280 de 2018";
  if (/HTA/.test(f) && /GPC/.test(it.estatusFuente)) return "la Guía de Práctica Clínica de hipertensión arterial (actualización 2025)";
  if (/No\.52|obesidad/i.test(f)) return "la Guía de Práctica Clínica de sobrepeso y obesidad (2016)";
  if (/DM2/.test(f)) return "la Guía de Práctica Clínica de diabetes tipo 2 (2015)";
  if (/influenza/i.test(f)) return "el lineamiento de vacunación contra influenza 2025 del Ministerio de Salud";
  return "el lineamiento de la ruta cardio-cerebro-vascular-metabólica (proyecto del Ministerio de Salud, 2022)";
}

/** Dudas de la investigación normativa (docs/2026-12-01_rpms_investigacion.md, sección 6), en lenguaje simple. */
export const DUDAS: { titulo: string; texto: string }[] = [
  { titulo: "Rangos de la consulta en la juventud", texto: "Los rangos 18–23 y 24–28 años se leyeron de la tabla de la Resolución 3280 (página 57) y coinciden con la Resolución 276, pero la tabla no lo dice en texto. Confianza alta, no absoluta." },
  { titulo: "Quién hace la consulta en la juventud", texto: "La tabla original menciona enfermería; la Resolución 276 de 2019 la dejó solo para medicina general o familiar. Se asume que prevalece la 276." },
  { titulo: "Hepatitis B y C", texto: "Los criterios \"nacido antes de 1996\" y \"transfusión antes de 1996\" se escribieron en 2018. Leídos al pie de la letra, la prueba de hepatitis B no aplicaría a alguien nacido después de 1996. No hay aclaración oficial." },
  { titulo: "Códigos CUPS de laboratorio", texto: "La Resolución 3280 lista los códigos sin nombre; la asignación (glucosa, creatinina, colesterol…) es inferida. Además, el proyecto de ruta cardiovascular usa otros códigos para creatinina (903825) y LDL (903817)." },
  { titulo: "Sin código CUPS", texto: "Las pruebas de hepatitis B y C y el tacto rectal no tienen código en las tablas de la 3280." },
  { titulo: "Ruta cardio-cerebro-vascular-metabólica", texto: "Las frecuencias de los controles de hipertensión y prediabetes salen de un proyecto de resolución de 2022 que no se encontró adoptado. Se usan como referencia, no como norma vigente." },
  { titulo: "Fondo de ojo en hipertensión", texto: "El proyecto de 2022 dice cada 2 años; la guía de 2025 sugiere cada año si la presión está controlada. La app usa cada 2 años." },
  { titulo: "Escalas de riesgo", texto: "La 3280 usa Framingham, tablas OMS y FINDRISC. La guía de hipertensión de 2025 recomienda SCORE2 para personas con hipertensión." },
  { titulo: "Vacuna Td en hombres", texto: "No se encontró un esquema de rutina oficial para hombres adultos; la fuente es territorial (Bogotá, 2024)." },
  { titulo: "COVID-19 e influenza", texto: "No se confirmaron los grupos de vacunación de COVID-19 de 2026. Para influenza se verificó el lineamiento de 2025, no el de 2026." },
  { titulo: "Obesidad", texto: "La guía de 2016 no fija cada cuánto repetir exámenes ni consultas de nutrición; solo pide la valoración inicial y un programa de largo plazo." },
  { titulo: "Prediabetes", texto: "No hay una guía específica del Ministerio. El control anual sale del proyecto de 2022." },
  { titulo: "Guía de hipertensión 2025", texto: "Su portada dice \"actualización parcial 2025\", pero se publicó en junio de 2026. Se cita por número de recomendación." },
  { titulo: "Educación grupal", texto: "La tabla pide al menos dos ciclos por etapa de la vida, pero no dice cuántas sesiones tiene cada ciclo." },
  { titulo: "Normas posteriores", texto: "No se encontraron modificaciones posteriores para juventud y adultez, pero no se revisó directamente el Diario Oficial." },
];
