"use server";

import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export default async function SettingsPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query(
    "select p.full_name, p.role, p.company_id, p.is_active, c.legal_name, c.trade_name, c.tax_number, c.country_code, c.default_currency from public.profiles p left join public.companies c on c.id = p.company_id where p.user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as {
    full_name: string | null; role: string; company_id: string | null; is_active: boolean;
    legal_name: string | null; trade_name: string | null; tax_number: string | null;
    country_code: string | null; default_currency: string | null;
  } | undefined;
  if (!profile?.is_active) redirect("/login?error=inactive");
  const hasCompany = Boolean(profile.company_id && profile.legal_name);

  return (
    <main className="erp-shell">
      <aside className="erp-sidebar">
        <Link href="/dashboard" className="brand-lockup"><span className="brand-mark">DP</span><span><strong>D.PEDRO</strong><small>SOLUÇÕES · ERP</small></span></Link>
        <div className="sidebar-caption">CONFIGURAÇÃO</div>
        <nav className="sidebar-nav" aria-label="Configuração"><Link href="/dashboard" className="sidebar-link"><span>⌂</span> Visão geral</Link><Link href="/dashboard/settings" className="sidebar-link active"><span>⚙</span> Empresa e sistema</Link></nav>
        <div className="sidebar-footer"><span className="avatar">{(profile.full_name ?? session.user.name ?? "U").slice(0,1).toUpperCase()}</span><span className="sidebar-user"><strong>{profile.full_name ?? session.user.email}</strong><small>{profile.role}</small></span></div>
      </aside>
      <div className="erp-main">
        <header className="topbar"><div><span className="topbar-label">ADMINISTRAÇÃO</span><strong>Configurações da empresa</strong></div><div className="topbar-actions"><span className="environment-tag">Consulta de configuração</span><Link href="/dashboard" className="text-xs font-bold text-[#1b639b]">← Painel</Link></div></header>
        <div className="dashboard-content">
          <section className="welcome-panel"><div><p className="eyebrow">D.PEDRO SOLUÇÕES · ERP</p><h1>Empresa e sistema</h1><p>Consulte os dados associados à sua conta e os pontos de configuração.</p></div><div className="welcome-decoration" aria-hidden="true">DP</div></section>
          <section className="mt-6 rounded-xl border border-slate-200 bg-white p-6">
            <div className="flex flex-wrap items-center justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-widest text-orange-600">Perfil empresarial</p><h2 className="mt-2 text-xl font-bold text-[#12243a]">{hasCompany ? profile.trade_name || profile.legal_name : "Empresa ainda não associada"}</h2></div><span className={hasCompany ? "rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700" : "rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-700"}>{hasCompany ? "Associação encontrada" : "Configuração pendente"}</span></div>
            {hasCompany ? <dl className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{[["Razão social",profile.legal_name],["Nome comercial",profile.trade_name],["NIF",profile.tax_number],["País",profile.country_code],["Moeda padrão",profile.default_currency],["Perfil de acesso",profile.role]].map(([label,value])=><div key={label} className="rounded-lg bg-slate-50 p-4"><dt className="text-xs text-slate-500">{label}</dt><dd className="mt-1 break-words text-sm font-semibold text-[#12243a]">{value || "Não informado"}</dd></div>)}</dl> : <p className="mt-4 max-w-3xl text-sm leading-7 text-slate-600">A sua sessão está autenticada, mas não existe ainda uma empresa associada ao perfil. A criação/associação deve ser feita pelo processo seguro de inicialização do proprietário, sem atribuir uma conta empresarial por suposição.</p>}
          </section>
          <section className="mt-6 grid gap-4 lg:grid-cols-2">
            <article className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="font-bold text-[#12243a]">Dados institucionais de referência</h2><p className="mt-2 text-xs leading-6 text-slate-500">Informação de contacto indicada pela empresa. Os campos legais e fiscais devem ser confirmados no registo empresarial antes de utilização documental.</p><dl className="mt-4 space-y-3 text-sm"><div><dt className="text-xs text-slate-500">Designação</dt><dd className="font-semibold">D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</dd></div><div><dt className="text-xs text-slate-500">Mercado de atuação</dt><dd>Angola</dd></div><div><dt className="text-xs text-slate-500">Contacto WhatsApp</dt><dd>+244 946 299 834</dd></div><div><dt className="text-xs text-slate-500">E-mail</dt><dd>dpedrosolucoes.oficial@gmail.com</dd></div></dl></article>
            <article className="rounded-xl border border-slate-200 bg-white p-6"><h2 className="font-bold text-[#12243a]">Lista de preparação para produção</h2><ul className="mt-4 space-y-3 text-sm text-slate-600"><li>• Associar a conta proprietária à empresa correta.</li><li>• Confirmar NIF, morada, contactos e dados bancários.</li><li>• Validar permissões por função e isolamento por empresa.</li><li>• Ligar o Worker Cloudflare ao PostgreSQL através de binding seguro.</li><li>• Testar catálogo, pedidos, vendas, stock, compras e financeiro.</li><li>• Validar documentos fiscais com especialista local antes de emitir.</li></ul></article>
          </section>
          <section className="mt-6 rounded-xl border border-orange-200 bg-orange-50 p-5"><h2 className="font-bold text-orange-950">Nota de segurança</h2><p className="mt-2 text-sm leading-6 text-orange-900">Esta página é de consulta. Não permite alterar dados legais, NIF, utilizadores ou permissões. Essas operações serão ativadas apenas com validação de identidade, perfil autorizado e trilho de auditoria.</p></section>
        </div>
      </div>
    </main>
  );
}
