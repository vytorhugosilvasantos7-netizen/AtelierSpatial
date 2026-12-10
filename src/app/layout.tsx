import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AtelierSpatial — espaços para sentir",
  description: "Monte, personalize e explore o projeto da sua casa em três dimensões.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
