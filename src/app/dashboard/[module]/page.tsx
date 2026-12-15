import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "../sign-out-button";

const modules = {
  customers: { title: "Clientes", description: "Registo e acompanhamento da carteira de clientes.", tables: "customers", icon: "👥" },
  suppliers: { title: "Fornecedores", description: "Gestão de fornecedores, contactos e condições comerciais.", tables: "suppliers", icon: "🏢" },
  products: { title: "Produtos e serviços", description: "Catálogo, referências, preços de custo e de venda.", tables: "products", icon: "📦" },
  inventory: { title: "Inventário", description: "Armazéns, existências e movimentos de stock.", tables: "stock_movements", icon: "🗃️" },
  sales: { title: "Vendas e cotações", description: "Cotações, encomendas de clientes e faturação.", tables: "quotes e sales_orders", icon: "🧾" },
  purchases: { title: "Compras", description: "Encomendas de compra e acompanhamento de fornecedores.", tables: "purchase_orders", icon: "🛒" },
  finance: { title: "Finanças", description: "Receitas, despesas, pagamentos e movimentos financeiros.", tables: "finance_transactions", icon: "💳" },
  reports: { title: "Relatórios", description: "Indicadores operacionais, comerciais e financeiros.", tables: "dados dos módulos", icon: "📊" },
} as const;

type ModuleKey = keyof typeof modules;

export default async function ModulePage({ params }: { params: Promise<{ module: string }> }) {
  const { module } = await params;
  if (!(module in modules)) notFound();
  const selected = modules[module as ModuleKey];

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
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="text-sm font-semibold text-blue-700">← Área de gestão</Link>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">{selected.icon} {selected.title}</h1>
            <p className="mt-2 text-sm text-slate-600">{selected.description}</p>
          </div>
          <SignOutButton />
        </header>

        <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
          {profileError ? (
            <>
              <h2 className="font-semibold text-red-800">Base de dados ainda não configurada</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">Não foi possível confirmar o perfil e a empresa deste utilizador. Verifique a ligação Neon e aplique as migrações antes de ativar operações.</p>
            </>
          ) : !profile?.company_id ? (
            <>
              <h2 className="font-semibold text-amber-900">Associação à empresa pendente</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">A conta está autenticada, mas ainda não tem uma empresa associada. Por segurança, este módulo não apresenta nem altera dados até existir um perfil empresarial provisionado por um administrador.</p>
            </>
          ) : (
            <>
              <h2 className="font-semibold text-slate-900">Módulo preparado — ativação operacional pendente</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">A estrutura de navegação está disponível. A criação, edição e eliminação de registos só será ativada depois de concluir as validações de permissões por empresa e os testes de segurança.</p>
              <p className="mt-3 text-xs text-slate-500">Área de dados prevista: {selected.tables} · Perfil: {profile.role}</p>
            </>
          )}
        </section>

        <nav aria-label="Módulos do ERP" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(modules).map(([key, item]) => (
            <Link key={key} href={`/dashboard/${key}`} aria-current={key === module ? "page" : undefined} className={`rounded-xl border p-4 transition hover:border-blue-300 hover:bg-blue-50 ${key === module ? "border-blue-400 bg-blue-50" : "border-slate-200 bg-white"}`}>
              <span className="text-lg">{item.icon}</span>
              <span className="mt-2 block font-semibold text-slate-900">{item.title}</span>
              <span className="mt-1 block text-xs leading-5 text-slate-500">{item.description}</span>
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}
