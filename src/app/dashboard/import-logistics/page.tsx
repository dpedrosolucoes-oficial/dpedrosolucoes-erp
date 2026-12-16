import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const statuses:Record<string,string>={planned:"Planeado",booked:"Reservado",in_transit:"Em trânsito",customs:"Em desalfandegamento",released:"Desalfandegado",delivered:"Entregue",delayed:"Atrasado",cancelled:"Cancelado"};
const modes:Record<string,string>={sea:"Marítimo",air:"Aéreo",road:"Rodoviário",courier:"Expresso"};
const currencies=["USD","EUR","CNY","TRY","ZAR","AOA"];
const money=(n:string|number,c:string)=>new Intl.NumberFormat("pt-AO",{style:"currency",currency:c,maximumFractionDigits:2}).format(Number(n));
async function getCompany(roleList:string[]=["owner","admin","manager","warehouse"]){
 const session=await auth.api.getSession({headers:await headers()}); if(!session) redirect("/login");
 const r=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
 const p=r.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
 if(!p?.is_active||!p.company_id) redirect("/login?error=inactive");
 if(!roleList.includes(p.role)) redirect("/dashboard?error=forbidden");
 return {companyId:p.company_id,userId:session.user.id,role:p.role};
}
async function createShipment(formData:FormData){
 "use server";
 const {companyId,userId}=await getCompany(["owner","admin","manager"]);
 const orderId=String(formData.get("purchase_order_id")||"");
 const reference=String(formData.get("shipment_reference")||"").trim().slice(0,80);
 const mode=String(formData.get("transport_mode")||"");
 const originCountry=String(formData.get("origin_country")||"").trim().slice(0,80);
 const origin=String(formData.get("origin_location")||"").trim().slice(0,160);
 const destination=String(formData.get("destination_location")||"Luanda, Angola").trim().slice(0,160);
 const carrier=String(formData.get("carrier_name")||"").trim().slice(0,120);
 const tracking=String(formData.get("tracking_reference")||"").trim().slice(0,120);
 const departure=String(formData.get("departure_date")||"");
 const eta=String(formData.get("estimated_arrival_date")||"");
 const currency=String(formData.get("currency")||"USD");
 const costs=["freight_cost","insurance_cost","customs_cost","local_handling_cost"].map(k=>Number(formData.get(k)||0));
 const notes=String(formData.get("notes")||"").trim().slice(0,2000);
 if(!/^[0-9a-f-]{36}$/i.test(orderId)||reference.length<2||!["sea","air","road","courier"].includes(mode)||originCountry.length<2||!currencies.includes(currency)||costs.some(n=>!Number.isFinite(n)||n<0)) throw new Error("Verifique os dados da expedição e os custos.");
 const order=await db.query("select id from public.purchase_orders where id=$1 and company_id=$2 and status<>'cancelled'",[orderId,companyId]);
 if(order.rowCount!==1) throw new Error("Encomenda não encontrada ou cancelada.");
 const inserted=await db.query("insert into public.import_shipments(company_id,purchase_order_id,shipment_reference,transport_mode,origin_country,origin_location,destination_location,carrier_name,tracking_reference,departure_date,estimated_arrival_date,freight_cost,insurance_cost,customs_cost,local_handling_cost,currency,notes,created_by) values($1,$2,$3,$4,$5,nullif($6,''),$7,nullif($8,''),nullif($9,''),nullif($10,'')::date,nullif($11,'')::date,$12,$13,$14,$15,$16,nullif($17,''),$18) returning id",
 [companyId,orderId,reference,mode,originCountry,origin,destination,carrier,tracking,departure,eta,...costs,currency,notes,userId]);
 await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,entity_id,metadata) values($1,$2,'create','import_shipment',$3,$4::jsonb)",[companyId,userId,inserted.rows[0].id,JSON.stringify({shipment_reference:reference,transport_mode:mode,estimated_arrival_date:eta||null,currency,costs})]);
 revalidatePath("/dashboard/import-logistics");
 redirect("/dashboard/import-logistics?saved=1");
}
async function updateShipmentStatus(formData:FormData){
 "use server";
 const {companyId,userId}=await getCompany(["owner","admin","manager"]);
 const id=String(formData.get("shipment_id")||"");
 const status=String(formData.get("status")||"");
 if(!/^[0-9a-f-]{36}$/i.test(id)||!Object.hasOwn(statuses,status)) throw new Error("Estado de expedição inválido.");
 const result=await db.query("update public.import_shipments set status=$1,actual_arrival_date=case when $1='delivered' then coalesce(actual_arrival_date,current_date) else actual_arrival_date end,updated_at=now() where id=$2 and company_id=$3 returning shipment_reference",[status,id,companyId]);
 if(result.rowCount!==1) throw new Error("Expedição não encontrada.");
 await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,entity_id,metadata) values($1,$2,'update_status','import_shipment',$3,$4::jsonb)",[companyId,userId,id,JSON.stringify({status})]);
 revalidatePath("/dashboard/import-logistics");
 redirect("/dashboard/import-logistics?updated=1");
}
export default async function ImportLogisticsPage({searchParams}:{searchParams:Promise<{saved?:string;updated?:string}>}){
 const params=await searchParams; const {companyId,role}=await getCompany(["owner","admin","manager","warehouse","finance"]);
 const [orders,shipments]=await Promise.all([
  db.query("select po.id,po.order_number,po.currency,po.total,s.name as supplier_name from public.purchase_orders po left join public.suppliers s on s.id=po.supplier_id and s.company_id=po.company_id where po.company_id=$1 and po.status<>'cancelled' order by po.order_date desc limit 200",[companyId]),
  db.query("select sh.*,po.order_number,s.name as supplier_name from public.import_shipments sh join public.purchase_orders po on po.id=sh.purchase_order_id and po.company_id=sh.company_id left join public.suppliers s on s.id=po.supplier_id and s.company_id=po.company_id where sh.company_id=$1 order by coalesce(sh.estimated_arrival_date,'9999-12-31'),sh.created_at desc limit 150",[companyId])
 ]);
 const canWrite=["owner","admin","manager"].includes(role);\n const orderOptions=orders.rows as {id:string;order_number:string;supplier_name:string|null;total:string|number;currency:string}[];
 const fmt=(v:string|Date|null)=>v?new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium"}).format(new Date(v)): "—";
 const rows=shipments.rows as Array<{id:string;shipment_reference:string;transport_mode:string;status:string;origin_country:string;origin_location:string|null;destination_location:string;carrier_name:string|null;tracking_reference:string|null;departure_date:string|null;estimated_arrival_date:string|null;actual_arrival_date:string|null;freight_cost:string|number;insurance_cost:string|number;customs_cost:string|number;local_handling_cost:string|number;currency:string;notes:string|null;order_number:string;supplier_name:string|null}>;
 return <main className="min-h-screen bg-slate-50 text-slate-900"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-5 py-5"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · LOGÍSTICA INTERNACIONAL</p><h1 className="mt-1 text-2xl font-bold">Expedições e importação</h1><p className="mt-1 text-sm text-slate-500">Acompanhe transporte, chegada, alfândega e custos até à receção no armazém.</p></div><Link href="/dashboard/purchases" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">← Compras</Link></div></header>
 <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">{params.saved&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Expedição registada.</p>}{params.updated&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Estado atualizado.</p>}
 <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="mb-4"><h2 className="text-lg font-bold">Registar expedição</h2><p className="text-sm text-slate-500">Associe o transporte a uma encomenda de compra já criada.</p></div>
 {canWrite?<form action={createShipment} className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
 <label className="grid gap-1 text-sm font-medium lg:col-span-2">Encomenda de compra<select required name="purchase_order_id" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">Selecionar encomenda</option>{orderOptions.map((o)=><option key={o.id} value={o.id}>{o.order_number} · {o.supplier_name||"Fornecedor não indicado"} · {money(o.total,o.currency)}</option>)}</select></label>
 <label className="grid gap-1 text-sm font-medium">Referência da expedição<input required name="shipment_reference" maxLength={80} className="rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Ex.: DPS-IMP-2026-001"/></label>
 <label className="grid gap-1 text-sm font-medium">Modalidade<select name="transport_mode" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="sea">Marítimo</option><option value="air">Aéreo</option><option value="road">Rodoviário</option><option value="courier">Expresso</option></select></label>
 <label className="grid gap-1 text-sm font-medium">País de origem<input required name="origin_country" className="rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Ex.: Turquia"/></label>
 <label className="grid gap-1 text-sm font-medium">Local de partida<input name="origin_location" className="rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Porto/aeroporto de origem"/></label>
 <label className="grid gap-1 text-sm font-medium">Destino<input name="destination_location" defaultValue="Luanda, Angola" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Transportadora<input name="carrier_name" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Tracking / conhecimento<input name="tracking_reference" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Data de partida<input name="departure_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Chegada prevista<input name="estimated_arrival_date" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <div className="grid gap-2 rounded-xl bg-slate-50 p-3 sm:col-span-2 lg:col-span-3"><p className="text-sm font-bold">Custos de importação (na mesma moeda)</p><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5"><label className="grid gap-1 text-xs font-medium">Frete<input name="freight_cost" type="number" min="0" step=".01" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2"/></label><label className="grid gap-1 text-xs font-medium">Seguro<input name="insurance_cost" type="number" min="0" step=".01" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2"/></label><label className="grid gap-1 text-xs font-medium">Alfândega/despacho<input name="customs_cost" type="number" min="0" step=".01" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2"/></label><label className="grid gap-1 text-xs font-medium">Manuseamento local<input name="local_handling_cost" type="number" min="0" step=".01" defaultValue="0" className="rounded-lg border border-slate-300 px-3 py-2"/></label><label className="grid gap-1 text-xs font-medium">Moeda<select name="currency" className="rounded-lg border border-slate-300 px-3 py-2">{currencies.map(c=><option key={c}>{c}</option>)}</select></label></div></div>
 <label className="grid gap-1 text-sm font-medium sm:col-span-2 lg:col-span-3">Notas / documentos a receber<textarea name="notes" rows={2} maxLength={2000} className="rounded-lg border border-slate-300 px-3 py-2.5" placeholder="Fatura comercial, packing list, BL/AWB, certificado de origem, declaração aduaneira…"/></label>
 <button disabled={orderOptions.length===0} className="rounded-lg bg-orange-600 px-4 py-3 font-bold text-white hover:bg-orange-700 disabled:opacity-50 sm:col-span-2 lg:col-span-3">Guardar expedição</button>{orders.rows.length===0&&<p className="text-xs text-amber-700">Registe primeiro uma encomenda no módulo Compras.</p>}</form>:<p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">O seu perfil pode consultar expedições, mas não as pode registar.</p>}</section>
 <section className="rounded-2xl border border-slate-200 bg-white p-5"><div className="flex flex-wrap items-center justify-between gap-3"><div><h2 className="text-lg font-bold">Acompanhamento de expedições</h2><p className="text-sm text-slate-500">{rows.length} registos de transporte</p></div><div className="text-xs text-slate-500">Custo logístico adicional · moeda original</div></div>
 {rows.length===0?<div className="mt-5 rounded-xl border border-dashed border-slate-300 p-8 text-center"><p className="font-semibold">Nenhuma expedição registada</p><p className="mt-1 text-sm text-slate-500">As importações registadas aparecerão aqui com o respetivo percurso e custos.</p></div>:<div className="mt-5 space-y-4">{rows.map(x=>{const total=Number(x.freight_cost)+Number(x.insurance_cost)+Number(x.customs_cost)+Number(x.local_handling_cost);return <article key={x.id} className="rounded-xl border border-slate-200 p-4"><div className="flex flex-wrap items-start justify-between gap-3"><div><p className="text-xs font-bold uppercase tracking-wide text-orange-700">{x.shipment_reference} · {modes[x.transport_mode]}</p><h3 className="mt-1 font-bold">{x.order_number} · {x.supplier_name||"Fornecedor não indicado"}</h3><p className="mt-1 text-sm text-slate-500">{x.origin_location?x.origin_location+", ":""}{x.origin_country} → {x.destination_location}</p></div><span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold">{statuses[x.status]||x.status}</span></div><div className="mt-4 grid grid-cols-2 gap-3 text-sm sm:grid-cols-4"><div><p className="text-xs text-slate-500">Transportadora / tracking</p><strong>{x.carrier_name||"—"}</strong><p className="text-xs text-slate-500">{x.tracking_reference||"Sem tracking"}</p></div><div><p className="text-xs text-slate-500">Partida</p><strong>{fmt(x.departure_date)}</strong></div><div><p className="text-xs text-slate-500">Chegada prevista</p><strong>{fmt(x.estimated_arrival_date)}</strong></div><div><p className="text-xs text-slate-500">Chegada real</p><strong>{fmt(x.actual_arrival_date)}</strong></div></div><div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-lg bg-slate-50 p-3"><div><p className="text-xs text-slate-500">Frete {money(x.freight_cost,x.currency)} · Seguro {money(x.insurance_cost,x.currency)} · Alfândega {money(x.customs_cost,x.currency)} · Local {money(x.local_handling_cost,x.currency)}</p><p className="mt-1 text-sm font-bold">Total de custos logísticos: {money(total,x.currency)}</p></div>{canWrite&&<form action={updateShipmentStatus} className="flex flex-wrap gap-2"><input type="hidden" name="shipment_id" value={x.id}/><select name="status" defaultValue={x.status} className="rounded-lg border border-slate-300 px-2 py-2 text-xs">{Object.entries(statuses).map(([k,v])=><option key={k} value={k}>{v}</option>)}</select><button className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-bold text-white">Atualizar</button></form>}</div>{x.notes&&<p className="mt-3 text-xs text-slate-500">{x.notes}</p>}</article>})}</div>}</section>
 <p className="text-xs text-slate-500">Nota: os custos são registados na moeda selecionada e não são convertidos automaticamente. O custo total apresentado corresponde apenas aos quatro campos logísticos preenchidos; não substitui a validação de impostos, taxas e documentos por despachante/transportador.</p></div></main>;
}
