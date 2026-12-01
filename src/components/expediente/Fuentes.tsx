"use client";
import { useState } from "react";
import { ArrowUpRight, Upload } from "lucide-react";
import { Badge, Button, Card, Input, Stagger, StaggerItem } from "@/components/ui";
import { useSalud, hoyISO } from "@/lib/store";

const CLAVE = "datasalud-fuentes-consulta";

interface FuenteOficial {
  id: string;
  nombre: string;
  entidad: string;
  para: string;
  documentos: ("TI" | "CC")[];
  nota?: string;
  url?: string; // solo dominios oficiales verificados
}

const FUENTES: FuenteOficial[] = [
  {
    id: "adres-bdua", nombre: "Consulta de afiliados (BDUA)", entidad: "ADRES",
    para: "Verificar EPS, régimen y estado de afiliación actual e histórico.",
    documentos: ["CC", "TI"], nota: "Consulta también con la TI para ver afiliaciones anteriores a la cédula.",
    url: "https://www.adres.gov.co",
  },
  {
    id: "mi-seguridad-social", nombre: "Mi Seguridad Social", entidad: "Ministerio de Salud y Protección Social",
    para: "Ver afiliaciones a salud, pensión y riesgos laborales, y aportes registrados.",
    documentos: ["CC"], nota: "Requiere registro con usuario y contraseña.",
    url: "https://www.minsalud.gov.co",
  },
  {
    id: "paiweb", nombre: "Carné de vacunación (PAIWEB)", entidad: "Programa Ampliado de Inmunizaciones",
    para: "Historial de vacunas aplicadas y registradas en el sistema nacional.",
    documentos: ["TI", "CC"], nota: "Las vacunas de infancia y adolescencia suelen estar con la TI. Puede solicitarse en el punto de vacunación o la secretaría de salud.",
  },
  {
    id: "eps-mutualser", nombre: "Portal de la EPS", entidad: "Mutual Ser EPS",
    para: "Certificado de afiliación, autorizaciones y servicios prestados.",
    documentos: ["CC", "TI"], nota: "Si no aparece el historial completo, usa la carta de habeas data (derecho de petición).",
  },
  {
    id: "hc-delta", nombre: "Copia de historia clínica", entidad: "IPS Delta",
    para: "Consultas de medicina general, Ruta Crónica HTA y programa Todo Corazón.",
    documentos: ["CC"], nota: "Solicitud presencial o por escrito como titular (Resolución 1995 de 1999).",
  },
  {
    id: "hc-citisalud", nombre: "Resultados e historia", entidad: "Citisalud",
    para: "Resultados de laboratorio y reportes emitidos.",
    documentos: ["CC"],
  },
  {
    id: "hc-blas", nombre: "Copia de historia clínica", entidad: "Clínica Blas de Lezo",
    para: "Atenciones de urgencias y teleconsultas.",
    documentos: ["CC", "TI"], nota: "Pide atenciones con ambos documentos si fuiste atendido antes de la cédula.",
  },
  {
    id: "mipres", nombre: "Prescripciones MIPRES", entidad: "A través de la EPS",
    para: "Medicamentos y servicios no financiados con la UPC que te hayan prescrito.",
    documentos: ["CC"], nota: "Se consulta solicitándolo a la EPS; no tiene portal directo para el usuario.",
  },
];

function leer(): Record<string, string> {
  try { return JSON.parse(localStorage.getItem(CLAVE) ?? "{}"); } catch { return {}; }
}

export function Fuentes({ onSubir }: { onSubir: () => void }) {
  const docs = useSalud((s) => s.perfil.documentos);
  // El padre solo monta esto tras hidratar, así que leer localStorage aquí es seguro.
  const [fechas, setFechas] = useState<Record<string, string>>(leer);

  const guardar = (id: string, f: string) => {
    const n = { ...fechas, [id]: f };
    if (!f) delete n[id];
    setFechas(n);
    try { localStorage.setItem(CLAVE, JSON.stringify(n)); } catch { /* sin almacenamiento */ }
  };

  const numero = (t: "TI" | "CC") => docs.find((d) => d.tipo === t)?.numero;

  return (
    <div className="flex flex-col gap-4">
      <p className="max-w-2xl text-[14px] text-muted">
        Fuentes para consultar tú mismo. Descarga lo que encuentres y súbelo a Documentos para tenerlo todo en un solo lugar.
      </p>
      <Stagger className="grid gap-3 md:grid-cols-2">
        {FUENTES.map((f) => (
          <StaggerItem key={f.id}>
            <Card className="flex h-full flex-col gap-3 p-4 md:p-5">
              <div>
                <p className="text-[12px] font-medium text-faint">{f.entidad}</p>
                <div className="flex items-start justify-between gap-2">
                  <h3 className="font-semibold">{f.nombre}</h3>
                  {f.url && (
                    <a href={f.url} target="_blank" rel="noopener noreferrer" className="flex shrink-0 items-center gap-0.5 text-[13px] font-medium text-accent hover:underline">
                      {new URL(f.url).hostname.replace(/^www\./, "")} <ArrowUpRight size={14} strokeWidth={1.8} />
                    </a>
                  )}
                </div>
                <p className="mt-1 text-[14px] text-muted">{f.para}</p>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[12px] text-muted">Consultar con</span>
                {f.documentos.map((t) => (
                  <Badge key={t} tone="neutral"><span className="tabular">{t}{numero(t) ? ` ${numero(t)}` : ""}</span></Badge>
                ))}
              </div>
              {f.nota && <p className="text-[13px] leading-relaxed text-faint">{f.nota}</p>}
              <div className="mt-auto flex flex-wrap items-end justify-between gap-3 border-t border-line pt-3">
                <label className="flex flex-col gap-1">
                  <span className="text-[12px] text-muted">Última consulta</span>
                  <Input type="date" max={hoyISO()} value={fechas[f.id] ?? ""} onChange={(e) => guardar(f.id, e.target.value)} className="h-9 w-40 text-[14px]" />
                </label>
                <Button className="h-9" onClick={onSubir}><Upload size={15} strokeWidth={1.8} /> Subir lo que descargué</Button>
              </div>
            </Card>
          </StaggerItem>
        ))}
      </Stagger>
    </div>
  );
}
