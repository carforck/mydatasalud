"use client";
import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { NAV } from "./nav";
import { BarraLateral } from "./BarraLateral";
import { TabBar } from "./TabBar";
import { HeaderCompacto } from "./HeaderCompacto";
import { AccionRapida } from "./AccionRapida";
import { Splash } from "./Splash";
import { Celebracion } from "@/components/ui/celebracion";

export { NAV };

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const [nuevo, setNuevo] = useState(false);
  // El modo consulta es una vista limpia a pantalla completa.
  if (path.startsWith("/consulta/presentar")) return <>{children}</>;

  return (
    <div className="min-h-dvh md:flex">
      <Splash />
      <BarraLateral path={path} onNuevo={() => setNuevo(true)} />
      <HeaderCompacto />

      <main className="mx-auto w-full max-w-6xl min-w-0 flex-1 px-4 pb-[calc(env(safe-area-inset-bottom)+7rem)] pt-[calc(env(safe-area-inset-top)+1.25rem)] md:px-10 md:pb-12 md:pt-10">
        {children}
      </main>

      <TabBar path={path} onNuevo={() => setNuevo(true)} />
      <AccionRapida open={nuevo} onClose={() => setNuevo(false)} />
      <Celebracion />
    </div>
  );
}
