"use client";

import { useMemo, useState, type FormEvent } from "react";

type Product = { id: string; name: string; category: string; description: string; icon: string };
const products: Product[] = [
  { id: "cam-ip", name: "Câmaras IP e videovigilância", category: "Segurança eletrónica", description: "Soluções de captação e monitorização de vídeo para espaços comerciais e empresariais.", icon: "📷" },
  { id: "nvr", name: "Gravadores NVR e armazenamento", category: "Segurança eletrónica", description: "Equipamentos para gravação, gestão e armazenamento de imagens de segurança.", icon: "🎥" },
  { id: "alarme", name: "Sistemas de alarme e deteção", category: "Segurança eletrónica", description: "Soluções de deteção e sinalização para proteção de instalações.", icon: "🚨" },
  { id: "acesso", name: "Controlo de acesso", category: "Segurança eletrónica", description: "Equipamentos e sistemas para gestão de entradas e permissões.", icon: "🔐" },
  { id: "redes", name: "Redes, cablagem e conectividade", category: "Infraestrutura e redes", description: "Componentes e infraestrutura para redes de dados e conectividade.", icon: "🌐" },
  { id: "energia", name: "Energia e alimentação técnica", category: "Infraestrutura e redes", description: "Soluções de alimentação e continuidade para equipamentos e instalações.", icon: "🔋" },
  { id: "instalacao", name: "Instalação e configuração", category: "Serviços", description: "Apoio técnico para instalação, configuração e colocação em funcionamento.", icon: "🛠️" },
  { id: "manutencao", name: "Manutenção e assistência", category: "Serviços", description: "Acompanhamento técnico e manutenção de sistemas e equipamentos.", icon: "⚙️" },
  { id: "consultoria", name: "Consultoria e projetos", category: "Serviços", description: "Levantamento de necessidades e preparação de soluções à medida.", icon: "📐" },
];
const categories = ["Todas", ...Array.from(new Set(products.map((product) => product.category)))];

export function CatalogoClient() {
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [form, setForm] = useState({ nome: "", empresa: "", nif: "", email: "", telefone: "", observacoes: "" });

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "Todas" || product.category === category;
    const query = search.trim().toLocaleLowerCase("pt");
    const matchesSearch = !query || `${product.name} ${product.category} ${product.description}`.toLocaleLowerCase("pt").includes(query);
    return matchesCategory && matchesSearch;
  }), [category, search]);
  const selectedProducts = products.filter((product) => (selected[product.id] ?? 0) > 0);
  const itemCount = Object.values(selected).reduce((total, quantity) => total + quantity, 0);

  function changeQuantity(id: string, delta: number) {
    setSelected((current) => {
      const next = Math.max(0, Math.min(99, (current[id] ?? 0) + delta));
      const updated = { ...current };
      if (next === 0) delete updated[id]; else updated[id] = next;
      return updated;
    });
    setFeedback(null);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (selectedProducts.length === 0) return;
    setBusy(true);
    setFeedback(null);
    try {
      const response = await fetch("/api/cotacoes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          items: selectedProducts.map((product) => ({ productId: product.id, productName: product.name, quantity: selected[product.id] })),
        }),
      });
      const data = (await response.json()) as { error?: string; reference?: string };
      if (!response.ok) {
        setFeedback({ type: "error", message: data.error ?? "Não foi possível registar o pedido. Tente novamente." });
        return;
      }
      setFeedback({ type: "success", message: `Pedido registado com sucesso. Referência: ${data.reference}. A equipa comercial poderá entrar em contacto.` });
      setSelected({});
      setForm({ nome: "", empresa: "", nif: "", email: "", telefone: "", observacoes: "" });
      setFormOpen(false);
    } catch {
      setFeedback({ type: "error", message: "Não foi possível contactar o servidor. Verifique a ligação e tente novamente." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Produtos e serviços</p><h2 className="mt-2 text-2xl font-bold text-[#12243a] sm:text-3xl">Explore o catálogo</h2><p className="mt-2 text-sm text-slate-500">Selecione os artigos para preparar o seu pedido de cotação.</p></div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><strong className="text-[#12243a]">{itemCount}</strong> unidade(s) selecionada(s)</div>
      </div>

      {feedback && <div role="status" className={`mt-6 rounded-xl border p-4 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-red-200 bg-red-50 text-red-800"}`}>{feedback.message}</div>}

      <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-slate-400 focus-within:border-blue-400"><span>⌕</span><input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar produtos, categorias ou serviços..." className="w-full bg-transparent text-sm text-slate-800 outline-none" /></label>
        <div className="flex gap-2 overflow-x-auto pb-1">{categories.map((item) => <button key={item} type="button" onClick={() => setCategory(item)} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${category === item ? "border-[#1b527c] bg-[#1b527c] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>{item}</button>)}</div>
      </div>

      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleProducts.map((product) => (
          <article key={product.id} className="flex min-h-[230px] flex-col rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="flex items-start justify-between"><span className="grid h-12 w-12 place-items-center rounded-xl bg-[#edf3f8] text-2xl">{product.icon}</span><span className="rounded-full bg-orange-50 px-3 py-1 text-[10px] font-semibold text-orange-700">Sob cotação</span></div>
            <p className="mt-5 text-[10px] font-bold uppercase tracking-wider text-blue-700">{product.category}</p>
            <h3 className="mt-1 text-base font-bold text-[#12243a]">{product.name}</h3>
            <p className="mt-2 flex-1 text-xs leading-6 text-slate-500">{product.description}</p>
            <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
              <span className="text-xs font-medium text-slate-500">{selected[product.id] ? `${selected[product.id]} selecionado(s)` : "Adicionar ao pedido"}</span>
              <div className="flex items-center gap-2">
                {selected[product.id] ? <><button type="button" aria-label={`Remover uma unidade de ${product.name}`} onClick={() => changeQuantity(product.id, -1)} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold">−</button><strong className="min-w-4 text-center text-sm">{selected[product.id]}</strong></> : null}
                <button type="button" aria-label={`Adicionar uma unidade de ${product.name}`} onClick={() => changeQuantity(product.id, 1)} className="grid h-8 w-8 place-items-center rounded-lg bg-orange-500 text-lg font-bold text-white hover:bg-orange-600">+</button>
              </div>
            </div>
          </article>
        ))}
      </div>
      {visibleProducts.length === 0 && <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="font-semibold text-[#12243a]">Nenhum resultado encontrado</p><p className="mt-2 text-sm text-slate-500">Altere a pesquisa ou escolha outra categoria.</p></div>}

      <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#12243a] p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div><p className="text-xs font-bold uppercase tracking-wider text-orange-300">Pedido de cotação</p><h2 className="mt-2 text-xl font-bold">Precisa de uma proposta comercial?</h2><p className="mt-2 text-sm text-slate-300">Envie a seleção e os dados da sua empresa. Não é efetuado qualquer pagamento nesta etapa.</p></div>
        <button type="button" disabled={itemCount === 0} onClick={() => setFormOpen(true)} className="shrink-0 rounded-lg bg-orange-500 px-6 py-3.5 text-sm font-bold text-white hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40">Solicitar cotação ({itemCount})</button>
      </div>

      {formOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setFormOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="quote-title" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl sm:p-8">
          <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-orange-600">Novo pedido</p><h2 id="quote-title" className="mt-2 text-2xl font-bold text-[#12243a]">Dados para a cotação</h2></div><button type="button" disabled={busy} onClick={() => setFormOpen(false)} aria-label="Fechar" className="rounded-lg border border-slate-200 px-3 py-1 text-xl text-slate-500">×</button></div>
          <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-700">Artigos selecionados</p><ul className="mt-2 space-y-1">{selectedProducts.map((product) => <li key={product.id} className="flex justify-between gap-3 text-xs text-slate-600"><span>{product.name}</span><strong>× {selected[product.id]}</strong></li>)}</ul></div>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">Nome completo *<input required maxLength={120} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">Empresa *<input required maxLength={160} value={form.empresa} onChange={(e) => setForm({ ...form, empresa: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">NIF<input maxLength={40} value={form.nif} onChange={(e) => setForm({ ...form, nif: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">E-mail *<input required type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Telefone / WhatsApp *<input required type="tel" maxLength={40} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="+244 ..." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">Observações<textarea rows={3} maxLength={3000} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} placeholder="Indique requisitos, marcas pretendidas ou local de entrega." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
            <p className="text-[11px] leading-5 text-slate-500">Os dados serão utilizados para analisar e responder ao pedido de cotação. O envio não constitui uma encomenda nem confirma preços ou disponibilidade.</p>
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-orange-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-60">{busy ? "A enviar pedido..." : "Enviar pedido de cotação"}</button>
          </form>
        </section>
      </div>}
    </section>
  );
}
