import { NextResponse } from "next/server";
import { z } from "zod";
import { db } from "@/lib/db";

export const runtime = "nodejs";

const quotationSchema = z.object({
  nome: z.string().trim().min(2).max(120),
  empresa: z.string().trim().min(2).max(160),
  nif: z.string().trim().max(40).optional().default(""),
  email: z.string().trim().email().max(254),
  telefone: z.string().trim().min(5).max(40),
  observacoes: z.string().trim().max(3000).optional().default(""),
  tipo_pedido: z.enum(["orcamento","encomenda"]).optional().default("orcamento"),
  local_atendimento: z.enum(["online","loja_fisica","entrega"]).optional().default("online"),
  items: z.array(z.object({
    productId: z.string().trim().min(1).max(80),
    productName: z.string().trim().min(2).max(180),
    quantity: z.number().int().min(1).max(99),
  })).min(1).max(30),
});

export async function POST(request: Request) {
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "O pedido enviado não contém JSON válido." }, { status: 400 });
  }

  const parsed = quotationSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json({ error: "Verifique os dados obrigatórios e os artigos selecionados." }, { status: 400 });
  }

  const data = parsed.data;
  const companyId = process.env.PUBLIC_CATALOG_COMPANY_ID || (await db.query<{id:string}>("select id from public.companies where trade_name=$1 limit 1", ["D.PEDRO SOLUÇÕES"])).rows[0]?.id;
  if (!companyId || !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(companyId)) {
    return NextResponse.json({ error: "O catálogo ainda não está associado à empresa. Contacte a equipa comercial." }, { status: 503 });
  }
  const client = await db.connect();
  try {
    await client.query("begin");
    const reference = `DPQ-${new Date().getUTCFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const result = await client.query<{ id: string }>(
      `insert into public.quotation_requests
        (company_id, reference, contact_name, company_name, tax_number, email, phone, notes, status, source, request_type, fulfillment_mode)
       values ($1, $2, $3, $4, $5, $6, $7, $8, 'pending', 'public_catalog', $9, $10)
       returning id`,
      [companyId, reference, data.nome, data.empresa, data.nif || null, data.email, data.telefone, data.observacoes || null, data.tipo_pedido === "encomenda" ? "order" : "quote", data.local_atendimento],
    );
    const quotationId = result.rows[0].id;
    const requestedCodes = [...new Set(data.items.map((item) => item.productId))];
    const catalogResult = await client.query<{code:string;name:string}>(
      `select sku as code, name from public.products where company_id=$1 and is_active=true and sku=any($2::text[])
       union all
       select service_code as code, name from public.services where company_id=$1 and is_active=true and service_code=any($2::text[])`,
      [companyId, requestedCodes],
    );
    const catalogItems = new Map(catalogResult.rows.map((item) => [item.code, item.name]));
    if (catalogItems.size !== requestedCodes.length) throw new Error("Um ou mais artigos já não estão disponíveis no catálogo.");
    for (const item of data.items) {
      const canonicalName = catalogItems.get(item.productId);
      if (!canonicalName) throw new Error("Artigo não encontrado.");
      await client.query(
        `insert into public.quotation_request_items
          (quotation_id, product_code, product_name, quantity)
         values ($1, $2, $3, $4)`,
        [quotationId, item.productId, canonicalName, item.quantity],
      );
    }
    await client.query("commit");
    return NextResponse.json({ ok: true, reference }, { status: 201 });
  } catch (error) {
    await client.query("rollback");
    console.error("Falha ao registar pedido de cotação:", error);
    return NextResponse.json({ error: "O serviço de cotação ainda não está configurado. Contacte a equipa comercial." }, { status: 503 });
  } finally {
    client.release();
  }
}
