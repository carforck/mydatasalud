"use client";
// Regla del documento más reciente: si hay un documento más reciente que otro, el más reciente actualiza los datos.
// - Series (mediciones, laboratorios): se guardan SIEMPRE con la fecha del documento; el Inicio muestra la de fecha
//   más reciente, así que un documento antiguo queda como histórico sin pisar el valor actual.
// - Estado actual (datos del perfil, estado de diagnósticos, concentración/posología de medicamentos): se compara la
//   fecha del documento con la `procedencia` del dato. Más reciente o igual (o sin procedencia) → cambio marcado;
//   más antiguo → desmarcado. Al guardar se actualiza la procedencia.
import { useMemo, useState } from "react";
import { Plus, Trash2, TriangleAlert } from "lucide-react";
import { Badge, Button, Field, Input, Sheet } from "@/components/ui";
import { Select, Textarea } from "./campos";
import { ANALITOS, ultimo } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import { hoyISO, useSalud } from "@/lib/store";
import type { Extraccion } from "@/lib/ia/contrato";
import type { AnalitoKey, CampoPerfil, DocumentoMedico, Medicion, Perfil, ResultadoLab } from "@/lib/types";
import { GRUPOS, numero } from "@/components/examenes/datos";
import { claveAnalito, sinTildes, unidadDistinta } from "./extraccion";

interface FilaLab { incluir: boolean; analito: string; valor: string; unidad: string; referencia?: string }
interface Marcable { incluir: boolean; nombre: string; extra?: string; extra2?: string }

const NUEVO = "__nuevo__";
const TIPOS_DOC: { v: DocumentoMedico["tipo"]; l: string }[] = [
  { v: "laboratorio", l: "Laboratorio" }, { v: "historia_clinica", l: "Historia clínica" }, { v: "formula", l: "Fórmula médica" },
  { v: "imagen", l: "Imagen" }, { v: "audio", l: "Audio" }, { v: "otro", l: "Otro" },
];

/** Un cambio propuesto sobre un dato de estado actual. `ref` = fecha de la procedencia del dato actual. */
interface Cambio { clave: string; etiqueta: string; actual: string; nuevo: string; ref?: string }

const CAMPOS_PERFIL: { k: CampoPerfil; l: string }[] = [
  { k: "estaturaM", l: "Estatura" }, { k: "direccion", l: "Dirección" }, { k: "barrio", l: "Barrio" },
  { k: "celular", l: "Celular" }, { k: "correo", l: "Correo" }, { k: "eps", l: "EPS" }, { k: "regimen", l: "Régimen" },
  { k: "ipsPrimaria", l: "IPS primaria" }, { k: "programa", l: "Programa" },
];

const MEDICIONES = [["pesoKg", "Peso kg"], ["cinturaCm", "Cintura cm"], ["paSis", "PA sist."], ["paDia", "PA diast."], ["fc", "FC lpm"]] as const;

const NOMBRE_MEDICION: Record<(typeof MEDICIONES)[number][0], string> = {
  pesoKg: "Peso", cinturaCm: "Cintura", paSis: "Presión", paDia: "Presión", fc: "Frecuencia cardiaca",
};

const normal = (s: string) => sinTildes(s).replace(/\s+/g, " ");
const mismoTexto = (a?: string, b?: string) => normal(a ?? "") === normal(b ?? "");
const mostrarCampo = (k: CampoPerfil, v: Perfil[CampoPerfil]) =>
  v == null || v === "" ? "—" : k === "estaturaM" ? `${fNum(Number(v), 2)} m` : String(v);
function mismoCampo(k: CampoPerfil, a: Perfil[CampoPerfil], b: Perfil[CampoPerfil]) {
  if (k === "estaturaM") return a != null && b != null && Math.abs(Number(a) - Number(b)) < 0.005;
  if (k === "celular") return String(a ?? "").replace(/\D/g, "") === String(b ?? "").replace(/\D/g, "");
  return mismoTexto(String(a ?? ""), String(b ?? ""));
}
/** Coincidencia por nombre (o principio activo) sin tildes; admite que uno contenga al otro. */
const mismoNombre = (a: string, b: string) => {
  const x = normal(a), y = normal(b);
  return x === y || (Math.min(x.length, y.length) >= 5 && (x.includes(y) || y.includes(x)));
};
/** Valor actual (último por fecha) de una medición, para avisar cuando el documento es más antiguo. */
function valorActual(m: Medicion[], k: (typeof MEDICIONES)[number][0]) {
  if (k === "paSis" || k === "paDia") {
    const u = ultimo(m, "paSis");
    return u?.paSis != null ? { fecha: u.fecha, texto: `${u.paSis}/${u.paDia ?? "—"} mmHg` } : null;
  }
  const u = ultimo(m, k);
  const v = u?.[k];
  if (!u || v == null) return null;
  return { fecha: u.fecha, texto: k === "pesoKg" ? `${fNum(v, 1)} kg` : k === "cinturaCm" ? `${fNum(v, 0)} cm` : `${v} lpm` };
}

const txt = (n?: number) => (n == null ? "" : String(n));
const num = (s: string) => (s.trim() === "" ? undefined : numero(s) ?? undefined);

export function RevisionSheet({ doc, onClose }: { doc: DocumentoMedico | null; onClose: () => void }) {
  return (
    <Sheet open={!!doc} onClose={onClose} title="Revisar lo extraído">
      {doc && <Formulario key={doc.id} doc={doc} ex={doc.extraccion as Extraccion} onClose={onClose} />}
    </Sheet>
  );
}

function Formulario({ doc, ex, onClose }: { doc: DocumentoMedico; ex: Extraccion; onClose: () => void }) {
  const { lugares, perfil, diagnosticos: dxExistentes, medicamentos: medsExistentes, mediciones, agregar, actualizar, setPerfil } = useSalud();

  const lugarInicial = useMemo(() => {
    if (!ex.lugar) return "";
    const n = sinTildes(ex.lugar);
    const hit = lugares.find((l) => {
      const ln = sinTildes(l.nombre);
      return ln.includes(n) || n.includes(ln.split(" — ")[0]);
    });
    return hit?.id ?? NUEVO;
  }, [ex.lugar, lugares]);

  const [tipo, setTipo] = useState<DocumentoMedico["tipo"]>(ex.tipoDocumento ?? doc.tipo);
  const [fecha, setFecha] = useState(ex.fecha ?? "");
  const [lugarId, setLugarId] = useState(lugarInicial);
  const [lugarNuevo, setLugarNuevo] = useState(ex.lugar ?? "");
  const [profesional, setProfesional] = useState(ex.profesional ?? "");
  const [resumen, setResumen] = useState(ex.resumen ?? "");
  const [labs, setLabs] = useState<FilaLab[]>(
    (ex.laboratorios ?? []).map((l) => ({ incluir: true, analito: claveAnalito(String(l.analito)), valor: String(l.valor), unidad: l.unidad ?? "", referencia: l.referencia })),
  );
  const [med, setMed] = useState({
    pesoKg: txt(ex.mediciones?.pesoKg), cinturaCm: txt(ex.mediciones?.cinturaCm), paSis: txt(ex.mediciones?.paSis),
    paDia: txt(ex.mediciones?.paDia), fc: txt(ex.mediciones?.fc),
  });
  const [consulta, setConsulta] = useState(ex.tipoDocumento === "historia_clinica");
  const [especialidad, setEspecialidad] = useState("");
  // Diagnósticos y medicamentos ya registrados no se ofrecen para añadir: sus diferencias van a "Actualizar".
  const dxDe = (d: { cie10?: string; nombre: string }) =>
    dxExistentes.find((x) => (d.cie10 && x.cie10 === d.cie10) || sinTildes(x.nombre) === sinTildes(d.nombre));
  const medDe = (m: { nombre: string }) => {
    const hits = medsExistentes.filter((x) => mismoNombre(x.nombre, m.nombre) || mismoNombre(x.principioActivo, m.nombre));
    return hits.find((x) => x.activo) ?? hits[0];
  };
  const [dx, setDx] = useState<Marcable[]>(
    (ex.diagnosticos ?? []).filter((d) => !dxDe(d)).map((d) => ({ incluir: true, nombre: d.nombre, extra: d.cie10 })),
  );
  const [meds, setMeds] = useState<Marcable[]>(
    (ex.medicamentos ?? []).filter((m) => !medDe(m)).map((m) => ({ incluir: false, nombre: m.nombre, extra: m.concentracion, extra2: m.posologia })),
  );

  // Cambios de estado actual propuestos por el documento (se calculan una vez; la marca depende de la fecha).
  const [cambiosPerfil] = useState<Cambio[]>(() =>
    CAMPOS_PERFIL.flatMap(({ k, l }) => {
      const nuevo = ex.paciente?.[k];
      if (nuevo == null || String(nuevo).trim() === "" || mismoCampo(k, perfil[k], nuevo)) return [];
      return [{ clave: `perfil.${k}`, etiqueta: l, actual: mostrarCampo(k, perfil[k]), nuevo: mostrarCampo(k, nuevo), ref: perfil.procedencia?.[k]?.fecha }];
    }),
  );
  const [cambiosTrat] = useState<Cambio[]>(() => [
    ...(ex.diagnosticos ?? []).flatMap((d) => {
      const x = dxDe(d);
      if (!x || !d.estado?.trim() || mismoTexto(x.estado, d.estado)) return [];
      return [{ clave: `dx.${x.id}.estado`, etiqueta: `${x.nombre} · estado`, actual: x.estado || "—", nuevo: d.estado.trim(), ref: x.procedencia?.fecha ?? x.desde }];
    }),
    ...(ex.medicamentos ?? []).flatMap((m) => {
      const x = medDe(m);
      if (!x) return [];
      return (["concentracion", "posologia"] as const).flatMap((k) => {
        const nuevo = m[k]?.trim();
        if (!nuevo || mismoTexto(x[k], nuevo)) return [];
        return [{ clave: `med.${x.id}.${k}`, etiqueta: `${x.nombre} · ${k === "concentracion" ? "concentración" : "posología"}`, actual: x[k] || "—", nuevo, ref: x.procedencia?.fecha ?? x.inicio }];
      });
    }),
  ]);
  // Solo guarda lo que la persona cambió a mano; el resto sigue el valor por defecto según la fecha.
  const [marcas, setMarcas] = useState<Record<string, boolean>>({});
  const masReciente = (c: Cambio) => !c.ref || (!!fecha && fecha >= c.ref);
  const marcado = (c: Cambio) => marcas[c.clave] ?? masReciente(c);

  const docId = ex.documentoIdentidad;
  const coincide = docId && perfil.documentos.find((d) => d.numero.replace(/\D/g, "") === docId.numero.replace(/\D/g, ""));

  const labsValidos = labs.filter((l) => l.incluir && numero(l.valor) != null);
  const medValida = Object.values(med).some((v) => num(v) != null);

  const confirmar = () => {
    if (ex.modo === "simulado") return; // nunca guardar datos de ejemplo
    let lid: string | undefined = lugarId || undefined;
    if (lugarId === NUEVO) {
      lid = lugarNuevo.trim()
        ? agregar("lugares", { nombre: lugarNuevo.trim(), tipo: tipo === "laboratorio" ? "laboratorio" : "otro", ciudad: perfil.ciudad.split(" de ")[0] })
        : undefined;
    }
    if (labsValidos.length) {
      const resultados: ResultadoLab[] = labsValidos.map((l) => ({
        analito: l.analito,
        valor: numero(l.valor)!,
        unidad: l.unidad || undefined,
        referencia: l.referencia,
        interpretacion: unidadDistinta(l.analito, l.unidad) ? `Unidad distinta a la habitual (${ANALITOS[l.analito as AnalitoKey]?.unidad}); verificar` : undefined,
      }));
      agregar("laboratorios", { fecha, lugarId: lid, resultados, documentoId: doc.id });
    }
    if (medValida) {
      agregar("mediciones", {
        fecha, pesoKg: num(med.pesoKg), cinturaCm: num(med.cinturaCm), paSis: num(med.paSis), paDia: num(med.paDia), fc: num(med.fc),
        fuente: "ia", documentoId: doc.id, nota: `Extraído de ${doc.nombre}`,
      });
    }
    if (consulta) {
      agregar("consultas", {
        fecha, especialidad: especialidad.trim() || "Sin especificar", profesional: profesional.trim() || undefined, lugarId: lid,
        resumen: resumen.trim(), paSis: num(med.paSis), paDia: num(med.paDia), documentoId: doc.id,
      });
    }
    dx.filter((d) => d.incluir && d.nombre.trim()).forEach((d) =>
      agregar("diagnosticos", { nombre: d.nombre.trim(), cie10: d.extra?.trim() || undefined, desde: fecha, estado: "Activo", verificado: false, notas: `Detectado en ${doc.nombre}` }),
    );
    meds.filter((m) => m.incluir && m.nombre.trim()).forEach((m) =>
      agregar("medicamentos", {
        nombre: m.nombre.trim(), principioActivo: m.nombre.trim(), concentracion: m.extra ?? "", via: "", posologia: m.extra2 ?? "",
        momento: "otro", categoria: "otro", inicio: fecha, activo: true, notas: `Detectado en ${doc.nombre}; completar datos`,
      }),
    );
    // Estado actual: aplica solo los cambios marcados y deja constancia de su procedencia.
    const origen = { fecha, documentoId: doc.id };
    const delPerfil = cambiosPerfil.filter(marcado);
    if (delPerfil.length) {
      const p: Partial<Perfil> = {};
      const procedencia = { ...perfil.procedencia };
      delPerfil.forEach((c) => {
        const k = c.clave.slice("perfil.".length) as CampoPerfil;
        const v = ex.paciente![k]!;
        Object.assign(p, { [k]: k === "estaturaM" ? Number(v) : String(v).trim() });
        procedencia[k] = origen;
      });
      setPerfil({ ...p, procedencia });
    }
    // Claves "dx.<id>.estado" y "med.<id>.<campo>": se agrupan por registro para un solo `actualizar` cada uno.
    const porRegistro = new Map<string, Record<string, string>>();
    cambiosTrat.filter(marcado).forEach((c) => {
      const [grupo, id, campo] = c.clave.split(".");
      porRegistro.set(`${grupo}.${id}`, { ...porRegistro.get(`${grupo}.${id}`), [campo]: c.nuevo });
    });
    porRegistro.forEach((cambios, llave) => {
      const [grupo, id] = llave.split(".");
      actualizar(grupo === "dx" ? "diagnosticos" : "medicamentos", id, { ...cambios, procedencia: origen });
    });
    actualizar("documentos", doc.id, {
      estado: "procesado", tipo, fecha,
      extraccion: { ...ex, tipoDocumento: tipo, fecha, profesional, resumen, lugar: lugarId === NUEVO ? lugarNuevo : lugares.find((l) => l.id === lugarId)?.nombre },
    });
    onClose();
  };

  const seccion = "flex flex-col gap-2 border-t border-line pt-4";
  const tituloSec = "text-[13px] font-semibold";

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2 text-[13px] text-muted">
        <span className="truncate">{doc.nombre}</span>
        {ex.modo === "simulado" && <Badge tone="info">Datos simulados de prueba</Badge>}
        {typeof ex.confianza === "number" && <span>Confianza de lectura {Math.round(ex.confianza * 100)} %</span>}
      </div>
      {ex.modo === "simulado" ? (
        <p className="rounded-xl bg-warn-soft px-3 py-2 text-[13px] leading-relaxed text-warn">
          Estos datos son de <strong>ejemplo</strong>: no salen de tu documento porque la lectura con IA aún no está activada
          (falta la llave de Gemini). Para proteger tus datos reales, no se pueden guardar.
        </p>
      ) : (
        <p className="rounded-xl bg-surface-2 px-3 py-2 text-[13px] text-muted">
          Revisa y corrige antes de guardar. Nada se registra hasta que confirmes.
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Field label="Tipo">
          <Select value={tipo} onChange={(e) => setTipo(e.target.value as DocumentoMedico["tipo"])}>
            {TIPOS_DOC.map((t) => <option key={t.v} value={t.v}>{t.l}</option>)}
          </Select>
        </Field>
        <Field label="Fecha" hint={!ex.fecha ? "No se detectó; complétala" : undefined}>
          <Input type="date" value={fecha} max={hoyISO()} onChange={(e) => setFecha(e.target.value)} />
        </Field>
      </div>
      <Field label="Lugar">
        <Select value={lugarId} onChange={(e) => setLugarId(e.target.value)}>
          <option value="">Sin especificar</option>
          {lugares.map((l) => <option key={l.id} value={l.id}>{l.nombre}</option>)}
          <option value={NUEVO}>Nuevo lugar…</option>
        </Select>
      </Field>
      {lugarId === NUEVO && <Input placeholder="Nombre del lugar" value={lugarNuevo} onChange={(e) => setLugarNuevo(e.target.value)} />}
      <Field label="Profesional"><Input value={profesional} onChange={(e) => setProfesional(e.target.value)} /></Field>

      {docId && (
        <div className="flex flex-wrap items-center gap-2 text-[13px]">
          <span className="text-muted">Documento detectado:</span>
          <span className="tabular font-medium">{docId.tipo} {docId.numero}</span>
          {coincide ? <Badge tone="accent">Coincide con tu {coincide.tipo}</Badge> : <Badge tone="warn">No coincide con tus documentos</Badge>}
        </div>
      )}

      <div className={seccion}>
        <div className="flex items-center justify-between">
          <span className={tituloSec}>Laboratorios</span>
          <Button variant="ghost" className="h-8 px-2 text-[13px] text-accent" onClick={() => setLabs((x) => [...x, { incluir: true, analito: "glucosa", valor: "", unidad: ANALITOS.glucosa.unidad }])}>
            <Plus size={15} strokeWidth={1.8} /> Añadir
          </Button>
        </div>
        {labs.length === 0 && <p className="text-[13px] text-faint">No se detectaron resultados.</p>}
        {labs.map((l, i) => {
          const set = (c: Partial<FilaLab>) => setLabs((x) => x.map((y, j) => (j === i ? { ...y, ...c } : y)));
          const conocido = l.analito in ANALITOS;
          const rara = unidadDistinta(l.analito, l.unidad);
          return (
            <div key={i} className={`grid grid-cols-[auto_minmax(0,1fr)_64px_68px] items-center gap-1.5 ${l.incluir ? "" : "opacity-50"}`}>
              <input type="checkbox" checked={l.incluir} onChange={(e) => set({ incluir: e.target.checked })} className="size-4 accent-accent" aria-label="Incluir" />
              <Select value={l.analito} onChange={(e) => set({ analito: e.target.value })} className="h-9 px-2 text-[13px]">
                {!conocido && <option value={l.analito}>{l.analito}</option>}
                {GRUPOS.map((g) => (
                  <optgroup key={g.id} label={g.nombre}>
                    {g.analitos.map((a) => <option key={a} value={a}>{ANALITOS[a].nombre}</option>)}
                  </optgroup>
                ))}
              </Select>
              <Input value={l.valor} inputMode="decimal" onChange={(e) => set({ valor: e.target.value })} className="tabular h-9 px-2 text-[13px]" aria-label="Valor" />
              <div className="relative">
                <Input value={l.unidad} onChange={(e) => set({ unidad: e.target.value })} className={`h-9 px-2 text-[13px] ${rara ? "border-warn" : ""}`} aria-label="Unidad" title={rara ? "Unidad distinta a la habitual; se marcará para verificar" : undefined} />
                {rara && <TriangleAlert size={12} strokeWidth={1.8} className="absolute -right-1 -top-1 rounded-full bg-surface text-warn" />}
              </div>
            </div>
          );
        })}
      </div>

      <div className={seccion}>
        <span className={tituloSec}>Mediciones</span>
        <div className="grid grid-cols-3 gap-2 md:grid-cols-5">
          {MEDICIONES.map(([k, l]) => (
            <Field key={k} label={l}>
              <Input value={med[k]} inputMode="decimal" onChange={(e) => setMed((m) => ({ ...m, [k]: e.target.value }))} className="tabular h-9 px-2 text-[14px]" />
            </Field>
          ))}
        </div>
        {MEDICIONES.filter(([k]) => k !== "paDia").map(([k]) => {
          const tiene = k === "paSis" ? num(med.paSis) != null || num(med.paDia) != null : num(med[k]) != null;
          const actual = tiene && fecha ? valorActual(mediciones, k) : null;
          if (!actual || actual.fecha <= fecha) return null;
          const nombre = NOMBRE_MEDICION[k];
          return (
            <p key={k} className="text-[12px] text-faint">
              {nombre}: se guardará como histórico; tu valor actual es {actual.texto} del {fFecha(actual.fecha)}.
            </p>
          );
        })}
      </div>

      {cambiosPerfil.length > 0 && (
        <ListaCambios titulo="Actualizar tu perfil" items={cambiosPerfil} marcado={marcado} masReciente={masReciente}
          onMarcar={(c, v) => setMarcas((m) => ({ ...m, [c.clave]: v }))} clase={seccion} />
      )}
      {cambiosTrat.length > 0 && (
        <ListaCambios titulo="Actualizar diagnósticos y medicamentos" items={cambiosTrat} marcado={marcado} masReciente={masReciente}
          onMarcar={(c, v) => setMarcas((m) => ({ ...m, [c.clave]: v }))} clase={seccion} />
      )}

      <div className={seccion}>
        <span className={tituloSec}>Resumen</span>
        <Textarea value={resumen} onChange={(e) => setResumen(e.target.value)} />
        <label className="flex items-center gap-2 text-[14px]">
          <input type="checkbox" checked={consulta} onChange={(e) => setConsulta(e.target.checked)} className="size-4 accent-accent" />
          Registrar como consulta
        </label>
        {consulta && <Input placeholder="Especialidad (p. ej., Medicina General)" value={especialidad} onChange={(e) => setEspecialidad(e.target.value)} />}
      </div>

      {dx.length > 0 && (
        <ListaMarcable titulo="Diagnósticos" ayuda="Se guardan como «sin verificar»." items={dx} setItems={setDx} etiquetaExtra="CIE-10" clase={seccion} />
      )}
      {meds.length > 0 && (
        <ListaMarcable titulo="Medicamentos" ayuda="Marca solo los que quieras añadir a tu tratamiento." items={meds} setItems={setMeds} etiquetaExtra="Concentración" clase={seccion} />
      )}

      <div className="sticky -bottom-6 -mx-6 mt-2 flex justify-end gap-2 border-t border-line bg-surface px-6 py-4">
        <Button variant="ghost" onClick={onClose}>Más tarde</Button>
        <Button variant="primary" onClick={confirmar} disabled={!fecha || ex.modo === "simulado"}>Confirmar y guardar</Button>
      </div>
    </div>
  );
}

function ListaCambios({ titulo, items, marcado, masReciente, onMarcar, clase }: {
  titulo: string; items: Cambio[]; marcado: (c: Cambio) => boolean; masReciente: (c: Cambio) => boolean;
  onMarcar: (c: Cambio, v: boolean) => void; clase: string;
}) {
  return (
    <div className={clase}>
      <div>
        <span className="text-[13px] font-semibold">{titulo}</span>
        <p className="text-[12px] text-faint">Marca los datos que quieres reemplazar por los de este documento.</p>
      </div>
      {items.map((c) => {
        const reciente = masReciente(c);
        return (
          <label key={c.clave} className={`flex items-start gap-2.5 rounded-xl px-1 py-1.5 ${marcado(c) ? "" : "opacity-60"}`}>
            <input type="checkbox" checked={marcado(c)} onChange={(e) => onMarcar(c, e.target.checked)} className="mt-0.5 size-4 shrink-0 accent-accent" />
            <span className="min-w-0 flex-1">
              <span className="block text-[13px] text-muted">{c.etiqueta}</span>
              <span className="block break-words text-[14px]">
                <span className="text-muted line-through decoration-faint">{c.actual}</span>
                <span className="px-1.5 text-faint" aria-hidden>→</span>
                <span className="sr-only"> cambia a </span>
                <span className="font-medium">{c.nuevo}</span>
              </span>
              <span className={`block text-[12px] ${reciente ? "text-accent" : "text-warn"}`}>
                {reciente ? "Documento más reciente" : `Este documento es más antiguo que el dato actual (${fFecha(c.ref!)})`}
              </span>
            </span>
          </label>
        );
      })}
    </div>
  );
}

function ListaMarcable({ titulo, ayuda, items, setItems, etiquetaExtra, clase }: {
  titulo: string; ayuda: string; items: Marcable[]; setItems: (f: (x: Marcable[]) => Marcable[]) => void; etiquetaExtra: string; clase: string;
}) {
  return (
    <div className={clase}>
      <div>
        <span className="text-[13px] font-semibold">{titulo}</span>
        <p className="text-[12px] text-faint">{ayuda}</p>
      </div>
      {items.map((it, i) => {
        const set = (c: Partial<Marcable>) => setItems((x) => x.map((y, j) => (j === i ? { ...y, ...c } : y)));
        return (
          <div key={i} className={`grid grid-cols-[auto_minmax(0,1fr)_96px_auto] items-center gap-1.5 ${it.incluir ? "" : "opacity-50"}`}>
            <input type="checkbox" checked={it.incluir} onChange={(e) => set({ incluir: e.target.checked })} className="size-4 accent-accent" aria-label="Incluir" />
            <Input value={it.nombre} onChange={(e) => set({ nombre: e.target.value })} className="h-9 px-2 text-[13px]" />
            <Input value={it.extra ?? ""} placeholder={etiquetaExtra} onChange={(e) => set({ extra: e.target.value })} className="h-9 px-2 text-[13px]" />
            <button onClick={() => setItems((x) => x.filter((_, j) => j !== i))} className="rounded-full p-1.5 text-faint hover:bg-surface-2" aria-label="Quitar">
              <Trash2 size={15} strokeWidth={1.8} />
            </button>
          </div>
        );
      })}
    </div>
  );
}
