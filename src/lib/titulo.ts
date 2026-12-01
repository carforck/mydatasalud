// Título de la pantalla actual para el encabezado compacto móvil (tipo iOS).
// PageHeader lo publica; el shell lo muestra centrado cuando el título grande sale de vista.
import { create } from "zustand";

type Estado = { titulo: string | null; compacto: boolean; dueno: number };

export const useTitulo = create<Estado>(() => ({ titulo: null, compacto: false, dueno: 0 }));

let siguiente = 0;
export const nuevoDueno = () => ++siguiente;
