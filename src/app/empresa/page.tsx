import Link from "next/link";

const areas = [
  { title: "Tecnologia", text: "Soluções tecnológicas e apoio à modernização de processos empresariais.", image: "/images/company/technology.jpg" },
  { title: "Segurança", text: "Soluções de segurança eletrónica, videovigilância e proteção de instalações, de acordo com as necessidades de cada projeto.", image: "/images/company/security.jpg" },
  { title: "Energia", text: "Equipamentos e soluções de energia, incluindo alternativas solares e apoio à eficiência energética.", image: "/images/company/energy.jpg" },
  { title: "Decoração de interiores", text: "Soluções de mobiliário, organização e valorização de espaços profissionais e residenciais.", image: "/images/company/interiors.jpg" },
];

export const metadata = {
  title: "Sobre a Empresa | D.PEDRO SOLUÇÕES",
  description: "Conheça a D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda., empresa angolana orientada para tecnologia, segurança, energia e decoração de interiores.",
};

export default function EmpresaPage() {
  return (
    <main className="min-h-screen bg-white text-slate-900">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3"><span className="grid h-11 w-11 place-items-center rounded-xl bg-[#12243a] font-black text-white">DP</span><span><strong className="block tracking-wider text-[#12243a]">D.PEDRO</strong><small className="text-[10px] tracking-[.25em] text-orange-600">SOLUÇÕES</small></span></Link>
          <nav className="hidden gap-6 text-sm font-medium text-slate-600 sm:flex"><Link href="/">Início</Link><Link href="/servicos">Serviços</Link><Link href="/catalogo">Catálogo</Link><Link href="/contactos">Contactos</Link></nav>
          <Link href="/contactos" className="rounded-lg bg-orange-500 px-4 py-2.5 text-sm font-bold text-white">Falar connosco</Link>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#101f33] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_8%_90%,rgba(234,112,27,.28),transparent_38%),radial-gradient(ellipse_at_90%_10%,rgba(39,102,151,.38),transparent_45%)]" />
        <div className="relative mx-auto grid max-w-7xl gap-10 px-5 py-16 sm:py-24 lg:grid-cols-[1fr_.9fr] lg:items-center">
          <div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-300">Sobre a D.PEDRO SOLUÇÕES</p><h1 className="mt-5 max-w-3xl text-4xl font-bold leading-tight sm:text-5xl">Comércio e prestação de serviços com foco nas necessidades reais.</h1><p className="mt-6 max-w-2xl text-base leading-8 text-slate-300">A D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda. é uma empresa angolana que reúne áreas complementares de fornecimento e serviços: tecnologia, segurança, energia e decoração de interiores.</p><div className="mt-8 flex flex-wrap gap-3"><Link href="/servicos" className="rounded-lg bg-orange-500 px-5 py-3 text-sm font-bold text-white">Conhecer áreas de atuação</Link><Link href="/contactos" className="rounded-lg border border-white/30 px-5 py-3 text-sm font-semibold text-white">Contactar a empresa</Link></div></div>
          <div className="min-h-[260px] rounded-2xl border border-white/15 bg-[linear-gradient(135deg,rgba(255,255,255,.09),rgba(255,255,255,.02)),url('/images/company/company-hero.jpg')] bg-cover bg-center p-6 shadow-2xl"><div className="flex h-full min-h-[210px] items-end"><div className="rounded-xl bg-[#0c1828]/85 p-5 backdrop-blur"><p className="text-xs font-bold uppercase tracking-widest text-orange-300">A nossa presença</p><p className="mt-2 text-lg font-bold">Angola · Luanda</p><p className="mt-1 text-sm text-slate-300">Atendimento a clientes empresariais e particulares.</p></div></div></div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16 sm:py-20">
        <div className="grid gap-10 lg:grid-cols-[.8fr_1.2fr]"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">Quem somos</p><h2 className="mt-3 text-3xl font-bold text-[#12243a]">Uma abordagem integrada, com comunicação clara.</h2></div><div className="space-y-4 text-sm leading-8 text-slate-600"><p>Trabalhamos para compreender o contexto de cada pedido, identificar os requisitos técnicos e comerciais e encaminhar uma solução adequada. Cada proposta deve ser enquadrada segundo a disponibilidade, especificações, quantidades, localização e prazo pretendido.</p><p>Estamos a desenvolver um ecossistema digital que aproxima o website, o catálogo, os pedidos de cotação e as ferramentas internas de gestão. A ativação de cada funcionalidade depende da conclusão dos testes técnicos e operacionais.</p></div></div>
      </section>

      <section className="border-y border-slate-200 bg-[#f5f7fa]">
        <div className="mx-auto max-w-7xl px-5 py-16"><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">Áreas de atuação</p><h2 className="mt-3 text-3xl font-bold text-[#12243a]">Quatro áreas que orientam o nosso portefólio.</h2><div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{areas.map((area) => <article key={area.title} className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"><div role="img" aria-label={`Imagem ilustrativa: ${area.title}`} className="h-36 bg-cover bg-center" style={{ backgroundImage: `linear-gradient(135deg,rgba(18,36,58,.22),rgba(18,36,58,.08)), url('${area.image}')` }} /><div className="p-5"><h3 className="font-bold text-[#12243a]">{area.title}</h3><p className="mt-2 text-sm leading-6 text-slate-500">{area.text}</p></div></article>)}</div></div>
      </section>

      <section className="mx-auto max-w-7xl px-5 py-16"><div className="grid gap-5 md:grid-cols-3"><article className="rounded-xl border border-slate-200 p-6"><span className="text-xs font-bold text-orange-600">01 · Compromisso</span><h3 className="mt-3 font-bold text-[#12243a]">Clareza comercial</h3><p className="mt-2 text-sm leading-6 text-slate-500">Informação objetiva sobre requisitos, condições e próximos passos de cada pedido.</p></article><article className="rounded-xl border border-slate-200 p-6"><span className="text-xs font-bold text-orange-600">02 · Método</span><h3 className="mt-3 font-bold text-[#12243a]">Análise técnica</h3><p className="mt-2 text-sm leading-6 text-slate-500">Atenção às especificações e ao contexto antes de apresentar uma proposta.</p></article><article className="rounded-xl border border-slate-200 p-6"><span className="text-xs font-bold text-orange-600">03 · Evolução</span><h3 className="mt-3 font-bold text-[#12243a]">Gestão integrada</h3><p className="mt-2 text-sm leading-6 text-slate-500">Melhoria contínua da comunicação e dos processos digitais da empresa.</p></article></div></section>

      <footer className="bg-[#0c1828] text-slate-300"><div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-8 text-xs sm:flex-row sm:justify-between"><span>© {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</span><div className="flex gap-5"><Link href="/catalogo">Catálogo</Link><Link href="/contactos">Contactos</Link><Link href="/login">Área ERP</Link></div></div></footer>
    </main>
  );
}
