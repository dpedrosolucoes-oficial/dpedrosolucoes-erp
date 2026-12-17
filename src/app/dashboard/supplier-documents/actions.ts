"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

function parseCsv(input: string): string[][] {
  const text = input.replace(/^\uFEFF/, "");
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let quoted = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (quoted) {
      if (ch === '"' && text[i + 1] === '"') { field += '"'; i++; }
      else if (ch === '"') quoted = false;
      else field += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === ",") { row.push(field); field = ""; }
    else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field); field = "";
      if (row.some((cell) => cell.trim() !== "")) rows.push(row);
      row = [];
    } else field += ch;
  }
  if (quoted) throw new Error("CSV inválido: existe um campo entre aspas sem fecho.");
  row.push(field);
  if (row.some((cell) => cell.trim() !== "")) rows.push(row);
  return rows;
}

export async function importSupplierCatalogCsv(formData: FormData) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const profileResult = await db.query(
    "select company_id,role,is_active from public.profiles where user_id=$1 limit 1",
    [session.user.id],
  );
  const profile = profileResult.rows[0] as {company_id:string|null;role:string;is_active:boolean}|undefined;
  if (!profile?.is_active || !profile.company_id || !["owner","admin","manager"].includes(profile.role)) {
    throw new Error("Apenas owner, admin ou manager pode importar listas de fornecedores.");
  }

  const file = formData.get("file");
  if (!(file instanceof File) || !file.name.toLowerCase().endsWith(".csv") || file.size === 0 || file.size > 5 * 1024 * 1024) {
    throw new Error("Selecione um ficheiro CSV válido até 5 MB.");
  }
  const rows = parseCsv(await file.text());
  if (rows.length < 2 || rows.length > 5001) throw new Error("O CSV deve conter entre 1 e 5.000 linhas de produtos.");
  const headersRow = rows[0].map((value) => value.trim().toLowerCase());
  const required = ["supplier_name","sku","name","category","unit","cost_price","currency","source_document","pricing_basis","price_is_estimate"];
  const positions = Object.fromEntries(required.map((key) => [key, headersRow.indexOf(key)]));
  if (required.some((key) => positions[key] < 0)) throw new Error("O CSV não tem todas as colunas obrigatórias do catálogo de fornecedores.");
  if (required.some((key) => headersRow.filter((header) => header === key).length !== 1)) {
    throw new Error("O CSV contém cabeçalhos obrigatórios repetidos.");
  }

  const parsed = rows.slice(1).map((row, index) => {
    const value = (key: string) => (row[positions[key]] ?? "").trim();
    const cost = Number(value("cost_price").replace(",", "."));
    const currency = value("currency").toUpperCase();
    const sku = value("sku");
    const name = value("name");
    const supplierName = value("supplier_name");
    const sourceDocument = value("source_document");
    const pricingBasis = value("pricing_basis");
    const estimateRaw = value("price_is_estimate").toLowerCase();
    if (!sku || !name || !supplierName || !sourceDocument || !pricingBasis ||
        !Number.isFinite(cost) || cost < 0 ||
        !["AOA","USD","EUR","CNY","TRY","ZAR"].includes(currency) ||
        !["true","false"].includes(estimateRaw)) {
      throw new Error("Linha " + (index + 2) + ": fornecedor, referência, nome, custo, moeda, documento, base de preço ou indicador de estimativa inválido.");
    }
    return {
      supplier_name:supplierName, sku, name, category:value("category"), unit:value("unit") || "UN",
      description:`${name}. Categoria: ${value("category")||"Não classificada"}. Unidade comercial: ${value("unit")||"UN"}. Fornecedor de referência: ${value("supplier_name")}. Referência de origem: ${value("source_document")}. Confirmar ficha técnica, disponibilidade, validade do preço, impostos e condições de entrega antes da venda.`,
      cost_price:cost, currency, source_document:sourceDocument, pricing_basis:pricingBasis,
      price_is_estimate:estimateRaw === "true",
    };
  });
  const skuRows = new Map<string, number>();
  parsed.forEach((row, index) => {
    const previousRow = skuRows.get(row.sku);
    if (previousRow !== undefined) {
      throw new Error("Referência SKU duplicada no CSV: " + row.sku + " (linhas " + previousRow + " e " + (index + 2) + "). Corrija o ficheiro antes de importar.");
    }
    skuRows.set(row.sku, index + 2);
  });
  const supplierNames = [...new Set(parsed.map((row) => row.supplier_name))];
  const supplierResult = await db.query(
    "select id,name from public.suppliers where company_id=$1 and name=any($2::text[])",
    [profile.company_id,supplierNames],
  );
  const supplierMap = new Map((supplierResult.rows as {id:string;name:string}[]).map((supplier) => [supplier.name,supplier.id]));
  const missing = supplierNames.filter((name) => !supplierMap.has(name));
  if (missing.length) throw new Error("Registe primeiro estes fornecedores: " + missing.join(", "));
  const payload = parsed.map((row) => ({...row,supplier_id:supplierMap.get(row.supplier_name)}));

  const client = await db.connect();
  let updated = 0;
  let inserted = 0;
  try {
    await client.query("begin");
    const updateResult = await client.query(
      `update public.products p set
         name=x.name, description=x.description, category=x.category, unit=x.unit, cost_price=x.cost_price,
         sale_price=round(x.cost_price*1.25,2), currency=x.currency, markup_percent=25,
         supplier_id=x.supplier_id, source_document=x.source_document, pricing_basis=x.pricing_basis,
         price_is_estimate=x.price_is_estimate, is_active=true
       from jsonb_to_recordset($2::jsonb) as x(
          supplier_id uuid, sku text, name text, description text, category text, unit text, cost_price numeric,
         currency text, source_document text, pricing_basis text, price_is_estimate boolean
       )
       where p.company_id=$1 and p.sku=x.sku`,
      [profile.company_id,JSON.stringify(payload)],
    );
    updated = updateResult.rowCount ?? 0;
    const insertResult = await client.query(
      `insert into public.products
         (company_id,sku,name,description,category,unit,cost_price,sale_price,currency,markup_percent,supplier_id,source_document,pricing_basis,price_is_estimate,is_active)
       select $1,x.sku,x.name,x.description,x.category,x.unit,x.cost_price,round(x.cost_price*1.25,2),x.currency,25,
              x.supplier_id,x.source_document,x.pricing_basis,x.price_is_estimate,true
       from jsonb_to_recordset($2::jsonb) as x(
          supplier_id uuid, sku text, name text, description text, category text, unit text, cost_price numeric,
         currency text, source_document text, pricing_basis text, price_is_estimate boolean
       )
       where not exists(select 1 from public.products p where p.company_id=$1 and p.sku=x.sku)
       on conflict (company_id,sku) where sku is not null do nothing`,
      [profile.company_id,JSON.stringify(payload)],
    );
    inserted = insertResult.rowCount ?? 0;
    await client.query(
      "insert into public.audit_logs(company_id,actor_user_id,action,entity_type,metadata) values($1,$2,'import','supplier_catalog',$3::jsonb)",
      [profile.company_id,session.user.id,JSON.stringify({file:file.name,rows:parsed.length,inserted,updated,markup_percent:25})],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  revalidatePath("/dashboard/products");
  revalidatePath("/dashboard/supplier-documents");
  redirect("/dashboard/supplier-documents?imported=1&inserted="+inserted+"&updated="+updated);
}
