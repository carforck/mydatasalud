// Modelo de datos de DataSalud. Todo es local (localStorage) hasta conectar Supabase.
// Fechas: "YYYY-MM-DD"; fecha-hora: ISO.

export type ID = string;

export interface DocumentoIdentidad {
  tipo: "TI" | "CC" | "RC" | "PA";
  numero: string;
  desde?: string;
  hasta?: string;
  aproximado?: boolean;
}

/** De dónde salió un dato de "estado actual": fecha del documento (o de la edición manual) y documento de origen. */
export interface Procedencia {
  fecha: string;
  documentoId?: ID;
}

/** Datos del perfil que describen el estado actual y que un documento más reciente puede actualizar. */
export type CampoPerfil =
  | "estaturaM" | "direccion" | "barrio" | "celular" | "correo" | "eps" | "regimen" | "ipsPrimaria" | "programa";

export interface Perfil {
  nombre: string;
  nacimiento: string;
  sexo: "M" | "F";
  estaturaM: number;
  ciudad: string;
  direccion?: string;
  barrio?: string;
  celular?: string;
  correo?: string;
  eps: string;
  regimen: string;
  ipsPrimaria: string;
  programa?: string;
  documentos: DocumentoIdentidad[];
  metaPesoKg?: number;
  metaCinturaCm?: number;
  /** Procedencia de cada campo actualizable: gana el documento más reciente (ver RevisionSheet). */
  procedencia?: Partial<Record<CampoPerfil, Procedencia>>;
}

export type Fuente = "historia_clinica" | "manual" | "ia" | "dispositivo";

export interface Medicion {
  id: ID;
  fecha: string;
  pesoKg?: number;
  cinturaCm?: number;
  paSis?: number;
  paDia?: number;
  fc?: number;
  grasaPct?: number;
  nota?: string;
  fuente: Fuente;
  documentoId?: ID;
  /** Dato dudoso (valor o fecha) pendiente de confirmar contra el documento original. */
  porVerificar?: boolean;
}

export interface Diagnostico {
  id: ID;
  cie10?: string;
  nombre: string;
  desde?: string;
  estado: string;
  notas?: string;
  verificado: boolean;
  /** Documento que fijó el estado actual (si vino de una revisión). */
  procedencia?: Procedencia;
}

export type MomentoToma = "mañana" | "noche" | "tópico" | "otro";

export interface Medicamento {
  id: ID;
  nombre: string;
  principioActivo: string;
  concentracion: string;
  via: string;
  posologia: string;
  momento: MomentoToma;
  categoria: "cardiovascular" | "metabolico" | "dermatologico" | "peso" | "otro";
  prescriptor?: string;
  inicio?: string;
  fin?: string;
  activo: boolean;
  notas?: string;
  /** Documento que fijó la concentración/posología actual (si vino de una revisión). */
  procedencia?: Procedencia;
}

export interface Toma {
  id: ID;
  medicamentoId: ID;
  fecha: string;
  hora?: string;
  tomada: boolean;
}

export interface EtapaDosis {
  dosis: string;
  inicio: string;
  fin?: string;
}

export interface Intervencion {
  id: ID;
  tipo: "farmaco" | "ejercicio" | "dieta" | "programa" | "otro";
  nombre: string;
  inicio: string;
  fin?: string;
  etapas?: EtapaDosis[];
  lugarId?: ID;
  notas?: string;
}

export interface ResultadoLab {
  analito: AnalitoKey | string;
  valor: number | string;
  unidad?: string;
  referencia?: string;
  interpretacion?: string;
  /** Va en el resultado (no en el Laboratorio) porque la duda suele ser de un analito concreto, no de toda la toma. */
  porVerificar?: boolean;
}

export interface Laboratorio {
  id: ID;
  fecha: string;
  lugarId?: ID;
  resultados: ResultadoLab[];
  documentoId?: ID;
}

export type AnalitoKey =
  | "glucosa"
  | "hba1c"
  | "colesterol_total"
  | "hdl"
  | "ldl"
  | "trigliceridos"
  | "creatinina"
  | "microalbuminuria"
  | "creatinuria"
  | "rac"
  | "hemoglobina"
  | "hematocrito"
  | "plaquetas"
  | "leucocitos"
  | "tfg";

export interface Estudio {
  id: ID;
  fecha: string;
  tipo: string;
  hallazgo: string;
  lugarId?: ID;
}

export interface Consulta {
  id: ID;
  fecha: string;
  especialidad: string;
  profesional?: string;
  lugarId?: ID;
  resumen: string;
  paSis?: number;
  paDia?: number;
  documentoId?: ID;
}

export interface Lugar {
  id: ID;
  nombre: string;
  tipo: "ips" | "clinica" | "laboratorio" | "gimnasio" | "farmacia" | "otro";
  ciudad: string;
  direccion?: string;
}

export type DimensionBienestar = "energia" | "animo" | "apetito" | "nauseas" | "sueno" | "malestar";

export interface EntradaBitacora {
  id: ID;
  fechaHora: string;
  dimensiones: Record<DimensionBienestar, number>; // 1–5 (para náuseas y malestar, 5 = peor)
  sintomas: string[];
  nota?: string;
  audioDataUrl?: string;
  paraMedico: boolean;
}

export interface Evento {
  id: ID;
  fecha: string;
  hora?: string;
  tipo: "cita" | "examen" | "medicamento" | "recordatorio";
  titulo: string;
  lugarId?: ID;
  notas?: string;
}

export interface DocumentoMedico {
  id: ID;
  nombre: string;
  tipo: "laboratorio" | "historia_clinica" | "formula" | "imagen" | "audio" | "otro";
  fecha: string;
  mime: string;
  tamano: number;
  dataUrl?: string;
  url?: string; // archivo original servido localmente (/api/privado/…)
  estado: "pendiente" | "procesando" | "revisar" | "procesado";
  extraccion?: unknown;
  notas?: string;
  error?: string;
  sinArchivo?: boolean;
}

export interface PreguntaMedico {
  id: ID;
  texto: string;
  creada: string;
  resuelta: boolean;
}

export interface PrecioReferencia {
  presentacion: string;
  precioCop: number;
  rindeDias: number;
  fuente: string;
  anno: number;
}

export interface Alternativa {
  id: ID;
  nombre: string;
  principioActivo: string;
  via: "oral" | "inyectable" | "no farmacológica" | "quirúrgica";
  categoria: "farmaco" | "habito" | "procedimiento";
  registroInvima?: string;
  estadoInvima: "vigente" | "sin registro" | "no aplica" | "por verificar";
  indicacion: string;
  precios: PrecioReferencia[];
  notas?: string;
  puntajes: Record<string, number>; // criterio -> 1..5
  intervencionId?: ID; // si ya se probó: intervención relacionada (para "Resultado real")
}

/** Atención reportada por la EPS (RIPS). Origen: extracto Mutual SER (src/data/eps.json). */
export interface AtencionEps {
  id: ID;
  fecha: string;
  tipo: string;              // Consulta, Procedimiento, Medicamento, Otro servicio…
  dxCodigo: string | null;   // CIE-10
  dxNombre: string | null;
  servicio: string;          // p. ej. "Laboratorio clinico", "Ce medicina general"
  procedimiento: string | null;
  cups: string | null;
  prestador: string;
  municipio: string;
  cantidad: number;
  valorCop: number;
}

/** Entrega de medicamento registrada por la EPS. */
export interface DispensacionEps {
  id: ID;
  fecha: string;
  medicamento: string;
  cantidad: number;
  formulada: number;
  dispensario: string | null;
  tipo: string;              // Cronico / Agudo
  costoCop: number;
}

/* ─── Antecedentes familiares ─────────────────────────────────────────────── */

export type Parentesco =
  | "madre" | "padre" | "hermano" | "hermana" | "hijo" | "hija"
  | "abuelo_materno" | "abuela_materna" | "abuelo_paterno" | "abuela_paterna"
  | "tio_materno" | "tia_materna" | "tio_paterno" | "tia_paterna"
  | "primo" | "otro";

export type CertezaAntecedente = "confirmado" | "probable" | "no_se";

/**
 * Un familiar del árbol, sin nombre: solo parentesco + número de orden (Hermano 1, Hermano 2…).
 * Su id es estable: `${parentesco}-${orden}` (p. ej. "madre-1", "hermano-2").
 * `estado` distingue "no tiene nada conocido" de "no sé"; sin estado ni antecedentes = sin registrar.
 */
export interface Familiar {
  id: ID;
  parentesco: Parentesco;
  orden: number;
  nombreParentesco?: string; // solo si parentesco === "otro" (p. ej. "sobrino"); nunca un nombre propio
  estado?: "sin_antecedentes" | "no_se";
}

export interface AntecedenteFamiliar {
  id: ID;
  familiarId: ID;            // Familiar.id (p. ej. "hermano-2")
  parentesco: Parentesco;
  nombreParentesco?: string; // si es "otro"
  condicion: string;         // clave del catálogo (p. ej. "hipertension") o texto libre si es "Otra…"
  detalle?: string;          // tipo de cáncer u otra precisión
  cie10?: string;
  edadDiagnostico?: number;
  fallecio?: boolean;
  edadFallecimiento?: number;
  causaFallecimiento?: boolean; // true si esta condición fue la causa de la muerte
  certeza: CertezaAntecedente;
  notas?: string;
  creado: string;            // ISO
}
