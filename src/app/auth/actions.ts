"use server";

import { z } from "zod";
import { redirect } from "next/navigation";

const emailSchema = z.string().trim().email().max(254);
const passwordSchema = z.string().min(10).max(128);
const fullNameSchema = z.string().trim().min(2).max(120);

// Authentication is handled by Better Auth client endpoints. These schemas are
// exported for future server-side workflows; no credentials are logged here.
export async function validateRegistration(formData: FormData) {
  const fullName = fullNameSchema.safeParse(formData.get("fullName"));
  const email = emailSchema.safeParse(formData.get("email"));
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!fullName.success || !email.success || !password.success) {
    redirect("/register?error=invalid");
  }
  return { fullName: fullName.data, email: email.data, password: password.data };
}
