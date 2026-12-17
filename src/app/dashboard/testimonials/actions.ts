"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function createCustomerTestimonial(formData:FormData){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/login");
  const result=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=result.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if(!profile?.is_active||!profile.company_id||!["owner","admin","manager"].includes(profile.role)) throw new Error("Sem permissões para registar testemunhos.");
  const customerName=String(formData.get("customer_name")||"").trim().slice(0,160);
  const customerCompany=String(formData.get("customer_company")||"").trim().slice(0,180);
  const title=String(formData.get("title")||"").trim().slice(0,160);
  const testimonial=String(formData.get("testimonial")||"").trim().slice(0,3000);
  const mediaUrl=String(formData.get("media_url")||"").trim();
  const mediaType=String(formData.get("media_type")||"text");
  const permission=formData.get("permission_confirmed")==="on";
  if(customerName.length<2||testimonial.length<10||!["text","image","video"].includes(mediaType)||(mediaUrl&&!mediaUrl.startsWith("https://"))) throw new Error("Preencha o nome, testemunho e um URL HTTPS válido.");
  const published=permission&&formData.get("is_published")==="on";
  await db.query(
    "insert into public.customer_testimonials(company_id,customer_name,customer_company,title,testimonial,media_url,media_type,permission_confirmed,is_published) values($1,$2,nullif($3,''),nullif($4,''),$5,nullif($6,''),$7,$8,$9)",
    [profile.company_id,customerName,customerCompany,title,testimonial,mediaUrl,mediaType,permission,published],
  );
  await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'create','customer_testimonial',$3::jsonb)",[profile.company_id,session.user.id,JSON.stringify({customer_name:customerName,permission_confirmed:permission,is_published:published})]);
  revalidatePath("/dashboard/testimonials");
  revalidatePath("/catalogo");
  redirect("/dashboard/testimonials?saved=1");
}
