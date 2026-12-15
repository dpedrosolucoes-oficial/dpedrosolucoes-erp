import Link from "next/link";
import { CatalogoClient } from "./catalogo-client";

export const metadata = {
  title: "Catálogo | D.PEDRO SOLUÇÕES",
  description: "Explore as categorias de produtos e serviços da D.PEDRO SOLUÇÕES e solicite uma cotação.",
};

export default function CatalogoPage() {
  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#12243a] text-sm font-black text-white">DP</span>
            <span><strong className="block text-sm tracking-wider text-[#12243a]">D.PEDRO</strong><small className="block text-[10px] tracking-[0.25em] text-orange-600">SOLUÇÕES</small></span>
          </Link>
          <nav className="hidden gap-6 text-sm font-medium text-slate-600 sm:flex">
            <Link href="/" className="hover:text-orange-600">Início</Link>
            <Link href="/contactos" className="hover:text-orange-600">Contactos</Link>
            <Link href="/login" className="hover:text-orange-600">Área ERP</Link>
          </nav>
          <Link href="/contactos" className="rounded-lg bg-[#12243a] px-4 py-2.5 text-xs font-bold text-white">Falar connosco</Link>
        </div>
      </header>
      <section className="bg-[#12243a] text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">Catálogo comercial</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">Encontre soluções para a sua empresa.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">Explore as nossas áreas de fornecimento e serviços. Adicione os artigos ao pedido e envie os seus dados para receber uma proposta comercial.</p>
        </div>
      </section>
      <CatalogoClient />
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</span>
          <span>Catálogo de consulta · Preços sob cotação</span>
        </div>
      </footer>
    </main>
  );
}
