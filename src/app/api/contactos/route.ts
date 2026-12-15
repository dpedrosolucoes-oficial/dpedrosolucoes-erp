import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

export const runtime = "nodejs";

const contactSchema = z.object({
  nome: z.string().trim().min(1, "Indique o seu nome.").max(120),
  empresa: z.string().trim().max(160).optional().default(""),
  email: z.string().trim().email("E-mail inválido.").max(254),
  telefone: z.string().trim().max(40).optional().default(""),
  assunto: z.string().trim().min(1).max(100),
  mensagem: z.string().trim().min(10, "A mensagem deve ter pelo menos 10 caracteres.").max(5000),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Pedido inválido." }, { status: 400 });
  }

  const parsed = contactSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Verifique os campos do formulário." }, { status: 400 });
  }

  try {
    const { nome, empresa, email, telefone, assunto, mensagem } = parsed.data;
    await db.query(
      `insert into public.contact_messages
        (name, company_name, email, phone, subject, message, status, created_at)
       values ($1, $2, $3, $4, $5, $6, 'new', now())`,
      [nome, empresa || null, email.toLowerCase(), telefone || null, assunto, mensagem],
    );
    return NextResponse.json({ ok: true }, { status: 201 });
  } catch (error) {
    console.error("Erro ao guardar mensagem de contacto:", error);
    return NextResponse.json(
      { error: "Não foi possível registar a mensagem neste momento. Tente novamente mais tarde." },
      { status: 503 },
    );
  }
}
