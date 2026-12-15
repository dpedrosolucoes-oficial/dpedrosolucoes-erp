import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { signOut } from "./sign-out";

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  let profile: { full_name: string | null; role: string; company_id: string | null; is_active: boolean } | null = null;
  try {
    const result = await db.query(
      "select full_name, role, company_id, is_active from public.profiles where user_id = $1 limit 1",
      [session.user.id],
    );
    profile = result.rows[0] ?? null;
  } catch {
    // A página continua sem privilégios se a migração empresarial ainda não tiver sido aplicada.
  }

  if (profile?.is_active === false) {
    redirect("/login?error=inactive");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Área de gestão</h1>
            <p className="mt-2 text-sm text-slate-600">Sessão autenticada: {session.user.email}</p>
          </div>
          <form action={signOut}><button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">Terminar sessão</button></form>
        </header>
        <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">Configuração da empresa pendente</h2>
          <p className="mt-2 text-sm leading-6 text-amber-900">
            A autenticação Neon/Better Auth está separada dos privilégios empresariais. O perfil {profile?.full_name ?? session.user.name ?? session.user.email} precisa de ser associado a uma empresa e receber permissões por um processo administrativo controlado.
          </p>
          <p className="mt-2 text-xs text-amber-800">Perfil: {profile?.role ?? "por provisionar"} · Empresa: {profile?.company_id ?? "não associada"}</p>
        </section>
      </div>
    </main>
  );
}
