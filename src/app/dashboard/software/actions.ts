"use server";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

async function requireSoftwareManager(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session) redirect("/login");
 const result=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
 const profile=result.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
 if(!profile?.is_active||!profile.company_id||!["owner","admin","manager"].includes(profile.role)) throw new Error("Apenas a administração pode gerir pacotes de software.");
 return {session,companyId:profile.company_id};
}

export async function saveSoftwarePackage(formData:FormData){
 const {session,companyId}=await requireSoftwareManager();
 const schema=z.object({
  package_code:z.string().trim().min(2).max(80),
  package_name:z.string().trim().min(2).max(160),
  description:z.string().trim().max(3000),
  acquisition_price:z.string().trim(),
  acquisition_currency:z.enum(["AOA","USD","EUR","CNY","TRY","ZAR","GBP","BRL","AED","CAD","CHF"]),
  source_url:z.string().trim().url().max(500).or(z.literal("")),
  source_document:z.string().trim().max(500),
  product_id:z.string().uuid(),
  price_verified:z.boolean(),
 });
 const parsed=schema.safeParse({
  package_code:formData.get("package_code"),package_name:formData.get("package_name"),description:formData.get("description")||"",
  acquisition_price:String(formData.get("acquisition_price")||"").trim(),acquisition_currency:formData.get("acquisition_currency")||"AOA",
  source_url:formData.get("source_url")||"",source_document:formData.get("source_document")||"",product_id:formData.get("product_id"),
  price_verified:formData.get("price_verified")==="on",
 });
 if(!parsed.success) throw new Error("Verifique os dados do pacote.");
 const d=parsed.data;
 const price=d.acquisition_price===""?null:Number(d.acquisition_price);
 if(price!==null&&(!Number.isFinite(price)||price<=0)) throw new Error("O preço de aquisição deve ser superior a zero.");
 if(d.price_verified&&(!d.source_url&&!d.source_document||price===null)) throw new Error("Para publicar um preço, indique o preço de aquisição e a respetiva fonte documental.");
 const product=await db.query("select id from public.products where id=$1 and company_id=$2 and sku='KANAWA-SOFT-001'",[d.product_id,companyId]);
 if(product.rowCount!==1) throw new Error("Produto de software não encontrado.");
 let rate:number|null=null;let rateDate:string|null=null;let salePrice:number|null=null;
 if(price!==null){
  if(d.acquisition_currency==="AOA") rate=1;
  else{
   const fx=await db.query("select rate_to_aoa,effective_date from public.company_exchange_rates where company_id=$1 and currency=$2 and is_active=true and effective_date<=current_date order by effective_date desc limit 1",[companyId,d.acquisition_currency]);
   if(fx.rows[0]){rate=Number(fx.rows[0].rate_to_aoa);rateDate=String(fx.rows[0].effective_date);}
  }
  if(rate!==null) salePrice=Number((price*1.25*rate).toFixed(2));
 }
 const verified=d.price_verified&&price!==null&&rate!==null&&Boolean(d.source_url||d.source_document);
 await db.query(
  `insert into public.software_packages(company_id,product_id,package_code,package_name,description,acquisition_price,acquisition_currency,sale_price_aoa,fx_rate_to_aoa,fx_rate_date,markup_percent,source_url,source_document,price_verified)
   values($1,$2,$3,$4,nullif($5,''),$6,$7,$8,$9,$10,25,nullif($11,''),nullif($12,''),$13)
   on conflict(company_id,package_code) do update set product_id=excluded.product_id,package_name=excluded.package_name,description=excluded.description,acquisition_price=excluded.acquisition_price,acquisition_currency=excluded.acquisition_currency,sale_price_aoa=excluded.sale_price_aoa,fx_rate_to_aoa=excluded.fx_rate_to_aoa,fx_rate_date=excluded.fx_rate_date,source_url=excluded.source_url,source_document=excluded.source_document,price_verified=excluded.price_verified,updated_at=now()`,
  [companyId,d.product_id,d.package_code,d.package_name,d.description,price,d.acquisition_currency,salePrice,rate,rateDate,d.source_url,d.source_document,verified],
 );
 await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'upsert','software_package',$3::jsonb)",[companyId,session.user.id,JSON.stringify({package_code:d.package_code,price_verified:verified,acquisition_currency:d.acquisition_currency})]);
 revalidatePath("/dashboard/software");revalidatePath("/catalogo");
 redirect("/dashboard/software?saved=1");
}
