import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "D.PEDRO SOLUÇÕES | ERP",
  description: "Plataforma integrada de gestão empresarial da D.PEDRO SOLUÇÕES, Lda.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="pt">
      <body>{children}</body>
    </html>
  );
}
