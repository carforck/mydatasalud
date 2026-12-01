"use client";
import { AnimatePresence, motion } from "motion/react";
import { Check, Plus, X } from "lucide-react";
import { useState } from "react";
import { Button, Card, CardTitle, Empty, Input, ease } from "@/components/ui";
import { cn } from "@/lib/cn";
import { hoyISO, useSalud } from "@/lib/store";
import { IlusBurbuja } from "@/components/ui/ilustraciones";

export function PreguntasCita() {
  const preguntas = useSalud((s) => s.preguntas);
  const agregar = useSalud((s) => s.agregar);
  const actualizar = useSalud((s) => s.actualizar);
  const eliminar = useSalud((s) => s.eliminar);
  const [texto, setTexto] = useState("");

  const lista = [...preguntas].sort((a, b) => Number(a.resuelta) - Number(b.resuelta) || b.creada.localeCompare(a.creada));
  const pendientes = preguntas.filter((p) => !p.resuelta).length;

  const anadir = () => {
    const t = texto.trim();
    if (!t) return;
    agregar("preguntas", { texto: t, creada: hoyISO(), resuelta: false });
    setTexto("");
  };

  return (
    <Card className="h-full">
      <CardTitle hint={preguntas.length ? `${pendientes} ${pendientes === 1 ? "pendiente" : "pendientes"}` : "Se mostrarán en el modo consulta"}>
        Preguntas para mi próxima cita
      </CardTitle>
      <form onSubmit={(e) => { e.preventDefault(); anadir(); }} className="flex gap-2">
        <Input value={texto} onChange={(e) => setTexto(e.target.value)} placeholder="Escribe una pregunta…" aria-label="Nueva pregunta" />
        <Button type="submit" variant="primary" disabled={!texto.trim()} className="h-10 shrink-0 px-3" aria-label="Añadir pregunta">
          <Plus size={17} strokeWidth={1.8} />
        </Button>
      </form>
      {!lista.length ? (
        <Empty ilustracion={<IlusBurbuja />} title="Sin preguntas" text="Anota aquí lo que quieras consultar para no olvidarlo en la cita." />
      ) : (
        <ul className="mt-3 flex flex-col">
          <AnimatePresence initial={false}>
            {lista.map((p) => (
              <motion.li key={p.id} layout initial={{ opacity: 0, y: -4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, height: 0 }} transition={{ duration: 0.28, ease }}
                className="group flex items-start gap-3 border-b border-line py-2.5 last:border-0">
                <button
                  type="button"
                  onClick={() => actualizar("preguntas", p.id, { resuelta: !p.resuelta })}
                  aria-label={p.resuelta ? "Marcar como pendiente" : "Marcar como resuelta"}
                  className={cn(
                    "mt-0.5 flex size-5 shrink-0 items-center justify-center rounded-full border transition-colors",
                    p.resuelta ? "border-accent bg-accent text-bg" : "border-line hover:border-accent",
                  )}
                >
                  {p.resuelta && <motion.span initial={{ scale: 0 }} animate={{ scale: 1 }}><Check size={12} strokeWidth={2.4} /></motion.span>}
                </button>
                <span className={cn("flex-1 text-[14.5px] leading-snug transition-colors", p.resuelta && "text-faint line-through")}>{p.texto}</span>
                <button type="button" onClick={() => eliminar("preguntas", p.id)} aria-label="Eliminar pregunta"
                  className="rounded-full p-1 text-faint opacity-100 hover:bg-surface-2 hover:text-muted md:opacity-0 md:group-hover:opacity-100 md:focus:opacity-100">
                  <X size={14} strokeWidth={1.8} />
                </button>
              </motion.li>
            ))}
          </AnimatePresence>
        </ul>
      )}
    </Card>
  );
}
