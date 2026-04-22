import Index from "@/views/marketing/LandingPage";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Pawsada - Gestão Inteligente para Hotéis Pet e Creches",
  description: "Organize reservas, check-ins e encante tutores com o Diário do Pet. Tudo num sistema simples e pensado pra sua rotina.",
  openGraph: {
    title: "Pawsada - Gestão Inteligente para Hotéis Pet e Creches",
    description: "Organize reservas, check-ins e encante tutores com o Diário do Pet.",
    type: "website",
    images: [{ url: "/og-landing.png", width: 1200, height: 630, alt: "Pawsada" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pawsada - Gestão Inteligente para Hotéis Pet e Creches",
    description: "Organize reservas, check-ins e encante tutores com o Diário do Pet.",
    images: ["/og-landing.png"],
  },
};

const HomePage = () => {
  return <Index />;
};

export default HomePage;
