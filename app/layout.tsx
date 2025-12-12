import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Furry Haven",
  description: "Plataforma para gestão de hotéis pet e creches.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="pt-BR">
      <body className="antialiased bg-surface text-ink-900">{children}</body>
    </html>
  );
}
