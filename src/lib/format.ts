import { format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { es } from "date-fns/locale";

export const fFecha = (iso: string, patron = "d MMM yyyy") =>
  iso.length <= 7 ? iso : format(parseISO(iso), patron, { locale: es });
export const fRelativo = (iso: string) =>
  formatDistanceToNowStrict(parseISO(iso), { locale: es, addSuffix: true });
export const fNum = (n: number, dec = 1) =>
  n.toLocaleString("es-CO", { minimumFractionDigits: dec, maximumFractionDigits: dec });
export const fCop = (n: number) =>
  n.toLocaleString("es-CO", { style: "currency", currency: "COP", maximumFractionDigits: 0 });
