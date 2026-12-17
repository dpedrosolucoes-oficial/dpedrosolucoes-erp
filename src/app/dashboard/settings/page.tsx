import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { saveCompanyExchangeRate, saveCompanySettings } from "./actions";

export const dynamic = "force-dynamic";

export default async function SettingsPage({searchParams}:{searchParams:Promise<{saved?:string}>}) {
  const query=await searchParams;
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query(
    "select p.full_name,p.role,p.company_id,p.is_active,c.legal_name,c.trade_name,c.tax_number,c.country_code,c.default_currency,c.business_address,c.business_phone,c.business_email,c.website_url,c.logo_url from public.profiles p left join public.companies c on c.id=p.company_id where p.user_id=$1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as {
    full_name:string|null;role:string;company_id:string|null;is_active:boolean;legal_name:string|null;trade_name:string|null;tax_number:string|null;country_code:string|null;default_currency:string|null;
    business_address:string|null;business_phone:string|null;business_email:string|null;website_url:string|null;logo_url:string|null;
  }|undefined;
  if (!profile?.is_active) redirect("/login?error=inactive");
  const hasCompany=Boolean(profile.company_id&&profile.legal_name);
  const canAdmin=["owner","admin"].includes(profile.role);
  const rates=profile.company_id ? await db.query<{currency:string;rate_to_aoa:string|number;source:string;effective_date:string}>(
    "select distinct on(currency) currency,rate_to_aoa,source,effective_date from public.company_exchange_rates where company_id=$1 and is_active=true and effective_date<=current_date order by currency,effective_date desc",
    [profile.company_id],
  ) : {rows:[]};
  return (
    <main className="erp-shell">
      <aside className="erp-sidebar">
        <Link href="/dashboard" className="brand-lockup"><span className="brand-mark">DP</span><span><strong>D.PEDRO</strong><small>SOLUÇÕES · ERP</small></span></Link>
        <div className="sidebar-caption">CONFIGURAÇÃO</div>
        <nav className="sidebar-nav" aria-label="Configuração"><Link href="/dashboard" className="sidebar-link"><span>⌂</span> Visão geral</Link><Link href="/dashboard/settings" className="sidebar-link active"><span>⚙</span> Empresa e sistema</Link></nav>
        <div className="sidebar-footer"><span className="avatar">{(profile.full_name??session.user.name??"U").slice(0,1).toUpperCase()}</span><span className="sidebar-user"><strong>{profile.full_name??session.user.email}</strong><small>{profile.role}</small></span></div>
      </aside>
      <div className="erp-main">
        <header className="topbar"><div><span className="topbar-label">ADMINISTRAÇÃO</span><strong>Configurações da empresa</strong></div><div className="topbar-actions"><span className="environment-tag">Administração</span><Link href="/dashboard" className="text-xs font-bold text-[#1b639b]">← Painel</Link></div></header>
        <div className="dashboard-content">
          <section className="welcome-panel"><div><p className="eyebrow">D.PEDRO SOLUÇÕES · ERP</p><h1>Empresa e sistema</h1><p>Defina os dados institucionais, a morada e as taxas de câmbio oficiais usadas nos preços em AOA.</p></div><div className="welcome-decoration" aria-hidden="true">DP</div></section>
          {query.saved && <p role="status" className="mt-5 rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-800">{query.saved==="rate"?"Taxa cambial guardada. Os preços em AOA foram recalculados.":"Dados institucionais guardados com sucesso."}</p>}
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">Perfil empresarial</p><h2 className="mt-2 text-xl font-bold text-[#12243a]">{hasCompany?profile.trade_name||profile.legal_name:"Empresa ainda não associada"}</h2></div><span className={hasCompany?"rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700":"rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"}>{hasCompany?"Associação encontrada":"Configuração pendente"}</span></div>
            {hasCompany?<dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[["Razão social",profile.legal_name],["Nome comercial",profile.trade_name],["NIF",profile.tax_number],["País",profile.country_code],["Moeda padrão",profile.default_currency],["Perfil de acesso",profile.role]].map(([label,value])=><div key={label} className="rounded-lg bg-slate-50 p-4"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-[#12243a]">{value||"Não informado"}</dd></div>)}</dl>:<p className="mt-4 text-sm text-slate-600">A conta ainda não está associada a uma empresa. A associação inicial deve ser concluída por um processo seguro.</p>}
          </section>
          {hasCompany&&canAdmin&&<section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600">Dados públicos da empresa</p><h2 className="mt-2 text-xl font-bold text-[#12243a]">Morada, contactos e identidade visual</h2><p className="mt-2 text-sm text-slate-500">A morada é definida pelo administrador e será apresentada no website, catálogo e documentos comerciais.</p>
            <form action={saveCompanySettings} className="mt-5 grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Morada comercial<input name="business_address" defaultValue={profile.business_address??""} maxLength={500} placeholder="Morada oficial da loja ou sede" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <label className="text-xs font-semibold text-slate-700">WhatsApp / telefone<input name="business_phone" defaultValue={profile.business_phone??"+244 946 299 834"} maxLength={40} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <label className="text-xs font-semibold text-slate-700">E-mail comercial<input name="business_email" type="email" required defaultValue={profile.business_email??"dpedrosolucoes.oficial@gmail.com"} maxLength={254} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <label className="text-xs font-semibold text-slate-700">Website<input name="website_url" type="url" defaultValue={profile.website_url??""} placeholder="https://" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <label className="text-xs font-semibold text-slate-700">URL do logótipo (opcional)<input name="logo_url" type="url" defaultValue={profile.logo_url??""} placeholder="Adicionar depois de carregar o logótipo" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <div className="sm:col-span-2"><button className="rounded-lg bg-[#12243a] px-5 py-3 text-sm font-bold text-white">Guardar dados da empresa</button></div>
            </form>
          </section>}
          {hasCompany&&canAdmin&&<section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <p className="text-xs font-bold uppercase tracking-widest text-orange-600">Câmbio e preços</p><h2 className="mt-2 text-xl font-bold text-[#12243a]">Taxas aprovadas para conversão em AOA</h2><p className="mt-2 text-sm leading-6 text-slate-500">Os custos originais continuam registados na moeda do fornecedor. O preço de venda em AOA é calculado com o acréscimo de 25% e a última taxa aprovada. Sem taxa válida, o produto fica “Sob orçamento”.</p>
            <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">{rates.rows.map((rate)=><div key={rate.currency} className="rounded-lg bg-slate-50 p-4"><p className="text-xs font-bold text-slate-500">{rate.currency} / AOA</p><p className="mt-1 text-lg font-bold text-[#12243a]">{Number(rate.rate_to_aoa).toLocaleString("pt-AO",{maximumFractionDigits:6})}</p><p className="mt-1 text-[10px] text-slate-500">{rate.effective_date} · {rate.source}</p></div>)}</div>
            <form action={saveCompanyExchangeRate} className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <label className="text-xs font-semibold text-slate-700">Moeda<select name="currency" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal">{["USD","EUR","CNY","TRY","ZAR","GBP","BRL","AED","CAD","CHF"].map(code=><option key={code} value={code}>{code}</option>)}</select></label>
              <label className="text-xs font-semibold text-slate-700">1 unidade = quantos AOA?<input name="rate_to_aoa" type="number" step="0.000001" min="0.000001" required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <label className="text-xs font-semibold text-slate-700">Data da taxa<input name="effective_date" type="date" defaultValue={new Date().toISOString().slice(0,10)} required className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <label className="text-xs font-semibold text-slate-700">Fonte (BNA / banco / comprovativo)<input name="source" required minLength={3} maxLength={180} placeholder="Ex.: BNA, banco e data da consulta" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"/></label>
              <div className="lg:col-span-4"><button className="rounded-lg bg-orange-600 px-5 py-3 text-sm font-bold text-white">Guardar taxa e recalcular preços AOA</button></div>
            </form>
          </section>}
          <section className="mt-6 grid gap-4 lg:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="font-bold text-[#12243a]">Contactos públicos configurados</h2><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs text-slate-500">WhatsApp</dt><dd className="font-semibold">+244 946 299 834</dd></div><div><dt className="text-xs text-slate-500">E-mail</dt><dd className="font-semibold">dpedrosolucoes.oficial@gmail.com</dd></div><div><dt className="text-xs text-slate-500">Morada</dt><dd>{profile.business_address||"A definir pelo administrador"}</dd></div></dl></article>
            <article className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="font-bold text-[#12243a]">Próximas validações</h2><ul className="mt-4 space-y-3 text-sm text-slate-600"><li>• Carregar o logótipo oficial e fotografias reais dos produtos.</li><li>• Confirmar morada e pontos de atendimento físico.</li><li>• Validar custos de importação, impostos e disponibilidade antes de publicar preços finais.</li><li>• Confirmar autenticação, permissões e publicação Cloudflare.</li><li>• Validar documentos fiscais com especialista local.</li></ul></article>
          </section>
          {!canAdmin&&<p className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-4 text-sm text-amber-800">Apenas os perfis de proprietário e administrador podem alterar a morada, os contactos e as taxas de câmbio.</p>}
        </div>
      </div>
    </main>
  );
}
