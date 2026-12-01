import type { Metadata, Viewport } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { AppShell } from "@/components/shell/AppShell";
import { RegistroSW } from "@/components/shell/RegistroSW";
import { COLOR_CLARO, COLOR_OSCURO, scriptTema } from "@/lib/tema-constantes";

const inter = Inter({ subsets: ["latin"], variable: "--font-inter", display: "swap" });

export const metadata: Metadata = {
  title: "DataSalud",
  description: "Seguimiento personal de salud",
  applicationName: "DataSalud",
  robots: { index: false, follow: false },
  appleWebApp: { capable: true, statusBarStyle: "black-translucent", title: "DataSalud" },
  formatDetection: { telephone: false },
  // iOS < 17.4 solo abre en pantalla completa con esta meta (Next emite la estándar).
  other: { "apple-mobile-web-app-capable": "yes" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: COLOR_CLARO },
    { media: "(prefers-color-scheme: dark)", color: COLOR_OSCURO },
  ],
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    // data-theme / data-nav los pone el script antes de hidratar.
    <html lang="es" className={inter.variable} data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <script id="tema" dangerouslySetInnerHTML={{ __html: scriptTema }} />
      </head>
      <body>
        <AppShell>{children}</AppShell>
        <RegistroSW />
      </body>
    </html>
  );
}
