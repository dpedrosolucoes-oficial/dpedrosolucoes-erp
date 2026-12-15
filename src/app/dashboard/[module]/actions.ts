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

const productSchema = z.object({
  sku: z.string().trim().max(80),
  name: z.string().trim().min(2).max(180),
  description: z.string().trim().max(2000),
  category: z.string().trim().max(120),
  unit: z.string().trim().min(1).max(20),
  cost_price: z.coerce.number().min(0).max(999999999999),
  sale_price: z.coerce.number().min(0).max(999999999999),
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
  const input = customerSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email") || "",
    phone: formData.get("phone") || "",
    tax_number: formData.get("tax_number") || "",
    address: formData.get("address") || "",
    notes: formData.get("notes") || "",
  });
  if (!input.success) throw new Error("Dados de fornecedor inválidos. Verifique os campos e tente novamente.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager"]);
  await createAuditedRecord(
    companyId, userId, "supplier",
    "insert into public.suppliers (company_id, name, email, phone, tax_number, address, notes) values ($1,$2,$3,$4,$5,$6,$7) returning id",
    [companyId, input.data.name, input.data.email || null, input.data.phone || null, input.data.tax_number || null, input.data.address || null, input.data.notes || null],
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
    sale_price: formData.get("sale_price") || 0,
  });
  if (!input.success) throw new Error("Dados de produto inválidos. Verifique os campos e os preços.");

  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "sales"]);
  await createAuditedRecord(
    companyId, userId, "product",
    "insert into public.products (company_id, sku, name, description, category, unit, cost_price, sale_price) values ($1,$2,$3,$4,$5,$6,$7,$8) returning id",
    [companyId, input.data.sku || null, input.data.name, input.data.description || null, input.data.category || null, input.data.unit, input.data.cost_price, input.data.sale_price],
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
      "select id, name, sale_price from public.products where company_id = $1 and is_active = true and id = any($2::uuid[])",
      [companyId, productIds],
    );
    const products = new Map(productsResult.rows.map((row: { id: string; name: string; sale_price: string | number }) => [row.id, row]));
    if (products.size !== productIds.length) throw new Error("Um ou mais produtos não existem ou não pertencem à sua empresa.");

    const lines = input.data.items.map((item) => {
      const product = products.get(item.product_id)!;
      const unitPrice = Number(product.sale_price);
      const lineTotal = Math.round((unitPrice * item.quantity + Number.EPSILON) * 100) / 100;
      return { productId: item.product_id, description: product.name as string, quantity: item.quantity, unitPrice, lineTotal };
    });
    const subtotal = Math.round(lines.reduce((sum, line) => sum + line.lineTotal, 0) * 100) / 100;
    const taxTotal = Math.round(subtotal * input.data.tax_rate) / 100;
    const total = Math.round((subtotal + taxTotal) * 100) / 100;
    const quoteNumber = `COT-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;

    const quoteResult = await client.query(
      "insert into public.quotes (company_id, customer_id, quote_number, currency, subtotal, tax_total, total, valid_until, notes, created_by) values ($1,$2,$3,'AOA',$4,$5,$6,nullif($7,'')::date,$8,$9) returning id",
      [companyId, input.data.customer_id, quoteNumber, subtotal, taxTotal, total, input.data.valid_until, input.data.notes || null, userId],
    );
    const quoteId = quoteResult.rows[0].id as string;
    for (const line of lines) {
      await client.query(
        "insert into public.quote_items (quote_id, product_id, description, quantity, unit_price) values ($1,$2,$3,$4,$5)",
        [quoteId, line.productId, line.description, line.quantity, line.unitPrice],
      );
    }
    await client.query(
      "insert into public.audit_logs (company_id, actor_user_id, action, entity_type, entity_id, metadata) values ($1,$2,'create','quote',$3,$4::jsonb)",
      [companyId, userId, quoteId, JSON.stringify({ quote_number: quoteNumber, subtotal, tax_total: taxTotal, total, items_count: lines.length })],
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
  const { companyId, userId } = await requireCompany(["owner", "admin", "manager", "purchasing"]);
  const client = await db.connect();
  try {
    await client.query("begin");
    const supplier = await client.query("select id from public.suppliers where id = $1 and company_id = $2", [input.data.supplier_id, companyId]);
    if (supplier.rowCount !== 1) throw new Error("O fornecedor selecionado não pertence à sua empresa.");
    const productResult = await client.query("select id, name, cost_price from public.products where id = $1 and company_id = $2 and is_active = true", [input.data.product_id, companyId]);
    if (productResult.rowCount !== 1) throw new Error("O produto selecionado não pertence à sua empresa.");
    const product = productResult.rows[0] as { id: string; name: string; cost_price: string | number };
    const unitCost = Number(product.cost_price);
    const subtotal = Math.round(unitCost * input.data.quantity * 100) / 100;
    const orderNumber = `COMP-${new Date().getFullYear()}-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const orderResult = await client.query(
      "insert into public.purchase_orders (company_id, supplier_id, order_number, currency, subtotal, tax_total, total, expected_date, notes, created_by) values ($1,$2,$3,'AOA',$4,0,$4,nullif($5,'')::date,$6,$7) returning id",
      [companyId, input.data.supplier_id, orderNumber, subtotal, input.data.expected_date, input.data.notes || null, userId],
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
