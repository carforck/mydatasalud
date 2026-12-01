import { Suspense } from "react";
import { Presentacion } from "./Presentacion";

// Vista limpia para el médico. La navegación la oculta AppShell en /consulta/presentar.
export default function PresentarPage() {
  return (
    <Suspense fallback={<div className="min-h-dvh bg-bg" />}>
      <Presentacion />
    </Suspense>
  );
}
