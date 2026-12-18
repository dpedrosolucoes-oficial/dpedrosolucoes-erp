import Link from "next/link";
import { VideosPublicos } from "./publicidade/videos-publicos";

const services = [
  { number: "01", title: "Soluções empresariais", description: "Tecnologia e serviços para apoiar a organização, o controlo e o crescimento das empresas." },
  { number: "02", title: "Comércio e fornecimento", description: "Apoio na aquisição de produtos, equipamentos e soluções para diferentes necessidades empresariais." },
  { number: "03", title: "Gestão integrada", description: "Uma plataforma ERP em desenvolvimento para reunir processos comerciais, operacionais e administrativos." },
];

const modules = [
  ["CRM e clientes", "Gestão da carteira, contactos e histórico comercial."],
  ["Vendas e cotações", "Preparação e acompanhamento de propostas e encomendas."],
  ["Compras e fornecedores", "Organização de pedidos e relações com fornecedores."],
  ["Produtos e inventário", "Catálogo interno, armazéns e movimentos de stock."],
  ["Finanças e faturação", "Acompanhamento financeiro e documentos comerciais."],
  ["Recursos Humanos", "Informação de colaboradores e processos internos."],
];

export default function HomePage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-2 px-4 py-4 sm:gap-5 sm:px-5">
          <Link href="/" className="flex shrink-0 items-center gap-3" aria-label="D.PEDRO SOLUÇÕES — Início">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#12243a] text-sm font-black text-white">DP</span>
            <span className="leading-tight">
              <strong className="block text-sm tracking-[0.12em] text-[#12243a]">D.PEDRO</strong>
              <small className="block text-[10px] tracking-[0.25em] text-orange-600">SOLUÇÕES</small>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex" aria-label="Navegação principal">
            <Link href="/empresa" className="transition hover:text-orange-600">Empresa</Link>
            <Link href="/servicos" className="transition hover:text-orange-600">Serviços</Link>
            <a href="#plataforma" className="transition hover:text-orange-600">Plataforma ERP</a>
            <Link href="/catalogo" className="transition hover:text-orange-600">Catálogo</Link>
            <a href="#publicidade" className="transition hover:text-orange-600">Vídeos</a>
            <Link href="/contactos" className="transition hover:text-orange-600">Contactos</Link>
          </nav>
          <details className="relative md:hidden">
            <summary className="flex min-h-11 cursor-pointer list-none items-center justify-center rounded-lg border border-slate-200 px-3 text-sm font-semibold text-[#12243a] [&::-webkit-details-marker]:hidden" aria-label="Abrir menu de navegação">
              <span aria-hidden="true">☰</span><span className="ml-2">Menu</span>
            </summary>
            <nav className="absolute right-0 top-14 z-50 grid w-60 gap-1 rounded-xl border border-slate-200 bg-white p-3 text-sm font-medium text-slate-700 shadow-xl" aria-label="Navegação móvel">
              <Link className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="/empresa">Empresa</Link>
              <Link className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="/servicos">Serviços</Link>
              <a className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="#plataforma">Plataforma ERP</a>
              <Link className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="/catalogo">Catálogo</Link>
              <a className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="#inovacao-criativa">Inovação criativa</a>
              <a className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="#publicidade">Vídeos</a>
              <Link className="rounded-lg px-3 py-2.5 hover:bg-slate-50" href="/contactos">Contactos</Link>
            </nav>
          </details>
          <Link href="/login" className="shrink-0 whitespace-nowrap rounded-lg bg-[#12243a] px-3 py-2.5 text-xs font-bold text-white transition hover:bg-[#234464] sm:px-4 sm:text-sm">
            Aceder ao ERP <span aria-hidden="true">→</span>
          </Link>
        </div>
      </header>

      <section className="relative isolate overflow-hidden bg-[#101f33] text-white">
        <div aria-hidden="true" className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_12%_85%,rgba(234,112,27,0.24),transparent_38%),radial-gradient(ellipse_at_90%_12%,rgba(39,102,151,0.42),transparent_45%)]" />
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-5 py-20 sm:py-28 lg:grid-cols-[1.1fr_0.9fr]">
          <div>
            <span className="inline-flex rounded-full border border-orange-300/30 bg-orange-400/10 px-4 py-2 text-[10px] font-bold uppercase tracking-[0.18em] text-orange-200">Comércio · Serviços · Tecnologia</span>
            <h1 className="mt-7 max-w-3xl text-4xl font-bold leading-[1.12] tracking-tight sm:text-5xl lg:text-6xl">Soluções para organizar e fazer crescer o seu negócio.</h1>
            <p className="mt-6 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">A D.PEDRO SOLUÇÕES apoia empresas com serviços, fornecimento e ferramentas de gestão, com uma plataforma integrada em desenvolvimento para aproximar todas as áreas do negócio.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href="/contactos" className="rounded-lg bg-orange-500 px-6 py-3.5 text-sm font-bold text-white shadow-lg shadow-orange-950/20 transition hover:bg-orange-400">Solicitar informações <span aria-hidden="true">→</span></Link>
              <a href="#plataforma" className="rounded-lg border border-white/25 px-6 py-3.5 text-sm font-semibold text-white transition hover:bg-white/10">Conhecer o ERP</a>
            </div>
            <div className="mt-12 flex flex-wrap gap-x-8 gap-y-3 border-t border-white/15 pt-6 text-xs text-slate-300">
              <span><strong className="text-white">Angola</strong> · Mercado de atuação</span>
              <span><strong className="text-white">PT · EN · FR</strong> · Idiomas previstos</span>
              <span><strong className="text-white">B2B · B2C</strong> · Modelo comercial</span>
            </div>
          </div>
          <div className="relative mx-auto w-full max-w-lg">
            <div className="absolute -inset-5 rounded-[2rem] bg-blue-400/10 blur-2xl" />
            <div className="relative rounded-2xl border border-white/15 bg-white/[0.07] p-5 shadow-2xl backdrop-blur">
              <div className="flex items-center justify-between border-b border-white/15 pb-4">
                <div className="flex items-center gap-2"><span className="grid h-8 w-8 place-items-center rounded-lg bg-white text-xs font-black text-[#12243a]">DP</span><span className="text-xs font-bold tracking-wider">CENTRO DE GESTÃO</span></div>
                <span className="rounded-full bg-orange-400/15 px-3 py-1 text-[9px] font-semibold text-orange-200">ERP em desenvolvimento</span>
              </div>
              <div className="grid grid-cols-2 gap-3 py-5">
                {[
                  ["Comercial", "Clientes e vendas", "01"],
                  ["Operações", "Compras e stock", "02"],
                  ["Financeiro", "Pagamentos e controlo", "03"],
                  ["Equipa", "Recursos humanos", "04"],
                ].map(([title, detail, number]) => (
                  <div key={number} className="rounded-xl border border-white/10 bg-[#172d46] p-4">
                    <span className="text-[10px] font-bold text-orange-300">{number}</span>
                    <strong className="mt-3 block text-sm text-white">{title}</strong>
                    <span className="mt-1 block text-[10px] text-slate-300">{detail}</span>
                  </div>
                ))}
              </div>
              <div className="rounded-xl bg-white p-4 text-[#12243a]">
                <div className="flex items-center justify-between"><span className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Plataforma integrada</span><span className="text-[10px] font-bold text-orange-600">DP ERP</span></div>
                <div className="mt-3 flex gap-1.5"><span className="h-2 flex-1 rounded-full bg-[#173b5d]" /><span className="h-2 flex-1 rounded-full bg-[#2d648f]" /><span className="h-2 flex-1 rounded-full bg-orange-500" /><span className="h-2 flex-1 rounded-full bg-slate-200" /></div>
                <p className="mt-3 text-[10px] leading-5 text-slate-500">Uma estrutura preparada para ligar informação, equipas e processos num único ambiente.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="empresa" className="mx-auto grid max-w-7xl gap-8 px-5 py-16 sm:py-20 lg:grid-cols-[0.8fr_1.2fr]">
        <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600">Sobre a empresa</p><h2 className="mt-4 text-3xl font-bold tracking-tight text-[#12243a] sm:text-4xl">Parceria, confiança e soluções práticas.</h2></div>
        <div className="max-w-3xl"><p className="text-base leading-8 text-slate-600">A D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda. trabalha para responder às necessidades de empresas e clientes através de uma abordagem integrada de comércio e prestação de serviços.</p><p className="mt-4 text-sm leading-7 text-slate-500">A plataforma digital está a ser construída por etapas, com atenção à organização dos dados, aos diferentes perfis de utilizador e à evolução dos processos internos.</p></div>
      </section>

      <section id="servicos" className="border-y border-slate-200 bg-[#f5f7fa]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
          <div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600">O que fazemos</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-[#12243a]">Serviços orientados às necessidades do negócio.</h2><p className="mt-4 text-sm leading-7 text-slate-500">Conheça as principais áreas de atuação e fale connosco para enquadrar o seu pedido.</p></div>
          <div className="mt-9 grid gap-4 md:grid-cols-3">
            {services.map((service) => <article key={service.number} className="rounded-2xl border border-slate-200 bg-white p-7 shadow-sm"><span className="text-xs font-black tracking-widest text-orange-600">{service.number}</span><h3 className="mt-5 text-lg font-bold text-[#12243a]">{service.title}</h3><p className="mt-3 text-sm leading-7 text-slate-500">{service.description}</p></article>)}
          </div>
        </div>
      </section>

      <section id="plataforma" className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
        <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end"><div className="max-w-2xl"><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600">Plataforma de gestão</p><h2 className="mt-3 text-3xl font-bold tracking-tight text-[#12243a]">Um ERP, várias áreas ligadas.</h2><p className="mt-4 text-sm leading-7 text-slate-500">A estrutura contempla os módulos abaixo. As funcionalidades continuam em implementação e validação antes da utilização em produção.</p></div><div className="flex flex-wrap gap-3"><Link href="/catalogo" className="w-fit rounded-lg bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-600">Ver catálogo</Link><Link href="/login" className="w-fit rounded-lg border border-[#12243a] px-5 py-3 text-sm font-bold text-[#12243a] transition hover:bg-[#12243a] hover:text-white">Área reservada <span aria-hidden="true">→</span></Link></div></div>
        <div className="mt-9 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {modules.map(([title, description], index) => <article key={title} className="flex gap-4 rounded-xl border border-slate-200 bg-white p-5"><span className="grid h-10 w-10 shrink-0 place-items-center rounded-lg bg-[#edf3f8] text-xs font-black text-[#1b527c]">{String(index + 1).padStart(2, "0")}</span><div><h3 className="text-sm font-bold text-[#12243a]">{title}</h3><p className="mt-1.5 text-xs leading-6 text-slate-500">{description}</p></div></article>)}
        </div>
      </section>

      <section id="inovacao-criativa" className="border-y border-slate-200 bg-[#f5f7fa]">
        <div className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
          <div className="grid gap-8 lg:grid-cols-[.9fr_1.1fr] lg:items-end">
            <div>
              <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600">Nova área de desenvolvimento</p>
              <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#12243a] sm:text-4xl">D.PEDRO Inovação Criativa</h2>
              <p className="mt-4 text-sm leading-7 text-slate-600">Uma iniciativa empresarial proposta para transformar criatividade, conhecimento técnico e tecnologia em produtos e serviços com valor comercial, promovendo competências e oportunidades em Angola.</p>
              <p className="mt-3 text-xs leading-6 text-slate-500">Projecto em preparação. A participação em programas de apoio, incubação ou financiamento depende dos critérios de elegibilidade e aprovação das entidades competentes.</p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["Design e interiores", "Identidade visual, design gráfico, decoração e visualização 3D."],
                ["Publicidade e audiovisual", "Conteúdos institucionais, fotografia autorizada, vídeo e campanhas."],
                ["Software e soluções digitais", "Websites, plataformas empresariais e ferramentas de produtividade."],
                ["Inovação tecnológica", "Automação, integração de sistemas e experiências digitais."],
              ].map(([title, description], index) => (
                <article key={title} className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
                  <span className="text-xs font-black tracking-widest text-orange-600">{String(index + 1).padStart(2, "0")}</span>
                  <h3 className="mt-3 text-sm font-bold text-[#12243a]">{title}</h3>
                  <p className="mt-2 text-xs leading-6 text-slate-500">{description}</p>
                </article>
              ))}
            </div>
          </div>
          <div className="mt-7 flex flex-wrap gap-3">
            <Link href="/contactos" className="rounded-lg bg-[#12243a] px-5 py-3 text-sm font-bold text-white transition hover:bg-[#234464]">Apresentar uma ideia ou parceria</Link>
            <Link href="/empresa" className="rounded-lg border border-slate-300 px-5 py-3 text-sm font-bold text-[#12243a] transition hover:bg-white">Conhecer a empresa</Link>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
        <div className="max-w-2xl">
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-600">Relação com fornecedores</p>
          <h2 className="mt-3 text-3xl font-bold tracking-tight text-[#12243a]">Uma parceria comercial clara, do primeiro contacto à entrega.</h2>
          <p className="mt-4 text-sm leading-7 text-slate-500">A D.PEDRO SOLUÇÕES procura estabelecer relações profissionais e duradouras com fabricantes, distribuidores e prestadores de serviços, com informação organizada e acompanhamento de cada oportunidade.</p>
        </div>
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["01", "Apresentação", "Conhecemos a empresa, as marcas, as certificações e as áreas de fornecimento."],
            ["02", "Consulta comercial", "Reunimos catálogos, fichas técnicas, preços, quantidades mínimas e condições."],
            ["03", "Análise e proposta", "Avaliamos requisitos, custos logísticos, prazos e preparamos uma proposta comercial."],
            ["04", "Acompanhamento", "Organizamos encomendas, documentação, receção e comunicação pós-venda."],
          ].map(([number, title, description]) => (
            <article key={number} className="rounded-xl border border-slate-200 bg-white p-5">
              <span className="text-xs font-black tracking-widest text-orange-600">{number}</span>
              <h3 className="mt-3 text-sm font-bold text-[#12243a]">{title}</h3>
              <p className="mt-2 text-xs leading-6 text-slate-500">{description}</p>
            </article>
          ))}
        </div>
        <div className="mt-7 rounded-xl bg-[#12243a] p-6 text-white sm:flex sm:items-center sm:justify-between sm:gap-6">
          <div><h3 className="font-bold">É fabricante ou fornecedor?</h3><p className="mt-1 text-sm leading-6 text-slate-300">Envie a apresentação da sua empresa e o catálogo dos produtos ou serviços.</p></div>
          <Link href="/contactos" className="mt-4 inline-flex rounded-lg bg-orange-500 px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-400 sm:mt-0">Propor parceria <span aria-hidden="true" className="ml-2">→</span></Link>
        </div>
      </section>

      <VideosPublicos />

      <section className="bg-[#12243a] text-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-6 px-5 py-12 sm:flex-row sm:items-center sm:justify-between sm:py-14">
          <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-orange-300">Vamos conversar?</p><h2 className="mt-2 text-2xl font-bold">Conte-nos o que a sua empresa precisa.</h2><p className="mt-2 text-sm text-slate-300">A nossa equipa está disponível para receber o seu pedido de informação.</p></div>
          <Link href="/contactos" className="w-fit rounded-lg bg-orange-500 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-orange-400">Falar com a equipa <span aria-hidden="true">→</span></Link>
        </div>
      </section>

      <footer className="bg-[#0c1828] text-slate-400">
        <div className="mx-auto flex max-w-7xl flex-col gap-4 px-5 py-7 text-xs sm:flex-row sm:items-center sm:justify-between">
          <span>© {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</span>
          <div className="flex gap-5"><Link href="/contactos" className="hover:text-white">Contactos</Link><Link href="/login" className="hover:text-white">Acesso ERP</Link></div>
        </div>
      </footer>
    </main>
  );
}
