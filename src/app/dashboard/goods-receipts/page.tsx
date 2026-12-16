import Link from "next/link";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

async function companyContext(){
 const session=await auth.api.getSession({headers:await headers()}); if(!session) redirect("/login");
 const result=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
 const profile=result.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
 if(!profile?.is_active||!profile.company_id) redirect("/login?error=inactive");
 if(!["owner","admin","manager","warehouse"].includes(profile.role)) redirect("/dashboard?error=forbidden");
 return {companyId:profile.company_id,userId:session.user.id,role:profile.role};
}
type PendingLine = { id:string; description:string; quantity:string|number; received_quantity:string|number; order_number:string; supplier_name:string|null; product_name:string|null; currency:string };
type WarehouseRow = { id:string; name:string; location:string|null };
type ReceiptRow = { id:string; receipt_number:string; received_at:string; delivery_note_reference:string|null; received_by:string|null; notes:string|null; order_number:string; supplier_name:string|null; quantity_received:string|number; item_count:number };
async function registerReceipt(formData:FormData){
 "use server";
 const {companyId,userId}=await companyContext();
 const itemId=String(formData.get("purchase_order_item_id")||"");
 const receipt=String(formData.get("receipt_number")||"").trim().slice(0,80);
 const qty=Number(formData.get("quantity_received"));
 const warehouse=String(formData.get("warehouse_id")||"");
 const receivedAt=String(formData.get("received_at")||"");
 const delivery=String(formData.get("delivery_note_reference")||"").trim().slice(0,120);
 const receivedBy=String(formData.get("received_by")||"").trim().slice(0,120);
 const condition=String(formData.get("condition")||"good");
 const notes=String(formData.get("notes")||"").trim().slice(0,2000);
 if(!/^[0-9a-f-]{36}$/i.test(itemId)||receipt.length<2||!Number.isFinite(qty)||qty<=0||!["good","damaged","quarantined"].includes(condition)|| (warehouse&&!/^[0-9a-f-]{36}$/i.test(warehouse))) throw new Error("Verifique a referência, quantidade, armazém e condição da mercadoria.");
 await db.query("select public.register_goods_receipt($1,$2,$3,$4,$5,nullif($6,'')::date,nullif($7,''),nullif($8,''),$9,nullif($10,''),$11)",[companyId,itemId,receipt,qty,warehouse||null,receivedAt,delivery,receivedBy,condition,notes,userId]);
 await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,entity_id,metadata) select $1,$2,'register_receipt','goods_receipt',id,$3::jsonb from public.goods_receipts where company_id=$1 and receipt_number=$4",[companyId,userId,JSON.stringify({purchase_order_item_id:itemId,quantity:qty,condition}),receipt]);
 revalidatePath("/dashboard/goods-receipts");
 revalidatePath("/dashboard/import-logistics");
 redirect("/dashboard/goods-receipts?saved=1");
}
export default async function GoodsReceiptsPage({searchParams}:{searchParams:Promise<{saved?:string}>}){
 const params=await searchParams; const {companyId,role}=await companyContext();
 const [lines,warehouses,receipts]=await Promise.all([
  db.query("select poi.id,poi.description,poi.quantity,poi.received_quantity,poi.unit_cost,po.order_number,po.currency,s.name supplier_name,p.name product_name from public.purchase_order_items poi join public.purchase_orders po on po.id=poi.purchase_order_id and po.company_id=poi.company_id left join public.suppliers s on s.id=po.supplier_id and s.company_id=po.company_id left join public.products p on p.id=poi.product_id and p.company_id=poi.company_id where poi.company_id=$1 and poi.received_quantity<poi.quantity and po.status<>'cancelled' order by po.order_date asc limit 300",[companyId]),
  db.query("select id,name,location from public.warehouses where company_id=$1 order by name",[companyId]),
  db.query("select gr.id,gr.receipt_number,gr.received_at,gr.delivery_note_reference,gr.received_by,gr.notes,po.order_number,s.name supplier_name,coalesce(sum(gri.quantity_received),0) quantity_received,count(gri.id)::int item_count from public.goods_receipts gr join public.purchase_orders po on po.id=gr.purchase_order_id and po.company_id=gr.company_id left join public.suppliers s on s.id=po.supplier_id and s.company_id=po.company_id left join public.goods_receipt_items gri on gri.goods_receipt_id=gr.id and gri.company_id=gr.company_id where gr.company_id=$1 group by gr.id,po.order_number,s.name order by gr.received_at desc,gr.created_at desc limit 100",[companyId])
 ]);
 const canWrite=["owner","admin","manager","warehouse"].includes(role);
 const pendingLines=lines.rows as PendingLine[];
 const warehouseRows=warehouses.rows as WarehouseRow[];
 const receiptRows=receipts.rows as ReceiptRow[];
 const fmt=(d:string)=>new Intl.DateTimeFormat("pt-AO",{dateStyle:"medium"}).format(new Date(d));
 return <main className="min-h-screen bg-slate-50 text-slate-900"><header className="border-b border-slate-200 bg-white"><div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-5 py-5"><div><p className="text-xs font-bold uppercase tracking-[.2em] text-orange-600">D.PEDRO SOLUÇÕES · ARMAZÉM</p><h1 className="mt-1 text-2xl font-bold">Receção de mercadorias</h1><p className="mt-1 text-sm text-slate-500">Confirme quantidades recebidas e atualize o stock a partir das compras.</p></div><div className="flex gap-2"><Link href="/dashboard/purchases" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Compras</Link><Link href="/dashboard/inventory" className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-semibold">Inventário</Link></div></div></header>
 <div className="mx-auto max-w-7xl space-y-6 px-5 py-8">{params.saved&&<p role="status" className="rounded-lg bg-emerald-50 p-3 text-sm text-emerald-800">Receção registada e movimentos de stock processados.</p>}
 <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Registar entrada de mercadoria</h2><p className="mt-1 text-sm text-slate-500">Selecione uma linha de compra pendente. A quantidade não pode ultrapassar o saldo por receber.</p>
 {canWrite?<form action={registerReceipt} className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
 <label className="grid gap-1 text-sm font-medium sm:col-span-2 lg:col-span-3">Produto / linha da encomenda<select required name="purchase_order_item_id" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">Selecionar linha pendente</option>{pendingLines.map((x)=><option key={x.id} value={x.id}>{x.order_number} · {x.supplier_name||"Fornecedor"} · {x.product_name||x.description} · Pendente: {(Number(x.quantity)-Number(x.received_quantity)).toLocaleString("pt-AO")} {x.currency}</option>)}</select></label>
 <label className="grid gap-1 text-sm font-medium">N.º da guia de receção<input required name="receipt_number" maxLength={80} placeholder="Ex.: REC-2026-0001" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Quantidade recebida<input required name="quantity_received" type="number" min="0.001" step="0.001" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Data da receção<input name="received_at" type="date" className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Armazém<select name="warehouse_id" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="">Sem armazém definido</option>{warehouseRows.map((w)=><option key={w.id} value={w.id}>{w.name}{w.location?" · "+w.location:""}</option>)}</select></label>
 <label className="grid gap-1 text-sm font-medium">Estado da mercadoria<select name="condition" className="rounded-lg border border-slate-300 px-3 py-2.5"><option value="good">Conforme / disponível</option><option value="damaged">Danificada</option><option value="quarantined">Em quarentena</option></select></label>
 <label className="grid gap-1 text-sm font-medium">Referência da guia do fornecedor<input name="delivery_note_reference" maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium">Recebido por<input name="received_by" maxLength={120} className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <label className="grid gap-1 text-sm font-medium sm:col-span-2 lg:col-span-3">Observações / divergências<textarea name="notes" rows={3} maxLength={2000} placeholder="Descreva diferenças, danos, lotes, números de série ou reservas." className="rounded-lg border border-slate-300 px-3 py-2.5"/></label>
 <button disabled={pendingLines.length===0} className="rounded-lg bg-orange-600 px-4 py-3 font-bold text-white hover:bg-orange-700 disabled:opacity-50 sm:col-span-2 lg:col-span-3">Confirmar receção e atualizar stock</button>{pendingLines.length===0&&<p className="text-xs text-amber-700">Não há linhas de compra pendentes de receção.</p>}</form>:<p className="mt-4 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">O seu perfil pode consultar receções, mas não as pode registar.</p>}</section>
 <section className="rounded-2xl border border-slate-200 bg-white p-5"><h2 className="text-lg font-bold">Histórico de receções</h2><p className="text-sm text-slate-500">Últimas 100 guias registadas nesta empresa.</p>{receipts.rows.length===0?<p className="mt-5 rounded-xl border border-dashed p-8 text-center text-sm text-slate-500">Ainda não existem receções.</p>:<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[680px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Guia</th><th className="py-3 pr-4">Encomenda / fornecedor</th><th className="py-3 pr-4">Data</th><th className="py-3 pr-4">Linhas</th><th className="py-3 pr-4">Quantidade</th><th className="py-3 pr-4">Recebido por</th></tr></thead><tbody className="divide-y divide-slate-100">{receiptRows.map((x)=><tr key={x.id}><td className="py-3 pr-4 font-semibold">{x.receipt_number}</td><td className="py-3 pr-4">{x.order_number}<span className="block text-xs text-slate-500">{x.supplier_name||"Fornecedor não indicado"}</span></td><td className="py-3 pr-4">{fmt(x.received_at)}</td><td className="py-3 pr-4">{x.item_count}</td><td className="py-3 pr-4">{Number(x.quantity_received).toLocaleString("pt-AO")}</td><td className="py-3 pr-4">{x.received_by||"—"}</td></tr>)}</tbody></table></div>}</section>
 <p className="text-xs text-slate-500">Regra de stock: apenas mercadoria marcada como conforme gera movimento de entrada disponível. Itens danificados ou em quarentena ficam registados sem aumentar o stock disponível. A receção parcial mantém o saldo pendente da encomenda.</p></div></main>;
}
