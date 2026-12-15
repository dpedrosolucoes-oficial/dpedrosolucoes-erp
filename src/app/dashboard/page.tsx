import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "./sign-out-button";

const modules = [
  { href: "/dashboard/customers", title: "Clientes", description: "Carteira e contactos", icon: "👥" },
  { href: "/dashboard/suppliers", title: "Fornecedores", description: "Parceiros e condições", icon: "🏢" },
  { href: "/dashboard/products", title: "Produtos e serviços", description: "Catálogo e preços", icon: "📦" },
  { href: "/dashboard/inventory", title: "Inventário", description: "Armazéns e movimentos", icon: "🗃️" },
  { href: "/dashboard/sales", title: "Vendas e cotações", description: "Propostas e encomendas", icon: "🧾" },
  { href: "/dashboard/purchases", title: "Compras", description: "Encomendas a fornecedores", icon: "🛒" },
  { href: "/dashboard/finance", title: "Finanças", description: "Receitas e despesas", icon: "💳" },
  { href: "/dashboard/reports", title: "Relatórios", description: "Indicadores de gestão", icon: "📊" },
];

export default async function DashboardPage() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  let profile: { full_name: string | null; role: string; company_id: string | null; is_active: boolean } | null = null;
  let profileError = false;
  try {
    const result = await db.query(
      "select full_name, role, company_id, is_active from public.profiles where user_id = $1 limit 1",
      [session.user.id],
    );
    profile = result.rows[0] ?? null;
  } catch {
    profileError = true;
  }

  if (profile?.is_active === false) redirect("/login?error=inactive");

  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-10">
      <div className="mx-auto max-w-6xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-blue-700">D.PEDRO SOLUÇÕES · ERP</p>
            <h1 className="mt-2 text-3xl font-bold text-slate-900">Área de gestão</h1>
            <p className="mt-2 text-sm text-slate-600">Sessão autenticada: {session.user.email}</p>
          </div>
          <SignOutButton />
        </header>

        <section className="mt-7 rounded-2xl border border-amber-200 bg-amber-50 p-5">
          <h2 className="font-semibold text-amber-950">
            {profileError ? "Ligação à base de dados pendente" : profile?.company_id ? "Módulos em preparação" : "Configuração da empresa pendente"}
          </h2>
          <p className="mt-2 text-sm leading-6 text-amber-900">
            {profileError
              ? "Não foi possível validar o perfil empresarial. Confirme as variáveis Neon e aplique as migrações."
              : profile?.company_id
                ? "A estrutura dos módulos está disponível. As operações serão ativadas após os testes de autorização por empresa e perfil."
                : "A conta está autenticada, mas ainda não foi associada a uma empresa. Por segurança, o registo não atribui automaticamente privilégios administrativos."}
          </p>
          <p className="mt-2 text-xs text-amber-800">Utilizador: {profile?.full_name ?? session.user.name ?? session.user.email} · Perfil: {profile?.role ?? "por provisionar"}</p>
        </section>

        <section className="mt-8">
          <h2 className="text-lg font-semibold text-slate-900">Módulos de gestão</h2>
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {modules.map((item) => (
              <Link key={item.href} href={item.href} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:border-blue-300 hover:shadow-md">
                <span className="text-2xl" aria-hidden="true">{item.icon}</span>
                <h3 className="mt-3 font-semibold text-slate-900">{item.title}</h3>
                <p className="mt-1 text-sm text-slate-500">{item.description}</p>
                <span className="mt-4 inline-block text-sm font-semibold text-blue-700">Abrir módulo →</span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </main>
  );
}
