import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "../sign-out-button";

export const dynamic = "force-dynamic";

type RequestRow={id:string;reference:string;contact_name:string;company_name:string;email:string;phone:string;status:string;source:string;request_type:string;fulfillment_mode:string;created_at:string|Date;items:string|null};
const labels:Record<string,string>={new:"Novo",pending:"Pendente",in_review:"Em análise",quoted:"Cotação enviada",approved:"Aprovado",rejected:"Recusado",converted:"Convertido",closed:"Fechado"};

export default async function EcommercePage(){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/login");
  const profileResult=await db.query("select company_id,role,is_active,full_name from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=profileResult.rows[0] as {company_id:string|null;role:string;is_active:boolean;full_name:string|null}|undefined;
  if(!profile?.is_active||!profile.company_id) redirect("/login?error=inactive");
  if(!["owner","admin","manager","sales"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  const [countResult,requestsResult,productsResult]=await Promise.all([
    db.query<{status:string;count:string}>("select status,count(*)::text as count from public.quotation_requests where company_id=$1 group by status",[profile.company_id]),
    db.query<RequestRow>(`select q.id,q.reference,q.contact_name,q.company_name,q.email,q.phone,q.status,q.source,q.request_type,q.fulfillment_mode,q.created_at,
      (select string_agg(i.product_name || ' × ' || i.quantity::text, ', ' order by i.created_at) from public.quotation_request_items i where i.quotation_id=q.id) as items
      from public.quotation_requests q where q.company_id=$1 order by q.created_at desc limit 50`,[profile.company_id]),
    db.query<{count:string}>("select count(*)::text as count from public.products where company_id=$1 and is_active=true",[profile.company_id]),
  ]);
  const counts=new Map(countResult.rows.map(row=>[row.status,Number(row.count)]));
  const total=[...counts.values()].reduce((sum,n)=>sum+n,0);
  return <main className="erp-shell">
    <aside className="erp-sidebar"><Link href="/dashboard" className="brand-lockup"><span className="brand-mark">DP</span><span><strong>D.PEDRO</strong><small>SOLUÇÕES · ERP</small></span></Link><div className="sidebar-caption">COMERCIAL</div><nav className="sidebar-nav"><Link href="/dashboard" className="sidebar-link"><span>⌂</span> Painel geral</Link><Link href="/dashboard/ecommerce" className="sidebar-link active"><span>🛍️</span> E-commerce</Link><Link href="/dashboard/crm" className="sidebar-link"><span>🎯</span> CRM</Link><Link href="/dashboard/products" className="sidebar-link"><span>📦</span> Produtos</Link><Link href="/dashboard/sales" className="sidebar-link"><span>🧾</span> Vendas</Link><Link href="/dashboard/settings" className="sidebar-link"><span>⚙</span> Administração</Link></nav></aside>
    <div className="erp-main"><header className="topbar"><div><span className="topbar-label">ÁREA COMERCIAL</span><strong>Gestão da loja online</strong></div><div className="topbar-actions"><a href="/catalogo" target="_blank" rel="noreferrer" className="text-xs font-bold text-[#1b639b]">Abrir loja ↗</a><SignOutButton/></div></header>
      <div className="dashboard-content"><section className="welcome-panel"><div><p className="eyebrow">D.PEDRO SOLUÇÕES · COMÉRCIO DIGITAL</p><h1>E-commerce e encomendas</h1><p>Centralize os pedidos que chegam pelo catálogo online e prepare a resposta comercial.</p></div><div className="welcome-decoration" aria-hidden="true">DP</div></section>
        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[["Pedidos recebidos",total],["Novos / pendentes",(counts.get("new")??0)+(counts.get("pending")??0)],["Em análise",counts.get("in_review")??0],["Produtos ativos",Number(productsResult.rows[0]?.count??0)]].map(([label,value])=><article key={label} className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-xs text-slate-500">{label}</p><p className="mt-2 text-3xl font-bold text-[#12243a]">{value}</p></article>)}
        </div>
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6"><div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-orange-600">Canal de vendas</p><h2 className="mt-1 text-xl font-bold text-[#12243a]">Loja online D.PEDRO</h2><p className="mt-2 text-sm text-slate-500">O catálogo público apresenta os preços de venda em AOA e permite pedir orçamento para atendimento online, presencial ou entrega.</p></div><a href="/catalogo" target="_blank" rel="noreferrer" className="rounded-lg bg-[#12243a] px-4 py-3 text-xs font-bold text-white">Ver catálogo público ↗</a></div><div className="mt-5 grid gap-3 sm:grid-cols-3"><Link href="/dashboard/products" className="rounded-lg border border-slate-200 p-4 text-sm font-semibold text-[#12243a]">Gerir produtos e imagens →</Link><Link href="/dashboard/marketing" className="rounded-lg border border-slate-200 p-4 text-sm font-semibold text-[#12243a]">Vídeos e campanhas →</Link><Link href="/dashboard/settings" className="rounded-lg border border-slate-200 p-4 text-sm font-semibold text-[#12243a]">Morada e taxas AOA →</Link></div></section>
        <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6"><div className="flex items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wider text-orange-600">CRM de encomendas</p><h2 className="mt-1 text-xl font-bold text-[#12243a]">Pedidos recentes</h2></div><Link href="/dashboard/crm" className="text-xs font-bold text-blue-700">Abrir CRM →</Link></div>
          {requestsResult.rows.length===0?<p className="mt-5 rounded-lg bg-slate-50 p-6 text-sm text-slate-500">Ainda não existem pedidos recebidos. Os pedidos enviados no catálogo aparecerão aqui depois de associados à empresa.</p>:<div className="mt-5 overflow-x-auto"><table className="w-full min-w-[900px] text-left text-xs"><thead><tr className="border-b border-slate-200 text-slate-500"><th className="py-3 pr-3">Referência</th><th className="py-3 pr-3">Cliente</th><th className="py-3 pr-3">Artigos</th><th className="py-3 pr-3">Pedido</th><th className="py-3 pr-3">Atendimento</th><th className="py-3 pr-3">Estado</th><th className="py-3 pr-3">Data</th><th className="py-3">Contacto</th></tr></thead><tbody>{requestsResult.rows.map(row=><tr key={row.id} className="border-b border-slate-100 align-top"><td className="py-3 pr-3 font-bold text-[#12243a]">{row.reference}</td><td className="py-3 pr-3"><strong>{row.contact_name}</strong><p className="mt-1 text-slate-500">{row.company_name}</p></td><td className="max-w-xs py-3 pr-3 text-slate-600">{row.items||"Sem linhas detalhadas"}</td><td className="py-3 pr-3">{row.request_type==="order"?"Encomenda":"Orçamento"}</td><td className="py-3 pr-3">{row.fulfillment_mode==="loja_fisica"?"Loja física":row.fulfillment_mode==="entrega"?"Entrega":"Online"}</td><td className="py-3 pr-3">{labels[row.status]??row.status}</td><td className="py-3 pr-3 text-slate-500">{new Date(row.created_at).toLocaleDateString("pt-AO")}</td><td className="py-3"><a className="text-blue-700" href={`https://wa.me/${(row.phone??"").replace(/\D/g,"")}`}>WhatsApp ↗</a><p className="mt-1 text-slate-500">{row.email}</p></td></tr>)}</tbody></table></div>}
        </section>
        <p className="mt-5 text-xs leading-5 text-slate-500">Os pedidos são oportunidades comerciais, não pagamentos confirmados. Confirmar stock, taxa de câmbio, transporte, condições de entrega e preço final antes de aceitar a encomenda.</p>
      </div>
    </div>
  </main>;
}
