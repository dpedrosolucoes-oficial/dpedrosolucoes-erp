#!/usr/bin/env node
/**
 * Importador de produtos provenientes de catálogos PDF recebidos no Gmail.
 *
 * Uso:
 *   node scripts/importar-produtos-gmail.mjs --input data/importacao-produtos-gmail.json --dry-run
 *   SUPABASE_URL=... SUPABASE_SERVICE_ROLE_KEY=... node scripts/importar-produtos-gmail.mjs --input data/importacao-produtos-gmail.json
 *
 * O PDF não é convertido automaticamente por este script: primeiro é necessário
 * extrair/confirmar os dados do catálogo e guardá-los no JSON de entrada.
 * Não inventa SKU, custo, moeda, taxa cambial ou especificações em falta.
 */
import fs from "node:fs";
import path from "node:path";
import process from "node:process";

const args = process.argv.slice(2);
const valueAfter = (flag, fallback) => {
  const index = args.indexOf(flag);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};
const inputPath = valueAfter("--input", "data/importacao-produtos-gmail.json");
const dryRun = args.includes("--dry-run");
const markupDefault = Number(valueAfter("--markup", "25"));
const table = valueAfter("--table", "products");

if (!Number.isFinite(markupDefault) || markupDefault < 0 || markupDefault > 500) {
  throw new Error("Acréscimo inválido. Use um valor entre 0 e 500.");
}
if (!/^[a-z_]+$/.test(table)) throw new Error("Nome de tabela inválido.");

const fullPath = path.resolve(process.cwd(), inputPath);
if (!fs.existsSync(fullPath)) {
  console.error(`Ficheiro de entrada não encontrado: ${fullPath}`);
  console.error("Crie um JSON com uma lista de produtos; consulte o formato no comentário do script.");
  process.exit(1);
}

const parsed = JSON.parse(fs.readFileSync(fullPath, "utf8"));
const products = Array.isArray(parsed) ? parsed : parsed.products;
if (!Array.isArray(products)) throw new Error("O JSON deve conter uma lista ou a propriedade products[].");

const required = ["name", "sku", "supplier_name", "cost_price", "currency"];
const seen = new Set();
const errors = [];
const rows = [];

for (const [index, item] of products.entries()) {
  const rowNumber = index + 1;
  const missing = required.filter((key) => item[key] === undefined || item[key] === null || item[key] === "");
  if (missing.length) {
    errors.push(`Produto ${rowNumber}: faltam ${missing.join(", ")}`);
    continue;
  }
  const sku = String(item.sku).trim();
  if (seen.has(sku)) {
    errors.push(`Produto ${rowNumber}: SKU duplicado no ficheiro (${sku})`);
    continue;
  }
  seen.add(sku);

  const cost = Number(item.cost_price);
  const markup = Number(item.markup_percent ?? markupDefault);
  if (!Number.isFinite(cost) || cost < 0 || !Number.isFinite(markup) || markup < 0) {
    errors.push(`Produto ${rowNumber}: custo ou acréscimo inválido`);
    continue;
  }

  const currency = String(item.currency).toUpperCase();
  const fxRate = currency === "AOA" ? 1 : Number(item.fx_rate_to_aoa);
  const hasFx = Number.isFinite(fxRate) && fxRate > 0;
  const salePriceAoa = hasFx ? Math.round(cost * fxRate * (1 + markup / 100) * 100) / 100 : null;

  rows.push({
    name: String(item.name).trim(),
    sku,
    supplier_name: String(item.supplier_name).trim(),
    description: item.description ?? null,
    category: item.category ?? "Por classificar",
    cost_price: cost,
    currency,
    markup_percent: markup,
    fx_rate_to_aoa: hasFx ? fxRate : null,
    fx_rate_date: item.fx_rate_date ?? null,
    sale_price_aoa: salePriceAoa,
    price_is_estimate: true,
    image_url: item.image_url ?? null,
    video_url: item.video_url ?? null,
    source_document: item.source_document ?? null,
    source_email: item.source_email ?? null,
    supplier_reference: item.supplier_reference ?? null,
    stock_quantity: Number(item.stock_quantity ?? 0),
    is_active: item.is_active ?? false,
  });
}

console.log(`Produtos recebidos: ${products.length}`);
console.log(`Produtos válidos: ${rows.length}`);
console.log(`Produtos com preço AOA calculável: ${rows.filter((p) => p.sale_price_aoa !== null).length}`);
if (errors.length) {
  console.error("\nRegistos por corrigir:");
  for (const error of errors) console.error(`- ${error}`);
}
if (rows.length) {
  console.log("\nPré-visualização:");
  for (const p of rows.slice(0, 12)) {
    console.log(`- ${p.sku} | ${p.name} | ${p.cost_price} ${p.currency} | venda: ${p.sale_price_aoa ?? "PENDENTE DE CÂMBIO"} AOA | +${p.markup_percent}%`);
  }
}
if (dryRun) {
  console.log("\nDRY RUN: nenhum dado foi enviado à base de dados.");
  process.exit(errors.length ? 2 : 0);
}
if (errors.length) throw new Error("Importação cancelada: corrija os registos inválidos antes de gravar.");
if (!process.env.SUPABASE_URL || !process.env.SUPABASE_SERVICE_ROLE_KEY) {
  throw new Error("Defina SUPABASE_URL e SUPABASE_SERVICE_ROLE_KEY no ambiente seguro.");
}
if (!rows.length) throw new Error("Não existem produtos para importar.");

const endpoint = `${process.env.SUPABASE_URL.replace(/\/$/, "")}/rest/v1/${table}?on_conflict=sku`;
const response = await fetch(endpoint, {
  method: "POST",
  headers: {
    apikey: process.env.SUPABASE_SERVICE_ROLE_KEY,
    Authorization: `Bearer ${process.env.SUPABASE_SERVICE_ROLE_KEY}`,
    "Content-Type": "application/json",
    Prefer: "resolution=merge-duplicates,return=representation",
  },
  body: JSON.stringify(rows),
});
const responseText = await response.text();
if (!response.ok) {
  throw new Error(`Supabase rejeitou a importação (${response.status}): ${responseText}`);
}
let saved = [];
try { saved = JSON.parse(responseText); } catch { /* resposta sem representação */ }
console.log(`Importação concluída. Registos devolvidos pelo Supabase: ${saved.length || "confirmado"}.`);
