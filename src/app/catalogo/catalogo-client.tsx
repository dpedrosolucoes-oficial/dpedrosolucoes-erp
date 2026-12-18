"use client";

import { useMemo, useState, type FormEvent } from "react";

type SoftwarePackage = {code:string;name:string;description:string|null;sale_price_aoa:number|string|null;acquisition_currency:string};
type Product = { id: string; name: string; category: string; description: string; icon: string; salePrice?: number | null; currency?: string; priceIsEstimate?: boolean; pricingBasis?: string; imageUrl?:string|null; videoUrl?:string|null; manufacturer?:string|null; origin?:string|null; partnerName?:string|null; sourceUrl?:string|null; packages?:SoftwarePackage[]; kind?:"product"|"service" };
type Testimonial = {customer_name:string;customer_company:string|null;title:string|null;testimonial:string;media_url:string|null;media_type:string};
export function CatalogoClient({ products, testimonials=[] }: { products: Product[]; testimonials?:Testimonial[] }) {
  const categories = ["Todas", ...Array.from(new Set(products.map((product) => product.category)))];
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("Todas");
  const [selected, setSelected] = useState<Record<string, number>>({});
  const [selectedPackages,setSelectedPackages]=useState<Record<string,string>>({});
  const [formOpen, setFormOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(null);
  const [page, setPage] = useState(1);
  const [whatsappFallback, setWhatsappFallback] = useState("");
  const [form, setForm] = useState({ nome: "", empresa: "", nif: "", email: "", telefone: "", observacoes: "", local_atendimento:"online", tipo_pedido:"orcamento" });

  const visibleProducts = useMemo(() => products.filter((product) => {
    const matchesCategory = category === "Todas" || product.category === category;
    const query = search.trim().toLocaleLowerCase("pt");
    const matchesSearch = !query || `${product.name} ${product.category} ${product.description} ${product.manufacturer||""} ${product.origin||""}`.toLocaleLowerCase("pt").includes(query);
    return matchesCategory && matchesSearch;
  }), [category, search, products]);
  const pageSize = 24;
  const totalPages = Math.max(1, Math.ceil(visibleProducts.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageProducts = visibleProducts.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const selectedProducts = products.filter((product) => (selected[product.id] ?? 0) > 0);

  function buildWhatsAppFallback() {
    const itemLines = selectedProducts.map((product) => `- ${product.name} [${product.id}] × ${selected[product.id]}`).join("\n");
    const message = `PEDIDO DE ORÇAMENTO — D.PEDRO SOLUÇÕES\nNome: ${form.nome}\nEmpresa: ${form.empresa}\nNIF: ${form.nif}\nEmail: ${form.email}\nTelefone: ${form.telefone}\nTipo: ${form.tipo_pedido}\nAtendimento: ${form.local_atendimento}\n\nArtigos:\n${itemLines}\n\nObservações: ${form.observacoes}\nSolicito confirmação de preço, disponibilidade, fotografia e prazo de entrega.`;
    return `https://wa.me/244946299834?text=${encodeURIComponent(message)}`;
  }
  const itemCount = Object.values(selected).reduce((total, quantity) => total + quantity, 0);

  function changeQuantity(id: string, delta: number) {
    setSelected((current) => {
      const next = Math.max(0, Math.min(99, (current[id] ?? 0) + delta));
      const updated = { ...current };
      if (next === 0) delete updated[id]; else updated[id] = next;
      return updated;
    });
    setFeedback(null);
    setWhatsappFallback("");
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
        body: JSON.stringify({ ...form, observacoes: [form.observacoes,...selectedProducts.filter(p=>selectedPackages[p.id]).map(p=>`Pacote ${p.name}: ${selectedPackages[p.id]}`)].filter(Boolean).join("\n"), items: selectedProducts.map((product) => ({ productId: product.id, productName: product.name, quantity: selected[product.id] })) }),
      });
      const data = (await response.json()) as { error?: string; reference?: string };
      if (!response.ok) { setWhatsappFallback(buildWhatsAppFallback()); setFeedback({ type: "error", message: "O registo automático ainda depende da ligação à base de dados. O seu pedido está preparado para ser enviado directamente à equipa comercial pelo WhatsApp." }); return; }
      setFeedback({ type: "success", message: `Pedido registado com sucesso. Referência: ${data.reference}. A equipa comercial poderá entrar em contacto.` });
      setWhatsappFallback("");
      setSelected({});
      setForm({ nome: "", empresa: "", nif: "", email: "", telefone: "", observacoes: "", local_atendimento:"online", tipo_pedido:"orcamento" });
      setFormOpen(false);
    } catch { setWhatsappFallback(buildWhatsAppFallback()); setFeedback({ type: "error", message: "Não foi possível registar online. Pode enviar o pedido preparado directamente pelo WhatsApp da empresa." }); }
    finally { setBusy(false); }
  }

  return (
    <section className="mx-auto max-w-7xl px-5 py-10 sm:py-14">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-end">
        <div><p className="text-xs font-bold uppercase tracking-[0.18em] text-orange-600">Produtos e serviços</p><h2 className="mt-2 text-2xl font-bold text-[#12243a] sm:text-3xl">Explore a loja</h2><p className="mt-2 text-sm text-slate-500">Preços de venda em AOA. Escolha artigos para pedir orçamento ou encomenda.</p></div>
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm text-slate-600"><strong className="text-[#12243a]">{itemCount}</strong> unidade(s) selecionada(s)</div>
      </div>
      {feedback && <div role="status" className={`mt-6 rounded-xl border p-4 text-sm ${feedback.type === "success" ? "border-emerald-200 bg-emerald-50 text-emerald-800" : "border-amber-200 bg-amber-50 text-amber-900"}`}>{feedback.message}{whatsappFallback && <a href={whatsappFallback} target="_blank" rel="noreferrer" className="mt-3 inline-flex rounded-lg bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white">Continuar pelo WhatsApp ↗</a>}</div>}
      <div className="mt-8 grid gap-4 md:grid-cols-[minmax(0,1fr)_auto]">
        <label className="flex h-12 items-center gap-3 rounded-xl border border-slate-200 bg-white px-4 text-slate-400 focus-within:border-blue-400"><span>⌕</span><input value={search} onChange={(event) => { setSearch(event.target.value); setPage(1); }} placeholder="Pesquisar produtos, marcas, fabricantes ou serviços..." className="w-full bg-transparent text-sm text-slate-800 outline-none" /></label>
        <div className="flex gap-2 overflow-x-auto pb-1">{categories.map((item) => <button key={item} type="button" onClick={() => { setCategory(item); setPage(1); }} className={`shrink-0 rounded-full border px-4 py-2 text-xs font-semibold transition ${category === item ? "border-[#1b527c] bg-[#1b527c] text-white" : "border-slate-200 bg-white text-slate-600 hover:border-blue-300"}`}>{item}</button>)}</div>
      </div>
      <div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {pageProducts.map((product) => (
          <article key={product.id} className="flex min-h-[390px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div role="img" aria-label={product.imageUrl ? `Imagem de ${product.name}` : `Imagem ilustrativa pendente para ${product.name}`} className="relative h-48 bg-slate-100 bg-cover bg-center" style={product.imageUrl ? {backgroundImage:`url("${product.imageUrl}")`} : undefined}>
              {!product.imageUrl && <div className="flex h-full flex-col items-center justify-center gap-2 text-slate-300"><span className="text-5xl">{product.icon}</span><span className="rounded-full bg-white/80 px-3 py-1 text-[10px] font-semibold text-slate-500">Fotografia do fabricante pendente</span></div>}
              <span className="absolute left-3 top-3 rounded-full bg-white/95 px-3 py-1 text-[10px] font-bold text-[#12243a]">{product.kind === "service" ? "SERVIÇO" : "PRODUTO"}</span>
            </div>
            <div className="flex flex-1 flex-col p-5">
              <p className="text-[10px] font-bold uppercase tracking-wider text-blue-700">{product.category}</p>
              <h3 className="mt-1 text-base font-bold text-[#12243a]">{product.name}</h3>
              <p className="mt-2 flex-1 text-xs leading-6 text-slate-500">{product.description}</p>
              {(product.manufacturer || product.origin || product.partnerName) && <p className="mt-2 text-[10px] text-slate-500">{product.manufacturer ? `Fabricante: ${product.manufacturer}` : ""}{product.manufacturer&&product.origin ? " · " : ""}{product.origin ? `Origem: ${product.origin}` : ""}{product.partnerName ? ` · Parceiro: ${product.partnerName}` : ""}</p>}
              <div className="mt-3 rounded-lg bg-slate-50 p-3">
                <p className="text-sm font-bold text-[#12243a]">{product.salePrice === null || product.salePrice === undefined ? "Preço sob orçamento" : new Intl.NumberFormat("pt-AO",{style:"currency",currency:"AOA",maximumFractionDigits:0}).format(product.salePrice)}</p>
                {product.priceIsEstimate && <p className="mt-1 text-[10px] leading-4 text-amber-700">{product.salePrice == null ? "Preço e disponibilidade sujeitos a confirmação comercial." : "Preço de referência · confirmar encargos, transporte e disponibilidade."}</p>}
                {product.pricingBasis && <p className="mt-1 text-[10px] leading-4 text-slate-500">{product.pricingBasis}</p>}
              </div>
              {product.packages && product.packages.length>0 && <div className="mt-3 rounded-lg border border-blue-100 bg-blue-50 p-3"><p className="text-[10px] font-bold uppercase tracking-wide text-blue-800">Pacotes de software verificados</p>{product.packages.map(pkg=><label key={pkg.code} className="mt-2 flex items-start justify-between gap-2 text-xs text-slate-700"><span><strong>{pkg.name}</strong>{pkg.description&&<span className="block text-[10px] text-slate-500">{pkg.description}</span>}</span><span className="whitespace-nowrap font-bold">{pkg.sale_price_aoa===null?"Sob orçamento":new Intl.NumberFormat("pt-AO",{maximumFractionDigits:0}).format(Number(pkg.sale_price_aoa))+" AOA"}</span></label>)}<label className="mt-3 block text-[10px] font-semibold text-slate-700">Pacote pretendido<select value={selectedPackages[product.id]||""} onChange={e=>setSelectedPackages(v=>({...v,[product.id]:e.target.value}))} className="mt-1 w-full rounded-lg border border-slate-200 bg-white px-2 py-2 text-xs"><option value="">Escolher depois / indicar nas observações</option>{product.packages.map(pkg=><option key={pkg.code} value={pkg.name}>{pkg.name}</option>)}</select></label></div>}
              {product.sourceUrl && <a href={product.sourceUrl} target="_blank" rel="noreferrer" className="mt-3 text-xs font-semibold text-blue-700">Visitar site KanawaSoft ↗</a>}
              {product.videoUrl && <a href={product.videoUrl} target="_blank" rel="noreferrer" className="mt-3 text-xs font-semibold text-blue-700">Ver vídeo demonstrativo ↗</a>}
              <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                <span className="text-xs font-medium text-slate-500">{selected[product.id] ? `${selected[product.id]} selecionado(s)` : "Adicionar ao pedido"}</span>
                <div className="flex items-center gap-2">
                  {selected[product.id] ? <><button type="button" aria-label={`Remover uma unidade de ${product.name}`} onClick={() => changeQuantity(product.id, -1)} className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 font-bold">−</button><strong className="min-w-4 text-center text-sm">{selected[product.id]}</strong></> : null}
                  <button type="button" aria-label={`Adicionar uma unidade de ${product.name}`} onClick={() => changeQuantity(product.id, 1)} className="grid h-8 w-8 place-items-center rounded-lg bg-orange-500 text-lg font-bold text-white hover:bg-orange-600">+</button>
                </div>
              </div>
            </div>
          </article>
        ))}
      </div>
      {visibleProducts.length > 0 && <nav className="mt-8 flex flex-wrap items-center justify-between gap-3" aria-label="Paginação do catálogo"><p className="text-xs text-slate-500">A mostrar {(currentPage - 1) * pageSize + 1}–{Math.min(currentPage * pageSize, visibleProducts.length).toLocaleString("pt-AO")} de {visibleProducts.length.toLocaleString("pt-AO")} produtos</p><div className="flex items-center gap-2"><button type="button" disabled={currentPage===1} onClick={()=>setPage(v=>Math.max(1,v-1))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-40">Anterior</button><span className="text-xs font-semibold text-slate-600">Página {currentPage} / {totalPages}</span><button type="button" disabled={currentPage===totalPages} onClick={()=>setPage(v=>Math.min(totalPages,v+1))} className="rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold disabled:opacity-40">Seguinte</button></div></nav>}
      {visibleProducts.length === 0 && <div className="mt-6 rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center"><p className="font-semibold text-[#12243a]">Nenhum resultado encontrado</p><p className="mt-2 text-sm text-slate-500">Altere a pesquisa ou escolha outra categoria.</p></div>}
      {testimonials.length>0 && <section className="mt-16"><p className="text-xs font-bold uppercase tracking-wider text-orange-600">Experiências verificadas</p><h2 className="mt-2 text-2xl font-bold text-[#12243a]">O que dizem os nossos clientes</h2><div className="mt-6 grid gap-4 md:grid-cols-2">{testimonials.map((item,index)=><article key={index} className="rounded-2xl border border-slate-200 bg-white p-6"><p className="text-sm leading-7 text-slate-600">“{item.testimonial}”</p><p className="mt-4 text-sm font-bold text-[#12243a]">{item.customer_name}</p><p className="mt-1 text-xs text-slate-500">{[item.title,item.customer_company].filter(Boolean).join(" · ")}</p>{item.media_url && item.media_type==="video" && <a href={item.media_url} target="_blank" rel="noreferrer" className="mt-3 inline-block text-xs font-semibold text-blue-700">Ver testemunho em vídeo ↗</a>}</article>)}</div></section>}
      <div className="mt-10 flex flex-col items-start justify-between gap-5 rounded-2xl bg-[#12243a] p-6 text-white sm:flex-row sm:items-center sm:p-8">
        <div><p className="text-xs font-bold uppercase tracking-wider text-orange-300">Encomendas e orçamentos</p><h2 className="mt-2 text-xl font-bold">Precisa de uma proposta comercial?</h2><p className="mt-2 text-sm text-slate-300">Escolha atendimento online ou numa loja física. O envio não exige pagamento antecipado.</p></div>
        <button type="button" disabled={itemCount === 0} onClick={() => setFormOpen(true)} className="shrink-0 rounded-lg bg-orange-500 px-6 py-3.5 text-sm font-bold text-white hover:bg-orange-400 disabled:cursor-not-allowed disabled:opacity-40">Solicitar orçamento ({itemCount})</button>
      </div>
      {formOpen && <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-950/60 p-0 sm:items-center sm:p-5" role="presentation" onMouseDown={(event) => { if (event.target === event.currentTarget && !busy) setFormOpen(false); }}>
        <section role="dialog" aria-modal="true" aria-labelledby="quote-title" className="max-h-[94vh] w-full max-w-2xl overflow-y-auto rounded-t-2xl bg-white p-6 shadow-2xl sm:rounded-2xl sm:p-8">
          <div className="flex items-start justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-wider text-orange-600">Novo pedido</p><h2 id="quote-title" className="mt-2 text-2xl font-bold text-[#12243a]">Dados para a encomenda ou orçamento</h2></div><button type="button" disabled={busy} onClick={() => setFormOpen(false)} aria-label="Fechar" className="rounded-lg border border-slate-200 px-3 py-1 text-xl text-slate-500">×</button></div>
          <div className="mt-5 rounded-xl bg-slate-50 p-4"><p className="text-xs font-bold text-slate-700">Artigos selecionados</p><ul className="mt-2 space-y-1">{selectedProducts.map((product) => <li key={product.id} className="flex justify-between gap-3 text-xs text-slate-600"><span>{product.name}</span><strong>× {selected[product.id]}</strong></li>)}</ul></div>
          <form onSubmit={submit} className="mt-6 space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="text-xs font-semibold text-slate-700">Nome completo *<input required maxLength={120} value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">Empresa *<input required maxLength={160} value={form.empresa} onChange={(e) => setForm({ ...form, empresa: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">NIF<input maxLength={40} value={form.nif} onChange={(e) => setForm({ ...form, nif: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">E-mail *<input required type="email" maxLength={254} value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700 sm:col-span-2">Telefone / WhatsApp *<input required type="tel" maxLength={40} value={form.telefone} onChange={(e) => setForm({ ...form, telefone: e.target.value })} placeholder="+244 ..." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
              <label className="text-xs font-semibold text-slate-700">Pretende solicitar?<select value={form.tipo_pedido} onChange={(e)=>setForm({...form,tipo_pedido:e.target.value})} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"><option value="orcamento">Orçamento / cotação</option><option value="encomenda">Encomenda de produto ou serviço</option></select></label>
              <label className="text-xs font-semibold text-slate-700">Onde prefere ser atendido?<select value={form.local_atendimento} onChange={(e)=>setForm({...form,local_atendimento:e.target.value})} className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal"><option value="online">Online / WhatsApp</option><option value="loja_fisica">Loja física / presencial</option><option value="entrega">Entrega no endereço indicado</option></select></label>
            </div>
            <label className="block text-xs font-semibold text-slate-700">Observações<textarea rows={3} maxLength={3000} value={form.observacoes} onChange={(e) => setForm({ ...form, observacoes: e.target.value })} placeholder="Indique requisitos, marcas pretendidas ou local de entrega." className="mt-2 w-full rounded-lg border border-slate-300 px-3 py-3 text-sm font-normal outline-none focus:border-orange-500" /></label>
            <p className="text-[11px] leading-5 text-slate-500">O pedido será analisado pela equipa comercial. O envio não constitui confirmação de stock, preço final ou pagamento.</p>
            <button type="submit" disabled={busy} className="w-full rounded-lg bg-orange-600 px-5 py-3.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-60">{busy ? "A enviar pedido..." : "Enviar pedido"}</button>
          </form>
        </section>
      </div>}
    </section>
  );
}
