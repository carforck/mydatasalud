"use client";
import { useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Search } from "lucide-react";
import { Badge, Card, Empty, Input, Segmented, ease } from "@/components/ui";
import { fCop, fFecha } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { AtencionEps } from "@/lib/types";
import { SERVICIOS, categoriaServicio, conTildes, nombreServicio, sinTildes, tipoBarra, type ServicioId } from "./datos";
import { IlusDocumento } from "@/components/ui/ilustraciones";

const VISIBLES = 4;

export function LineaTiempoEps({ atenciones, servicioInicial }: { atenciones: AtencionEps[]; servicioInicial?: ServicioId }) {
  const annos = useMemo(() => [...new Set(atenciones.map((a) => a.fecha.slice(0, 4)))].sort(), [atenciones]);
  const [anno, setAnno] = useState<string>("todos");
  const [servicio, setServicio] = useState<ServicioId | "todos">(servicioInicial ?? "todos");
  const [q, setQ] = useState("");
  const [expandidos, setExpandidos] = useState<Set<string>>(new Set());

  const conteoServ = useMemo(() => {
    const m = new Map<ServicioId, number>();
    for (const a of atenciones) if (anno === "todos" || a.fecha.startsWith(anno)) m.set(categoriaServicio(a.servicio), (m.get(categoriaServicio(a.servicio)) ?? 0) + 1);
    return m;
  }, [atenciones, anno]);

  const filtradas = useMemo(() => {
    const t = sinTildes(q.trim());
    return atenciones
      .filter((a) => anno === "todos" || a.fecha.startsWith(anno))
      .filter((a) => servicio === "todos" || categoriaServicio(a.servicio) === servicio)
      .filter((a) => !t || sinTildes([a.servicio, a.procedimiento, a.dxCodigo, a.dxNombre, a.prestador, a.cups].filter(Boolean).join(" ")).includes(t))
      .sort((a, b) => b.fecha.localeCompare(a.fecha));
  }, [atenciones, anno, servicio, q]);

  const porAnno = useMemo(() => {
    const m = new Map<string, Map<string, AtencionEps[]>>();
    for (const a of filtradas) {
      const y = a.fecha.slice(0, 4);
      const dias = m.get(y) ?? new Map<string, AtencionEps[]>();
      dias.set(a.fecha, [...(dias.get(a.fecha) ?? []), a]);
      m.set(y, dias);
    }
    return [...m.entries()];
  }, [filtradas]);

  const alternar = (d: string) => setExpandidos((s) => { const n = new Set(s); if (n.has(d)) n.delete(d); else n.add(d); return n; });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col gap-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="-mx-1 overflow-x-auto px-1 [scrollbar-width:none]">
            <div className="w-max">
              <Segmented value={anno} onChange={setAnno} options={[{ value: "todos", label: "Todos" }, ...annos.map((y) => ({ value: y, label: y }))]} />
            </div>
          </div>
          <div className="relative sm:w-64">
            <Search size={16} strokeWidth={1.8} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-faint" />
            <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar servicio, examen, CIE-10…" className="pl-9" aria-label="Buscar atenciones" />
          </div>
        </div>
        <div className="flex flex-wrap gap-1.5">
          <Chip activo={servicio === "todos"} onClick={() => setServicio("todos")}>Todos</Chip>
          {SERVICIOS.filter((s) => conteoServ.get(s.id)).map((s) => (
            <Chip key={s.id} activo={servicio === s.id} onClick={() => setServicio(s.id)}>
              {s.label} <span className="tabular text-faint">{conteoServ.get(s.id)}</span>
            </Chip>
          ))}
        </div>
      </div>

      {filtradas.length === 0 ? (
        <Card><Empty ilustracion={<IlusDocumento />} title="Sin atenciones" text="Ninguna atención coincide con los filtros." /></Card>
      ) : (
        <div className="flex flex-col gap-6">
          {porAnno.map(([y, dias]) => (
            <section key={y}>
              <h3 className="mb-2 flex items-baseline gap-2 text-[13px] font-semibold uppercase tracking-wide text-faint">
                {y} <span className="font-normal normal-case tracking-normal">· {[...dias.values()].reduce((s, d) => s + d.length, 0)} atenciones en {dias.size} {dias.size === 1 ? "día" : "días"}</span>
              </h3>
              <Card className="p-0">
                <ol className="divide-y divide-line">
                  {[...dias.entries()].map(([dia, items]) => {
                    const abierto = expandidos.has(dia);
                    const vis = abierto ? items : items.slice(0, VISIBLES);
                    const valor = items.reduce((s, a) => s + (a.valorCop || 0), 0);
                    return (
                      <li key={dia} className="grid grid-cols-[64px_1fr] gap-3 px-4 py-4 md:grid-cols-[92px_1fr] md:px-5">
                        <div className="pt-0.5">
                          <p className="text-[14px] font-semibold tabular">{fFecha(dia, "d MMM")}</p>
                          <p className="text-[12px] capitalize text-faint">{fFecha(dia, "EEEE")}</p>
                        </div>
                        <div className="min-w-0">
                          <ul className="flex flex-col gap-2.5">
                            <AnimatePresence initial={false}>
                              {vis.map((a) => (
                                <motion.li key={a.id} layout="position" initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}
                                  transition={{ duration: 0.25, ease }} className="min-w-0">
                                  <p className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[14px] font-medium">
                                    {nombreServicio(a.servicio)}
                                    <Badge tone={tipoBarra(a.tipo) === "consulta" ? "accent" : "neutral"} className="px-2 text-[11px]">{a.tipo}</Badge>
                                  </p>
                                  {a.procedimiento && <p className="text-[13px] leading-snug text-muted">{conTildes(a.procedimiento)}</p>}
                                  {a.dxCodigo && (
                                    <p className="mt-0.5 text-[12px] leading-snug text-faint">
                                      <span className="tabular font-medium">{a.dxCodigo}</span> · {conTildes(a.dxNombre ?? "")}
                                    </p>
                                  )}
                                </motion.li>
                              ))}
                            </AnimatePresence>
                          </ul>
                          {items.length > VISIBLES && (
                            <button onClick={() => alternar(dia)} className="mt-2 text-[13px] font-medium text-accent">
                              {abierto ? "Ver menos" : `Ver ${items.length - VISIBLES} más`}
                            </button>
                          )}
                          <p className="mt-2 text-[12px] text-faint">
                            {items[0].prestador} · {items[0].municipio}{valor > 0 && ` · ${fCop(valor)} reportados`}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              </Card>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}

function Chip({ activo, onClick, children }: { activo: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} aria-pressed={activo}
      className={cn("inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[13px] font-medium transition",
        activo ? "border-accent bg-accent-soft text-accent" : "border-line text-muted hover:bg-surface-2")}>
      {children}
    </button>
  );
}
