import Link from "next/link";
import { CatalogoClient } from "./catalogo-client";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Catálogo | D.PEDRO SOLUÇÕES",
  description: "Explore as categorias de produtos e serviços da D.PEDRO SOLUÇÕES e solicite uma cotação.",
};

type CatalogProductRow = { sku:string|null; name:string; category:string|null; description:string|null; unit:string; sale_price:string|number; currency:string; price_is_estimate:boolean; pricing_basis:string|null };
type CatalogServiceRow = { service_code:string|null; name:string; category:string; description:string|null; unit:string; sale_price:string|number|null; currency:string };

export default async function CatalogoPage() {
  const companyId = process.env.PUBLIC_CATALOG_COMPANY_ID || (await db.query("select id from public.companies where trade_name = $1 limit 1", ["D.PEDRO SOLUÇÕES"])).rows[0]?.id;
  const [productsResult, servicesResult] = companyId ? await Promise.all([
    db.query<CatalogProductRow>("select sku,name,category,description,unit,sale_price,currency,price_is_estimate,pricing_basis from public.products where company_id=$1 and is_active=true and sku is not null order by category,name limit 1000", [companyId]),
    db.query<CatalogServiceRow>("select service_code,name,category,description,unit,sale_price,currency from public.services where company_id=$1 and is_active=true and service_code is not null order by category,name limit 300", [companyId]),
  ]) : [{rows:[]},{rows:[]}];
  const catalogProducts = productsResult.rows.map((item) => ({ id: item.sku || item.name, name: item.name, category: item.category || "Produtos", description: item.description || item.pricing_basis || "Produto disponível mediante consulta comercial.", icon: "📦", salePrice: Number(item.sale_price), currency: item.currency || "AOA", priceIsEstimate: Boolean(item.price_is_estimate), pricingBasis: item.pricing_basis || "" }));
  const catalogServices = servicesResult.rows.map((item) => ({ id: item.service_code || item.name, name: item.name, category: item.category || "Serviços", description: item.description || "Serviço sob orçamento.", icon: "🛠️", salePrice: item.sale_price === null ? null : Number(item.sale_price), currency: item.currency || "AOA", priceIsEstimate: true, pricingBasis: "Preço final calculado após levantamento de custos." }));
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
      <CatalogoClient products={[...catalogProducts, ...catalogServices]} />
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</span>
          <span>Catálogo de consulta · Preços sob cotação</span>
        </div>
      </footer>
    </main>
  );
}
