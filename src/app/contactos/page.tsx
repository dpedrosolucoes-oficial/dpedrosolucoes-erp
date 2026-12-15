"use client";

import Link from "next/link";
import { useState, type FormEvent } from "react";

type ContactForm = {
  nome: string;
  empresa: string;
  email: string;
  telefone: string;
  assunto: string;
  mensagem: string;
};

const initialForm: ContactForm = {
  nome: "",
  empresa: "",
  email: "",
  telefone: "",
  assunto: "Informação geral",
  mensagem: "",
};

const faqs = [
  {
    question: "Quanto tempo demora a implementação do ERP?",
    answer:
      "O prazo depende dos módulos, dos processos e dos dados a migrar. Após o levantamento, a equipa apresenta um plano de implementação com etapas e prazos.",
  },
  {
    question: "O ERP está preparado para empresas em Angola?",
    answer:
      "A plataforma está a ser preparada para a operação em Angola, incluindo moeda Kwanza (AOA). Requisitos fiscais e documentos certificados devem ser validados antes da utilização em produção.",
  },
  {
    question: "É possível migrar dados de outro sistema?",
    answer:
      "Sim. Podemos avaliar ficheiros CSV ou Excel de clientes, fornecedores, produtos e inventário. A importação só deve avançar depois de validar os dados e aprovar um plano de migração.",
  },
  {
    question: "Existem diferentes perfis de utilizador?",
    answer:
      "Sim. O ERP contempla perfis e permissões para separar as responsabilidades das equipas. As permissões efetivas dependem da configuração da empresa.",
  },
  {
    question: "Como funciona o suporte técnico?",
    answer:
      "Envie uma mensagem com o assunto e os detalhes do pedido. A equipa poderá analisar a solicitação e responder através dos contactos fornecidos.",
  },
];

export default function ContactosPage() {
  const [form, setForm] = useState<ContactForm>(initialForm);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [openFaq, setOpenFaq] = useState<number | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFeedback(null);
    setBusy(true);

    try {
      const response = await fetch("/api/contactos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = (await response.json()) as { error?: string };

      if (!response.ok) {
        setFeedback({ type: "error", text: data.error ?? "Não foi possível enviar a mensagem. Tente novamente." });
        return;
      }

      setForm(initialForm);
      setFeedback({ type: "success", text: "Mensagem registada com sucesso. A nossa equipa irá analisar o seu pedido." });
    } catch {
      setFeedback({ type: "error", text: "Não foi possível contactar o servidor. Verifique a ligação e tente novamente." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f4f7fb] text-slate-900">
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-4">
          <Link href="/" className="flex items-center gap-3" aria-label="D.PEDRO SOLUÇÕES — Início">
            <span className="grid h-11 w-11 place-items-center rounded-xl bg-[#12243a] text-sm font-black text-white">DP</span>
            <span className="leading-tight">
              <strong className="block text-sm tracking-wider text-[#12243a]">D.PEDRO</strong>
              <small className="block text-[10px] tracking-[0.28em] text-orange-600">SOLUÇÕES · ERP</small>
            </span>
          </Link>
          <nav className="hidden items-center gap-7 text-sm font-medium text-slate-600 md:flex" aria-label="Navegação principal">
            <Link href="/" className="hover:text-orange-600">Início</Link>
            <Link href="/dashboard" className="hover:text-orange-600">ERP</Link>
            <Link href="/contactos" className="text-orange-600">Contactos</Link>
          </nav>
          <Link href="/login" className="rounded-lg bg-[#12243a] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#203c5b]">
            Entrar no ERP
          </Link>
        </div>
      </header>

      <section className="relative overflow-hidden bg-[#101e32] text-white">
        <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_15%_80%,rgba(234,112,27,0.22),transparent_38%),radial-gradient(ellipse_at_90%_10%,rgba(36,94,139,0.35),transparent_42%)]" />
        <div className="relative mx-auto max-w-7xl px-5 py-16 text-center sm:py-20">
          <span className="inline-flex rounded-full border border-orange-400/30 bg-orange-400/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-orange-300">
            Contactos · D.PEDRO SOLUÇÕES
          </span>
          <h1 className="mx-auto mt-5 max-w-3xl text-3xl font-bold tracking-tight sm:text-5xl">Entre em contacto connosco</h1>
          <p className="mx-auto mt-4 max-w-2xl text-sm leading-7 text-slate-300 sm:text-base">
            Fale com a nossa equipa sobre o ERP, apoio técnico, parcerias ou oportunidades comerciais.
          </p>
          <div className="mt-7 flex flex-wrap justify-center gap-3 text-xs text-slate-300">
            <span className="rounded-full border border-white/15 px-4 py-2">● Atendimento empresarial</span>
            <span className="rounded-full border border-white/15 px-4 py-2">● D.PEDRO SOLUÇÕES · Angola</span>
            <span className="rounded-full border border-white/15 px-4 py-2">● Pedidos registados no ERP</span>
          </div>
        </div>
      </section>

      <section className="mx-auto grid max-w-7xl gap-8 px-5 py-12 lg:grid-cols-[1.2fr_0.8fr] lg:py-16">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
          <h2 className="text-2xl font-bold text-[#12243a]">Envie-nos uma mensagem</h2>
          <p className="mt-2 text-sm text-slate-500">Preencha os campos abaixo. Os campos assinalados com * são obrigatórios.</p>

          {feedback && (
            <div role="status" className={`mt-6 rounded-xl border p-4 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>
              {feedback.text}
            </div>
          )}

          <form onSubmit={submit} className="mt-7 space-y-5">
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                Nome completo *
                <input required maxLength={120} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} autoComplete="name" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100" placeholder="O seu nome" />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Empresa
                <input maxLength={160} value={form.empresa} onChange={(e) => setForm({ ...form, empresa: e.target.value })} autoComplete="organization" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100" placeholder="Nome da empresa" />
              </label>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="block text-sm font-medium text-slate-700">
                E-mail *
                <input required type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} autoComplete="email" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100" placeholder="nome@empresa.ao" />
              </label>
              <label className="block text-sm font-medium text-slate-700">
                Telefone / WhatsApp
                <input type="tel" maxLength={40} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} autoComplete="tel" className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100" placeholder="+244 ..." />
              </label>
            </div>
            <label className="block text-sm font-medium text-slate-700">
              Assunto
              <select value={form.assunto} onChange={(e) => setForm({ ...form, assunto: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 bg-white px-3 py-3 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100">
                <option>Informação geral</option>
                <option>Pedido de demonstração</option>
                <option>Suporte técnico</option>
                <option>Proposta comercial</option>
                <option>Parceria</option>
                <option>Outro</option>
              </select>
            </label>
            <label className="block text-sm font-medium text-slate-700">
              Mensagem *
              <textarea required minLength={10} maxLength={5000} rows={6} value={form.mensagem} onChange={(e) => setForm({ ...form, mensagem: e.target.value })} className="mt-2 w-full resize-y rounded-lg border border-slate-300 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-2 focus:ring-orange-100" placeholder="Descreva o seu pedido ou projeto (mínimo 10 caracteres)." />
            </label>
            <p className="text-xs leading-5 text-slate-500">Ao enviar, autoriza o tratamento dos dados fornecidos exclusivamente para responder ao seu pedido. Consulte a nossa política de privacidade.</p>
            <button type="submit" disabled={busy} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-orange-600 px-6 py-3.5 text-sm font-bold text-white transition hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto">
              {busy ? "A enviar..." : "Enviar mensagem"} <span aria-hidden="true">→</span>
            </button>
          </form>
        </div>

        <aside className="space-y-5">
          <div className="rounded-2xl bg-[#12243a] p-7 text-white shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-orange-300">D.PEDRO SOLUÇÕES</p>
            <h2 className="mt-3 text-xl font-bold">Estamos disponíveis para ouvir o seu projeto.</h2>
            <p className="mt-3 text-sm leading-6 text-slate-300">Utilize o formulário para contactar as áreas comercial, administrativa ou técnica.</p>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-[#12243a]">Contactos digitais</h3>
            <div className="mt-4 space-y-4 text-sm">
              <div><p className="font-semibold text-slate-800">E-mail comercial</p><a className="text-orange-700 hover:underline" href="mailto:comercial@dpedrosolucoes.pt">comercial@dpedrosolucoes.pt</a></div>
              <div><p className="font-semibold text-slate-800">Website</p><a className="text-orange-700 hover:underline" href="https://dpedrosolucoes.pt" target="_blank" rel="noreferrer">dpedrosolucoes.pt</a></div>
              <div><p className="font-semibold text-slate-800">Localização</p><p className="text-slate-600">Luanda, Angola</p></div>
            </div>
          </div>
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <h3 className="font-bold text-[#12243a]">Perguntas frequentes</h3>
            <div className="mt-3 divide-y divide-slate-100">
              {faqs.map((faq, index) => (
                <div key={faq.question} className="py-3">
                  <button type="button" aria-expanded={openFaq === index} onClick={() => setOpenFaq(openFaq === index ? null : index)} className="flex w-full items-center justify-between gap-3 text-left text-sm font-semibold text-slate-700 hover:text-orange-700">
                    {faq.question}<span aria-hidden="true" className="text-lg text-orange-600">{openFaq === index ? "−" : "+"}</span>
                  </button>
                  {openFaq === index && <p className="mt-2 text-sm leading-6 text-slate-500">{faq.answer}</p>}
                </div>
              ))}
            </div>
          </div>
        </aside>
      </section>

      <footer className="border-t border-slate-200 bg-white">
        <div className="mx-auto flex max-w-7xl flex-col gap-3 px-5 py-7 text-xs text-slate-500 sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} D.PEDRO SOLUÇÕES — Comércio e Prestação de Serviços, Lda.</p>
          <div className="flex gap-5"><Link href="/login" className="hover:text-orange-700">Área reservada</Link><Link href="/" className="hover:text-orange-700">Início</Link></div>
        </div>
      </footer>
    </main>
  );
}
