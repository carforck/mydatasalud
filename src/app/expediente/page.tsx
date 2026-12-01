import { Suspense } from "react";
import { ExpedienteView } from "@/components/expediente/ExpedienteView";
import { EsqueletoPagina } from "@/components/expediente/campos";

export default function Page() {
  return (
    <Suspense fallback={<EsqueletoPagina />}>
      <ExpedienteView />
    </Suspense>
  );
}
