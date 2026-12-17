import Link from "next/link";
import { CatalogoClient } from "./catalogo-client";
import { db } from "@/lib/db";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Loja e Catálogo | D.PEDRO SOLUÇÕES",
  description: "Produtos e serviços para empresas e famílias em Angola. Solicite encomendas e orçamentos online.",
};

type CatalogPackage = { code:string; name:string; description:string|null; sale_price_aoa:number|string|null; acquisition_currency:string };
type CatalogProductRow = { sku:string|null; name:string; category:string|null; description:string|null; unit:string; sale_price_aoa:string|number|null; price_is_estimate:boolean; pricing_basis:string|null; image_url:string|null; video_url:string|null; manufacturer:string|null; product_origin:string|null; partner_name:string|null; source_document:string|null; packages:CatalogPackage[]|null };
type CatalogServiceRow = { service_code:string|null; name:string; category:string; description:string|null; unit:string; sale_price_aoa:string|number|null; image_url:string|null; video_url:string|null };
type TestimonialRow = { customer_name:string; customer_company:string|null; title:string|null; testimonial:string; media_url:string|null; media_type:string };

export default async function CatalogoPage() {
  const companyId = process.env.PUBLIC_CATALOG_COMPANY_ID || (await db.query("select id from public.companies where trade_name = $1 limit 1", ["D.PEDRO SOLUÇÕES"])).rows[0]?.id;
  const [productsResult, servicesResult, testimonialsResult, companyResult] = companyId ? await Promise.all([
    db.query<CatalogProductRow>("select p.sku,p.name,p.category,p.description,p.unit,p.sale_price_aoa,p.price_is_estimate,p.pricing_basis,p.image_url,p.video_url,p.manufacturer,p.product_origin,p.source_document, s.name as partner_name,(select json_agg(json_build_object('code',sp.package_code,'name',sp.package_name,'description',sp.description,'sale_price_aoa',sp.sale_price_aoa,'acquisition_currency',sp.acquisition_currency) order by sp.package_name) from public.software_packages sp where sp.product_id=p.id and sp.company_id=p.company_id and sp.is_active=true and sp.price_verified=true) as packages from public.products p left join public.suppliers s on s.id=p.supplier_id and s.company_id=p.company_id where p.company_id=$1 and p.is_active=true and p.sku is not null order by p.category,p.name limit 1000", [companyId]),
    db.query<CatalogServiceRow>("select service_code,name,category,description,unit,sale_price_aoa,image_url,video_url from public.services where company_id=$1 and is_active=true and service_code is not null order by category,name limit 300", [companyId]),
    db.query<TestimonialRow>("select customer_name,customer_company,title,testimonial,media_url,media_type from public.customer_testimonials where company_id=$1 and is_published=true and permission_confirmed=true order by created_at desc limit 12", [companyId]),
    db.query<{business_address:string|null;business_phone:string|null;business_email:string|null;website_url:string|null;logo_url:string|null}>("select business_address,business_phone,business_email,website_url,logo_url from public.companies where id=$1 limit 1", [companyId]),
  ]) : [{rows:[]},{rows:[]},{rows:[]},{rows:[]}];
  const catalogProducts = productsResult.rows.map((item) => ({ id: item.sku || item.name, name: item.name, category: item.category || "Produtos", description: item.description || `${item.name} da categoria ${item.category || "Produtos"}. Consulte a equipa comercial para confirmar especificações técnicas, compatibilidade, stock e condições de fornecimento.`, icon: "📦", salePrice: item.sale_price_aoa === null ? null : Number(item.sale_price_aoa), currency: "AOA", priceIsEstimate: Boolean(item.price_is_estimate) || item.sale_price_aoa === null, pricingBasis: item.pricing_basis || "", imageUrl:item.image_url, videoUrl:item.video_url, manufacturer:item.manufacturer, origin:item.product_origin, partnerName:item.partner_name, sourceUrl:item.sku==="KANAWA-SOFT-001"?"https://kanawasoft.shop":null, packages:item.packages||[], kind:"product" as const }));
  const catalogServices = servicesResult.rows.map((item) => ({ id: item.service_code || item.name, name: item.name, category: item.category || "Serviços", description: item.description || `${item.name}: serviço prestado pela D.PEDRO SOLUÇÕES, sujeito a levantamento técnico, âmbito, materiais e local de execução.`, icon: "🛠️", salePrice: item.sale_price_aoa === null ? null : Number(item.sale_price_aoa), currency: "AOA", priceIsEstimate: true, pricingBasis: "Preço final calculado após levantamento de custos.", imageUrl:item.image_url, videoUrl:item.video_url, kind:"service" as const }));
  const company = companyResult.rows[0];
  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3">
            {company?.logo_url ? <span className="h-11 w-11 rounded-xl bg-contain bg-center bg-no-repeat" style={{backgroundImage:`url("${company.logo_url}")`}} aria-label="Logótipo D.PEDRO" /> : <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#12243a] text-sm font-black text-white">DP</span>}
            <span><strong className="block text-sm tracking-wider text-[#12243a]">D.PEDRO</strong><small className="block text-[10px] tracking-[0.25em] text-orange-600">SOLUÇÕES</small></span>
          </Link>
          <nav className="hidden gap-6 text-sm font-medium text-slate-600 sm:flex">
            <Link href="/" className="hover:text-orange-600">Início</Link>
            <Link href="/empresa" className="hover:text-orange-600">Empresa</Link>
            <Link href="/servicos" className="hover:text-orange-600">Serviços</Link>
            <Link href="/contactos" className="hover:text-orange-600">Contactos</Link>
            <Link href="/login" className="hover:text-orange-600">Área ERP</Link>
          </nav>
          <Link href="https://wa.me/244946299834" className="rounded-lg bg-[#12243a] px-4 py-2.5 text-xs font-bold text-white">WhatsApp</Link>
        </div>
      </header>
      <section className="bg-[#12243a] text-white">
        <div className="mx-auto max-w-7xl px-5 py-14 sm:py-20">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-orange-300">Loja online · Angola</p>
          <h1 className="mt-4 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">Soluções que melhoram a vida e fazem a sua empresa avançar.</h1>
          <p className="mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">Tecnologia, segurança, energia, construção e decoração. Consulte produtos, conheça serviços e solicite uma encomenda ou orçamento para entrega online ou atendimento numa loja física.</p>
          <p className="mt-4 text-xs text-slate-300">Todos os preços publicados são apresentados em kwanzas (AOA). Produtos sem taxa cambial aprovada ou com custos de importação por confirmar aparecem como “Sob orçamento”.</p>
        </div>
      </section>
      <CatalogoClient products={[...catalogProducts, ...catalogServices]} testimonials={testimonialsResult.rows} />
      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-2 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:justify-between">
          <span>© {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</span>
          <span>{company?.business_address || "Morada comercial a definir pelo administrador"} · +244 946 299 834 · dpedrosolucoes.oficial@gmail.com</span>
        </div>
      </footer>
    </main>
  );
}
