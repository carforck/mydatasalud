import { Suspense } from "react";
import { HistorialView } from "@/components/historial/HistorialView";
import { EsqueletoPagina } from "@/components/expediente/campos";

export default function Page() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <HistorialView />
    </Suspense>
  );
}
