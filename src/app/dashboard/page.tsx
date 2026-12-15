import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOut } from "@/app/auth/actions";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user }, error } = await supabase.auth.getUser();
  if (error || !user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, company_id, is_active")
    .eq("id", user.id)
    .maybeSingle();

  if (profile && profile.is_active === false) {
    await supabase.auth.signOut();
    redirect("/login?error=inactive");
  }

  return (
    <main className="min-h-screen bg-slate-50 p-6 md:p-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Área de gestão</h1>
            <p className="mt-2 text-sm text-slate-600">Sessão autenticada: {user.email}</p>
          </div>
          <form action={signOut}><button className="rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">Terminar sessão</button></form>
        </header>
        <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">Configuração da empresa pendente</h2>
          <p className="mt-2 text-sm leading-6 text-amber-900">
            A autenticação está separada dos privilégios administrativos. O perfil {profile?.full_name ?? user.user_metadata?.full_name ?? user.email} ainda precisa de ser associado à empresa e receber permissões através de um processo administrativo controlado.
          </p>
          <p className="mt-2 text-xs text-amber-800">Perfil atual: {profile?.role ?? "por provisionar"} · Empresa: {profile?.company_id ?? "não associada"}</p>
        </section>
      </div>
    </main>
  );
}
