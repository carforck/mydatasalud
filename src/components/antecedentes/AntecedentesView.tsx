"use client";
// Antecedentes familiares: árbol táctil por generaciones, resumen por condición, alertas y completitud.
import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { Check, CircleHelp, ClipboardCopy, Info, MessageCircleQuestion, Plus, Share2, UserRound } from "lucide-react";
import { Button, Card, CardTitle, PageHeader, Sheet, Stagger, StaggerItem, ease } from "@/components/ui";
import { EsqueletoPagina } from "@/components/expediente/campos";
import { useHidratado, useSalud } from "@/lib/store";
import { cn } from "@/lib/cn";
import type { AntecedenteFamiliar, Familiar, Parentesco } from "@/lib/types";
import {
  GRUPO_COLOR, GRUPO_LABEL, PARENTESCOS, alertas, completitud, etiquetaFamiliar, familiaresVisibles, grupoDe, idFamiliar,
  resumenPorCondicion, textoPreguntas, type Grupo,
} from "./catalogo";
import { FamiliarSheet } from "./FamiliarSheet";

export function AntecedentesView() {
  const ok = useHidratado();
  const familiares = useSalud((s) => s.familiares);
  const antecedentes = useSalud((s) => s.antecedentesFamiliares);
  const agregar = useSalud((s) => s.agregar);
  const [abierto, setAbierto] = useState<Familiar | null>(null);
  const [preguntas, setPreguntas] = useState(false);

  const header = <PageHeader title="Antecedentes familiares" subtitle="La salud de tu familia, solo por parentesco (sin nombres)." />;
  if (!ok) return <>{header}<EsqueletoPagina /></>;

  const visibles = familiaresVisibles(familiares);
  const de = (...ps: Parentesco[]) => visibles.filter((f) => ps.includes(f.parentesco));
  const comp = completitud(familiares, antecedentes);
  const resumen = resumenPorCondicion(antecedentes, familiares);
  const avisos = alertas(antecedentes, familiares);

  /** Agrega un familiar "múltiple" (Hermano 2…) y abre su hoja. */
  const sumar = (p: Parentesco) => {
    const orden = Math.max(0, ...familiares.filter((f) => f.parentesco === p).map((f) => f.orden)) + 1;
    const nuevo: Familiar = { id: idFamiliar(p, orden), parentesco: p, orden };
    agregar("familiares", nuevo);
    setAbierto(nuevo);
  };

  const nodo = (f: Familiar, corto?: string) => (
    <Nodo key={f.id} f={f} etiqueta={corto ?? etiquetaFamiliar(f, visibles)} antecedentes={antecedentes.filter((a) => a.familiarId === f.id)} onClick={() => setAbierto(f)} />
  );
  const sinLado = (f: Familiar) => etiquetaFamiliar(f, visibles).replace(/ (materno|materna|paterno|paterna)/, "");

  return (
    <>
      {header}
      <Stagger className="mx-auto flex max-w-3xl flex-col gap-4">
        {/* Completitud */}
        <StaggerItem>
          <Card>
            <p className="text-[15px] font-medium">
              Has registrado <span className="tabular">{comp.registrados}</span> de <span className="tabular">{comp.total}</span> familiares directos
            </p>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface-2">
              <motion.div className="h-full rounded-full bg-accent" initial={{ width: 0 }} animate={{ width: `${comp.total ? (comp.registrados / comp.total) * 100 : 0}%` }} transition={{ duration: 0.7, ease }} />
            </div>
            <p className="mt-2 text-[13px] text-muted">
              {comp.faltan.length ? "Los antecedentes de padres, hermanos y abuelos ayudan a estimar tu riesgo cardiometabólico. Pregunta en casa lo que no sepas." : "Completo. Si algo cambia en la familia, actualízalo aquí."}
            </p>
            <Button className="mt-3 w-full sm:w-auto" onClick={() => setPreguntas(true)}><MessageCircleQuestion size={16} strokeWidth={1.8} /> Preguntas para hacerle a mi familia</Button>
          </Card>
        </StaggerItem>

        {/* Árbol */}
        <StaggerItem>
          <Card className="px-3 sm:px-5">
            <div className="px-2 sm:px-0"><CardTitle hint="Toca a cada familiar para registrar sus condiciones">Árbol familiar</CardTitle></div>

            <Generacion titulo="Abuelos">
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <Lado titulo="Materna">{de("abuelo_materno", "abuela_materna").map((f) => nodo(f, sinLado(f)))}</Lado>
                <Lado titulo="Paterna">{de("abuelo_paterno", "abuela_paterna").map((f) => nodo(f, sinLado(f)))}</Lado>
              </div>
            </Generacion>
            <Conector />
            <Generacion titulo="Padres y tíos">
              <div className="grid grid-cols-2 gap-2 sm:gap-3">
                <div className="flex flex-col gap-2">
                  {de("madre").map((f) => nodo(f))}
                  <Fila>{de("tio_materno", "tia_materna").map((f) => nodo(f, sinLado(f)))}</Fila>
                  <Fila><Sumar onClick={() => sumar("tio_materno")}>Tío</Sumar><Sumar onClick={() => sumar("tia_materna")}>Tía</Sumar></Fila>
                </div>
                <div className="flex flex-col gap-2">
                  {de("padre").map((f) => nodo(f))}
                  <Fila>{de("tio_paterno", "tia_paterna").map((f) => nodo(f, sinLado(f)))}</Fila>
                  <Fila><Sumar onClick={() => sumar("tio_paterno")}>Tío</Sumar><Sumar onClick={() => sumar("tia_paterna")}>Tía</Sumar></Fila>
                </div>
              </div>
            </Generacion>
            <Conector />
            <Generacion titulo="Tú y hermanos">
              <Fila>
                <Link href="/expediente?tab=diagnosticos" className="tactil flex min-h-[68px] min-w-[84px] flex-1 basis-[84px] flex-col items-center justify-center gap-1 rounded-2xl bg-ink px-2 py-2 text-bg sm:max-w-[140px]">
                  <UserRound size={18} strokeWidth={2} />
                  <span className="text-[13px] font-semibold">Tú</span>
                </Link>
                {de("hermano", "hermana").map((f) => nodo(f))}
              </Fila>
              <Fila className="mt-2"><Sumar onClick={() => sumar("hermano")}>Hermano</Sumar><Sumar onClick={() => sumar("hermana")}>Hermana</Sumar></Fila>
            </Generacion>
            <Conector />
            <Generacion titulo="Hijos">
              {de("hijo", "hija").length > 0 && <Fila className="mb-2">{de("hijo", "hija").map((f) => nodo(f))}</Fila>}
              <Fila><Sumar onClick={() => sumar("hijo")}>Hijo</Sumar><Sumar onClick={() => sumar("hija")}>Hija</Sumar></Fila>
            </Generacion>
            <div className="mt-5 border-t border-line pt-4">
              <Generacion titulo="Otros familiares">
                {de("primo", "otro").length > 0 && <Fila className="mb-2">{de("primo", "otro").map((f) => nodo(f))}</Fila>}
                <Fila><Sumar onClick={() => sumar("primo")}>Primo/a</Sumar><Sumar onClick={() => sumar("otro")}>Otro</Sumar></Fila>
              </Generacion>
            </div>

            <ul className="mt-5 flex flex-wrap gap-x-4 gap-y-1.5 px-2 text-[12px] text-muted sm:px-0">
              {(Object.keys(GRUPO_LABEL) as Grupo[]).map((g) => (
                <li key={g} className="flex items-center gap-1.5"><span className={cn("size-2 rounded-full", GRUPO_COLOR[g])} />{GRUPO_LABEL[g]}</li>
              ))}
              <li className="flex items-center gap-1.5"><Check size={12} strokeWidth={2.4} className="text-accent" />Sin antecedentes</li>
              <li className="flex items-center gap-1.5"><CircleHelp size={12} strokeWidth={2} />No sabe</li>
            </ul>
          </Card>
        </StaggerItem>

        {/* Alertas */}
        {avisos.length > 0 && (
          <StaggerItem>
            <Card className="border-warn/30 bg-warn-soft/40">
              <div className="mb-3 flex items-start gap-2.5">
                <Info size={18} strokeWidth={1.8} className="mt-0.5 shrink-0 text-warn" />
                <div>
                  <h2 className="text-[15px] font-semibold">Para conversar con tu médico</h2>
                  <p className="text-[13px] text-muted">No es un diagnóstico: son antecedentes que suelen tenerse en cuenta al estimar el riesgo.</p>
                </div>
              </div>
              <ul className="flex flex-col gap-3">
                {avisos.map((a) => (
                  <li key={a.id} className="rounded-2xl bg-surface px-4 py-3">
                    <p className="text-[14px] font-medium">{a.titulo}</p>
                    <p className="mt-0.5 text-[13px] leading-relaxed text-muted">{a.detalle}</p>
                  </li>
                ))}
              </ul>
            </Card>
          </StaggerItem>
        )}

        {/* Resumen por condición */}
        <StaggerItem>
          <Card className="px-0 pb-2">
            <div className="px-5"><CardTitle hint="Quién de tu familia tiene o tuvo cada condición">Resumen por condición</CardTitle></div>
            {resumen.length === 0 ? (
              <p className="px-5 pb-3 text-[14px] text-muted">Aún no hay condiciones registradas. Toca un familiar del árbol para empezar.</p>
            ) : (
              <ul>
                <AnimatePresence initial={false}>
                  {resumen.map((r) => (
                    <motion.li key={r.clave} layout initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.25, ease }} className="overflow-hidden">
                      <div className="flex items-start gap-3 border-t border-line px-5 py-3">
                        <span className={cn("mt-1.5 size-2.5 shrink-0 rounded-full", GRUPO_COLOR[r.grupo])} />
                        <p className="text-[14px] leading-snug"><span className="font-medium">{r.nombre}:</span> <span className="text-muted">{r.familiares.join(", ")}</span></p>
                      </div>
                    </motion.li>
                  ))}
                </AnimatePresence>
              </ul>
            )}
          </Card>
        </StaggerItem>
      </Stagger>

      <FamiliarSheet familiar={abierto} onClose={() => setAbierto(null)} />
      <PreguntasSheet open={preguntas} onClose={() => setPreguntas(false)} faltan={comp.faltan} />
    </>
  );
}

/* ─── Piezas ──────────────────────────────────────────────────────────────── */

function Generacion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section>
      <h3 className="mb-2 text-center text-[11px] font-semibold uppercase tracking-[0.08em] text-faint">{titulo}</h3>
      {children}
    </section>
  );
}

function Lado({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="rounded-2xl bg-surface-2/60 p-1.5">
      <p className="mb-1 text-center text-[11px] text-muted">{titulo}</p>
      <div className="grid grid-cols-2 gap-1.5">{children}</div>
    </div>
  );
}

function Fila({ children, className }: { children: ReactNode; className?: string }) {
  return <div className={cn("flex flex-wrap justify-center gap-2", className)}>{children}</div>;
}

function Conector() {
  return <div aria-hidden className="mx-auto my-2 h-5 w-px bg-line" />;
}

function Sumar({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <motion.button type="button" whileTap={{ scale: 0.94 }} onClick={onClick}
      className="inline-flex h-8 items-center gap-1 rounded-full border border-dashed border-line px-3 text-[12.5px] font-medium text-muted active:bg-surface-2">
      <Plus size={13} strokeWidth={2} />{children}
    </motion.button>
  );
}

function Nodo({ f, etiqueta, antecedentes, onClick }: { f: Familiar; etiqueta: string; antecedentes: AntecedenteFamiliar[]; onClick: () => void }) {
  const registrado = antecedentes.length > 0 || !!f.estado;
  const grupos = antecedentes.map((a) => grupoDe(a.condicion));
  const fallecio = antecedentes.some((a) => a.fallecio);
  const sexo = PARENTESCOS[f.parentesco].sexo;
  return (
    <motion.button type="button" layout whileTap={{ scale: 0.95 }} onClick={onClick} transition={{ layout: { duration: 0.3, ease } }}
      aria-label={`${etiqueta}: ${antecedentes.length ? `${antecedentes.length} condición(es)` : f.estado === "sin_antecedentes" ? "sin antecedentes conocidos" : f.estado === "no_se" ? "no se sabe" : "sin registrar"}`}
      className={cn("flex min-h-[68px] min-w-0 flex-1 basis-[84px] flex-col items-center justify-center gap-1 rounded-2xl border px-1.5 py-2 text-center sm:max-w-[160px]",
        registrado ? "border-line bg-surface shadow-[var(--shadow-card)]" : "border-dashed border-line bg-transparent")}>
      <span className={cn("max-w-full truncate text-[13px] font-medium leading-tight", !registrado && "text-muted")}>{etiqueta}</span>
      {antecedentes.length > 0 ? (
        <span className="flex max-w-full flex-wrap justify-center gap-[3px]">
          {grupos.slice(0, 8).map((g, i) => (
            <motion.span key={i} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: "spring", bounce: 0.4, duration: 0.4 }}
              className={cn("size-2 rounded-full", GRUPO_COLOR[g])} />
          ))}
          {grupos.length > 8 && <span className="text-[10px] leading-none text-muted">+{grupos.length - 8}</span>}
        </span>
      ) : f.estado === "sin_antecedentes" ? (
        <Check size={14} strokeWidth={2.4} className="text-accent" />
      ) : f.estado === "no_se" ? (
        <CircleHelp size={14} strokeWidth={2} className="text-muted" />
      ) : (
        <span className="text-[11px] leading-none text-faint">Sin datos</span>
      )}
      {fallecio && <span className="text-[10px] leading-none text-faint">{sexo === "F" ? "Fallecida" : sexo === "M" ? "Fallecido" : "Falleció"}</span>}
    </motion.button>
  );
}

function PreguntasSheet({ open, onClose, faltan }: { open: boolean; onClose: () => void; faltan: string[] }) {
  const [aviso, setAviso] = useState<string | null>(null);
  const texto = textoPreguntas(faltan);

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(texto);
      setAviso("Copiado al portapapeles");
    } catch {
      setAviso("No se pudo copiar; selecciona el texto manualmente");
    }
    setTimeout(() => setAviso(null), 2200);
  };
  const compartir = async () => {
    if (typeof navigator.share === "function") {
      try {
        await navigator.share({ title: "Preguntas sobre la salud de la familia", text: texto });
        return;
      } catch (e) {
        if ((e as Error)?.name === "AbortError") return;
      }
    }
    await copiar();
  };

  return (
    <Sheet open={open} onClose={onClose} title="Preguntas para mi familia">
      <p className="mb-3 text-[14px] text-muted">Una lista breve para enviar por chat o leer en casa. Las respuestas se registran aquí solo por parentesco.</p>
      <pre className="select-text whitespace-pre-wrap rounded-2xl bg-surface-2 p-4 font-sans text-[14px] leading-relaxed">{texto}</pre>
      <div className="mt-4 flex items-center justify-end gap-2">
        <AnimatePresence>
          {aviso && (
            <motion.span initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="mr-auto text-[13px] text-accent">{aviso}</motion.span>
          )}
        </AnimatePresence>
        <Button onClick={copiar}><ClipboardCopy size={16} strokeWidth={1.8} /> Copiar</Button>
        <Button variant="primary" onClick={compartir}><Share2 size={16} strokeWidth={1.8} /> Compartir</Button>
      </div>
    </Sheet>
  );
}
