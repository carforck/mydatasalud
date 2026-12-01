"use client";
import { useState } from "react";
import { IdCard, Info, Pencil, Plus, Trash2 } from "lucide-react";
import { Button, Card, CardTitle, Field, Input } from "@/components/ui";
import { Select } from "./campos";
import { hoyISO, useSalud } from "@/lib/store";
import { edad } from "@/lib/health";
import { fFecha, fNum } from "@/lib/format";
import type { CampoPerfil, DocumentoIdentidad, Perfil, Procedencia } from "@/lib/types";

const CAMPOS_ACTUALIZABLES: CampoPerfil[] = ["estaturaM", "direccion", "barrio", "celular", "correo", "eps", "regimen", "ipsPrimaria", "programa"];

const textoProcedencia = (p?: Procedencia) =>
  !p ? null : p.documentoId ? `Según documento del ${fFecha(p.fecha)}` : `Editado a mano el ${fFecha(p.fecha)}`;

const NOMBRE_DOC: Record<DocumentoIdentidad["tipo"], string> = {
  RC: "Registro civil", TI: "Tarjeta de identidad", CC: "Cédula de ciudadanía", PA: "Pasaporte",
};

export function PerfilSeccion() {
  const perfil = useSalud((s) => s.perfil);
  const [editando, setEditando] = useState(false);

  if (editando) return <FormPerfil inicial={perfil} onClose={() => setEditando(false)} />;

  const docs = [...perfil.documentos].sort((a, b) => (a.desde ?? a.hasta ?? "").localeCompare(b.desde ?? b.hasta ?? ""));
  // [etiqueta, valor, procedencia]. Dirección y barrio comparten fila: se muestra la procedencia más reciente.
  const pr = perfil.procedencia ?? {};
  type Fila = [string, string, Procedencia?];
  const procDireccion = [pr.direccion, pr.barrio].filter(Boolean).sort((a, b) => b!.fecha.localeCompare(a!.fecha))[0];
  const filas: Fila[] = [
    ["Nombre", perfil.nombre],
    ["Nacimiento", `${fFecha(perfil.nacimiento, "d 'de' MMMM yyyy")} · ${edad(perfil.nacimiento)} años`],
    ["Sexo", perfil.sexo === "M" ? "Masculino" : "Femenino"],
    ["Estatura", `${fNum(perfil.estaturaM, 2)} m`, pr.estaturaM],
    ["Ciudad", perfil.ciudad],
    ...(perfil.direccion || perfil.barrio ? [["Dirección", [perfil.direccion, perfil.barrio].filter(Boolean).join(" · "), procDireccion] as Fila] : []),
    ...(perfil.celular ? [["Celular", perfil.celular, pr.celular] as Fila] : []),
    ...(perfil.correo ? [["Correo", perfil.correo, pr.correo] as Fila] : []),
    ["EPS", perfil.eps, pr.eps],
    ["Régimen", perfil.regimen, pr.regimen],
    ["IPS primaria", perfil.ipsPrimaria, pr.ipsPrimaria],
    ...(perfil.programa ? [["Programa", perfil.programa, pr.programa] as Fila] : []),
    ["Meta de peso", perfil.metaPesoKg ? `${fNum(perfil.metaPesoKg, 0)} kg` : "—"],
    ["Meta de cintura", perfil.metaCinturaCm ? `${fNum(perfil.metaCinturaCm, 0)} cm` : "—"],
  ];

  return (
    <div className="grid gap-5 lg:grid-cols-[1.3fr_1fr]">
      <Card>
        <CardTitle action={<Button variant="ghost" className="h-8 px-3 text-[13px]" onClick={() => setEditando(true)}><Pencil size={14} strokeWidth={1.8} /> Editar</Button>}>
          Datos personales
        </CardTitle>
        <dl className="divide-y divide-line">
          {filas.map(([k, v, proc]) => (
            <div key={k} className="grid grid-cols-[120px_1fr] gap-3 py-2.5 text-[14px] md:grid-cols-[150px_1fr]">
              <dt className="text-muted">{k}</dt>
              <dd className="min-w-0 break-words">
                {v}
                {proc && <span className="mt-0.5 block text-[12px] text-faint">{textoProcedencia(proc)}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </Card>

      <Card>
        <CardTitle hint="Del más antiguo al actual">Documentos de identidad</CardTitle>
        <ol className="relative ml-1.5 border-l border-line pl-6">
          {docs.map((d, i) => (
            <li key={i} className="relative pb-6 last:pb-0">
              <span className={`absolute -left-[31px] top-1 flex size-[13px] rounded-full border-2 border-surface ring-4 ring-surface ${i === docs.length - 1 ? "bg-accent" : "bg-faint"}`} />
              <p className="text-[13px] text-muted">{NOMBRE_DOC[d.tipo]}</p>
              <p className="tabular mt-0.5 flex items-center gap-2 font-semibold"><IdCard size={16} strokeWidth={1.8} className="text-muted" /> {d.tipo} {d.numero}</p>
              <p className="mt-0.5 text-[12px] text-faint">
                {d.desde ? `Desde ${fFecha(d.desde)}` : ""}{d.desde && d.hasta ? " · " : ""}{d.hasta ? `hasta ${fFecha(d.hasta)}` : ""}
                {!d.desde && !d.hasta && "Vigencia sin registrar"}
                {d.aproximado && " (aprox.)"}
              </p>
            </li>
          ))}
        </ol>
        {docs.some((d) => d.tipo === "TI") && (
          <p className="mt-5 flex gap-2 rounded-xl bg-info-soft px-3 py-2.5 text-[13px] leading-relaxed text-info">
            <Info size={16} strokeWidth={1.8} className="mt-0.5 shrink-0" />
            Tus registros anteriores a la cédula pueden estar con la tarjeta de identidad.
          </p>
        )}
      </Card>
    </div>
  );
}

function FormPerfil({ inicial, onClose }: { inicial: Perfil; onClose: () => void }) {
  const setPerfil = useSalud((s) => s.setPerfil);
  const [p, setP] = useState(inicial);
  const set = (c: Partial<Perfil>) => setP((x) => ({ ...x, ...c }));
  const setDoc = (i: number, c: Partial<DocumentoIdentidad>) => set({ documentos: p.documentos.map((d, j) => (j === i ? { ...d, ...c } : d)) });
  const n = (s: string) => (s.trim() ? Number(s.replace(",", ".")) || undefined : undefined);

  return (
    <Card className="md:p-6">
      <CardTitle>Editar perfil</CardTitle>
      <div className="grid gap-4 md:grid-cols-2">
        <Field label="Nombre"><Input value={p.nombre} onChange={(e) => set({ nombre: e.target.value })} /></Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Nacimiento"><Input type="date" value={p.nacimiento} onChange={(e) => set({ nacimiento: e.target.value })} /></Field>
          <Field label="Sexo">
            <Select value={p.sexo} onChange={(e) => set({ sexo: e.target.value as Perfil["sexo"] })}>
              <option value="M">Masculino</option><option value="F">Femenino</option>
            </Select>
          </Field>
        </div>
        <div className="grid grid-cols-3 gap-3">
          <Field label="Estatura (m)"><Input inputMode="decimal" defaultValue={p.estaturaM} onChange={(e) => set({ estaturaM: n(e.target.value) ?? p.estaturaM })} /></Field>
          <Field label="Meta peso (kg)"><Input inputMode="decimal" defaultValue={p.metaPesoKg ?? ""} onChange={(e) => set({ metaPesoKg: n(e.target.value) })} /></Field>
          <Field label="Meta cintura"><Input inputMode="decimal" defaultValue={p.metaCinturaCm ?? ""} onChange={(e) => set({ metaCinturaCm: n(e.target.value) })} /></Field>
        </div>
        <Field label="Ciudad"><Input value={p.ciudad} onChange={(e) => set({ ciudad: e.target.value })} /></Field>
        <Field label="Dirección"><Input value={p.direccion ?? ""} autoComplete="street-address" onChange={(e) => set({ direccion: e.target.value || undefined })} /></Field>
        <Field label="Barrio"><Input value={p.barrio ?? ""} onChange={(e) => set({ barrio: e.target.value || undefined })} /></Field>
        <Field label="Celular"><Input type="tel" value={p.celular ?? ""} autoComplete="tel" onChange={(e) => set({ celular: e.target.value || undefined })} /></Field>
        <Field label="Correo"><Input type="email" value={p.correo ?? ""} autoComplete="email" onChange={(e) => set({ correo: e.target.value || undefined })} /></Field>
        <Field label="EPS"><Input value={p.eps} onChange={(e) => set({ eps: e.target.value })} /></Field>
        <Field label="Régimen"><Input value={p.regimen} onChange={(e) => set({ regimen: e.target.value })} /></Field>
        <Field label="IPS primaria"><Input value={p.ipsPrimaria} onChange={(e) => set({ ipsPrimaria: e.target.value })} /></Field>
        <Field label="Programa"><Input value={p.programa ?? ""} onChange={(e) => set({ programa: e.target.value || undefined })} /></Field>
      </div>

      <div className="mt-6 border-t border-line pt-5">
        <div className="mb-3 flex items-center justify-between">
          <span className="text-[13px] font-semibold">Documentos de identidad</span>
          <Button variant="ghost" className="h-8 px-2 text-[13px] text-accent" onClick={() => set({ documentos: [...p.documentos, { tipo: "CC", numero: "" }] })}>
            <Plus size={15} strokeWidth={1.8} /> Añadir
          </Button>
        </div>
        <div className="flex flex-col gap-3">
          {p.documentos.map((d, i) => (
            <div key={i} className="grid grid-cols-[80px_1fr_auto] gap-2 md:grid-cols-[90px_1fr_150px_150px_auto]">
              <Select value={d.tipo} onChange={(e) => setDoc(i, { tipo: e.target.value as DocumentoIdentidad["tipo"] })}>
                {(Object.keys(NOMBRE_DOC) as DocumentoIdentidad["tipo"][]).map((t) => <option key={t} value={t}>{t}</option>)}
              </Select>
              <Input value={d.numero} inputMode="numeric" onChange={(e) => setDoc(i, { numero: e.target.value })} placeholder="Número" className="tabular" />
              <button onClick={() => set({ documentos: p.documentos.filter((_, j) => j !== i) })} className="rounded-full p-2 text-faint hover:bg-surface-2 md:order-last" aria-label="Quitar documento">
                <Trash2 size={15} strokeWidth={1.8} />
              </button>
              <Input type="date" value={d.desde ?? ""} onChange={(e) => setDoc(i, { desde: e.target.value || undefined })} aria-label="Desde" title="Desde" className="col-span-1 col-start-2 md:col-auto" />
              <Input type="date" value={d.hasta ?? ""} onChange={(e) => setDoc(i, { hasta: e.target.value || undefined })} aria-label="Hasta" title="Hasta" className="col-start-2 md:col-auto" />
            </div>
          ))}
        </div>
      </div>

      <div className="mt-6 flex justify-end gap-2">
        <Button variant="ghost" onClick={onClose}>Cancelar</Button>
        <Button variant="primary" disabled={!p.nombre.trim() || !p.nacimiento} onClick={() => { setPerfil(conProcedenciaManual(inicial, p)); onClose(); }}>Guardar</Button>
      </div>
    </Card>
  );
}

/** Los campos actualizables que se editan a mano pasan a tener procedencia `{ fecha: hoy }`, sin documento. */
function conProcedenciaManual(antes: Perfil, despues: Perfil): Perfil {
  const cambiados = CAMPOS_ACTUALIZABLES.filter((k) => (antes[k] ?? "") !== (despues[k] ?? ""));
  if (!cambiados.length) return despues;
  const hoy = hoyISO();
  return { ...despues, procedencia: { ...despues.procedencia, ...Object.fromEntries(cambiados.map((k) => [k, { fecha: hoy }])) } };
}
