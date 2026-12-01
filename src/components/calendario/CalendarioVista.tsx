"use client";
import { addMonths, format, parseISO, startOfMonth } from "date-fns";
import { es } from "date-fns/locale";
import { AnimatePresence, motion } from "motion/react";
import { CalendarPlus, Download, Plus } from "lucide-react";
import { useMemo, useState } from "react";
import { Button, Card, Empty, PageHeader, Segmented, ease } from "@/components/ui";
import { hoyISO, useHidratado, useSalud } from "@/lib/store";
import { combinarEventos, descargarICS, generarICS, porDia as agrupar, type ItemCal } from "./eventos";
import { EventoSheet, type Borrador } from "./EventoSheet";
import { FilaEvento, MesGrid, capital } from "./piezas";
import { IlusCalendario } from "@/components/ui/ilustraciones";

type Vista = "mes" | "proximos";

function Esqueleto() {
  return (
    <div className="grid animate-pulse gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
      <div className="h-[440px] rounded-[var(--radius-card)] bg-surface-2 md:h-[560px]" />
      <div className="h-[240px] rounded-[var(--radius-card)] bg-surface-2" />
    </div>
  );
}

export function CalendarioVista() {
  const ok = useHidratado();
  const [vista, setVista] = useState<Vista>("mes");
  const [borrador, setBorrador] = useState<Borrador | null>(null);
  const eventos = useSalud((s) => s.eventos);
  const lugares = useSalud((s) => s.lugares);
  const [aviso, setAviso] = useState<string | null>(null);

  const nuevo = (fecha?: string) => setBorrador({ titulo: "", tipo: "cita", fecha: fecha ?? hoyISO(), hora: "", lugarId: "", notas: "" });

  const exportar = () => {
    const hoy = hoyISO();
    const futuros = eventos.filter((e) => e.fecha >= hoy).sort((a, b) => a.fecha.localeCompare(b.fecha));
    if (!futuros.length) {
      setAviso("No hay eventos propios futuros para exportar.");
      setTimeout(() => setAviso(null), 2600);
      return;
    }
    descargarICS(generarICS(futuros, lugares));
    setAviso(`${futuros.length} ${futuros.length === 1 ? "evento exportado" : "eventos exportados"}. Ábrelo con Google Calendar o Calendario de Apple.`);
    setTimeout(() => setAviso(null), 3600);
  };

  return (
    <>
      <PageHeader
        title="Calendario"
        subtitle="Citas, exámenes y tratamiento en un solo lugar."
        actions={
          <>
            <Button onClick={exportar} disabled={!ok} title="Exportar eventos propios futuros (.ics)" aria-label="Exportar .ics">
              <Download size={16} strokeWidth={1.8} /><span className="hidden sm:inline">Exportar .ics</span>
            </Button>
            <Button variant="primary" onClick={() => nuevo()} disabled={!ok}>
              <Plus size={16} strokeWidth={1.8} /> Evento
            </Button>
          </>
        }
      />
      <div className="mb-4 flex items-center justify-between gap-3">
        <Segmented value={vista} onChange={setVista} options={[{ value: "mes", label: "Mes" }, { value: "proximos", label: "Próximos" }]} />
        <AnimatePresence>
          {aviso && (
            <motion.p initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} className="text-right text-[12.5px] text-muted">
              {aviso}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
      {!ok ? <Esqueleto /> : <Contenido vista={vista} onNuevo={nuevo} onEditar={(e) => setBorrador({ ...e })} />}
      <EventoSheet inicial={borrador} onClose={() => setBorrador(null)} />
    </>
  );
}

function Contenido({ vista, onNuevo, onEditar }: { vista: Vista; onNuevo: (f?: string) => void; onEditar: (e: Borrador) => void }) {
  const eventos = useSalud((s) => s.eventos);
  const consultas = useSalud((s) => s.consultas);
  const laboratorios = useSalud((s) => s.laboratorios);
  const estudios = useSalud((s) => s.estudios);
  const intervenciones = useSalud((s) => s.intervenciones);
  const bitacora = useSalud((s) => s.bitacora);
  const lugares = useSalud((s) => s.lugares);
  const atenciones = useSalud((s) => s.atenciones);
  const dispensaciones = useSalud((s) => s.dispensaciones);

  const hoy = hoyISO();
  const [mes, setMes] = useState(() => startOfMonth(parseISO(hoy)));
  const [dir, setDir] = useState(0);
  const [seleccion, setSeleccion] = useState(hoy);

  const items = useMemo(
    () => combinarEventos({ eventos, consultas, laboratorios, estudios, intervenciones, bitacora, lugares, atenciones, dispensaciones }),
    [eventos, consultas, laboratorios, estudios, intervenciones, bitacora, lugares, atenciones, dispensaciones],
  );
  const mapa = useMemo(() => agrupar(items), [items]);

  const mover = (delta: number) => {
    setDir(delta);
    setMes((m) => addMonths(m, delta));
  };
  const irHoy = () => {
    const h = startOfMonth(parseISO(hoy));
    setDir(h > mes ? 1 : -1);
    setMes(h);
    setSeleccion(hoy);
  };
  const seleccionar = (d: string) => {
    setSeleccion(d);
    const m = startOfMonth(parseISO(d));
    if (m.getTime() !== mes.getTime()) {
      setDir(m > mes ? 1 : -1);
      setMes(m);
    }
  };
  const editar = (it: ItemCal) => it.evento && onEditar({ ...it.evento });

  if (vista === "proximos") return <Proximos items={items} hoy={hoy} onEditar={editar} onNuevo={onNuevo} />;

  const delDia = mapa.get(seleccion) ?? [];
  const tituloDia = seleccion === hoy ? "Hoy" : capital(format(parseISO(seleccion), "EEEE d 'de' MMMM", { locale: es }));

  return (
    <div className="grid items-start gap-4 md:gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
      <Card className="p-3 sm:p-5">
        <MesGrid mes={mes} dir={dir} hoy={hoy} seleccion={seleccion} porDia={mapa} onSeleccion={seleccionar} onMover={mover} onHoy={irHoy} />
      </Card>
      <Card className="lg:sticky lg:top-6">
        <div className="mb-3 flex items-center justify-between gap-2">
          <AnimatePresence mode="wait" initial={false}>
            <motion.h2 key={seleccion} initial={{ opacity: 0, y: 4 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -4 }} transition={{ duration: 0.2, ease }}
              className="text-[15px] font-semibold">
              {tituloDia}
            </motion.h2>
          </AnimatePresence>
          <button onClick={() => onNuevo(seleccion)} aria-label="Añadir evento en este día" className="rounded-full p-1.5 text-accent hover:bg-accent-soft">
            <CalendarPlus size={18} strokeWidth={1.8} />
          </button>
        </div>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div key={seleccion} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.18 }}>
            {delDia.length ? (
              <div className="-mx-2 flex flex-col">
                {delDia.map((it) => <FilaEvento key={it.key} it={it} onEditar={editar} />)}
              </div>
            ) : (
              <div className="py-6 text-center">
                <p className="text-[14px] text-muted">Nada programado.</p>
                <button onClick={() => onNuevo(seleccion)} className="mt-2 text-[13px] font-medium text-accent">Añadir evento</button>
              </div>
            )}
          </motion.div>
        </AnimatePresence>
      </Card>
    </div>
  );
}

function Proximos({ items, hoy, onEditar, onNuevo }: { items: ItemCal[]; hoy: string; onEditar: (it: ItemCal) => void; onNuevo: () => void }) {
  const proximos = items.filter((i) => i.fecha >= hoy && i.categoria !== "bitacora").slice(0, 40);
  const grupos = new Map<string, ItemCal[]>();
  for (const it of proximos) {
    const k = it.fecha.slice(0, 7);
    grupos.set(k, [...(grupos.get(k) ?? []), it]);
  }

  return (
    <Card>
      {!proximos.length ? (
        <Empty
          ilustracion={<IlusCalendario />}
          title="No hay eventos próximos"
          text="Agrega tus próximas citas, exámenes o recordatorios para tenerlos a la vista."
          action={<Button variant="primary" onClick={() => onNuevo()}><Plus size={16} strokeWidth={1.8} /> Nuevo evento</Button>}
        />
      ) : (
        <div className="flex flex-col gap-5">
          {[...grupos.entries()].map(([k, xs]) => (
            <section key={k}>
              <h3 className="mb-1 px-0 text-[13px] font-semibold text-muted">{capital(format(parseISO(`${k}-01`), "MMMM yyyy", { locale: es }))}</h3>
              <motion.div className="-mx-2 flex flex-col" initial="h" animate="s" variants={{ h: {}, s: { transition: { staggerChildren: 0.04 } } }}>
                {xs.map((it) => (
                  <motion.div key={it.key} variants={{ h: { opacity: 0, y: 8 }, s: { opacity: 1, y: 0, transition: { duration: 0.35, ease } } }}>
                    <FilaEvento it={it} onEditar={onEditar} mostrarFecha />
                  </motion.div>
                ))}
              </motion.div>
            </section>
          ))}
        </div>
      )}
    </Card>
  );
}
