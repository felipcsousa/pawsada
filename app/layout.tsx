import type { Metadata } from "next";
import Script from "next/script";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_APP_ORIGIN || "https://pawsada.com"),
  title: {
    default: "Pawsada - Gestão de Hotel Pet Simplificada",
    template: "%s | Pawsada",
  },
  description: "Plataforma completa para gestão de hotéis pet e creches. Organize reservas, check-ins, envie diários do pet e encante tutores.",
  keywords: ["hotel pet", "creche pet", "gestão pet", "reservas pet", "software pet"],
  authors: [{ name: "Pawsada" }],
  openGraph: {
    type: "website",
    locale: "pt_BR",
    siteName: "Pawsada",
    title: "Pawsada - Gestão de Hotel Pet Simplificada",
    description: "Plataforma completa para gestão de hotéis pet e creches.",
  },
  twitter: {
    card: "summary_large_image",
    title: "Pawsada - Gestão de Hotel Pet Simplificada",
    description: "Plataforma completa para gestão de hotéis pet e creches.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <head>
        <Script src="/api/runtime-config" strategy="beforeInteractive" />
      </head>
      <body className="antialiased bg-surface text-ink-900">{children}</body>
    </html>
  );
}
