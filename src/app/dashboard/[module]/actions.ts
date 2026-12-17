"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const customerSchema = z.object({
  name: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(254).or(z.literal("")),
  phone: z.string().trim().max(40),
  tax_number: z.string().trim().max(80),
  address: z.string().trim().max(500),
  notes: z.string().trim().max(2000),
});

const supplierSchema = z.object({
  name: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(254).or(z.literal("")),
  phone: z.string().trim().max(40),
  tax_number: z.string().trim().max(80),
  address: z.string().trim().max(500),
  notes: z.string().trim().max(2000),
  country: z.string().trim().max(100),
  website: z.string().trim().url().max(500).refine((value) => value.startsWith("https://"), "O website deve utilizar HTTPS.").or(z.literal("")),
  product_categories: z.array(z.string().trim().min(1).max(80)).max(30),
  partnership_status: z.enum(["prospect", "contacted", "qualified", "negotiation", "active", "inactive", "blocked"]),
  next_follow_up_at: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).or(z.literal("")),
});

const productSchema = z.object({
  sku: z.string().trim().max(80),
  name: z.string().trim().min(2).max(180),
  description: z.string().trim().max(2000),
  category: z.string().trim().max(120),
  unit: z.string().trim().min(1).max(20),
  cost_price: z.coerce.number().min(0).max(999999999999),
  currency: z.enum(["AOA", "USD", "EUR", "CNY", "TRY", "ZAR", "GBP", "BRL", "AED", "CAD", "CHF"]),
  markup_percent: z.coerce.number().refine((value) => value === 25, "O acréscimo comercial é fixo em 25%."),
  supplier_id: z.string().uuid().or(z.literal("")),
  source_document: z.string().trim().max(180),
  pricing_basis: z.string().trim().max(300),
  image_url: z.string().trim().url().max(1000).refine((value) => value.startsWith("https://"), "A imagem deve utilizar HTTPS.").or(z.literal("")),
  video_url: z.string().trim().url().max(1000).refine((value) => value.startsWith("https://"), "O vídeo deve utilizar HTTPS.").or(z.literal("")),
  manufacturer: z.string().trim().max(180),
  product_origin: z.string().trim().max(120),
});

async function requireCompany(roles: string[]) {
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const result = await db.query(
    "select company_id, role, is_active from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = result.rows[0] as { company_id: string | null; role: string; is_active: boolean } | undefined;
  if (!profile || !profile.is_active || !profile.company_id || !roles.includes(profile.role)) {
    throw new Error("Sem permissões ou empresa associada para executar esta operação.");
  }
  return { userId: session.user.id, companyId: profile.company_id };
}

async function createAuditedRecord(companyId: string, userId: string, entity: string, sql: string, values: unknown[]) {
  const client = await db.connect();
  try {
    await client.query("begin");
    const result = await client.query(sql, values);
    const entityId = result.rows[0]?.id as string | undefined;
    if (!entityId) throw new Error("A base de dados não devolveu o identificador do registo.");
    await client.query(
      "insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id) values ($1, $2, 'create', $3, $4)",
      [companyId, userId, entity, entityId],
    );
    await client.query("commit");
    return entityId;
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
}

export async function createCustomer(formData: FormData) {
  const input = customerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    tax_number: formData.get("tax_number") || "",
    address: formData.get("address") || "",
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados de cliente inválidos. Verifique os campos e tente novamente.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  await createAuditedRecord(
    companyId, userId, "customer",
    "insert into public.customers (company_id, name, email, phone, tax_number, address, notes) values ($1,$2,$3,$4,$5,$6,$7) returning id",
    [companyId, input.data.name, input.data.email || null, input.data.phone || null, input.data.tax_number || null, input.data.address || null, input.data.notes || null],
  );
  revalidatePath("/dashboard/customers");
  redirect("/dashboard/customers?saved=1");
}

export async function createSupplier(formData: FormData) {
  const input = supplierSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    tax_number: formData.get("tax_number") || "",
    address: formData.get("address") || "",
    notes: formData.get("notes") || "",
    country: formData.get("country") || "",
    website: formData.get("website") || "",
    product_categories: String(formData.get("product_categories") || "").split(",").map((value) => value.trim()).filter(Boolean),
    partnership_status: formData.get("partnership_status") || "prospect",
    next_follow_up_at: formData.get("next_follow_up_at") || "",
  });
  if (!input.success) throw new Error("Dados de fornecedor inválidos. Verifique os contactos, website e categorias.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager"]);
  await createAuditedRecord(
    companyId, userId, "supplier",
    `insert into public.suppliers
      (company_id, name, email, phone, tax_number, address, notes, country, website, product_categories, partnership_status, next_follow_up_at)
     values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) returning id`,
    [companyId, input.data.name, input.data.email || null, input.data.phone || null,
      input.data.tax_number || null, input.data.address || null, input.data.notes || null,
      input.data.country || null, input.data.website || null, input.data.product_categories,
      input.data.partnership_status, input.data.next_follow_up_at || null],
  );
  revalidatePath("/dashboard/suppliers");
  redirect("/dashboard/suppliers?saved=1");
}

export async function createProduct(formData: FormData) {
  const input = productSchema.safeParse({
    sku: formData.get("sku") || "",
    name: formData.get("name"),
    description: formData.get("description") || "",
    category: formData.get("category") || "",
    unit: formData.get("unit") || "un",
    cost_price: formData.get("cost_price") || 0,
    currency: formData.get("currency") || "AOA",
    markup_percent: formData.get("markup_percent") || 25,
    supplier_id: formData.get("supplier_id") || "",
    source_document: formData.get("source_document") || "",
    pricing_basis: formData.get("pricing_basis") || "",
    image_url: formData.get("image_url") || "",
    video_url: formData.get("video_url") || "",
    manufacturer: formData.get("manufacturer") || "",
    product_origin: formData.get("product_origin") || "",
  });
  if (!input.success) throw new Error("Dados de produto inválidos. Verifique os campos e os preços.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  if (input.data.supplier_id) {
    const supplier = await db.query("select id from public.suppliers where id=$1 and company_id=$2", [input.data.supplier_id, companyId]);
    if (supplier.rowCount !== 1) throw new Error("O fornecedor selecionado não pertence à empresa.");
  }
  const salePrice = Number((input.data.cost_price * (1 + input.data.markup_percent / 100)).toFixed(2));
  await createAuditedRecord(
    companyId, userId, "product",
    "insert into public.products (company_id, sku, name, description, category, unit, cost_price, sale_price, currency, markup_percent, supplier_id, source_document, pricing_basis, price_is_estimate, image_url, video_url, manufacturer, product_origin) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,nullif($11,'')::uuid,nullif($12,''),nullif($13,''),true,nullif($14,''),nullif($15,''),nullif($16,''),nullif($17,'')) returning id",
    [companyId, input.data.sku || null, input.data.name, input.data.description || null,
      input.data.category || null, input.data.unit, input.data.cost_price, salePrice,
      input.data.currency, input.data.markup_percent, input.data.supplier_id,
      input.data.source_document, input.data.pricing_basis, input.data.image_url, input.data.video_url, input.data.manufacturer, input.data.product_origin],
  );
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?saved=1");
}

export async function createService(formData: FormData) {
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  const code = String(formData.get("service_code") || "").trim().slice(0, 80);
  const name = String(formData.get("name") || "").trim().slice(0, 180);
  const category = String(formData.get("category") || "").trim().slice(0, 120);
  const description = String(formData.get("description") || "").trim().slice(0, 2000);
  const unit = String(formData.get("unit") || "serviço").trim().slice(0, 20);
  const currency = String(formData.get("currency") || "AOA");
  const imageUrl=String(formData.get("image_url")||"").trim();
  const videoUrl=String(formData.get("video_url")||"").trim();
  if ((imageUrl && !imageUrl.startsWith("https://")) || (videoUrl && !videoUrl.startsWith("https://"))) throw new Error("As imagens e os vídeos devem utilizar HTTPS.");
  const rawCost = String(formData.get("cost_price") || "").trim();
  const cost = rawCost === "" ? null : Number(rawCost);
  if (name.length < 2 || !category || !["AOA", "USD", "EUR", "CNY", "TRY", "ZAR", "GBP", "BRL", "AED", "CAD", "CHF"].includes(currency) || (cost !== null && (!Number.isFinite(cost) || cost < 0))) {
    throw new Error("Dados do serviço inválidos. O custo pode ficar por definir, mas deve ser preenchido antes de emitir uma cotação.");
  }
  await createAuditedRecord(
    companyId, userId, "service",
    "insert into public.services(company_id,service_code,name,category,description,unit,cost_price,currency,markup_percent,image_url,video_url) values($1,nullif($2,''),$3,$4,nullif($5,''),$6,$7,$8,25,nullif($9,''),nullif($10,'')) returning id",
    [companyId, code, name, category, description, unit, cost, currency, imageUrl, videoUrl],
  );
  revalidatePath("/dashboard/products");
  redirect("/dashboard/products?saved=1");
}

const warehouseSchema = z.object({
  name: z.string().trim().min(2).max(160),
  location: z.string().trim().max(300),
});

const stockMovementSchema = z.object({
  product_id: z.string().uuid(),
  warehouse_id: z.string().uuid().or(z.literal("")),
  movement_type: z.enum(["in", "out"]),
  quantity: z.coerce.number().positive().max(999999999),
  reference: z.string().trim().max(120),
  notes: z.string().trim().max(1000),
});

export async function createWarehouse(formData: FormData) {
  const input = warehouseSchema.safeParse({
    name: formData.get("name"),
    location: formData.get("location") || "",
  });
  if (!input.success) throw new Error("Dados do armazém inválidos.");
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "warehouse"]);
  await createAuditedRecord(
    companyId, userId, "warehouse",
    "insert into public.warehouses (company_id, name, location) values ($1,$2,$3) returning id",
    [companyId, input.data.name, input.data.location || null],
  );
  revalidatePath("/dashboard/inventory");
  redirect("/dashboard/inventory?saved=1");
}

export async function createStockMovement(formData: FormData) {
  const input = stockMovementSchema.safeParse({
    product_id: formData.get("product_id"),
    warehouse_id: formData.get("warehouse_id") || "",
    movement_type: formData.get("movement_type"),
    quantity: formData.get("quantity"),
    reference: formData.get("reference") || "",
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados do movimento inválidos. Confirme o produto e a quantidade.");
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "warehouse"]);
  await createAuditedRecord(
    companyId, userId, "stock_movement",
    `with locked_product as materialized (
       select id from public.products where id = $2 and company_id = $1 for update
     ), current_balance as (
       select coalesce(sum(case when sm.movement_type = 'in' then sm.quantity when sm.movement_type = 'out' then -sm.quantity else 0 end), 0) as quantity
       from public.stock_movements sm join locked_product lp on lp.id = sm.product_id
       where sm.company_id = $1 and sm.warehouse_id is not distinct from nullif($3, '')::uuid
     ), inserted as (
       insert into public.stock_movements
         (company_id, product_id, warehouse_id, movement_type, quantity, reference, notes, created_by)
       select $1, lp.id, w.id, $4, $5, $6, $7, $8
       from locked_product lp cross join current_balance cb
       left join public.warehouses w on w.id = nullif($3, '')::uuid and w.company_id = $1
       where ($3 = '' or w.id is not null) and ($4 = 'in' or cb.quantity >= $5)
       returning id
     )
     select id from inserted`,
    [companyId, input.data.product_id, input.data.warehouse_id, input.data.movement_type,
      input.data.quantity, input.data.reference || null, input.data.notes || null, userId],
  );
  revalidatePath("/dashboard/inventory");
  redirect("/dashboard/inventory?saved=1");
}


const quoteSchema = z.object({
  customer_id: z.string().uuid(),
  items: z.array(z.object({
    product_id: z.string().uuid(),
    quantity: z.coerce.number().positive().max(999999999),
  })).min(1).max(50),
  tax_rate: z.coerce.number().min(0).max(100),
  valid_until: z.string().max(10),
  notes: z.string().trim().max(2000),
});

export async function createQuote(formData: FormData) {
  let rawItems: unknown;
  try {
    rawItems = JSON.parse(String(formData.get("items") || "[]"));
  } catch {
    throw new Error("A lista de artigos da cotação é inválida.");
  }
  const input = quoteSchema.safeParse({
    customer_id: formData.get("customer_id"),
    items: rawItems,
    tax_rate: formData.get("tax_rate") || 0,
    valid_until: formData.get("valid_until") || "",
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados da cotação inválidos. Confirme o cliente, artigos e quantidades.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  const client = await db.connect();
  try {
    await client.query("begin");
    const customer = await client.query(
      "select id from public.customers where id = $1 and company_id = $2",
      [input.data.customer_id, companyId],
    );
    if (customer.rowCount !== 1) throw new Error("O cliente selecionado não pertence à sua empresa.");

    const productIds = [...new Set(input.data.items.map((item) => item.product_id))];
    const productsResult = await client.query(
      "select id,name,sale_price_aoa as sale_price,'AOA'::char(3) as currency,'product'::text as item_type from public.products where company_id=$1 and is_active=true and sale_price_aoa is not null and id=any($2::uuid[]) union all select id,name,sale_price_aoa as sale_price,'AOA'::char(3) as currency,'service'::text as item_type from public.services where company_id=$1 and is_active=true and sale_price_aoa is not null and id=any($2::uuid[])",
      [companyId, productIds],
    );
    const products = new Map(productsResult.rows.map((row: { id: string; name: string; sale_price: string | number; currency: string; item_type: "product"|"service" }) => [row.id, row]));
    if (products.size !== productIds.length) throw new Error("Um ou mais produtos não existem ou não pertencem à sua empresa.");
    const currencies = [...new Set(productsResult.rows.map((row: {currency:string}) => row.currency))];
    if (currencies.length !== 1) throw new Error("A cotação só pode incluir artigos com preço convertido e aprovado em AOA. Atualize a taxa de câmbio ou defina o custo antes de cotar.");
    const quoteCurrency = currencies[0];

    const lines = input.data.items.map((item) => {
      const product = products.get(item.product_id)!;
      const unitPrice = Number(product.sale_price);
      const lineTotal = Math.round((unitPrice * item.quantity + Number.EPSILON) * 100) / 100;
      return { productId: product.item_type === "product" ? item.product_id : null, serviceId: product.item_type === "service" ? item.product_id : null, description: product.name as string, quantity: item.quantity, unitPrice, lineTotal };
    });
    const subtotal = Math.round(lines.reduce((sum, line) => sum + line.lineTotal, 0) * 100) / 100;
    const taxTotal = Math.round(subtotal * input.data.tax_rate) / 100;
    const total = Math.round((subtotal + taxTotal) * 100) / 100;
    const quoteNumber = `COT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const quoteResult = await client.query(
      "insert into public.quotes (company_id, customer_id, quote_number, currency, subtotal, tax_total, total, valid_until, notes, created_by) values ($1,$2,$3,$4,$5,$6,$7,nullif($8,'')::date,$9,$10) returning id",
      [companyId, input.data.customer_id, quoteNumber, quoteCurrency, subtotal, taxTotal, total, input.data.valid_until, input.data.notes || null, userId],
    );
    const quoteId = quoteResult.rows[0].id as string;
    for (const line of lines) {
      await client.query(
        "insert into public.quote_items (quote_id, product_id, service_id, description, quantity, unit_price) values ($1,$2,$3,$4,$5,$6)",
        [quoteId, line.productId, line.serviceId, line.description, line.quantity, line.unitPrice],
      );
    }
    await client.query(
      "insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id, metadata) values ($1,$2,'create','quote',$3,$4::jsonb)",
      [companyId, userId, quoteId, JSON.stringify({ quote_number: quoteNumber, currency: quoteCurrency, subtotal, tax_total: taxTotal, total, items_count: lines.length })],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  revalidatePath("/dashboard/sales");
  redirect("/dashboard/sales?saved=1");
}

const purchaseOrderSchema = z.object({
  supplier_id: z.string().uuid(),
  product_id: z.string().uuid(),
  quantity: z.coerce.number().positive().max(999999999),
  expected_date: z.string().max(10),
  notes: z.string().trim().max(2000),
});

export async function createPurchaseOrder(formData: FormData) {
  const input = purchaseOrderSchema.safeParse({
    supplier_id: formData.get("supplier_id"),
    product_id: formData.get("product_id"),
    quantity: formData.get("quantity"),
    expected_date: formData.get("expected_date") || "",
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados da encomenda inválidos. Confirme o fornecedor, artigo e quantidade.");
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager"]);
  const client = await db.connect();
  try {
    await client.query("begin");
    const supplier = await client.query("select id from public.suppliers where id = $1 and company_id = $2", [input.data.supplier_id, companyId]);
    if (supplier.rowCount !== 1) throw new Error("O fornecedor selecionado não pertence à sua empresa.");
    const productResult = await client.query("select id, name, cost_price, currency, supplier_id from public.products where id = $1 and company_id = $2 and is_active = true", [input.data.product_id, companyId]);
    if (productResult.rowCount !== 1) throw new Error("O produto selecionado não pertence à sua empresa.");
    const product = productResult.rows[0] as { id: string; name: string; cost_price: string | number; currency: string; supplier_id: string | null };
    if (product.supplier_id && product.supplier_id !== input.data.supplier_id) throw new Error("O fornecedor selecionado não corresponde ao fornecedor principal deste produto.");
    const unitCost = Number(product.cost_price);
    const subtotal = Math.round(unitCost * input.data.quantity * 100) / 100;
    const orderNumber = `COMP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const orderResult = await client.query(
      "insert into public.purchase_orders (company_id, supplier_id, order_number, currency, subtotal, tax_total, total, expected_date, notes, created_by) values ($1,$2,$3,$4,$5,0,$5,nullif($6,'')::date,$7,$8) returning id",
      [companyId, input.data.supplier_id, orderNumber, product.currency, subtotal, input.data.expected_date, input.data.notes || null, userId],
    );
    const orderId = orderResult.rows[0].id as string;
    await client.query(
      "insert into public.purchase_order_items (company_id, purchase_order_id, product_id, description, quantity, unit_cost) values ($1,$2,$3,$4,$5,$6)",
      [companyId, orderId, product.id, product.name, input.data.quantity, unitCost],
    );
    await client.query(
      "insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id, metadata) values ($1,$2,'create','purchase_order',$3,$4::jsonb)",
      [companyId, userId, orderId, JSON.stringify({ order_number: orderNumber, total: subtotal, items_count: 1 })],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  revalidatePath("/dashboard/purchases");
  redirect("/dashboard/purchases?saved=1");
}

const financeTransactionSchema = z.object({
  transaction_type: z.enum(["income", "expense"]),
  category: z.string().trim().min(2).max(100),
  description: z.string().trim().min(2).max(500),
  amount: z.coerce.number().positive().max(999999999999),
  payment_method: z.string().trim().max(80),
  reference: z.string().trim().max(120),
  transaction_date: z.string().min(1).max(10),
});

export async function createFinanceTransaction(formData: FormData) {
  const input = financeTransactionSchema.safeParse({
    transaction_type: formData.get("transaction_type"),
    category: formData.get("category"),
    description: formData.get("description"),
    amount: formData.get("amount"),
    payment_method: formData.get("payment_method") || "",
    reference: formData.get("reference") || "",
    transaction_date: formData.get("transaction_date"),
  });
  if (!input.success) throw new Error("Dados do movimento inválidos. Confirme a categoria, descrição, valor e data.");
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "finance"]);
  await createAuditedRecord(
    companyId, userId, "finance_transaction",
    "insert into public.finance_transactions (company_id, transaction_type, category, description, amount, currency, payment_method, reference, transaction_date, status, created_by) values ($1,$2,$3,$4,$5,'AOA',$6,$7,$8::date,'posted',$9) returning id",
    [companyId, input.data.transaction_type, input.data.category, input.data.description, input.data.amount, input.data.payment_method || null, input.data.reference || null, input.data.transaction_date, userId],
  );
  revalidatePath("/dashboard/finance");
  redirect("/dashboard/finance?saved=1");
}


const employeeSchema = z.object({
  employee_number: z.string().trim().min(1).max(40),
  full_name: z.string().trim().min(2).max(180),
  email: z.string().trim().email().max(254).or(z.literal("")),
  phone: z.string().trim().max(40),
  tax_number: z.string().trim().max(80),
  job_title: z.string().trim().max(120),
  department: z.string().trim().max(120),
  hire_date: z.string().max(10),
  base_salary: z.coerce.number().min(0).max(999999999999),
  notes: z.string().trim().max(2000),
});

export async function createEmployee(formData: FormData) {
  const input = employeeSchema.safeParse({
    employee_number: formData.get("employee_number"),
    full_name: formData.get("full_name"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    tax_number: formData.get("tax_number") || "",
    job_title: formData.get("job_title") || "",
    department: formData.get("department") || "",
    hire_date: formData.get("hire_date") || "",
    base_salary: formData.get("base_salary") || 0,
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados do colaborador inválidos. Verifique o número, nome e salário.");
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager"]);
  await createAuditedRecord(
    companyId, userId, "employee",
    "insert into public.employees (company_id, employee_number, full_name, email, phone, tax_number, job_title, department, hire_date, base_salary, notes, created_by) values ($1,$2,$3,$4,$5,$6,$7,$8,nullif($9,'')::date,$10,$11,$12) returning id",
    [companyId, input.data.employee_number, input.data.full_name, input.data.email || null, input.data.phone || null, input.data.tax_number || null, input.data.job_title || null, input.data.department || null, input.data.hire_date, input.data.base_salary, input.data.notes || null, userId],
  );
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}

const invoiceSchema = z.object({
  customer_id: z.string().uuid(),
  product_id: z.string().uuid(),
  quantity: z.coerce.number().positive().max(999999999),
  tax_rate: z.coerce.number().min(0).max(100),
  due_date: z.string().max(10),
  notes: z.string().trim().max(2000),
});

export async function createInvoice(formData: FormData) {
  const input = invoiceSchema.safeParse({
    customer_id: formData.get("customer_id"),
    product_id: formData.get("product_id"),
    quantity: formData.get("quantity"),
    tax_rate: formData.get("tax_rate") || 0,
    due_date: formData.get("due_date") || "",
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados da fatura inválidos. Confirme o cliente, artigo e quantidade.");
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  const client = await db.connect();
  try {
    await client.query("begin");
    const customer = await client.query("select id from public.customers where id=$1 and company_id=$2", [input.data.customer_id, companyId]);
    if (customer.rowCount !== 1) throw new Error("O cliente selecionado não pertence à sua empresa.");
    const productResult = await client.query("select id,name,sale_price_aoa as sale_price,'AOA'::char(3) as currency,'product'::text as item_type from public.products where id=$1 and company_id=$2 and is_active=true and sale_price_aoa is not null union all select id,name,sale_price_aoa as sale_price,'AOA'::char(3) as currency,'service'::text as item_type from public.services where id=$1 and company_id=$2 and is_active=true and sale_price_aoa is not null", [input.data.product_id, companyId]);
    if (productResult.rowCount !== 1) throw new Error("O produto ou serviço selecionado não pertence à empresa ou ainda não tem custo definido.");
    const product = productResult.rows[0] as { id: string; name: string; sale_price: string | number; currency: string; item_type:"product"|"service" };
    const subtotal = Math.round(Number(product.sale_price) * input.data.quantity * 100) / 100;
    const taxTotal = Math.round(subtotal * input.data.tax_rate) / 100;
    const total = Math.round((subtotal + taxTotal) * 100) / 100;
    const invoiceNumber = `FAT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0,8).toUpperCase()}`;
    const result = await client.query(
      "insert into public.invoices (company_id, customer_id, invoice_number, status, currency, subtotal, tax_total, total, due_date, notes, created_by) values ($1,$2,$3,'draft',$4,$5,$6,$7,nullif($8,'')::date,$9,$10) returning id",
      [companyId, input.data.customer_id, invoiceNumber, product.currency, subtotal, taxTotal, total, input.data.due_date, input.data.notes || null, userId],
    );
    const invoiceId = result.rows[0].id as string;
    await client.query(
      "insert into public.invoice_items (company_id, invoice_id, product_id, service_id, description, quantity, unit_price) values ($1,$2,$3,$4,$5,$6,$7)",
      [companyId, invoiceId, product.item_type === "product" ? product.id : null, product.item_type === "service" ? product.id : null, product.name, input.data.quantity, Number(product.sale_price)],
    );
    await client.query(
      "insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id, metadata) values ($1,$2,'create','invoice',$3,$4::jsonb)",
      [companyId, userId, invoiceId, JSON.stringify({ invoice_number: invoiceNumber, total, currency: product.currency, status: "draft" })],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  revalidatePath("/dashboard/invoicing");
  redirect("/dashboard/invoicing?saved=1");
}

const accountingEntrySchema = z.object({
  entry_date: z.string().min(1).max(10),
  description: z.string().trim().min(3).max(500),
  debit_account: z.string().trim().min(2).max(40),
  credit_account: z.string().trim().min(2).max(40),
  amount: z.coerce.number().positive().max(999999999999),
});

export async function createAccountingEntry(formData: FormData) {
  const input = accountingEntrySchema.safeParse({
    entry_date: formData.get("entry_date"),
    description: formData.get("description"),
    debit_account: formData.get("debit_account"),
    credit_account: formData.get("credit_account"),
    amount: formData.get("amount"),
  });
  if (!input.success || (input.success && input.data.debit_account === input.data.credit_account)) {
    throw new Error("Lançamento inválido. O débito e o crédito devem ser contas diferentes e o valor positivo.");
  }
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "finance"]);
  const client = await db.connect();
  try {
    await client.query("begin");
    const accounts = await client.query(
      "select account_code from public.accounting_accounts where company_id=$1 and is_active=true and account_code=any($2::text[])",
      [companyId,[input.data.debit_account,input.data.credit_account]],
    );
    if (accounts.rowCount !== 2) throw new Error("As duas contas devem existir e estar ativas no plano de contas da empresa.");
    const entryNumber = "LAN-" + new Date().getFullYear() + "-" + crypto.randomUUID().slice(0,8).toUpperCase();
    const result = await client.query(
      "insert into public.accounting_entries (company_id, entry_number, entry_date, description, debit_account, credit_account, amount, currency, status, created_by) values ($1,$2,$3::date,$4,$5,$6,$7,'AOA','posted',$8) returning id",
      [companyId,entryNumber,input.data.entry_date,input.data.description,input.data.debit_account,input.data.credit_account,input.data.amount,userId],
    );
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'create','accounting_entry',$3,$4::jsonb)",[companyId,userId,result.rows[0].id,JSON.stringify({entry_number:entryNumber,amount:input.data.amount,debit:input.data.debit_account,credit:input.data.credit_account})]);
    await client.query("commit");
  } catch(error) { await client.query("rollback"); throw error; } finally { client.release(); }
  revalidatePath("/dashboard/accounting");
  redirect("/dashboard/accounting?saved=1");
}


const employeeStatusSchema = z.object({ employee_id: z.string().uuid(), employment_status: z.enum(["active","on_leave","terminated"]) });
export async function updateEmployeeStatus(formData: FormData) {
  const input = employeeStatusSchema.safeParse({ employee_id: formData.get("employee_id"), employment_status: formData.get("employment_status") });
  if (!input.success) throw new Error("Estado de colaborador inválido.");
  const { companyId, userId } = await requireCompany(["owner","admin","manager"]);
  const client = await db.connect();
  try {
    await client.query("begin");
    const result = await client.query("update public.employees set employment_status=$1, updated_at=now() where id=$2 and company_id=$3 returning id", [input.data.employment_status,input.data.employee_id,companyId]);
    if (result.rowCount !== 1) throw new Error("Colaborador não encontrado nesta empresa.");
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'update','employee',$3,$4::jsonb)", [companyId,userId,input.data.employee_id,JSON.stringify({employment_status:input.data.employment_status})]);
    await client.query("commit");
  } catch(error) { await client.query("rollback"); throw error; } finally { client.release(); }
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}

const invoiceIdSchema = z.object({ invoice_id: z.string().uuid() });
export async function issueInvoice(formData: FormData) {
  const input = invoiceIdSchema.safeParse({invoice_id:formData.get("invoice_id")});
  if (!input.success) throw new Error("Documento inválido.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","sales"]);
  const client=await db.connect();
  try {
    await client.query("begin");
    const result=await client.query("update public.invoices set status='issued', updated_at=now() where id=$1 and company_id=$2 and status='draft' returning id,invoice_number,total", [input.data.invoice_id,companyId]);
    if(result.rowCount!==1) throw new Error("Só é possível marcar como emitido um rascunho existente.");
    const invoice=result.rows[0];
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'issue_internal','invoice',$3,$4::jsonb)",[companyId,userId,input.data.invoice_id,JSON.stringify({invoice_number:invoice.invoice_number,total:invoice.total,internal_status_only:true})]);
    await client.query("commit");
  } catch(error) {await client.query("rollback");throw error;} finally {client.release();}
  revalidatePath("/dashboard/invoicing");
  redirect("/dashboard/invoicing?saved=1");
}

const invoicePaymentSchema=z.object({
  invoice_id:z.string().uuid(),
  amount:z.coerce.number().positive().max(999999999999),
  payment_date:z.string().min(1).max(10),
  payment_method:z.string().trim().min(2).max(80),
  reference:z.string().trim().max(120),
  notes:z.string().trim().max(1000),
});
export async function registerInvoicePayment(formData:FormData) {
  const input=invoicePaymentSchema.safeParse({
    invoice_id:formData.get("invoice_id"), amount:formData.get("amount"),
    payment_date:formData.get("payment_date"), payment_method:formData.get("payment_method"),
    reference:formData.get("reference")||"", notes:formData.get("notes")||"",
  });
  if(!input.success) throw new Error("Dados do recebimento inválidos.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","sales","finance"]);
  const client=await db.connect();
  try {
    await client.query("begin");
    const found=await client.query("select id,invoice_number,total,paid_total,status,currency from public.invoices where id=$1 and company_id=$2 for update",[input.data.invoice_id,companyId]);
    if(found.rowCount!==1) throw new Error("Fatura não encontrada nesta empresa.");
    const invoice=found.rows[0] as {id:string;invoice_number:string;total:string|number;paid_total:string|number;status:string;currency:string};
    if(invoice.status!=="issued") throw new Error("O recebimento só pode ser registado em documentos marcados como emitidos.");
    const remaining=Math.round((Number(invoice.total)-Number(invoice.paid_total))*100)/100;
    if(input.data.amount>remaining+0.001) throw new Error("O valor recebido ultrapassa o saldo em aberto.");
    await client.query("insert into public.invoice_payments (company_id,invoice_id,payment_date,amount,payment_method,reference,notes,created_by) values ($1,$2,$3::date,$4,$5,$6,$7,$8)",[companyId,invoice.id,input.data.payment_date,input.data.amount,input.data.payment_method,input.data.reference||null,input.data.notes||null,userId]);
    const newPaid=Math.round((Number(invoice.paid_total)+input.data.amount)*100)/100;
    const newStatus=newPaid>=Number(invoice.total)?"paid":"issued";
    await client.query("update public.invoices set paid_total=$1,status=$2,updated_at=now() where id=$3 and company_id=$4",[newPaid,newStatus,invoice.id,companyId]);
    await client.query("insert into public.finance_transactions (company_id,transaction_type,category,description,amount,currency,payment_method,reference,transaction_date,status,related_customer_id,created_by) select $1,'income','Recebimento de fatura',$2,$3,currency,$4,$5,$6::date,'posted',customer_id,$7 from public.invoices where id=$8 and company_id=$1",[companyId,"Recebimento "+invoice.invoice_number,input.data.amount,input.data.payment_method,input.data.reference||invoice.invoice_number,input.data.payment_date,userId,invoice.id]);
    await client.query("insert into public.accounting_accounts (company_id,account_code,account_name,account_type) values ($1,'11-Caixa/Bancos','Caixa e bancos','asset'),($1,'21-Clientes','Clientes a receber','asset') on conflict (company_id,account_code) do nothing",[companyId]);
    const entryNumber="REC-"+new Date().getFullYear()+"-"+crypto.randomUUID().slice(0,8).toUpperCase();
    await client.query("insert into public.accounting_entries (company_id,entry_number,entry_date,description,debit_account,credit_account,amount,currency,source_type,source_id,status,created_by) values ($1,$2,$3::date,$4,'11-Caixa/Bancos','21-Clientes',$5,$8,'invoice_payment',$6,'posted',$7)",[companyId,entryNumber,input.data.payment_date,"Recebimento "+invoice.invoice_number,input.data.amount,invoice.id,userId,invoice.currency]);
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'payment','invoice',$3,$4::jsonb)",[companyId,userId,invoice.id,JSON.stringify({invoice_number:invoice.invoice_number,amount:input.data.amount,payment_method:input.data.payment_method,new_paid_total:newPaid,status:newStatus})]);
    await client.query("commit");
  } catch(error) {await client.query("rollback");throw error;} finally {client.release();}
  revalidatePath("/dashboard/invoicing");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard/accounting");
  redirect("/dashboard/invoicing?saved=1");
}

const accountingAccountSchema=z.object({
  account_code:z.string().trim().min(1).max(40),
  account_name:z.string().trim().min(2).max(160),
  account_type:z.enum(["asset","liability","equity","income","expense"]),
});
export async function createAccountingAccount(formData:FormData) {
  const input=accountingAccountSchema.safeParse({
    account_code:formData.get("account_code"),account_name:formData.get("account_name"),account_type:formData.get("account_type"),
  });
  if(!input.success) throw new Error("Dados da conta contabilística inválidos.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","finance"]);
  await createAuditedRecord(companyId,userId,"accounting_account",
    "insert into public.accounting_accounts (company_id,account_code,account_name,account_type) values ($1,$2,$3,$4) returning id",
    [companyId,input.data.account_code,input.data.account_name,input.data.account_type]);
  revalidatePath("/dashboard/accounting");
  redirect("/dashboard/accounting?saved=1");
}


const receivePurchaseSchema = z.object({
  purchase_order_id: z.string().uuid(),
  quantity: z.coerce.number().positive().max(999999999),
  warehouse_id: z.string().uuid().or(z.literal("")),
  notes: z.string().trim().max(1000),
});
export async function receivePurchaseOrder(formData: FormData) {
  const input=receivePurchaseSchema.safeParse({
    purchase_order_id:formData.get("purchase_order_id"),
    quantity:formData.get("quantity"),
    warehouse_id:formData.get("warehouse_id")||"",
    notes:formData.get("notes")||"",
  });
  if(!input.success) throw new Error("Dados de receção inválidos.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","warehouse"]);
  const client=await db.connect();
  try {
    await client.query("begin");
    const orderResult=await client.query(
      "select po.id,po.order_number,po.status,poi.id as item_id,poi.product_id,poi.quantity,poi.received_quantity from public.purchase_orders po join public.purchase_order_items poi on poi.company_id=po.company_id and poi.purchase_order_id=po.id where po.id=$1 and po.company_id=$2 for update of po,poi",
      [input.data.purchase_order_id,companyId],
    );
    if(orderResult.rowCount!==1) throw new Error("Encomenda não encontrada ou contém múltiplas linhas. Contacte o administrador.");
    const order=orderResult.rows[0] as {id:string;order_number:string;status:string;item_id:string;product_id:string|null;quantity:string|number;received_quantity:string|number};
    if(!order.product_id) throw new Error("O artigo da encomenda não está associado a um produto válido.");
    if(["cancelled","received"].includes(order.status)) throw new Error("Esta encomenda não aceita novas receções.");
    const outstanding=Number(order.quantity)-Number(order.received_quantity);
    if(input.data.quantity>outstanding+0.000001) throw new Error("A quantidade recebida excede a quantidade ainda pendente.");
    if(input.data.warehouse_id){
      const wh=await client.query("select id from public.warehouses where id=$1 and company_id=$2",[input.data.warehouse_id,companyId]);
      if(wh.rowCount!==1) throw new Error("O armazém selecionado não pertence à sua empresa.");
    }
    await client.query("update public.purchase_order_items set received_quantity=received_quantity+$1 where id=$2 and company_id=$3",[input.data.quantity,order.item_id,companyId]);
    await client.query(
      "insert into public.stock_movements (company_id,product_id,warehouse_id,movement_type,quantity,reference,notes,created_by) values ($1,$2,nullif($3,'')::uuid,'in',$4,$5,$6,$7)",
      [companyId,order.product_id,input.data.warehouse_id,input.data.quantity,order.order_number,input.data.notes||"Receção de encomenda de compra",userId],
    );
    const receivedTotal=Number(order.received_quantity)+input.data.quantity;
    const nextStatus=receivedTotal>=Number(order.quantity)-0.000001?"received":"partially_received";
    await client.query("update public.purchase_orders set status=$1,updated_at=now() where id=$2 and company_id=$3",[nextStatus,order.id,companyId]);
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'receive','purchase_order',$3,$4::jsonb)",[companyId,userId,order.id,JSON.stringify({order_number:order.order_number,quantity:input.data.quantity,warehouse_id:input.data.warehouse_id||null,status:nextStatus})]);
    await client.query("commit");
  } catch(error) {await client.query("rollback");throw error;} finally {client.release();}
  revalidatePath("/dashboard/purchases");
  revalidatePath("/dashboard/inventory");
  redirect("/dashboard/purchases?saved=1");
}


const leaveRequestSchema=z.object({
  employee_id:z.string().uuid(),
  leave_type:z.enum(["annual","sick","unpaid","maternity","paternity","other"]),
  start_date:z.string().min(10).max(10),
  end_date:z.string().min(10).max(10),
  reason:z.string().trim().max(1000),
});
export async function createLeaveRequest(formData:FormData) {
  const input=leaveRequestSchema.safeParse({
    employee_id:formData.get("employee_id"),leave_type:formData.get("leave_type"),
    start_date:formData.get("start_date"),end_date:formData.get("end_date"),reason:formData.get("reason")||"",
  });
  if(!input.success||input.data.end_date<input.data.start_date) throw new Error("Pedido de ausência inválido. Confirme as datas.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager"]);
  await createAuditedRecord(companyId,userId,"employee_leave_request",
    "insert into public.employee_leave_requests (company_id,employee_id,leave_type,start_date,end_date,reason,created_by) select $1,id,$3,$4::date,$5::date,$6,$7 from public.employees where id=$2 and company_id=$1 and employment_status='active' returning id",
    [companyId,input.data.employee_id,input.data.leave_type,input.data.start_date,input.data.end_date,input.data.reason||null,userId]);
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}

const leaveReviewSchema=z.object({leave_id:z.string().uuid(),status:z.enum(["approved","rejected"])});
export async function reviewLeaveRequest(formData:FormData) {
  const input=leaveReviewSchema.safeParse({leave_id:formData.get("leave_id"),status:formData.get("status")});
  if(!input.success) throw new Error("Decisão de ausência inválida.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager"]);
  const client=await db.connect();
  try{
    await client.query("begin");
    const result=await client.query("update public.employee_leave_requests set status=$1,reviewed_by=$2,reviewed_at=now() where id=$3 and company_id=$4 and status='pending' returning id,employee_id,leave_type,start_date,end_date",[input.data.status,userId,input.data.leave_id,companyId]);
    if(result.rowCount!==1) throw new Error("Pedido não encontrado ou já analisado.");
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'review','employee_leave_request',$3,$4::jsonb)",[companyId,userId,input.data.leave_id,JSON.stringify({status:input.data.status})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}

const payrollItemSchema=z.object({
  employee_id:z.string().uuid(),
  period_month:z.string().regex(/^[0-9]{4}-(0[1-9]|1[0-2])$/),
  allowances:z.coerce.number().min(0).max(999999999999),
  deductions:z.coerce.number().min(0).max(999999999999),
  notes:z.string().trim().max(1000),
});
export async function savePayrollItem(formData:FormData) {
  const input=payrollItemSchema.safeParse({
    employee_id:formData.get("employee_id"),period_month:formData.get("period_month"),
    allowances:formData.get("allowances")||0,deductions:formData.get("deductions")||0,notes:formData.get("notes")||"",
  });
  if(!input.success) throw new Error("Dados de processamento salarial inválidos.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","finance"]);
  const client=await db.connect();
  try{
    await client.query("begin");
    const employee=await client.query("select id,base_salary from public.employees where id=$1 and company_id=$2 and employment_status='active'",[input.data.employee_id,companyId]);
    if(employee.rowCount!==1) throw new Error("Colaborador ativo não encontrado nesta empresa.");
    const base=Number(employee.rows[0].base_salary);
    if(input.data.deductions>base+input.data.allowances) throw new Error("As deduções não podem exceder o valor bruto.");
    const period=input.data.period_month+"-01";
    await client.query("insert into public.payroll_runs (company_id,period_month,created_by) values ($1,$2::date,$3) on conflict (company_id,period_month) do nothing",[companyId,period,userId]);
    const run=await client.query("select id,status from public.payroll_runs where company_id=$1 and period_month=$2::date for update",[companyId,period]);
    if(run.rowCount!==1||run.rows[0].status!=="draft") throw new Error("O processamento salarial já foi aprovado ou fechado.");
    await client.query("insert into public.payroll_items (company_id,payroll_run_id,employee_id,base_salary,allowances,deductions,notes) values ($1,$2,$3,$4,$5,$6,$7) on conflict (company_id,payroll_run_id,employee_id) do update set base_salary=excluded.base_salary,allowances=excluded.allowances,deductions=excluded.deductions,notes=excluded.notes",[companyId,run.rows[0].id,input.data.employee_id,base,input.data.allowances,input.data.deductions,input.data.notes||null]);
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'upsert','payroll_item',$3,$4::jsonb)",[companyId,userId,run.rows[0].id,JSON.stringify({employee_id:input.data.employee_id,period_month:input.data.period_month,base_salary:base,allowances:input.data.allowances,deductions:input.data.deductions})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}

const payrollRunSchema=z.object({payroll_run_id:z.string().uuid()});
export async function approvePayrollRun(formData:FormData) {
  const input=payrollRunSchema.safeParse({payroll_run_id:formData.get("payroll_run_id")});
  if(!input.success) throw new Error("Processamento salarial inválido.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","finance"]);
  const result=await db.query("update public.payroll_runs set status='approved',approved_by=$1,approved_at=now() where id=$2 and company_id=$3 and status='draft' and exists(select 1 from public.payroll_items where payroll_run_id=$2 and company_id=$3) returning id",[userId,input.data.payroll_run_id,companyId]);
  if(result.rowCount!==1) throw new Error("Não foi possível aprovar o processamento: confirme se contém colaboradores e continua em rascunho.");
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}
export async function payPayrollRun(formData:FormData) {
  const input=payrollRunSchema.safeParse({payroll_run_id:formData.get("payroll_run_id")});
  if(!input.success) throw new Error("Processamento salarial inválido.");
  const {companyId,userId}=await requireCompany(["owner","admin","finance"]);
  const client=await db.connect();
  try{
    await client.query("begin");
    const run=await client.query("select id,period_month,status from public.payroll_runs where id=$1 and company_id=$2 for update",[input.data.payroll_run_id,companyId]);
    if(run.rowCount!==1||run.rows[0].status!=="approved") throw new Error("Só é possível pagar um processamento aprovado.");
    const totals=await client.query("select count(*)::int as count,coalesce(sum(net_pay),0) as total from public.payroll_items where payroll_run_id=$1 and company_id=$2",[input.data.payroll_run_id,companyId]);
    const total=Number(totals.rows[0].total);
    if(!total||Number(totals.rows[0].count)===0) throw new Error("O processamento não contém valores a pagar.");
    await client.query("insert into public.accounting_accounts (company_id,account_code,account_name,account_type) values ($1,'61-Remuneracoes','Gastos com remunerações','expense'),($1,'11-Caixa/Bancos','Caixa e bancos','asset') on conflict (company_id,account_code) do nothing",[companyId]);
    const entryNumber="SAL-"+new Date().getFullYear()+"-"+crypto.randomUUID().slice(0,8).toUpperCase();
    await client.query("insert into public.finance_transactions (company_id,transaction_type,category,description,amount,currency,payment_method,reference,transaction_date,status,created_by) values ($1,'expense','Processamento salarial',$2,$3,'AOA','Transferência bancária',$4,current_date,'posted',$5)",[companyId,"Pagamento de salários "+String(run.rows[0].period_month).slice(0,7),total,entryNumber,userId]);
    await client.query("insert into public.accounting_entries (company_id,entry_number,entry_date,description,debit_account,credit_account,amount,currency,source_type,source_id,status,created_by) values ($1,$2,current_date,$3,'61-Remuneracoes','11-Caixa/Bancos',$4,'AOA','payroll_run',$5,'posted',$6)",[companyId,entryNumber,"Pagamento de salários "+String(run.rows[0].period_month).slice(0,7),total,input.data.payroll_run_id,userId]);
    await client.query("update public.payroll_runs set status='paid',paid_at=now() where id=$1 and company_id=$2",[input.data.payroll_run_id,companyId]);
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'pay','payroll_run',$3,$4::jsonb)",[companyId,userId,input.data.payroll_run_id,JSON.stringify({total,items:Number(totals.rows[0].count),entry_number:entryNumber})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard/employees");
  revalidatePath("/dashboard/finance");
  revalidatePath("/dashboard/accounting");
  redirect("/dashboard/employees?saved=1");
}


const quoteStatusSchema=z.object({quote_id:z.string().uuid(),status:z.enum(["sent","accepted","rejected"])});
export async function updateQuoteStatus(formData:FormData) {
  const input=quoteStatusSchema.safeParse({quote_id:formData.get("quote_id"),status:formData.get("status")});
  if(!input.success) throw new Error("Estado de cotação inválido.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","sales"]);
  const result=await db.query("update public.quotes set status=$1 where id=$2 and company_id=$3 and status in ('draft','sent') returning id,quote_number",[input.data.status,input.data.quote_id,companyId]);
  if(result.rowCount!==1) throw new Error("Cotação não encontrada ou já finalizada.");
  await db.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'status_change','quote',$3,$4::jsonb)",[companyId,userId,input.data.quote_id,JSON.stringify({status:input.data.status,quote_number:result.rows[0].quote_number})]);
  revalidatePath("/dashboard/sales");
  revalidatePath("/dashboard/reports");
  redirect("/dashboard/sales?saved=1");
}

const convertQuoteSchema=z.object({quote_id:z.string().uuid()});
export async function convertQuoteToSalesOrder(formData:FormData) {
  const input=convertQuoteSchema.safeParse({quote_id:formData.get("quote_id")});
  if(!input.success) throw new Error("Cotação inválida.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","sales"]);
  const client=await db.connect();
  try{
    await client.query("begin");
    const quoteResult=await client.query("select id,customer_id,quote_number,currency,subtotal,tax_total,total,notes,status from public.quotes where id=$1 and company_id=$2 for update",[input.data.quote_id,companyId]);
    if(quoteResult.rowCount!==1||quoteResult.rows[0].status!=="accepted") throw new Error("Apenas cotações aceites podem ser convertidas.");
    const q=quoteResult.rows[0];
    const items=await client.query("select product_id,description,quantity,unit_price from public.quote_items where quote_id=$1",[q.id]);
    if(items.rowCount===0) throw new Error("A cotação não contém artigos.");
    const orderNumber="VEN-"+new Date().getFullYear()+"-"+crypto.randomUUID().slice(0,8).toUpperCase();
    const order=await client.query("insert into public.sales_orders (company_id,customer_id,order_number,status,currency,subtotal,tax_total,total,notes,created_by) values ($1,$2,$3,'confirmed',$4,$5,$6,$7,$8,$9) returning id",[companyId,q.customer_id,orderNumber,q.currency,q.subtotal,q.tax_total,q.total,q.notes,userId]);
    for(const item of items.rows){
      await client.query("insert into public.sales_order_items (company_id,sales_order_id,product_id,description,quantity,unit_price) values ($1,$2,$3,$4,$5,$6)",[companyId,order.rows[0].id,item.product_id,item.description,item.quantity,item.unit_price]);
    }
    await client.query("update public.quotes set status='converted' where id=$1 and company_id=$2",[q.id,companyId]);
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'convert','quote',$3,$4::jsonb)",[companyId,userId,q.id,JSON.stringify({quote_number:q.quote_number,sales_order_id:order.rows[0].id,order_number:orderNumber,total:q.total})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard/sales");
  revalidatePath("/dashboard/reports");
  redirect("/dashboard/sales?saved=1");
}


const attendanceSchema=z.object({
  employee_id:z.string().uuid(),
  attendance_date:z.string().min(10).max(10),
  status:z.enum(["present","absent","late","remote","holiday","leave"]),
  check_in:z.string().max(5),
  check_out:z.string().max(5),
  notes:z.string().trim().max(1000),
});
export async function saveAttendanceRecord(formData:FormData) {
  const input=attendanceSchema.safeParse({
    employee_id:formData.get("employee_id"),attendance_date:formData.get("attendance_date"),
    status:formData.get("status"),check_in:formData.get("check_in")||"",check_out:formData.get("check_out")||"",notes:formData.get("notes")||"",
  });
  if(!input.success) throw new Error("Registo de assiduidade inválido.");
  if(input.data.check_in&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(input.data.check_in)) throw new Error("Hora de entrada inválida.");
  if(input.data.check_out&&!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(input.data.check_out)) throw new Error("Hora de saída inválida.");
  if(input.data.check_in&&input.data.check_out&&input.data.check_out<input.data.check_in) throw new Error("A hora de saída deve ser posterior à entrada.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager"]);
  const toTimestamp=(time:string)=>time?input.data.attendance_date+"T"+time+":00+01:00":null;
  await createAuditedRecord(companyId,userId,"attendance_record",
    "insert into public.attendance_records (company_id,employee_id,attendance_date,status,check_in,check_out,notes,recorded_by) select $1,id,$3::date,$4,$5::timestamptz,$6::timestamptz,$7,$8 from public.employees where id=$2 and company_id=$1 on conflict (company_id,employee_id,attendance_date) do update set status=excluded.status,check_in=excluded.check_in,check_out=excluded.check_out,notes=excluded.notes,recorded_by=excluded.recorded_by returning id",
    [companyId,input.data.employee_id,input.data.attendance_date,input.data.status,toTimestamp(input.data.check_in),toTimestamp(input.data.check_out),input.data.notes||null,userId]);
  revalidatePath("/dashboard/employees");
  redirect("/dashboard/employees?saved=1");
}


const fulfillOrderSchema=z.object({sales_order_id:z.string().uuid(),warehouse_id:z.string().uuid().or(z.literal(""))});
export async function fulfillSalesOrder(formData:FormData) {
  const input=fulfillOrderSchema.safeParse({sales_order_id:formData.get("sales_order_id"),warehouse_id:formData.get("warehouse_id")||""});
  if(!input.success) throw new Error("Dados de expedição inválidos.");
  const {companyId,userId}=await requireCompany(["owner","admin","manager","warehouse"]);
  const client=await db.connect();
  try{
    await client.query("begin");
    const order=await client.query("select id,order_number,status from public.sales_orders where id=$1 and company_id=$2 for update",[input.data.sales_order_id,companyId]);
    if(order.rowCount!==1||!["confirmed","processing"].includes(order.rows[0].status)) throw new Error("A encomenda não está num estado que permita expedição.");
    if(input.data.warehouse_id){
      const wh=await client.query("select id from public.warehouses where id=$1 and company_id=$2",[input.data.warehouse_id,companyId]);
      if(wh.rowCount!==1) throw new Error("O armazém selecionado não pertence à sua empresa.");
    }
    const items=await client.query("select product_id,string_agg(description, ', ') as description,sum(quantity) as quantity from public.sales_order_items where company_id=$1 and sales_order_id=$2 group by product_id",[companyId,input.data.sales_order_id]);
    if(items.rowCount===0) throw new Error("A encomenda não contém artigos.");
    for(const item of items.rows){
      if(!item.product_id) throw new Error("Existe um artigo sem produto associado; corrija a encomenda antes de expedir.");
      await client.query("select id from public.products where id=$1 and company_id=$2 for update",[item.product_id,companyId]);
      const balance=await client.query("select coalesce(sum(case when movement_type='in' then quantity when movement_type='out' then -quantity else 0 end),0) as quantity from public.stock_movements where company_id=$1 and product_id=$2 and warehouse_id is not distinct from nullif($3,'')::uuid",[companyId,item.product_id,input.data.warehouse_id]);
      if(Number(balance.rows[0].quantity)<Number(item.quantity)) throw new Error("Stock insuficiente para expedir: "+item.description+". Disponível: "+Number(balance.rows[0].quantity));
    }
    for(const item of items.rows){
      await client.query("insert into public.stock_movements (company_id,product_id,warehouse_id,movement_type,quantity,reference,notes,created_by) values ($1,$2,nullif($3,'')::uuid,'out',$4,$5,$6,$7)",[companyId,item.product_id,input.data.warehouse_id,Number(item.quantity),order.rows[0].order_number,"Expedição de encomenda de venda",userId]);
    }
    await client.query("update public.sales_orders set status='fulfilled',updated_at=now() where id=$1 and company_id=$2",[input.data.sales_order_id,companyId]);
    await client.query("insert into public.audit_logs (company_id,actor_user_id,action,entity_type,entity_id,metadata) values ($1,$2,'fulfill','sales_order',$3,$4::jsonb)",[companyId,userId,input.data.sales_order_id,JSON.stringify({order_number:order.rows[0].order_number,warehouse_id:input.data.warehouse_id||null,items:items.rowCount})]);
    await client.query("commit");
  }catch(error){await client.query("rollback");throw error;}finally{client.release();}
  revalidatePath("/dashboard/sales");
  revalidatePath("/dashboard/inventory");
  revalidatePath("/dashboard/reports");
  redirect("/dashboard/sales?saved=1");
}

const publicQuotationStatusSchema = z.object({
  request_id: z.string().uuid(),
  status: z.enum(["reviewing", "quoted", "accepted", "rejected", "cancelled"]),
});

export async function updatePublicQuotationRequestStatus(formData: FormData) {
  const input = publicQuotationStatusSchema.safeParse({
    request_id: formData.get("request_id"),
    status: formData.get("status"),
  });
  if (!input.success) throw new Error("Estado do pedido de cotação inválido.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  const result = await db.query(
    "update public.quotation_requests set status = $1, updated_at = now() where id = $2 and company_id = $3 and status in ('pending','reviewing','quoted') returning id, reference",
    [input.data.status, input.data.request_id, companyId],
  );
  if (result.rowCount !== 1) throw new Error("Pedido não encontrado nesta empresa ou já finalizado.");

  await db.query(
    "insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id, metadata) values ($1, $2, 'status_change', 'public_quotation_request', $3, $4::jsonb)",
    [companyId, userId, input.data.request_id, JSON.stringify({ status: input.data.status, reference: result.rows[0].reference })],
  );
  revalidatePath("/dashboard/sales");
  redirect("/dashboard/sales?saved=1");
}
