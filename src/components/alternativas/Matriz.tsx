"use client";
import { useState } from "react";
import { motion } from "motion/react";
import { Card, CardTitle } from "@/components/ui";
import { useSalud } from "@/lib/store";
import { fNum } from "@/lib/format";
import { cn } from "@/lib/cn";
import type { Alternativa } from "@/lib/types";

export const CRITERIOS = [
  { key: "eficacia", label: "Eficacia" },
  { key: "costo", label: "Costo" },
  { key: "facilidad", label: "Facilidad" },
  { key: "tolerancia", label: "Tolerancia" },
  { key: "acceso", label: "Acceso" },
] as const;
type Pesos = Record<string, number>;

const CLAVE = "datasalud-alternativas-pesos";
const PESOS_INICIALES: Pesos = Object.fromEntries(CRITERIOS.map((c) => [c.key, 3]));

/** Pesos guardados solo para esta pantalla (localStorage propio). Se monta tras hidratar. */
function leerPesos(): Pesos {
  try {
    const raw = typeof window !== "undefined" ? localStorage.getItem(CLAVE) : null;
    return raw ? { ...PESOS_INICIALES, ...JSON.parse(raw) } : PESOS_INICIALES;
  } catch {
    return PESOS_INICIALES;
  }
}
function usePesos() {
  const [pesos, setPesos] = useState<Pesos>(leerPesos);
  const cambiar = (k: string, v: number) =>
    setPesos((p) => {
      const n = { ...p, [k]: v };
      try { localStorage.setItem(CLAVE, JSON.stringify(n)); } catch { /* ignorar */ }
      return n;
    });
  return [pesos, cambiar] as const;
}

const puntaje = (a: Alternativa, c: string) => a.puntajes?.[c] ?? 3;
function ponderado(a: Alternativa, pesos: Pesos) {
  const total = CRITERIOS.reduce((s, c) => s + pesos[c.key], 0);
  if (!total) return 0;
  return CRITERIOS.reduce((s, c) => s + pesos[c.key] * puntaje(a, c.key), 0) / total;
}

const spring = { type: "spring", bounce: 0.15, duration: 0.5 } as const;

export function Matriz() {
  const alternativas = useSalud((s) => s.alternativas);
  const actualizar = useSalud((s) => s.actualizar);
  const [pesos, cambiarPeso] = usePesos();

  const ranking = alternativas
    .map((a) => ({ a, total: ponderado(a, pesos) }))
    .sort((x, y) => y.total - x.total || x.a.nombre.localeCompare(y.a.nombre));

  const setPuntaje = (a: Alternativa, c: string, v: number) =>
    actualizar("alternativas", a.id, { puntajes: { ...a.puntajes, [c]: v } });

  return (
    <div className="grid gap-4 lg:grid-cols-[260px_1fr]">
      <Card className="self-start">
        <CardTitle hint="0 = no importa · 5 = muy importante">Importancia</CardTitle>
        <div className="flex flex-col gap-4">
          {CRITERIOS.map((c) => (
            <label key={c.key} className="flex flex-col gap-1.5">
              <span className="flex items-center justify-between text-[13px]">
                <span className="font-medium">{c.label}</span>
                <span className="tabular text-muted">{pesos[c.key]}</span>
              </span>
              <input
                type="range" min={0} max={5} step={1}
                value={pesos[c.key]}
                onChange={(e) => cambiarPeso(c.key, Number(e.target.value))}
                className="h-1.5 w-full cursor-pointer accent-accent"
                aria-label={`Importancia de ${c.label}`}
              />
            </label>
          ))}
        </div>
        <p className="mt-4 text-[12px] leading-snug text-faint">Puntajes de 1 a 5: 5 es lo más favorable para ti (en costo, 5 = más asequible).</p>
      </Card>

      <div className="min-w-0">
        {/* Escritorio: tabla */}
        <Card className="hidden overflow-x-auto p-0 md:block">
          <table className="w-full text-[13px]">
            <thead>
              <tr className="border-b border-line text-left text-[11px] font-medium uppercase tracking-wide text-faint">
                <th className="py-3 pl-5 pr-2 font-medium">#</th>
                <th className="px-2 py-3 font-medium">Alternativa</th>
                {CRITERIOS.map((c) => (
                  <th key={c.key} className={cn("px-2 py-3 text-center font-medium", pesos[c.key] === 0 && "opacity-40")}>{c.label}</th>
                ))}
                <th className="py-3 pl-2 pr-5 text-right font-medium">Puntaje</th>
              </tr>
            </thead>
            <tbody>
              {ranking.map(({ a, total }, i) => (
                <motion.tr key={a.id} layout transition={spring} className="border-b border-line last:border-0">
                  <td className="py-3 pl-5 pr-2 tabular text-muted">{i + 1}</td>
                  <td className="max-w-[200px] px-2 py-3 font-medium"><span className="line-clamp-2">{a.nombre}</span></td>
                  {CRITERIOS.map((c) => (
                    <td key={c.key} className={cn("px-2 py-3", pesos[c.key] === 0 && "opacity-40")}>
                      <div className="flex justify-center">
                        <Puntos valor={puntaje(a, c.key)} onChange={(v) => setPuntaje(a, c.key, v)} etiqueta={`${c.label} de ${a.nombre}`} />
                      </div>
                    </td>
                  ))}
                  <td className="py-3 pl-2 pr-5 text-right"><Total total={total} lider={i === 0} /></td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </Card>

        {/* Móvil: tarjetas */}
        <div className="flex flex-col gap-3 md:hidden">
          {ranking.map(({ a, total }, i) => (
            <motion.div key={a.id} layout transition={spring}>
              <Card className="p-4">
                <div className="mb-3 flex items-center gap-3">
                  <span className="tabular w-5 text-[13px] text-muted">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-[15px] font-semibold">{a.nombre}</span>
                  <Total total={total} lider={i === 0} />
                </div>
                <div className="flex flex-col gap-1.5 pl-8">
                  {CRITERIOS.map((c) => (
                    <div key={c.key} className={cn("flex items-center justify-between", pesos[c.key] === 0 && "opacity-40")}>
                      <span className="text-[13px] text-muted">{c.label}</span>
                      <Puntos grande valor={puntaje(a, c.key)} onChange={(v) => setPuntaje(a, c.key, v)} etiqueta={`${c.label} de ${a.nombre}`} />
                    </div>
                  ))}
                </div>
              </Card>
            </motion.div>
          ))}
        </div>
      </div>
    </div>
  );
}

function Total({ total, lider }: { total: number; lider: boolean }) {
  return (
    <span className={cn("inline-flex min-w-[48px] justify-center rounded-full px-2.5 py-0.5 text-[13px] font-semibold tabular", lider ? "bg-accent-soft text-accent" : "bg-surface-2 text-ink")}>
      {fNum(total, 1)}
    </span>
  );
}

function Puntos({ valor, onChange, etiqueta, grande }: { valor: number; onChange: (v: number) => void; etiqueta: string; grande?: boolean }) {
  return (
    <div role="radiogroup" aria-label={etiqueta} className="flex">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          role="radio"
          aria-checked={valor === n}
          aria-label={`${n}`}
          onClick={() => onChange(n)}
          className={cn("group flex items-center justify-center", grande ? "h-8 w-7" : "h-6 w-[18px]")}
        >
          <span
            className={cn(
              "rounded-full transition-all duration-200 group-hover:scale-125",
              grande ? "h-2.5 w-2.5" : "h-2 w-2",
              n <= valor ? "bg-accent" : "bg-line",
            )}
          />
        </button>
      ))}
    </div>
  );
}
