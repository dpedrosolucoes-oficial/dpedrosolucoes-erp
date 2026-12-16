import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const statusLabels: Record<string,string> = { received:"Recebida", under_review:"Em análise", shortlisted:"Pré-selecionada", accepted:"Aprovada", rejected:"Rejeitada", expired:"Expirada" };
const money = (value:string|number,currency:string) => new Intl.NumberFormat("pt-AO",{style:"currency",currency,maximumFractionDigits:2}).format(Number(value));
async function createSupplierOffer(formData:FormData) {
  "use server";
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/login");
  const profileResult=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=profileResult.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if(!profile?.is_active||!profile.company_id) redirect("/login?error=inactive");
  if(!["owner","admin","manager"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  const supplierId=String(formData.get("supplier_id")||"");
  const productId=String(formData.get("product_id")||"");
  const description=String(formData.get("product_description")||"").trim().slice(0,240);
  const quantity=Number(formData.get("quantity"));
  const unitPrice=Number(formData.get("unit_price"));
  const currency=String(formData.get("currency")||"USD");
  const incoterm=String(formData.get("incoterm")||"");
  const shippingCost=Number(formData.get("shipping_cost")||0);
  const leadTime=String(formData.get("lead_time_days")||"");
  const moq=String(formData.get("minimum_order_quantity")||"");
  const validUntil=String(formData.get("valid_until")||"");
  const notes=String(formData.get("notes")||"").trim().slice(0,2000);
  if(!/^[0-9a-f-]{36}$/i.test(supplierId)||description.length<2||!Number.isFinite(quantity)||quantity<=0||!Number.isFinite(unitPrice)||unitPrice<0||!Number.isFinite(shippingCost)||shippingCost<0||!["AOA","USD","EUR","CNY","TRY","ZAR"].includes(currency)||!["","EXW","FCA","FOB","CFR","CIF","CPT","CIP","DAP","DPU","DDP"].includes(incoterm)) throw new Error("Verifique os dados da proposta do fornecedor.");
  const supplier=await db.query("select id from public.suppliers where id=$1 and company_id=$2",[supplierId,profile.company_id]);
  if(supplier.rowCount!==1) throw new Error("Fornecedor não encontrado nesta empresa.");
  let validProductId:string|null=null;
  if(productId){
    const product=await db.query("select id from public.products where id=$1 and company_id=$2 and is_active=true",[productId,profile.company_id]);
    if(product.rowCount!==1) throw new Error("Produto não encontrado nesta empresa.");
    validProductId=productId;
  }
  const client=await db.connect();
  try{
    await client.query("begin");
    const inserted=await client.query(
      "insert into public.supplier_offers(company_id,supplier_id,product_id,product_description,quantity,unit_price,currency,incoterm,shipping_cost,lead_time_days,minimum_order_quantity,valid_until,notes,created_by) values($1,$2,$3,$4,$5,$6,$7,nullif($8,''),$9,nullif($10,'')::integer,nullif($11,'')::numeric,nullif($12,'')::date,$13,$14) returning id",
      [profile.company_id,supplierId,validProductId,description,quantity,unitPrice,currency,incoterm,shippingCost,leadTime,moq,validUntil,notes||null,session.user.id]
    );
    await client.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,entity_id,metadata) values($1,$2,'create','supplier_offer',$3,$4::jsonb)",[profile.company_id,session.user.id,inserted.rows[0].id,JSON.stringify({currency,incoterm,quantity,unit_price:unitPrice,shipping_cost:shippingCost})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard/supplier-offers");
  redirect("/dashboard/supplier-offers?saved=1");
}
export default async function SupplierOffersPage({searchParams}:{searchParams:Promise<{saved?:string;q?:string}>}) {
  const params=await searchParams; const q=(params.q||"").trim().slice(0,100);
  const session=await auth.api.getSession({headers:await headers()}); if(!session) redirect("/login");
  const pr=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=pr.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if(!profile?.is_active||!profile.company_id) redirect("/login?error=inactive");
  if(!["owner","admin","manager","finance","sales"].includes(profile.role)) redirect("/dashboard?error=forbidden");
  const [s,p,o]=await Promise.all([
    db.query("select id,name,country from public.suppliers where company_id=$1 and partnership_status not in ('blocked','inactive') order by name",[profile.company_id]),
    db.query("select id,name,sku from public.products where company_id=$1 and is_active=true order by name limit 500",[profile.company_id]),
    db.query("select o.id,o.product_description,o.quantity,o.unit_price,o.currency,o.incoterm,o.shipping_cost,o.lead_time_days,o.minimum_order_quantity,o.valid_until,o.status,o.created_at,s.name as supplier_name from public.supplier_offers o join public.suppliers s on s.id=o.supplier_id and s.company_id=o.company_id where o.company_id=$1 and ($2='' or s.name ilike '%'||$2||'%' or o.product_description ilike '%'||$2||'%') order by o.created_at desc limit 150",[profile.company_id,q])
  ]);
  const suppliers=s.rows as {id:string;name:string;country:string|null}[];
  const products=p.rows as {id:string;name:string;sku:string|null}[];
  const offers=o.rows as {id:string;product_description:string;quantity:string|number;unit_price:string|number;currency:string;incoterm:string|null;shipping_cost:string|number;lead_time_days:number|null;minimum_order_quantity:string|number|null;valid_until:string|null;status:string;created_at:string|Date;supplier_name:string}[];
  const canWrite=["owner","admin","manager"].includes(profile.role);
  const fmtDate=(v:string|Date)=>new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium"}).format(new Date(v));
  return <main className="min-h-screen bg-slate-50 text-slate-900"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · APROVISIONAMENTO</p><h1 className="mt-1 text-2xl font-bold">Propostas de fornecedores</h1><p className="mt-1 text-sm text-slate-500">Registe e compare preços, transporte, Incoterms e prazos de entrega.</p></div><Link href="/dashboard/purchases" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">← Compras</Link></div></header>
  <div className="mx-auto grid max-w-7xl gap-6 px-5 py-8 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1.5fr)]">
  <section className="h-fit rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Registar proposta recebida</h2><p className="mt-1 text-sm text-slate-500">Inclua o custo de transporte para comparar melhor o custo de aquisição.</p>{params.saved&&<p className="mt-3 rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Proposta registada com sucesso.</p>}
  {canWrite?<form action={createSupplierOffer} className="mt-5 grid gap-3 sm:grid-cols-2">
  <label className="grid gap-1 text-sm font-medium sm:col-span-2">Fornecedor<select name="supplier_id" required className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">Selecionar fornecedor</option>{suppliers.map(x=><option key={x.id} value={x.id}>{x.name}{x.country?" · "+x.country:""}</option>)}</select></label>
  <label className="grid gap-1 text-sm font-medium sm:col-span-2">Produto do catálogo (opcional)<select name="product_id" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">Sem associação</option>{products.map(x=><option key={x.id} value={x.id}>{x.name}{x.sku?" · "+x.sku:""}</option>)}</select></label>
  <label className="grid gap-1 text-sm font-medium sm:col-span-2">Descrição do produto/serviço<input name="product_description" required minLength={2} maxLength={240} className="rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Ex.: Câmara IP 4 MP, painel solar 550 W"/></label>
  <label className="grid gap-1 text-sm font-medium">Quantidade cotada<input name="quantity" type="number" min="0.001" step="0.001" required className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
  <label className="grid gap-1 text-sm font-medium">Preço unitário<input name="unit_price" type="number" min="0" step="0.01" required className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
  <label className="grid gap-1 text-sm font-medium">Moeda<select name="currency" className="rounded-lg border border-slate-300 px-3 py-2.5">{["USD","EUR","CNY","TRY","ZAR","AOA"].map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="grid gap-1 text-sm font-medium">Incoterm<select name="incoterm" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">Não indicado</option>{["EXW","FCA","FOB","CFR","CIF","CPT","CIP","DAP","DPU","DDP"].map(x=><option key={x}>{x}</option>)}</select></label>
  <label className="grid gap-1 text-sm font-medium">Custo de transporte<input name="shipping_cost" type="number" min="0" step="0.01" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
  <label className="grid gap-1 text-sm font-medium">Prazo (dias)<input name="lead_time_days" type="number" min="0" step="1" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
  <label className="grid gap-1 text-sm font-medium">Quantidade mínima (MOQ)<input name="minimum_order_quantity" type="number" min="0" step="0.001" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
  <label className="grid gap-1 text-sm font-medium">Validade da proposta<input name="valid_until" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
  <label className="grid gap-1 text-sm font-medium sm:col-span-2">Notas e condições<textarea name="notes" rows={3} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Pagamento, garantia, certificações, embalagem, assistência técnica…"/></label>
  <button className="rounded-lg bg-orange-600 px-4 py-3 font-bold text-white hover:bg-orange-700 sm:col-span-2">Guardar proposta</button>
  {suppliers.length===0&&<p className="text-xs text-amber-700 sm:col-span-2">Registe primeiro um fornecedor no módulo Fornecedores.</p>}</form>:<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">O seu perfil pode consultar propostas, mas não as pode registar.</p>}</section>
  <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Comparação de propostas</h2><p className="text-sm text-slate-500">{offers.length} propostas recentes</p></div><form method="get" className="flex gap-2"><input name="q" defaultValue={q} placeholder="Fornecedor ou produto" className="min-w-0 rounded-lg border border-slate-300 px-3 py-2 text-sm"/><button className="rounded-lg bg-slate-900 px-3 py-2 text-sm font-semibold text-white">Pesquisar</button></form></div>
  {offers.length===0?<div className="mt-6 rounded-xl border border-dashed border-slate-300 p-8 text-center"><p className="font-semibold">Ainda não há propostas registadas</p><p className="mt-2 text-sm text-slate-500">Registe as respostas dos fornecedores para comparar condições e custos.</p></div>:<div className="mt-5 space-y-3">{offers.map(x=><article key={x.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-orange-700">{x.supplier_name}</p><h3 className="mt-1 font-bold">{x.product_description}</h3><p className="mt-1 text-xs text-slate-500">Registada em {fmtDate(x.created_at)}{x.valid_until?" · Válida até "+fmtDate(x.valid_until):""}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{statusLabels[x.status]||x.status}</span></div><div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-3"><div><p className="text-xs text-slate-500">Preço unitário</p><strong>{money(x.unit_price,x.currency)}</strong></div><div><p className="text-xs text-slate-500">Transporte</p><strong>{money(x.shipping_cost,x.currency)}</strong></div><div><p className="text-xs text-slate-500">Quantidade</p><strong>{Number(x.quantity).toLocaleString("pt-AO")}</strong></div><div><p className="text-xs text-slate-500">Incoterm</p><strong>{x.incoterm||"Não indicado"}</strong></div><div><p className="text-xs text-slate-500">Prazo</p><strong>{x.lead_time_days===null?"Não indicado":x.lead_time_days+" dias"}</strong></div><div><p className="text-xs text-slate-500">MOQ</p><strong>{x.minimum_order_quantity===null?"Não indicado":Number(x.minimum_order_quantity).toLocaleString("pt-AO")}</strong></div></div><p className="mt-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">Valor indicativo da mercadoria + transporte: {money(Number(x.unit_price)*Number(x.quantity)+Number(x.shipping_cost),x.currency)}. Não inclui impostos, despacho aduaneiro, seguro ou custos locais não registados.</p></article>)}</div>}</section></div></main>;
}
