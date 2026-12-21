#!/usr/bin/env node
/**
 * Importa produtos validados a partir de data/importacao-produtos-gmail.json.
 * Primeiro executar: node scripts/importar-produtos-gmail.mjs --dry-run
 * Importação real: definir SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY e COMPANY_ID
 * num ambiente seguro e executar sem --dry-run.
 *
 * O script não lê PDFs diretamente. Os PDFs são extraídos e revistos antes
 * de serem convertidos para o JSON. Nunca publica produtos automaticamente.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith("--") ? args[i + 1] : fallback;
};
const inputPath = path.resolve(process.cwd(), arg("--input", "data/importacao-produtos-gmail.json"));
const dryRun = args.includes("--dry-run");
const defaultMarkup = Number(arg("--markup", "25"));
const table = arg("--table", "products");
if (table !== "products") throw new Error("Por segurança, a importação só permite a tabela products.");
if (!Number.isFinite(defaultMarkup) || defaultMarkup < 0 || defaultMarkup > 500) throw new Error("Acréscimo inválido.");

if (!fs.existsSync(inputPath)) throw new Error(`Ficheiro de entrada não encontrado: ${inputPath}`);
const parsed = JSON.parse(fs.readFileSync(inputPath, "utf8"));
const baseProducts = Array.isArray(parsed) ? parsed : parsed.products;
const complementaryModule = await import("../src/data/produtos.js");
const complementarySource = Array.isArray(complementaryModule.produtosComplementares)
  ? complementaryModule.produtosComplementares
  : [];
const deferredComplementary = complementarySource.filter((item) =>
  item?.costPrice === null || item?.costPrice === undefined || item?.costPrice === ""
);
const importableComplementary = complementarySource
  .filter((item) => item?.costPrice !== null && item?.costPrice !== undefined && item?.costPrice !== "")
  .map((item) => ({
    name: item.name,
    sku: item.sku,
    description: item.description ?? null,
    category: item.category ?? "Por classificar",
    unit: item.unit ?? "un",
    cost_price: item.costPrice,
    currency: item.currency,
    markup_percent: item.markupPercent ?? 25,
    is_active: false,
    price_is_estimate: false,
    source_document: item.sourceDocument ?? null,
    pricing_basis: item.priceStatus ?? "Custo extraído de catálogo; confirmar preço, moeda, transporte e disponibilidade.",
    manufacturer: item.manufacturer ?? null,
    product_origin: item.productOrigin ?? null,
  }));
const products = [...baseProducts, ...importableComplementary];
const companyId = process.env.COMPANY_ID || parsed.metadata?.company_id;
if (!Array.isArray(products) || !products.length) throw new Error("JSON sem produtos.");
if (!companyId) throw new Error("Defina COMPANY_ID ou metadata.company_id no JSON.");

const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
if (!uuid.test(companyId)) throw new Error("company_id inválido.");
const seen = new Set();
const errors = [];
const rows = [];

for (const [i, item] of products.entries()) {
  const line = i + 1;
  const required = ["name", "sku", "cost_price", "currency"];
  const missing = required.filter(k => item?.[k] === undefined || item[k] === null || item[k] === "");
  const name = typeof item?.name === "string" ? item.name.trim() : "";
  if (missing.length || !name) {
    const details = [...missing, ...(!name && !missing.includes("name") ? ["name vazio"] : [])];
    errors.push(`Registo ${line}: dados obrigatórios inválidos (${details.join(", ")})`);
    continue;
  }
  const sku = String(item.sku).trim();
  const normalizedSku = sku.toLocaleUpperCase("en");
  if (!sku || seen.has(normalizedSku)) { errors.push(`Registo ${line}: SKU vazio ou duplicado (${sku})`); continue; }
  seen.add(normalizedSku);
  const cost = Number(item.cost_price);
  const markup = Number(item.markup_percent ?? defaultMarkup);
  const currency = String(item.currency).toUpperCase();
  if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(markup) || markup < 0) {
    errors.push(`Registo ${line}: custo ou acréscimo inválido`); continue;
  }
  if (!/^[A-Z]{3}$/.test(currency)) { errors.push(`Registo ${line}: moeda inválida`); continue; }
  const fx = currency === "AOA" ? 1 : Number(item.fx_rate_to_aoa);
  const fxValid = Number.isFinite(fx) && fx > 0;
  const sale = Math.round(cost * (1 + markup / 100) * 100) / 100;
  const saleAoa = fxValid ? Math.round(sale * fx * 100) / 100 : null;
  const supplierId = item.supplier_id || null;
  if (supplierId && !uuid.test(supplierId)) { errors.push(`Registo ${line}: supplier_id inválido`); continue; }

  rows.push({
    company_id: companyId,
    sku,
    name,
    description: item.description ?? null,
    category: item.category ?? "Por classificar",
    unit: item.unit ?? "un",
    cost_price: cost,
    sale_price: sale,
    is_active: item.is_active === true,
    currency,
    markup_percent: markup,
    supplier_id: supplierId,
    source_document: item.source_document ?? null,
    pricing_basis: item.pricing_basis ?? "Preço calculado com acréscimo comercial; confirmar antes de publicar.",
    price_review_due: item.price_review_due ?? null,
    price_is_estimate: item.price_is_estimate ?? true,
    sale_price_aoa: saleAoa,
    fx_rate_to_aoa: fxValid ? fx : null,
    fx_rate_date: item.fx_rate_date ?? null,
    image_url: item.image_url ?? null,
    video_url: item.video_url ?? null,
    manufacturer: item.manufacturer ?? null,
    product_origin: item.product_origin ?? null,
    is_featured: item.is_featured === true
  });
}

console.log(`Registos no JSON Gmail: ${baseProducts.length}`);
console.log(`Complementares com custo documentado: ${importableComplementary.length}`);
console.log(`Complementares sem custo (adiados, não importados): ${deferredComplementary.length}`);
console.log(`Total de registos candidatos: ${products.length}`);
console.log(`Registos válidos: ${rows.length}`);
console.log(`Com preço de venda em AOA: ${rows.filter(r => r.sale_price_aoa !== null).length}`);
for (const row of rows.slice(0, 15)) {
  console.log(`- ${row.sku} | ${row.name} | custo ${row.cost_price} ${row.currency} | venda ${row.sale_price} ${row.currency} | +${row.markup_percent}% | ${row.is_active ? "ATIVO" : "INATIVO"}`);
}
if (errors.length) {
  console.error("Erros de validação:");
  errors.forEach(e => console.error("- " + e));
  process.exitCode = 2;
}
if (dryRun) {
  console.log("DRY RUN: nenhum produto foi gravado no Supabase.");
} else {
  if (errors.length) throw new Error("Importação cancelada; corrija os erros.");
  if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY em variáveis de ambiente seguras.");
  }
  const endpoint = `${process.env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/products?on_conflict=company_id,sku`;
  const response = await fetch(endpoint, {
    method: "POST",
    headers: {
      apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
      Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
      "Content-Type": "application/json",
      Prefer: "resolution=merge-duplicates,return=representation"
    },
    body: JSON.stringify(rows)
  });
  const body = await response.text();
  if (!response.ok) throw new Error(`Supabase respondeu ${response.status}: ${body}`);
  let saved = [];
  try { saved = JSON.parse(body); } catch {}
  console.log(`Importação concluída: ${saved.length || rows.length} registos confirmados.`);
}
