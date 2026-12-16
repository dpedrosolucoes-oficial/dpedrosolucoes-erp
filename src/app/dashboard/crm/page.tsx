import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { updatePublicQuotationRequestStatus } from "../[module]/actions";

type SearchParams = Promise<{ q?: string; tab?: string }>;

export default async function CRMPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const q = (params.q ?? "").trim().slice(0, 100);
  const tab = params.tab === "customers" ? "customers" : "leads";
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const profileResult = await db.query(
    "select company_id, role, is_active from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = profileResult.rows[0] as { company_id: string | null; role: string; is_active: boolean } | undefined;
  if (!profile?.is_active || !profile.company_id) redirect("/login?error=inactive");
  if (!["owner", "admin", "manager", "sales"].includes(profile.role)) redirect("/dashboard?error=forbidden");

  const [leadResult, customerResult, totalsResult] = await Promise.all([
    db.query(
      `select r.id, r.reference, r.contact_name, r.company_name, r.tax_number, r.email, r.phone,
              r.notes, r.status, r.source, r.created_at,
              count(i.id)::int as item_count
       from public.quotation_requests r
       left join public.quotation_request_items i on i.quotation_id = r.id
       where r.company_id = $1
         and ($2 = '' or r.contact_name ilike '%' || $2 || '%' or r.company_name ilike '%' || $2 || '%'
              or r.email ilike '%' || $2 || '%' or r.phone ilike '%' || $2 || '%' or r.reference ilike '%' || $2 || '%')
       group by r.id
       order by case r.status when 'pending' then 0 when 'reviewing' then 1 when 'quoted' then 2 else 3 end, r.created_at desc
       limit 100`,
      [profile.company_id, q],
    ),
    db.query(
      `select id, name, email, phone, tax_number, address, created_at
       from public.customers where company_id = $1
       and ($2 = '' or name ilike '%' || $2 || '%' or email ilike '%' || $2 || '%' or phone ilike '%' || $2 || '%' or tax_number ilike '%' || $2 || '%')
       order by created_at desc limit 100`,
      [profile.company_id, q],
    ),
    db.query(
      `select count(*)::int as total,
              count(*) filter (where status = 'pending')::int as pending,
              count(*) filter (where status = 'reviewing')::int as reviewing,
              count(*) filter (where status = 'quoted')::int as quoted
       from public.quotation_requests where company_id = $1`,
      [profile.company_id],
    ),
  ]);
  const leads = leadResult.rows as { id:string; reference:string; contact_name:string; company_name:string; tax_number:string|null; email:string; phone:string; notes:string|null; status:string; source:string|null; created_at:string|Date; item_count:number }[];
  const customers = customerResult.rows as { id:string; name:string; email:string|null; phone:string|null; tax_number:string|null; address:string|null; created_at:string|Date }[];
  const totals = totalsResult.rows[0] as {total:number;pending:number;reviewing:number;quoted:number};

  const statusLabels: Record<string,string> = { pending:"Pendente", reviewing:"Em análise", quoted:"Cotação enviada", accepted:"Aceite", rejected:"Recusado", converted:"Convertido" };
  const statusStyles: Record<string,string> = { pending:"bg-amber-50 text-amber-800", reviewing:"bg-blue-50 text-blue-800", quoted:"bg-violet-50 text-violet-800", accepted:"bg-emerald-50 text-emerald-800", rejected:"bg-rose-50 text-rose-800", converted:"bg-emerald-50 text-emerald-800" };
  const date = (value:string|Date) => new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium"}).format(new Date(value));

  return (
    <main className="min-h-screen bg-slate-50 text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · ERP</p><h1 className="mt-1 text-2xl font-bold">CRM · Clientes e oportunidades</h1><p className="mt-1 text-sm text-slate-500">Acompanhe pedidos recebidos pelo website e a carteira de clientes.</p></div>
          <Link href="/dashboard" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold hover:bg-slate-50">← Painel ERP</Link>
        </div>
      </header>
      <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">
        <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <article className="rounded-xl border border-slate-200 bg-white p-5"><p className="text-sm text-slate-500">Pedidos recebidos</p><strong className="mt-2 block text-3xl">{totals.total}</strong></article>
          <article className="rounded-xl border border-amber-200 bg-white p-5"><p className="text-sm text-slate-500">Aguardam contacto</p><strong className="mt-2 block text-3xl text-amber-700">{totals.pending}</strong></article>
          <article className="rounded-xl border border-blue-200 bg-white p-5"><p className="text-sm text-slate-500">Em análise</p><strong className="mt-2 block text-3xl text-blue-700">{totals.reviewing}</strong></article>
          <article className="rounded-xl border border-emerald-200 bg-white p-5"><p className="text-sm text-slate-500">Com cotação enviada</p><strong className="mt-2 block text-3xl text-emerald-700">{totals.quoted}</strong></article>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2"><Link href="/dashboard/crm?tab=leads" className={tab === "leads" ? "rounded-lg bg-[#12243a] px-4 py-2 text-sm font-bold text-white" : "rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"}>Oportunidades do website</Link><Link href="/dashboard/crm?tab=customers" className={tab === "customers" ? "rounded-lg bg-[#12243a] px-4 py-2 text-sm font-bold text-white" : "rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold"}>Clientes</Link></div>
            <form method="get" className="flex w-full max-w-md gap-2"><input type="hidden" name="tab" value={tab}/><input name="q" defaultValue={q} placeholder="Pesquisar nome, empresa, email, telefone ou NIF" className="min-w-0 flex-1 rounded-lg border border-slate-300 px-3 py-2 text-sm"/><button className="rounded-lg bg-orange-600 px-4 py-2 text-sm font-bold text-white">Pesquisar</button></form>
          </div>

          {tab === "leads" ? <div className="mt-5 space-y-3">
            {leads.length === 0 ? <div className="rounded-xl border border-dashed border-slate-300 p-10 text-center"><h2 className="font-semibold">Sem oportunidades nesta pesquisa</h2><p className="mt-2 text-sm text-slate-500">Os pedidos enviados pelo formulário público aparecerão aqui quando estiverem associados à empresa.</p><Link href="/contactos" className="mt-4 inline-flex text-sm font-bold text-orange-600">Ver página de contactos →</Link></div> : leads.map((lead) => <article key={lead.id} className="rounded-xl border border-slate-200 p-4 sm:p-5">
              <div className="flex flex-wrap items-start justify-between gap-3"><div><div className="flex flex-wrap items-center gap-2"><span className="text-xs font-bold text-orange-600">{lead.reference}</span><span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${statusStyles[lead.status] ?? "bg-slate-100 text-slate-700"}`}>{statusLabels[lead.status] ?? lead.status}</span></div><h2 className="mt-2 text-lg font-bold">{lead.company_name}</h2><p className="text-sm text-slate-600">{lead.contact_name} · {date(lead.created_at)}</p></div><span className="rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold">{lead.item_count} artigos</span></div>
              <div className="mt-4 grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-3"><p><span className="text-slate-400">Email:</span> {lead.email}</p><p><span className="text-slate-400">Telefone:</span> {lead.phone}</p><p><span className="text-slate-400">NIF:</span> {lead.tax_number || "Não indicado"}</p></div>
              {lead.notes && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm leading-6 text-slate-600">{lead.notes}</p>}
              <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-slate-100 pt-4"><a href={`https://wa.me/${lead.phone.replace(/\D/g,"")}`} target="_blank" rel="noreferrer" className="rounded-lg border border-emerald-300 px-3 py-2 text-xs font-bold text-emerald-700">Abrir WhatsApp</a><a href={`mailto:${lead.email}`} className="rounded-lg border border-slate-300 px-3 py-2 text-xs font-bold text-slate-700">Enviar email</a><form action={updatePublicQuotationRequestStatus} className="ml-auto flex flex-wrap gap-2"><input type="hidden" name="request_id" value={lead.id}/><select name="status" defaultValue={lead.status === "pending" ? "reviewing" : lead.status} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs"><option value="reviewing">Em análise</option><option value="quoted">Cotação enviada</option><option value="rejected">Recusado</option><option value="cancelled">Cancelado</option></select><button className="rounded-lg bg-[#12243a] px-3 py-2 text-xs font-bold text-white">Atualizar</button></form></div>
            </article>)}
          </div> : <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="bg-slate-50 text-xs uppercase text-slate-500"><tr><th className="px-3 py-3">Cliente / Empresa</th><th className="px-3 py-3">NIF</th><th className="px-3 py-3">Email</th><th className="px-3 py-3">Telefone</th><th className="px-3 py-3">Registado</th></tr></thead><tbody className="divide-y divide-slate-100">{customers.map((customer)=><tr key={customer.id}><td className="px-3 py-4 font-semibold">{customer.name}</td><td className="px-3 py-4">{customer.tax_number || "—"}</td><td className="px-3 py-4">{customer.email || "—"}</td><td className="px-3 py-4">{customer.phone || "—"}</td><td className="px-3 py-4 text-slate-500">{date(customer.created_at)}</td></tr>)}</tbody></table>{customers.length===0 && <p className="p-8 text-center text-sm text-slate-500">Ainda não existem clientes registados.</p>}</div>}
        </section>
        <div className="flex flex-wrap gap-3 text-sm"><Link href="/dashboard/customers" className="font-semibold text-orange-700">Gestão completa de clientes →</Link><Link href="/dashboard/sales" className="font-semibold text-orange-700">Cotações e vendas →</Link><Link href="/contactos" className="font-semibold text-orange-700">Formulário público →</Link></div>
        <p className="text-xs leading-5 text-slate-500">O CRM apresenta apenas dados associados à empresa autenticada. Os contactos são abertos através das aplicações de email e WhatsApp do utilizador; nenhuma mensagem é enviada automaticamente.</p>
      </div>
    </main>
  );
}
