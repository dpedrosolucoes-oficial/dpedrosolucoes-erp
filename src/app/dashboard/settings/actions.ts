"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

async function requireAdmin() {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const result = await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
  const profile=result.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if (!profile?.is_active || !profile.company_id || !["owner","admin"].includes(profile.role)) {
    throw new Error("Apenas o administrador ou proprietário pode alterar estas definições.");
  }
  return {session,companyId:profile.company_id};
}

export async function saveCompanySettings(formData:FormData) {
  const {session,companyId}=await requireAdmin();
  const schema=z.object({
    business_address:z.string().trim().max(500),
    business_phone:z.string().trim().max(40),
    business_email:z.string().trim().email().max(254),
    website_url:z.string().trim().url().max(500).or(z.literal("")),
    logo_url:z.string().trim().url().max(1000).or(z.literal("")),
  });
  const parsed=schema.safeParse({
    business_address:formData.get("business_address"),
    business_phone:formData.get("business_phone"),
    business_email:formData.get("business_email"),
    website_url:formData.get("website_url"),
    logo_url:formData.get("logo_url"),
  });
  if(!parsed.success) throw new Error("Verifique a morada, telefone, e-mail e URLs.");
  await db.query(
    "update public.companies set business_address=$2,business_phone=$3,business_email=$4,website_url=nullif($5,''),logo_url=nullif($6,''),updated_at=now() where id=$1",
    [companyId,parsed.data.business_address,parsed.data.business_phone,parsed.data.business_email,parsed.data.website_url,parsed.data.logo_url],
  );
  await db.query(
    "insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'update','company_settings',$3::jsonb)",
    [companyId,session.user.id,JSON.stringify({fields:Object.keys(parsed.data)})],
  );
  revalidatePath("/dashboard/settings");
  revalidatePath("/catalogo");
  redirect("/dashboard/settings?saved=company");
}

export async function saveCompanyExchangeRate(formData:FormData) {
  const {session,companyId}=await requireAdmin();
  const schema=z.object({
    currency:z.enum(["USD","EUR","CNY","TRY","ZAR","GBP","BRL","AED","CAD","CHF"]),
    rate_to_aoa:z.coerce.number().positive().max(10000000),
    source:z.string().trim().min(3).max(180),
    effective_date:z.string().regex(/^\\d{4}-\\d{2}-\\d{2}$/),
  });
  const parsed=schema.safeParse({
    currency:formData.get("currency"),
    rate_to_aoa:formData.get("rate_to_aoa"),
    source:formData.get("source"),
    effective_date:formData.get("effective_date"),
  });
  if(!parsed.success) throw new Error("Indique moeda, taxa positiva, fonte e data válidas.");
  const rate=parsed.data;
  await db.query(
    `insert into public.company_exchange_rates(company_id,currency,rate_to_aoa,source,effective_date,approved_by,is_active)
     values($1,$2,$3,$4,$5,$6,true)
     on conflict(company_id,currency,effective_date) do update
     set rate_to_aoa=excluded.rate_to_aoa,source=excluded.source,approved_by=excluded.approved_by,is_active=true`,
    [companyId,rate.currency,rate.rate_to_aoa,rate.source,rate.effective_date,session.user.id],
  );
  await db.query("update public.products set cost_price=cost_price where company_id=$1 and currency=$2",[companyId,rate.currency]);
  await db.query("update public.services set cost_price=cost_price where company_id=$1 and currency=$2",[companyId,rate.currency]);
  await db.query(
    "insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'upsert','exchange_rate',$3::jsonb)",
    [companyId,session.user.id,JSON.stringify(rate)],
  );
  revalidatePath("/dashboard/settings");
  revalidatePath("/dashboard/products");
  revalidatePath("/catalogo");
  redirect("/dashboard/settings?saved=rate");
}
