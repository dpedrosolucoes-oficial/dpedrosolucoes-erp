"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

export async function claimInitialOwner(formData:FormData){
  const session=await auth.api.getSession({headers:await headers()});
  if(!session) redirect("/login");
  const supplied=String(formData.get("setup_token")||"");
  const expected=process.env.ERP_INITIAL_ADMIN_SETUP_TOKEN||"";
  if(expected.length<32||supplied.length!==expected.length) throw new Error("A configuração inicial não está ativa ou o código é inválido.");
  const suppliedBytes=Buffer.from(supplied);
  const expectedBytes=Buffer.from(expected);
  const {timingSafeEqual}=await import("node:crypto");
  if(!timingSafeEqual(suppliedBytes,expectedBytes)) throw new Error("Código de configuração inválido.");
  const client=await db.connect();
  try{
    await client.query("begin");
    await client.query("select pg_advisory_xact_lock(hashtext($1))",["dpedro-initial-owner-bootstrap"]);
    const company=await client.query("select id,business_email from public.companies where trade_name='D.PEDRO SOLUÇÕES' limit 1");
    const row=company.rows[0] as {id:string;business_email:string|null}|undefined;
    if(!row?.id||!row.business_email||session.user.email.toLowerCase()!==row.business_email.toLowerCase()) throw new Error("A sessão deve utilizar o e-mail comercial oficial da empresa.");
    const profiles=await client.query("select count(*)::int as total from public.profiles where company_id is not null or role in ('owner','admin')");
    if(Number(profiles.rows[0]?.total)!==0) throw new Error("A configuração inicial já não está disponível. Contacte o proprietário atual.");
    const claim=await client.query("insert into public.admin_bootstrap_claims(company_id,claimed_by) values($1,$2) on conflict do nothing returning company_id",[row.id,session.user.id]);
    if(!claim.rowCount) throw new Error("A configuração inicial já foi utilizada.");
    await client.query("insert into public.profiles(user_id,company_id,full_name,role,is_active) values($1,$2,$3,'owner',true) on conflict(user_id) do update set company_id=excluded.company_id,full_name=coalesce(excluded.full_name,profiles.full_name),role='owner',is_active=true",[session.user.id,row.id,session.user.name||null]);
    await client.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'bootstrap','company_owner',$3::jsonb)",[row.id,session.user.id,JSON.stringify({email:session.user.email,method:"one_time_setup_token"})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard");
  redirect("/dashboard?owner_setup=complete");
}
