import Link from "next/link";
import { VideosPublicos } from "./videos-publicos";

export const metadata = {
  title: "Vídeos e publicidade | D.PEDRO SOLUÇÕES",
  description: "Vídeos institucionais, campanhas publicitárias e apresentação de soluções da D.PEDRO SOLUÇÕES.",
};

export default function PublicidadePage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4">
          <Link href="/" className="font-bold tracking-wide text-[#12243a]">D.PEDRO SOLUÇÕES</Link>
          <Link href="/" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">← Página inicial</Link>
        </div>
      </header>
      <VideosPublicos />
      <footer className="bg-[#0c1828] px-5 py-7 text-center text-xs text-slate-400">
        © {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.
      </footer>
    </main>
  );
}
