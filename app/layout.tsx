import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { headers } from "next/headers";
import "./globals.css";

const geistSans = Geist({ variable: "--font-geist-sans", subsets: ["latin"] });
const geistMono = Geist_Mono({ variable: "--font-geist-mono", subsets: ["latin"] });

export async function generateMetadata(): Promise<Metadata> {
  const incoming = await headers();
  const host = incoming.get("x-forwarded-host") || incoming.get("host") || "localhost:3000";
  const protocol = incoming.get("x-forwarded-proto") || (host.startsWith("localhost") ? "http" : "https");
  const origin = `${protocol}://${host}`;

  return {
    title: "Dê.Office · Performance E-commerce",
    description: "Dashboard Dê.Office para acompanhar investimento, vendas, retorno e decisões dos clientes de e-commerce.",
    icons: { icon: "/favicon.svg", shortcut: "/favicon.svg" },
    openGraph: {
      title: "Dê.Office · Performance E-commerce",
      description: "Vendas, retorno e onde agir agora.",
      type: "website",
      images: [{ url: `${origin}/og-v2.png`, width: 1200, height: 630, alt: "Dê.Office Performance E-commerce" }],
    },
    twitter: {
      card: "summary_large_image",
      title: "Dê.Office · Performance E-commerce",
      description: "Vendas, retorno e onde agir agora.",
      images: [`${origin}/og-v2.png`],
    },
  };
}

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="pt-BR"><body className={`${geistSans.variable} ${geistMono.variable}`}>{children}</body></html>;
}
