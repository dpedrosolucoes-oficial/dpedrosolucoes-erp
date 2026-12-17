import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { claimInitialOwner } from "./actions";

export const dynamic="force-dynamic";
export default async function InitialOwnerSetupPage(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session) redirect("/login");
 const result=await db.query("select business_email,trade_name from public.companies where trade_name='D.PEDRO SOLUÇÕES' limit 1");
 const company=result.rows[0] as {business_email:string|null;trade_name:string}|undefined;
 const count=await db.query("select count(*)::int as total from public.profiles where company_id is not null or role in ('owner','admin')");
 const used=Number(count.rows[0]?.total)>0;
 const eligible=Boolean(company?.business_email&&session.user.email.toLowerCase()===company.business_email.toLowerCase());
 return <main className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-10"><section className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
 <Link href="/dashboard" className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</Link>
 <p className="mt-7 text-xs font-bold uppercase tracking-widest text-orange-600">Configuração inicial protegida</p>
 <h1 className="mt-2 text-2xl font-bold text-slate-900">Ativar proprietário da empresa</h1>
 <p className="mt-3 text-sm leading-6 text-slate-600">Esta operação só pode ser executada uma vez. Exige sessão autenticada com o e-mail comercial oficial e um código secreto de configuração guardado nas variáveis de ambiente do Cloudflare. O código nunca deve ser colocado no GitHub nem partilhado em mensagens.</p>
 <dl className="mt-5 rounded-lg bg-slate-50 p-4 text-sm"><div className="flex justify-between gap-4"><dt className="text-slate-500">E-mail da sessão</dt><dd className="font-semibold">{session.user.email}</dd></div><div className="mt-2 flex justify-between gap-4"><dt className="text-slate-500">E-mail oficial</dt><dd className="font-semibold">{company?.business_email||"Não configurado"}</dd></div><div className="mt-2 flex justify-between gap-4"><dt className="text-slate-500">Perfis empresariais/admin existentes</dt><dd className="font-semibold">{Number(count.rows[0]?.total)||0}</dd></div></dl>
 {used?<p className="mt-5 rounded-lg bg-amber-50 p-4 text-sm text-amber-900">A configuração inicial já foi utilizada. Não é possível reclamar novamente o proprietário.</p>:!eligible?<p className="mt-5 rounded-lg bg-red-50 p-4 text-sm text-red-800">Inicie sessão com dpedrosolucoes.oficial@gmail.com para continuar.</p>:<form action={claimInitialOwner} className="mt-6 space-y-4"><label className="block text-sm font-semibold text-slate-700">Código secreto de configuração<input name="setup_token" type="password" minLength={32} required autoComplete="off" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 font-normal" placeholder="Código guardado como secret no Cloudflare"/></label><button className="w-full rounded-lg bg-[#10243a] px-4 py-3 text-sm font-bold text-white">Ativar conta de proprietário</button></form>}
 <p className="mt-6 text-xs leading-5 text-slate-500">Depois de ativar, remova o secret ERP_INITIAL_ADMIN_SETUP_TOKEN das variáveis do Cloudflare. O registo de utilização única na base de dados impede uma segunda ativação.</p>
 </section></main>;
}
