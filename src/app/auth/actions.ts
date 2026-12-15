"use server";

import { z } from "zod";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const emailSchema = z.string().trim().email().max(254);
const passwordSchema = z.string().min(10, "A palavra-passe deve ter pelo menos 10 caracteres.").max(128);
const fullNameSchema = z.string().trim().min(2).max(120);

function authError(message: string): string {
  const safe = message.toLowerCase();
  if (safe.includes("invalid login credentials")) return "E-mail ou palavra-passe incorretos.";
  if (safe.includes("user already registered")) return "Este e-mail já está registado. Tente iniciar sessão.";
  if (safe.includes("email not confirmed")) return "Confirme o seu e-mail antes de iniciar sessão.";
  return "Não foi possível concluir a operação. Verifique os dados e tente novamente.";
}

export async function signIn(formData: FormData) {
  const email = emailSchema.safeParse(formData.get("email"));
  const password = z.string().min(1).safeParse(formData.get("password"));
  if (!email.success || !password.success) redirect("/login?error=invalid");

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: email.data,
    password: password.data,
  });
  if (error) redirect("/login?error=credentials");
  redirect("/dashboard");
}

export async function signUp(formData: FormData) {
  const fullName = fullNameSchema.safeParse(formData.get("fullName"));
  const email = emailSchema.safeParse(formData.get("email"));
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!fullName.success || !email.success || !password.success) redirect("/register?error=invalid");

  const supabase = await createClient();
  const { error } = await supabase.auth.signUp({
    email: email.data,
    password: password.data,
    options: {
      data: { full_name: fullName.data },
      emailRedirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback?next=/dashboard`,
    },
  });
  if (error) redirect("/register?error=signup");
  redirect("/register?success=check-email");
}

export async function requestPasswordReset(formData: FormData) {
  const email = emailSchema.safeParse(formData.get("email"));
  if (!email.success) redirect("/forgot-password?error=invalid");

  const supabase = await createClient();
  await supabase.auth.resetPasswordForEmail(email.data, {
    redirectTo: `${process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"}/auth/callback?next=/auth/update-password`,
  });
  // Resposta uniforme para não revelar se uma conta existe.
  redirect("/forgot-password?success=requested");
}

export async function updatePassword(formData: FormData) {
  const password = passwordSchema.safeParse(formData.get("password"));
  const confirmation = z.string().safeParse(formData.get("confirmation"));
  if (!password.success || !confirmation.success || password.data !== confirmation.data) {
    redirect("/auth/update-password?error=invalid");
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?error=session");

  const { error } = await supabase.auth.updateUser({ password: password.data });
  if (error) redirect("/auth/update-password?error=update");
  redirect("/login?success=password-updated");
}

export async function signOut() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}
