import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Luiza Gomes | Makeup Art",
  description:
    "Maquiagem profissional e atendimento personalizado no local de sua preferência.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="pt-BR">
      <head>
        <link
          rel="preload"
          as="image"
          href="/images/makeup-background.png"
        />
      </head>
      <body>{children}</body>
    </html>
  );
}

