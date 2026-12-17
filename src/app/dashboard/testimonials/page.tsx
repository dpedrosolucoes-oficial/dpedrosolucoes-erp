import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "../sign-out-button";
import { createCustomerTestimonial } from "./actions";

export const dynamic="force-dynamic";
type Testimonial={id:string;customer_name:string;customer_company:string|null;title:string|null;testimonial:string;media_url:string|null;media_type:string;permission_confirmed:boolean;is_published:boolean;created_at:string|Date};

export default async function TestimonialsPage({searchParams}:{searchParams:Promise<{saved?:string}>}){
  const query=await searchParams;
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/login");
  const pr=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=pr.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if(!profile?.is_active||!profile.company_id) redirect("/login?error=inactive");
  if(!["owner","admin","manager"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  const data=await db.query<Testimonial>("select id,customer_name,customer_company,title,testimonial,media_url,media_type,permission_confirmed,is_published,created_at from public.customer_testimonials where company_id=$1 order by created_at desc limit 100",[profile.company_id]);
  return <main className="erp-shell"><aside className="erp-sidebar"><Link href="/dashboard" className="brand-lockup"><span className="brand-mark">DP</span><span><strong>D.PEDRO</strong><small>SOLUÇÕES · ERP</small></span></Link><div className="sidebar-caption">COMERCIAL</div><nav className="sidebar-nav"><Link href="/dashboard" className="sidebar-link"><span>⌂</span> Painel geral</Link><Link href="/dashboard/ecommerce" className="sidebar-link"><span>🛍️</span> E-commerce</Link><Link href="/dashboard/testimonials" className="sidebar-link active"><span>⭐</span> Testemunhos</Link><Link href="/dashboard/marketing" className="sidebar-link"><span>🎬</span> Vídeos</Link><Link href="/catalogo" className="sidebar-link"><span>↗</span> Loja pública</Link></nav></aside>
  <div className="erp-main"><header className="topbar"><div><span className="topbar-label">REPUTAÇÃO E PROVA SOCIAL</span><strong>Testemunhos de clientes</strong></div><div className="topbar-actions"><SignOutButton/></div></header>
  <div className="dashboard-content"><section className="welcome-panel"><div><p className="eyebrow">D.PEDRO SOLUÇÕES · EXPERIÊNCIA DO CLIENTE</p><h1>Trabalhos entregues e clientes satisfeitos</h1><p>Registe testemunhos reais e vídeos de entregas concluídas, sempre com autorização do cliente.</p></div><div className="welcome-decoration" aria-hidden="true">DP</div></section>
  {query.saved&&<p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">Testemunho registado.</p>}
  <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-[#12243a]">Adicionar testemunho</h2><form action={createCustomerTestimonial} className="mt-5 grid gap-4 sm:grid-cols-2">
    <label className="grid gap-1 text-xs font-semibold text-slate-700">Nome do cliente *<input name="customer_name" required maxLength={160} className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
    <label className="grid gap-1 text-xs font-semibold text-slate-700">Empresa do cliente<input name="customer_company" maxLength={180} className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
    <label className="grid gap-1 text-xs font-semibold text-slate-700">Título / serviço realizado<input name="title" maxLength={160} placeholder="Ex.: Instalação de videovigilância" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
    <label className="grid gap-1 text-xs font-semibold text-slate-700">Tipo de multimédia<select name="media_type" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"><option value="text">Texto</option><option value="image">Fotografia</option><option value="video">Vídeo</option></select></label>
    <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">Testemunho real do cliente *<textarea name="testimonial" required minLength={10} maxLength={3000} rows={4} className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
    <label className="grid gap-1 text-xs font-semibold text-slate-700 sm:col-span-2">URL HTTPS da fotografia ou vídeo (opcional)<input name="media_url" type="url" placeholder="https://" className="rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
    <label className="flex items-start gap-3 text-xs leading-5 text-slate-700 sm:col-span-2"><input type="checkbox" name="permission_confirmed" className="mt-1"/> Confirmo que a empresa recebeu autorização do cliente para publicar este testemunho e a respetiva imagem/vídeo.</label>
    <label className="flex items-start gap-3 text-xs leading-5 text-slate-700 sm:col-span-2"><input type="checkbox" name="is_published" className="mt-1"/> Publicar no catálogo (só será publicado se a autorização acima estiver confirmada).</label>
    <button className="rounded-lg bg-[#12243a] px-5 py-3 text-sm font-bold text-white sm:col-span-2">Guardar testemunho</button>
  </form></section>
  <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6"><h2 className="text-lg font-bold text-[#12243a]">Histórico ({data.rows.length})</h2>{data.rows.length===0?<p className="mt-4 text-sm text-slate-500">Ainda não foram registados testemunhos. Não serão criadas avaliações fictícias.</p>:<div className="mt-4 space-y-3">{data.rows.map(item=><article key={item.id} className="rounded-lg border border-slate-200 p-4"><div className="flex flex-wrap items-center justify-between gap-2"><strong className="text-sm text-[#12243a]">{item.customer_name}{item.customer_company ? " · "+item.customer_company : ""}</strong><span className="text-xs text-slate-500">{item.is_published&&item.permission_confirmed?"Publicado":"Não publicado"}</span></div>{item.title&&<p className="mt-1 text-xs font-semibold text-blue-700">{item.title}</p>}<p className="mt-2 text-sm leading-6 text-slate-600">{item.testimonial}</p>{item.media_url&&<a href={item.media_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-blue-700">Abrir multimédia ↗</a>}</article>)}</div>}</section>
  </div></div></main>;
}
