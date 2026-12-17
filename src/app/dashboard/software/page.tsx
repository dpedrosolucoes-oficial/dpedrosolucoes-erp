import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "../sign-out-button";
import { saveSoftwarePackage } from "./actions";

export const dynamic="force-dynamic";
type PackageRow={id:string;package_code:string;package_name:string;description:string|null;acquisition_price:string|number|null;acquisition_currency:string;sale_price_aoa:string|number|null;price_verified:boolean;source_url:string|null;source_document:string|null};
export default async function SoftwarePage({searchParams}:{searchParams:Promise<{saved?:string}>}){
 const query=await searchParams;const session=await auth.api.getSession({headers:await headers()});if(!session)redirect("/login");
 const p=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
 const profile=p.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
 if(!profile?.is_active||!profile.company_id)redirect("/login?error=inactive");
 if(!["owner","admin","manager"].includes(profile.role))redirect("/dashboard?error=forbidden");
 const product=await db.query<{id:string;name:string;sku:string}>("select id,name,sku from public.products where company_id=$1 and sku='KANAWA-SOFT-001' limit 1",[profile.company_id]);
 const packages=await db.query<PackageRow>("select id,package_code,package_name,description,acquisition_price,acquisition_currency,sale_price_aoa,price_verified,source_url,source_document from public.software_packages where company_id=$1 and product_id=$2 order by created_at desc",[profile.company_id,product.rows[0]?.id||"00000000-0000-0000-0000-000000000000"]);
 return <main className="erp-shell"><aside className="erp-sidebar"><Link href="/dashboard" className="brand-lockup"><span className="brand-mark">DP</span><span><strong>D.PEDRO</strong><small>SOLUÇÕES · ERP</small></span></Link><div className="sidebar-caption">COMERCIAL</div><nav className="sidebar-nav"><Link href="/dashboard" className="sidebar-link">⌂ Painel geral</Link><Link href="/dashboard/products" className="sidebar-link">📦 Produtos</Link><Link href="/dashboard/ecommerce" className="sidebar-link">🛍️ E-commerce</Link><Link href="/dashboard/software" className="sidebar-link active">💻 Software à venda</Link><Link href="/catalogo" className="sidebar-link">↗ Loja pública</Link></nav></aside>
 <div className="erp-main"><header className="topbar"><div><span className="topbar-label">CATÁLOGO DIGITAL</span><strong>Software à venda</strong></div><div className="topbar-actions"><SignOutButton/></div></header><div className="dashboard-content">
 <section className="welcome-panel"><div><p className="eyebrow">D.PEDRO SOLUÇÕES · LICENÇAS E APLICAÇÕES</p><h1>Gestão de pacotes KanawaSoft</h1><p>Registe os pacotes divulgados pelo fornecedor, o preço de aquisição, a moeda, a fonte e o preço de revenda em AOA com margem fixa de 25%.</p></div><div className="welcome-decoration" aria-hidden="true">KS</div></section>
 {query.saved&&<p role="status" className="mt-5 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Pacote guardado.</p>}
 <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-[#12243a]">Adicionar pacote comercial</h2><p className="mt-2 text-sm text-slate-500">Só publique preços depois de confirmar o preço de aquisição num documento ou página oficial. A taxa de câmbio deve estar aprovada nas definições da empresa.</p>
 <form action={saveSoftwarePackage} className="mt-5 grid gap-4 sm:grid-cols-2">
 <input type="hidden" name="product_id" value={product.rows[0]?.id||""}/>
 <label className="grid gap-1 text-xs font-semibold text-slate-700">Código do pacote *<input name="package_code" required placeholder="KANAWA-START" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
 <label className="grid gap-1 text-xs font-semibold text-slate-700">Nome divulgado do pacote *<input name="package_name" required placeholder="Nome exatamente como divulgado" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
 <label className="grid gap-1 text-xs font-semibold text-slate-700">Preço de aquisição<input name="acquisition_price" type="number" min="0.01" step="0.01" placeholder="Deixar vazio se ainda não confirmado" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
 <label className="grid gap-1 text-xs font-semibold text-slate-700">Moeda de aquisição<select name="acquisition_currency" defaultValue="AOA" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal">{["AOA","USD","EUR","CNY","TRY","ZAR","GBP","BRL","AED","CAD","CHF"].map(x=><option key={x}>{x}</option>)}</select></label>
 <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">Descrição e funcionalidades incluídas<textarea name="description" rows={4} maxLength={3000} className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
 <label className="grid gap-1 text-xs font-semibold text-slate-700">Página oficial da oferta<input name="source_url" type="url" placeholder="https://kanawasoft.shop/..." className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
 <label className="grid gap-1 text-xs font-semibold text-slate-700">Documento / PDF / referência<input name="source_document" placeholder="Nome do PDF, proposta ou tabela" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
 <label className="flex items-start gap-3 text-xs leading-5 text-slate-700 sm:col-span-2"><input type="checkbox" name="price_verified" className="mt-1"/> Confirmo que o pacote, preço de aquisição e condições foram verificados numa fonte oficial. Só assim o preço de revenda poderá aparecer publicamente.</label>
 <button disabled={!product.rows[0]} className="rounded-lg bg-[#12243a] px-5 py-3 text-sm font-bold text-white sm:col-span-2 disabled:opacity-50">Guardar pacote</button>
 </form></section>
 <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-[#12243a]">Pacotes registados ({packages.rows.length})</h2>{packages.rows.length===0?<p className="mt-4 text-sm text-slate-500">Ainda não há pacotes confirmados. O site KanawaSoft não forneceu informação pública verificável durante esta consulta.</p>:<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[760px] text-left text-sm"><thead><tr className="border-b text-xs text-slate-500"><th className="py-3">Pacote</th><th>Preço de aquisição</th><th>Revenda AOA (+25%)</th><th>Publicação</th></tr></thead><tbody>{packages.rows.map(x=><tr key={x.id} className="border-b border-slate-100"><td className="py-3"><strong>{x.package_name}</strong><p className="text-xs text-slate-500">{x.package_code}</p></td><td>{x.acquisition_price===null?"A confirmar":Number(x.acquisition_price).toLocaleString("pt-AO")+" "+x.acquisition_currency}</td><td>{x.sale_price_aoa===null?"Sob orçamento":Number(x.sale_price_aoa).toLocaleString("pt-AO")+" AOA"}</td><td>{x.price_verified?"Verificado":"Pendente"}</td></tr>)}</tbody></table></div>}</section>
 </div></div></main>;
}
