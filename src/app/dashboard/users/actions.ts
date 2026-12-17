"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

async function requireUserAdmin(){
 const session=await auth.api.getSession({headers:await headers()});
 if(!session) redirect("/login");
 const result=await db.query("select company_id,role,is_active from public.profiles where user_id=$1 limit 1",[session.user.id]);
 const profile=result.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
 if(!profile?.company_id||!profile.is_active||!["owner","admin"].includes(profile.role)) throw new Error("Apenas owner ou admin pode gerir perfis.");
 return {session,companyId:profile.company_id,actorRole:profile.role};
}

export async function linkCompanyUser(formData:FormData){
 const {session,companyId,actorRole}=await requireUserAdmin();
 const schema=z.object({email:z.string().trim().email().max(254),role:z.enum(["admin","manager","finance","sales","warehouse","staff"])});
 const parsed=schema.safeParse({email:formData.get("email"),role:formData.get("role")});
 if(!parsed.success) throw new Error("Indique um e-mail válido e um perfil permitido.");
 if(actorRole!=="owner"&&parsed.data.role==="admin") throw new Error("Só o proprietário pode criar administradores.");
 const found=await db.query('select id,name,email from public."user" where lower(email)=lower($1) limit 1',[parsed.data.email]);
 const user=found.rows[0] as {id:string;name:string;email:string}|undefined;
 if(!user) throw new Error("A pessoa ainda não tem conta. Peça-lhe para se registar primeiro na plataforma.");
 const existing=await db.query("select company_id,role from public.profiles where user_id=$1 limit 1",[user.id]);
 const old=existing.rows[0] as {company_id:string|null;role:string}|undefined;
 if(old?.company_id&&old.company_id!==companyId) throw new Error("Esta conta já está associada a outra empresa.");
 if(old?.role==="owner") throw new Error("Não é permitido alterar o proprietário por esta tela.");
 await db.query("insert into public.profiles(user_id,company_id,full_name,role,is_active) values($1,$2,$3,$4,true) on conflict(user_id) do update set company_id=excluded.company_id,full_name=coalesce(excluded.full_name,profiles.full_name),role=excluded.role,is_active=true,updated_at=now()",[user.id,companyId,user.name,parsed.data.role]);
 await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'link_or_update','company_user',$3::jsonb)",[companyId,session.user.id,JSON.stringify({target_user_id:user.id,email:user.email,role:parsed.data.role})]);
 revalidatePath("/dashboard/users");
 redirect("/dashboard/users?saved=1");
}

export async function updateCompanyUser(formData:FormData){
 const {session,companyId,actorRole}=await requireUserAdmin();
 const schema=z.object({user_id:z.string().min(1).max(200),role:z.enum(["admin","manager","finance","sales","warehouse","staff"]),is_active:z.enum(["true","false"])});
 const parsed=schema.safeParse({user_id:formData.get("user_id"),role:formData.get("role"),is_active:formData.get("is_active")});
 if(!parsed.success) throw new Error("Dados de perfil inválidos.");
 if(parsed.data.user_id===session.user.id) throw new Error("Não pode alterar o próprio perfil nesta tela.");
 const result=await db.query("select role from public.profiles where user_id=$1 and company_id=$2 limit 1",[parsed.data.user_id,companyId]);
 const target=result.rows[0] as {role:string}|undefined;
 if(!target) throw new Error("Utilizador não encontrado nesta empresa.");
 if(target.role==="owner"||target.role==="admin"&&actorRole!=="owner") throw new Error("Só o proprietário pode gerir outro administrador e o proprietário não pode ser alterado.");
 if(actorRole!=="owner"&&parsed.data.role==="admin") throw new Error("Só o proprietário pode atribuir o perfil admin.");
 await db.query("update public.profiles set role=$3,is_active=$4,updated_at=now() where user_id=$1 and company_id=$2",[parsed.data.user_id,companyId,parsed.data.role,parsed.data.is_active==="true"]);
 await db.query("insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'update','company_user',$3::jsonb)",[companyId,session.user.id,JSON.stringify({target_user_id:parsed.data.user_id,role:parsed.data.role,is_active:parsed.data.is_active==="true"})]);
 revalidatePath("/dashboard/users");
 redirect("/dashboard/users?saved=1");
}
