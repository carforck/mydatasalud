import { Suspense } from "react";
import { RutaView } from "@/components/ruta/RutaView";
import { EsqueletoPagina } from "@/components/expediente/campos";

// `?i=<id>` abre el detalle de una intervención (p. ej. /ruta?i=hta-uroanalisis).
export default function Page() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <RutaView />
    </Suspense>
  );
}
