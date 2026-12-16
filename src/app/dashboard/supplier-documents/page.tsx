import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "../sign-out-button";
import { importSupplierCatalogCsv } from "./actions";

type DocumentRow = {
  id:string; document_name:string; document_type:string; source_email:string|null;
  received_at:string|Date|null; source_currency:string|null; incoterm:string|null;
  notes:string|null; extraction_status:string; supplier_name:string; country:string|null;
};
const typeLabels:Record<string,string>={catalogue:"Catálogo",price_list:"Lista de preços",quotation:"Cotação",datasheet:"Ficha técnica",company_profile:"Apresentação da empresa",other:"Outro"};
const statusLabels:Record<string,string>={received:"Recebido",extracted:"Extraído",reviewed:"Revisto",needs_review:"Requer validação",archived:"Arquivado"};

export default async function SupplierDocumentsPage({searchParams}:{searchParams:Promise<{imported?:string;inserted?:string;updated?:string}>}){
  const params=await searchParams;
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/login");
  const pr=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=pr.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if(!profile?.is_active||!profile.company_id) redirect("/login?error=inactive");
  if(!["owner","admin","manager","finance","sales"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  const [docs,summary]=await Promise.all([
    db.query("select d.id,d.document_name,d.document_type,d.source_email,d.received_at,d.source_currency,d.incoterm,d.notes,d.extraction_status,s.name as supplier_name,s.country from public.supplier_documents d join public.suppliers s on s.id=d.supplier_id and s.company_id=d.company_id where d.company_id=$1 order by d.received_at desc nulls last,d.created_at desc",[profile.company_id]),
    db.query("select count(*)::int as products,count(*) filter(where markup_percent=25)::int as marked from public.products where company_id=$1 and is_active=true",[profile.company_id]),
  ]);
  const rows=docs.rows as DocumentRow[];
  const counts=summary.rows[0] as {products:number;marked:number};
  return <main className="min-h-screen bg-slate-50 p-5 text-slate-900 md:p-10"><div className="mx-auto max-w-6xl space-y-6">
    <header className="flex flex-wrap items-center justify-between gap-4"><div><Link href="/dashboard" className="text-sm font-semibold text-blue-700">← Área de gestão</Link><p className="mt-3 text-xs font-bold uppercase tracking-widest text-orange-700">D.PEDRO SOLUÇÕES · FORNECEDORES</p><h1 className="mt-1 text-3xl font-bold">Catálogos e documentos recebidos</h1><p className="mt-2 text-sm text-slate-600">Registo dos PDFs recebidos por Gmail, origem dos preços e validação comercial.</p></div><SignOutButton/></header>
    <section className="grid gap-3 sm:grid-cols-3"><article className="rounded-xl border bg-white p-5"><p className="text-xs text-slate-500">Documentos registados</p><strong className="mt-2 block text-3xl">{rows.length}</strong></article><article className="rounded-xl border bg-white p-5"><p className="text-xs text-slate-500">Produtos ativos importados</p><strong className="mt-2 block text-3xl">{counts.products}</strong></article><article className="rounded-xl border bg-white p-5"><p className="text-xs text-slate-500">Com acréscimo de 25%</p><strong className="mt-2 block text-3xl">{counts.marked}</strong></article></section>
    {params.imported==="1"&&<div className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">Importação concluída: {params.inserted||0} produtos novos e {params.updated||0} produtos atualizados. O acréscimo de 25% foi aplicado.</div>}
    <section className="rounded-2xl border bg-white p-5">
      <h2 className="text-lg font-bold">Importar catálogo extraído dos PDFs</h2>
      <p className="mt-1 text-sm text-slate-600">Carregue o CSV de produtos gerado a partir das listas de preços recebidas por Gmail. O ERP associa os fornecedores, preserva a moeda original e calcula automaticamente o preço de venda com acréscimo fixo de 25%.</p>
      <form action={importSupplierCatalogCsv} className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="grid flex-1 gap-1 text-sm font-medium">Ficheiro CSV (até 5 MB)<input type="file" name="file" accept=".csv,text/csv" required className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-normal"/></label>
        <button className="rounded-lg bg-blue-700 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-800">Importar produtos</button>
      </form>
      <p className="mt-3 text-xs text-amber-800">Antes da publicação de preços, confirme validade da cotação, Incoterm, transporte, seguro, direitos aduaneiros e IVA. O importador não converte moedas.</p>
    </section>
    <section className="rounded-2xl border bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Arquivo dos fornecedores</h2><p className="text-xs text-slate-500">Abra a pesquisa do nome do PDF no Gmail para consultar ou descarregar o original.</p></div><Link href="/dashboard/products" className="rounded-lg bg-blue-700 px-4 py-2 text-sm font-semibold text-white">Abrir produtos e serviços</Link></div>
    {rows.length===0?<p className="mt-5 text-sm text-slate-500">Ainda não existem documentos registados.</p>:<div className="mt-4 divide-y">{rows.map((d)=><article key={d.id} className="grid gap-3 py-4 md:grid-cols-[minmax(0,1fr)_auto]"><div><div className="flex flex-wrap items-center gap-2"><h3 className="font-semibold">{d.document_name}</h3><span className="rounded-full bg-slate-100 px-2 py-1 text-[10px] font-semibold">{typeLabels[d.document_type]||d.document_type}</span><span className="rounded-full bg-amber-50 px-2 py-1 text-[10px] font-semibold text-amber-800">{statusLabels[d.extraction_status]||d.extraction_status}</span></div><p className="mt-1 text-sm text-slate-600">{d.supplier_name}{d.country ? " · "+d.country : ""}{d.source_email ? " · "+d.source_email : ""}</p><p className="mt-1 text-xs text-slate-500">{d.received_at?new Date(d.received_at).toLocaleDateString("pt-AO"):"Data não indicada"}{d.source_currency ? " · moeda "+d.source_currency : ""}{d.incoterm ? " · "+d.incoterm : ""}</p>{d.notes&&<p className="mt-2 text-xs leading-5 text-slate-600">{d.notes}</p>}</div><div className="flex items-start gap-2"><a href={"https://mail.google.com/mail/u/0/#search/"+encodeURIComponent('filename:"'+d.document_name+'"')} target="_blank" rel="noreferrer" className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold hover:bg-slate-50">Localizar no Gmail ↗</a></div></article>)}</div>}</section>
    <p className="text-xs leading-5 text-slate-500">Os registos desta página guardam a referência do email e do anexo. Os PDFs originais continuam na caixa Gmail; ainda não foram copiados para um armazenamento privado do ERP. Os preços assinalados como referência carecem de confirmação de validade, frete, impostos e custo posto em Luanda.</p>
  </div></main>;
}
