// Galería de revisión de la iconografía del cuerpo. Solo para desarrollo: en producción responde 404.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MapaCuerpo, NOMBRE_ORGANO, ORGANOS, Organo, resaltadoPara, type Tono } from "@/components/cuerpo";

export const metadata: Metadata = { title: "Cuerpo (dev)", robots: { index: false } };

const TONOS: Tono[] = ["optimo", "atencion", "alto"];

const EJEMPLOS = [
  { titulo: "Presión alta", texto: "148/95 · Afecta corazón, cerebro, riñones, retina y arterias", resaltar: resaltadoPara("presion", "alto") },
  { titulo: "Prediabetes", texto: "HbA1c 6,1 % · Páncreas y órganos que dañaría", resaltar: resaltadoPara("hba1c", "atencion") },
  {
    titulo: "Síndrome metabólico",
    texto: "Cintura, azúcar, grasas y presión a la vez",
    resaltar: [
      { organo: "bascula_cuerpo" as const, tono: "alto" as const },
      { organo: "pancreas_azucar" as const, tono: "atencion" as const },
      { organo: "higado" as const, tono: "atencion" as const },
      { organo: "corazon" as const, tono: "alto" as const },
      { organo: "vasos" as const, tono: "atencion" as const },
      { organo: "articulaciones" as const, tono: "atencion" as const },
    ],
  },
];

export default function DevCuerpo() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="mx-auto max-w-3xl px-4 py-6">
      <h1 className="font-display text-2xl font-semibold text-ink">Cuerpo · iconografía</h1>
      <p className="mt-1 text-sm text-muted">Óptimo · Atención · Alto. Página de revisión, no indexada.</p>

      <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Mapa del cuerpo</h2>
      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        {EJEMPLOS.map((e) => (
          <section key={e.titulo} className="rounded-[var(--radius-card)] bg-surface p-4 shadow-card">
            <h3 className="text-[15px] font-semibold text-ink">{e.titulo}</h3>
            <p className="mt-0.5 text-[13px] text-muted">{e.texto}</p>
            <div className="mt-3 flex justify-center"><MapaCuerpo resaltar={e.resaltar} size={190} /></div>
          </section>
        ))}
      </div>
      <section className="mt-3 flex items-center gap-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-card">
        <MapaCuerpo resaltar={resaltadoPara("ldl", "atencion")} size={120} etiquetas={false} />
        <p className="text-[13px] text-muted">Sin etiquetas, 120 px (LDL: arterias, corazón y cerebro).</p>
      </section>

      <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Órganos</h2>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {ORGANOS.map((t) => (
          <section key={t} data-organo={t} className="rounded-[var(--radius-card)] bg-surface p-3 shadow-card">
            <h3 className="text-[13px] font-semibold text-ink">{NOMBRE_ORGANO[t]}</h3>
            <p className="text-[11px] text-faint">{t}</p>
            <div className="mt-2 flex items-center justify-between">
              {TONOS.map((tono) => <Organo key={tono} tipo={t} tono={tono} size={44} />)}
            </div>
          </section>
        ))}
      </div>

      <h2 className="mt-8 text-[13px] font-semibold uppercase tracking-wide text-muted">Tamaños</h2>
      <div className="mt-3 flex flex-wrap items-end gap-4 rounded-[var(--radius-card)] bg-surface p-4 shadow-card">
        {[24, 32, 48, 72, 96].map((s) => <Organo key={s} tipo="corazon" tono="alto" size={s} />)}
        <Organo tipo="rinones" tono="neutro" size={48} animar={false} />
      </div>
    </div>
  );
}
