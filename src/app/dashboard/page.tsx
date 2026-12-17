import { headers } from "next/headers";
import Link from "next/link";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "./sign-out-button";
import { ModuleWorkspace } from "./module-workspace";
import { AdminActivityPanel } from "./admin-activity-panel";

const modules = [
  { href: "/dashboard/contacts", title: "Contactos", description: "Gestão centralizada de clientes, empresas e fornecedores.", icon: "📇", group: "Comercial" as const, keywords: "CRM contactos empresas clientes fornecedores", status: "Disponível" as const },
  { href: "/dashboard/customers", title: "Clientes", description: "Carteira, contactos e histórico comercial.", icon: "👥", group: "Comercial" as const, keywords: "CRM contactos carteira", status: "Disponível" as const },
  { href: "/dashboard/crm", title: "CRM · Oportunidades", description: "Pedidos do website, acompanhamento comercial e contactos de clientes.", icon: "🎯", group: "Comercial" as const, keywords: "leads oportunidades pipeline relacionamento", status: "Disponível" as const },
  { href: "/dashboard/ecommerce", title: "E-commerce e loja online", description: "Gerir pedidos online, catálogo público, encomendas e atendimento físico/digital.", icon: "🛍️", group: "Comercial" as const, keywords: "loja online ecommerce encomendas pedidos catálogo", status: "Disponível" as const },
  { href: "/dashboard/sales", title: "Vendas e cotações", description: "Propostas, cotações e encomendas de clientes.", icon: "🧾", group: "Comercial" as const, keywords: "faturas propostas pedidos", status: "Disponível" as const },
  { href: "/dashboard/projects", title: "Projetos e tarefas", description: "Planeamento de instalações, serviços, prazos, orçamento e execução.", icon: "🗂️", group: "Operações" as const, keywords: "projetos tarefas obras instalações prazos", status: "Disponível" as const },
  { href: "/dashboard/marketing", title: "Vídeos e publicidade", description: "Biblioteca de vídeos, campanhas e conteúdos promocionais do website.", icon: "🎬", group: "Comercial" as const, keywords: "marketing vídeos publicidade campanhas multimédia", status: "Disponível" as const },
  { href: "/dashboard/testimonials", title: "Testemunhos de clientes", description: "Registar trabalhos entregues, avaliações reais e vídeos autorizados por clientes.", icon: "⭐", group: "Comercial" as const, keywords: "testemunhos avaliações prova social entregas", status: "Disponível" as const },
  { href: "/dashboard/software", title: "Software e licenças", description: "Gerir aplicações, pacotes, preços de aquisição e revenda em AOA.", icon: "💻", group: "Comercial" as const, keywords: "software aplicações licenças KanawaSoft pacotes", status: "Disponível" as const },
  { href: "/dashboard/suppliers", title: "Fornecedores", description: "Parceiros, contactos e condições de fornecimento.", icon: "🏢", group: "Operações" as const, keywords: "parceiros compras", status: "Disponível" as const },
  { href: "/dashboard/supplier-offers", title: "Propostas de fornecedores", description: "Comparar preços, Incoterms, transporte e prazos de importação.", icon: "🌍", group: "Operações" as const, keywords: "importação cotações fornecedores propostas", status: "Disponível" as const },
  { href: "/dashboard/supplier-documents", title: "Catálogos e PDFs", description: "Arquivo de catálogos, tabelas de preços e fichas técnicas recebidas por Gmail.", icon: "📑", group: "Operações" as const, keywords: "PDF catálogos fornecedores documentos anexos", status: "Disponível" as const },
  { href: "/dashboard/products", title: "Produtos e serviços", description: "Catálogo, referências, preços e serviços.", icon: "📦", group: "Operações" as const, keywords: "artigos catálogo serviços", status: "Disponível" as const },
  { href: "/dashboard/inventory", title: "Inventário", description: "Existências, armazéns e movimentos de stock.", icon: "🗃️", group: "Operações" as const, keywords: "stock armazém entradas saídas", status: "Disponível" as const },
  { href: "/dashboard/goods-receipts", title: "Receção de mercadorias", description: "Guias de receção, conferência de compras e entradas no stock.", icon: "📦", group: "Operações" as const, keywords: "receção mercadoria guia entrada stock compras", status: "Disponível" as const },
  { href: "/dashboard/purchases", title: "Compras", description: "Pedidos de compra e acompanhamento de fornecedores.", icon: "🛒", group: "Operações" as const, keywords: "aquisições encomendas", status: "Disponível" as const },
  { href: "/dashboard/import-logistics", title: "Logística e importação", description: "Expedições, transporte, alfândega, documentos e custos de importação.", icon: "🚢", group: "Operações" as const, keywords: "frete importação tracking alfândega despacho", status: "Disponível" as const },
  { href: "/dashboard/landed-costs", title: "Custo posto em Luanda", description: "Rateio estimado de frete, seguro, alfândega e manuseamento por produto.", icon: "🧮", group: "Operações" as const, keywords: "custo importação landed cost custo unitário margem", status: "Disponível" as const },
  { href: "/dashboard/import-documents", title: "Documentos de importação", description: "Arquivo de faturas, packing lists, conhecimentos e certificados.", icon: "📄", group: "Operações" as const, keywords: "documentos fatura packing list BL certificado", status: "Disponível" as const },
  { href: "/dashboard/finance", title: "Finanças", description: "Receitas, despesas, pagamentos e tesouraria.", icon: "💳", group: "Administração" as const, keywords: "contabilidade caixa pagamentos", status: "Disponível" as const },
  { href: "/dashboard/reports", title: "Relatórios", description: "Indicadores, mapas e análise de gestão.", icon: "📊", group: "Administração" as const, keywords: "estatísticas indicadores mapas", status: "Disponível" as const },
  { href: "/dashboard/employees", title: "Recursos Humanos", description: "Colaboradores, departamentos e dados laborais.", icon: "🧑‍💼", group: "Administração" as const, keywords: "RH pessoal colaboradores salários", status: "Disponível" as const },
  { href: "/dashboard/invoicing", title: "Faturação", description: "Documentos comerciais e acompanhamento de cobranças.", icon: "🧾", group: "Comercial" as const, keywords: "faturas faturação clientes cobrança", status: "Disponível" as const },
  { href: "/dashboard/accounting", title: "Contabilidade", description: "Diário contabilístico e lançamentos de dupla entrada.", icon: "📚", group: "Administração" as const, keywords: "contas débito crédito diário contabilístico", status: "Disponível" as const },
  { href: "/dashboard/users", title: "Utilizadores e perfis", description: "Criar associações, atribuir funções e controlar permissões por módulo.", icon: "🔐", group: "Administração" as const, keywords: "utilizadores perfis acessos permissões segurança", status: "Disponível" as const },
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
  const displayName = profile?.full_name ?? session.user.name ?? session.user.email ?? "Utilizador";

  return (
    <main className="erp-shell">
      <aside className="erp-sidebar">
        <Link href="/dashboard" className="brand-lockup">
          <span className="brand-mark">DP</span>
          <span><strong>D.PEDRO</strong><small>SOLUÇÕES · ERP</small></span>
        </Link>
        <div className="sidebar-caption">MENU PRINCIPAL</div>
        <nav className="sidebar-nav" aria-label="Navegação principal">
          <Link href="/dashboard" className="sidebar-link active"><span>⌂</span> Visão geral</Link>
          <a href="#modules-heading" className="sidebar-link"><span>▦</span> Módulos</a>
        </nav>
        <div className="sidebar-caption sidebar-caption-spaced">ÁREAS DE GESTÃO</div>
        <nav className="sidebar-nav" aria-label="Áreas de gestão">
          <Link href="/dashboard/contacts" className="sidebar-link"><span>📇</span> Contactos</Link>
          <Link href="/dashboard/customers" className="sidebar-link"><span>♙</span> Clientes</Link>
          <Link href="/dashboard/crm" className="sidebar-link"><span>🎯</span> CRM · Oportunidades</Link>
          <Link href="/dashboard/ecommerce" className="sidebar-link"><span>🛍️</span> E-commerce</Link>
          <Link href="/dashboard/sales" className="sidebar-link"><span>▤</span> Vendas</Link>
          <Link href="/dashboard/projects" className="sidebar-link"><span>🗂️</span> Projetos e tarefas</Link>
          <Link href="/dashboard/marketing" className="sidebar-link"><span>🎬</span> Vídeos e publicidade</Link>
          <Link href="/dashboard/testimonials" className="sidebar-link"><span>⭐</span> Testemunhos</Link>
          <Link href="/dashboard/software" className="sidebar-link"><span>💻</span> Software e licenças</Link>
          <Link href="/dashboard/products" className="sidebar-link"><span>◇</span> Produtos</Link>
          <Link href="/dashboard/inventory" className="sidebar-link"><span>▣</span> Inventário</Link>
          <Link href="/dashboard/finance" className="sidebar-link"><span>◉</span> Finanças</Link>
          <Link href="/dashboard/purchases" className="sidebar-link"><span>🛒</span> Compras</Link>
          <Link href="/dashboard/supplier-offers" className="sidebar-link"><span>🌍</span> Propostas de fornecedores</Link>
          <Link href="/dashboard/supplier-documents" className="sidebar-link"><span>📑</span> Catálogos e PDFs</Link>
          <Link href="/dashboard/landed-costs" className="sidebar-link"><span>🧮</span> Custo posto em Luanda</Link>
          <Link href="/dashboard/reports" className="sidebar-link"><span>▥</span> Relatórios</Link>
          <Link href="/dashboard/employees" className="sidebar-link"><span>♙</span> Recursos Humanos</Link>
          <Link href="/dashboard/invoicing" className="sidebar-link"><span>▧</span> Faturação</Link>
          <Link href="/dashboard/accounting" className="sidebar-link"><span>▤</span> Contabilidade</Link>
          <Link href="/dashboard/settings" className="sidebar-link"><span>⚙</span> Configurações</Link>
          <Link href="/dashboard/users" className="sidebar-link"><span>🔐</span> Utilizadores e perfis</Link>
        </nav>
        <div className="sidebar-footer">
          <span className="avatar">{displayName.slice(0, 1).toUpperCase()}</span>
          <span className="sidebar-user"><strong>{displayName}</strong><small>{profile?.role ?? "Perfil por configurar"}</small></span>
        </div>
      </aside>
      <div className="erp-main">
        <header className="topbar">
          <div><span className="topbar-label">PLATAFORMA DE GESTÃO</span><strong>Área de trabalho</strong></div>
          <div className="topbar-actions"><span className="environment-tag">Pré-visualização</span><SignOutButton /></div>
        </header>
        <div className="dashboard-content">
          <section className="welcome-panel">
            <div>
              <p className="eyebrow">D.PEDRO SOLUÇÕES · ANGOLA</p>
              <h1>Bem-vindo, {displayName.split(" ")[0]}.</h1>
              <p>Organize as operações da empresa num único espaço de gestão.</p>
            </div>
            <div className="welcome-decoration" aria-hidden="true">DP</div>
          </section>
          <section className={profileError ? "setup-notice notice-error" : "setup-notice"} role="status">
            <span className="notice-icon" aria-hidden="true">{profileError ? "!" : "i"}</span>
            <div>
              <strong>{profileError ? "Ligação à base de dados por validar" : profile?.company_id ? "Configuração técnica em validação" : "Falta associar esta conta à empresa"}</strong>
              <p>{profileError
                ? "Não foi possível consultar o perfil empresarial. Verifique a ligação PostgreSQL do Supabase e as migrações antes de ativar operações."
                : profile?.company_id
                  ? "A estrutura dos módulos está disponível. As operações serão ativadas após os testes de autorização e isolamento por empresa."
                  : "A sessão está autenticada, mas ainda não existe uma associação empresarial confirmada para esta conta."}</p>
              {!profile?.company_id && !profileError && <Link href="/setup/owner" className="mt-3 inline-flex rounded-lg bg-[#12243a] px-4 py-2 text-xs font-bold text-white">Configurar proprietário da empresa</Link>}
            </div>
          </section>
          <ModuleWorkspace modules={modules} />
          {profile?.company_id && ["owner", "admin"].includes(profile.role) && <AdminActivityPanel companyId={profile.company_id} />}
          <footer className="dashboard-footer">
            <span>D.PEDRO SOLUÇÕES, Lda. · ERP</span>
            <span>Ambiente de desenvolvimento · Módulos em validação</span>
          </footer>
        </div>
      </div>
    </main>
  );
}
