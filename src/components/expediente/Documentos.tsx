"use client";
import { useEffect, useRef, useState, type DragEvent, type RefObject } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Camera, Eye, FileAudio, FileImage, FileText, LoaderCircle, RotateCw, ScanText, Trash2, Upload, X } from "lucide-react";
import { Badge, Button, Card, Empty, Sheet, ease } from "@/components/ui";
import { useSalud, uid, hoyISO } from "@/lib/store";
import { extraerDocumento } from "@/lib/ia/contrato";
import { fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { DocumentoMedico } from "@/lib/types";
import { RevisionSheet } from "./RevisionSheet";
import {
  LIMITE_BYTES, aceptado, archivosEnMemoria, dataUrlAArchivo, fTamano, leerDataUrl, mensajeError, tipoPorMime,
} from "./extraccion";
import { IlusDocumento } from "@/components/ui/ilustraciones";

const ic = { size: 16, strokeWidth: 1.8 } as const;
const ACCEPT = "application/pdf,image/*,audio/*";

const ESTADO: Record<DocumentoMedico["estado"], { l: string; t: "neutral" | "info" | "warn" | "accent" }> = {
  pendiente: { l: "Pendiente", t: "warn" },
  procesando: { l: "Procesando", t: "info" },
  revisar: { l: "Por revisar", t: "info" },
  procesado: { l: "Procesado", t: "accent" },
};
const TIPO: Record<DocumentoMedico["tipo"], string> = {
  laboratorio: "Laboratorio", historia_clinica: "Historia clínica", formula: "Fórmula", imagen: "Imagen", audio: "Audio", otro: "Documento",
};

// Trabajos en curso en esta pestaña (para no dejar documentos "procesando" huérfanos tras recargar).
const enCurso = new Set<string>();

export function Documentos({ zonaRef, resaltar }: { zonaRef: RefObject<HTMLDivElement | null>; resaltar: number }) {
  const docs = useSalud((s) => s.documentos);
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const eliminar = useSalud((s) => s.eliminar);

  const inputRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const reelegirRef = useRef<HTMLInputElement>(null);
  const reelegirId = useRef<string | null>(null);
  const [arrastrando, setArrastrando] = useState(false);
  const [avisos, setAvisos] = useState<string[]>([]);
  const [revisarId, setRevisarId] = useState<string | null>(null);
  const [vista, setVista] = useState<{ doc: DocumentoMedico; url: string } | null>(null);

  // Documentos que quedaron "procesando" de una sesión anterior vuelven a "pendiente".
  useEffect(() => {
    useSalud.getState().documentos.forEach((d) => {
      if (d.estado === "procesando" && !enCurso.has(d.id)) actualizar("documentos", d.id, { estado: "pendiente", error: "Se interrumpió el procesamiento." });
    });
  }, [actualizar]);

  const procesar = async (id: string, archivo: File) => {
    enCurso.add(id);
    actualizar("documentos", id, { estado: "procesando", error: undefined });
    try {
      const ex = await extraerDocumento(archivo);
      actualizar("documentos", id, { estado: "revisar", extraccion: ex, ...(ex.tipoDocumento ? { tipo: ex.tipoDocumento } : {}) });
      setRevisarId(id);
    } catch (e) {
      actualizar("documentos", id, { estado: "pendiente", error: mensajeError(e) });
    } finally {
      enCurso.delete(id);
    }
  };

  const subir = async (lista: FileList | File[] | null) => {
    if (!lista) return;
    const nuevos: string[] = [];
    for (const f of Array.from(lista)) {
      if (!aceptado(f)) {
        nuevos.push(`«${f.name}» no es un PDF, imagen ni audio.`);
        continue;
      }
      const id = uid();
      archivosEnMemoria.set(id, f);
      const grande = f.size >= LIMITE_BYTES;
      const base = { id, nombre: f.name, tipo: tipoPorMime(f.type), fecha: hoyISO(), mime: f.type, tamano: f.size, estado: "procesando" as const };
      let dataUrl: string | undefined;
      if (!grande) {
        try { dataUrl = await leerDataUrl(f); } catch { /* sin copia local */ }
      }
      try {
        agregar("documentos", { ...base, dataUrl, sinArchivo: !dataUrl || undefined });
      } catch {
        // Cuota de almacenamiento local superada: se conservan solo los metadatos.
        actualizar("documentos", id, { dataUrl: undefined, sinArchivo: true });
        nuevos.push(`«${f.name}»: no hay espacio para guardar la copia en este dispositivo; se guardaron solo sus datos.`);
        dataUrl = undefined;
      }
      if (grande) nuevos.push(`«${f.name}» pesa ${fTamano(f.size)} (más de 4 MB): se guardaron solo sus datos, no el archivo. Consérvalo en otra carpeta.`);
      void procesar(id, f);
    }
    if (nuevos.length) setAvisos((a) => [...a, ...nuevos]);
  };

  const obtenerArchivo = async (d: DocumentoMedico): Promise<File | null> => {
    const m = archivosEnMemoria.get(d.id);
    if (m) return m;
    if (d.dataUrl) {
      const f = await dataUrlAArchivo(d.dataUrl, d.nombre, d.mime);
      archivosEnMemoria.set(d.id, f);
      return f;
    }
    if (d.url) {
      try {
        const r = await fetch(d.url);
        if (!r.ok) return null;
        const f = new File([await r.blob()], d.nombre, { type: d.mime });
        archivosEnMemoria.set(d.id, f);
        return f;
      } catch { return null; }
    }
    return null;
  };

  const reintentar = async (d: DocumentoMedico) => {
    const f = await obtenerArchivo(d);
    if (f) return procesar(d.id, f);
    reelegirId.current = d.id;
    reelegirRef.current?.click();
  };

  const abrirVista = async (d: DocumentoMedico) => {
    const f = await obtenerArchivo(d);
    if (!f) return;
    setVista({ doc: d, url: URL.createObjectURL(f) });
  };
  const cerrarVista = () => {
    if (vista) URL.revokeObjectURL(vista.url);
    setVista(null);
  };

  const onDrop = (e: DragEvent) => {
    e.preventDefault();
    setArrastrando(false);
    void subir(e.dataTransfer.files);
  };

  const ordenados = [...docs].sort((a, b) => b.fecha.localeCompare(a.fecha) || b.id.localeCompare(a.id));
  const revisarDoc = docs.find((d) => d.id === revisarId && d.extraccion) ?? null;

  return (
    <div className="flex flex-col gap-5">
      <div
        ref={zonaRef}
        tabIndex={0}
        role="button"
        aria-label="Zona para subir documentos"
        onClick={() => inputRef.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), inputRef.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setArrastrando(true); }}
        onDragLeave={() => setArrastrando(false)}
        onDrop={onDrop}
        className={cn(
          "relative flex cursor-pointer flex-col items-center gap-3 rounded-[var(--radius-card)] border-2 border-dashed border-line bg-surface px-6 py-10 text-center outline-none transition-all duration-300",
          "focus-visible:border-accent focus-visible:ring-4 focus-visible:ring-accent-soft",
          arrastrando && "border-accent bg-accent-soft/50",
        )}
      >
        {resaltar > 0 && (
          <motion.span
            key={resaltar}
            aria-hidden
            className="pointer-events-none absolute -inset-0.5 rounded-[var(--radius-card)] border-2 border-accent ring-4 ring-accent-soft"
            initial={{ opacity: 0 }}
            animate={{ opacity: [0, 1, 1, 0] }}
            transition={{ duration: 2, times: [0, 0.15, 0.7, 1], delay: 0.3 }}
          />
        )}
        <motion.div animate={{ y: arrastrando ? -4 : 0 }} transition={{ duration: 0.3, ease }} className="flex size-12 items-center justify-center rounded-full bg-surface-2 text-accent">
          <Upload size={22} strokeWidth={1.8} />
        </motion.div>
        <div>
          <p className="font-medium">{arrastrando ? "Suelta para subir" : "Arrastra aquí tus documentos"}</p>
          <p className="mt-1 text-[13px] text-muted">PDF, foto o audio. Se leerán automáticamente y podrás revisar antes de guardar.</p>
        </div>
        <div className="mt-1 flex flex-wrap justify-center gap-2" onClick={(e) => e.stopPropagation()}>
          <Button variant="primary" onClick={() => inputRef.current?.click()}><FileText {...ic} /> Elegir archivo</Button>
          <Button className="md:hidden" onClick={() => camRef.current?.click()}><Camera {...ic} /> Tomar foto</Button>
        </div>
        <input ref={inputRef} type="file" accept={ACCEPT} multiple hidden onChange={(e) => { void subir(e.target.files); e.target.value = ""; }} />
        <input ref={camRef} type="file" accept="image/*" capture="environment" hidden onChange={(e) => { void subir(e.target.files); e.target.value = ""; }} />
        <input
          ref={reelegirRef} type="file" accept={ACCEPT} hidden
          onChange={(e) => {
            const f = e.target.files?.[0];
            const id = reelegirId.current;
            e.target.value = "";
            if (f && id) { archivosEnMemoria.set(id, f); void procesar(id, f); }
          }}
        />
      </div>

      <AnimatePresence>
        {avisos.length > 0 && (
          <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }} className="overflow-hidden">
            <div className="flex items-start gap-3 rounded-2xl bg-warn-soft px-4 py-3 text-[14px] text-warn">
              <ul className="flex-1 space-y-1">{avisos.map((a, i) => <li key={i}>{a}</li>)}</ul>
              <button onClick={() => setAvisos([])} aria-label="Cerrar avisos" className="rounded-full p-1 hover:bg-surface/50"><X size={15} strokeWidth={1.8} /></button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {ordenados.length === 0 ? (
        <Card><Empty ilustracion={<IlusDocumento />} title="Aún no hay documentos" text="Sube resultados de laboratorio, historias clínicas o fórmulas para tenerlos en un solo lugar." /></Card>
      ) : (
        <Card className="p-0">
          <ul className="divide-y divide-line">
            <AnimatePresence initial={false}>
              {ordenados.map((d) => {
                const Icono = d.mime.startsWith("image/") ? FileImage : d.mime.startsWith("audio/") ? FileAudio : FileText;
                const e = ESTADO[d.estado];
                const previsualizable = (d.dataUrl || d.url || archivosEnMemoria.has(d.id)) && /^(application\/pdf|image\/|audio\/)/.test(d.mime);
                return (
                  <motion.li key={d.id} layout initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.3, ease }} className="px-4 py-3.5 md:px-5">
                    <div className="flex items-start gap-3">
                      <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-muted"><Icono size={17} strokeWidth={1.8} /></div>
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                          <p className="min-w-0 truncate font-medium">{d.nombre}</p>
                          <Badge tone={e.t}>
                            {d.estado === "procesando" && <LoaderCircle size={12} strokeWidth={2} className="animate-spin" />}
                            {e.l}
                          </Badge>
                        </div>
                        <p className="mt-0.5 text-[13px] text-muted">
                          {TIPO[d.tipo]} · {fFecha(d.fecha)} · {fTamano(d.tamano)}{d.sinArchivo && " · Sin copia local"}
                        </p>
                        {d.estado === "pendiente" && d.error && <p className="mt-1 text-[13px] text-warn">{d.error}</p>}
                        {d.estado === "procesado" && typeof (d.extraccion as { resumen?: string })?.resumen === "string" && (
                          <p className="mt-1 line-clamp-2 text-[13px] text-muted">{(d.extraccion as { resumen: string }).resumen}</p>
                        )}
                      </div>
                    </div>
                    <div className="mt-2.5 flex flex-wrap gap-1.5 pl-12">
                      {d.estado === "revisar" && <Button variant="primary" className="h-8 px-3 text-[13px]" onClick={() => setRevisarId(d.id)}><ScanText size={15} strokeWidth={1.8} /> Revisar</Button>}
                      {d.estado === "pendiente" && <Button className="h-8 px-3 text-[13px]" onClick={() => void reintentar(d)}><RotateCw size={15} strokeWidth={1.8} /> Reintentar</Button>}
                      {previsualizable && <Button variant="ghost" className="h-8 px-3 text-[13px]" onClick={() => void abrirVista(d)}><Eye size={15} strokeWidth={1.8} /> Ver</Button>}
                      <Button
                        variant="ghost"
                        className="h-8 px-3 text-[13px] text-muted"
                        disabled={d.estado === "procesando"}
                        onClick={() => { if (confirm(`¿Eliminar «${d.nombre}»? Los registros ya creados a partir de él se conservan.`)) { archivosEnMemoria.delete(d.id); eliminar("documentos", d.id); } }}
                      >
                        <Trash2 size={15} strokeWidth={1.8} /> Eliminar
                      </Button>
                    </div>
                  </motion.li>
                );
              })}
            </AnimatePresence>
          </ul>
        </Card>
      )}

      <RevisionSheet doc={revisarDoc} onClose={() => setRevisarId(null)} />

      <Sheet open={!!vista} onClose={cerrarVista} title={vista?.doc.nombre ?? ""}>
        {vista && (
          vista.doc.mime.startsWith("image/") ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={vista.url} alt={vista.doc.nombre} className="w-full rounded-xl border border-line" />
          ) : vista.doc.mime.startsWith("audio/") ? (
            <audio src={vista.url} controls className="w-full" />
          ) : (
            <div className="flex flex-col gap-3">
              <iframe src={vista.url} title={vista.doc.nombre} className="h-[65dvh] w-full rounded-xl border border-line bg-surface-2" />
              <a href={vista.url} target="_blank" rel="noreferrer" className="self-start text-[14px] font-medium text-accent">Abrir en otra pestaña</a>
            </div>
          )
        )}
      </Sheet>
    </div>
  );
}
