import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { headers } from "next/headers";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { SignOutButton } from "../sign-out-button";
import { createCustomer, createProduct, createService, createSupplier, createPurchaseOrder, receivePurchaseOrder, createFinanceTransaction, createEmployee, updateEmployeeStatus, createInvoice, issueInvoice, registerInvoicePayment, createAccountingEntry, createAccountingAccount, createLeaveRequest, reviewLeaveRequest, savePayrollItem, approvePayrollRun, payPayrollRun, updateQuoteStatus, convertQuoteToSalesOrder, saveAttendanceRecord, fulfillSalesOrder } from "./actions";
import { updatePublicQuotationRequestStatus } from "./actions";
import { InventoryPanel } from "./inventory-panel";
import { SalesPanel } from "./sales-panel";
import { PurchasesPanel } from "./purchases-panel";
import { FinancePanel } from "./finance-panel";
import { ReportsPanel } from "./reports-panel";
import { EmployeesPanel } from "./employees-panel";
import { InvoicingPanel } from "./invoicing-panel";
import { AccountingPanel } from "./accounting-panel";

const modules = {
  customers: { title: "Clientes", description: "Registo e acompanhamento da carteira de clientes.", icon: "👥" },
  suppliers: { title: "Fornecedores", description: "Gestão de fornecedores, contactos e condições comerciais.", icon: "🏢" },
  products: { title: "Produtos e serviços", description: "Catálogo, referências, preços de custo e de venda.", icon: "📦" },
  inventory: { title: "Inventário", description: "Armazéns, existências e movimentos de stock.", icon: "🗃️" },
  sales: { title: "Vendas e cotações", description: "Cotações, encomendas de clientes e faturação.", icon: "🧾" },
  purchases: { title: "Compras", description: "Encomendas de compra e acompanhamento de fornecedores.", icon: "🛒" },
  finance: { title: "Finanças", description: "Receitas, despesas, pagamentos e movimentos financeiros.", icon: "💳" },
  reports: { title: "Relatórios", description: "Indicadores operacionais, comerciais e financeiros.", icon: "📊" },
  employees: { title: "Recursos Humanos", description: "Registo de colaboradores e gestão de pessoal.", icon: "🧑‍💼" },
  invoicing: { title: "Faturação", description: "Documentos comerciais, clientes e controlo de cobrança.", icon: "🧾" },
  accounting: { title: "Contabilidade", description: "Lançamentos contabilísticos e controlo de contas.", icon: "📚" },
} as const;

type ModuleKey = keyof typeof modules;
type RecordRow = { id: string; name: string; email?: string | null; phone?: string | null; sku?: string | null; unit?: string; cost_price?: string | number; sale_price?: string | number; sale_price_aoa?: string | number | null; currency?: string; markup_percent?: string | number; supplier_name?: string | null; price_is_estimate?: boolean; pricing_basis?: string | null; manufacturer?:string|null; image_url?:string|null; video_url?:string|null; fx_rate_to_aoa?:string|number|null; fx_rate_date?:string|null; country?: string | null; partnership_status?: string; next_follow_up_at?: string | null; created_at?: string | Date };
const supplierStatusLabels: Record<string, string> = { prospect: "Potencial", contacted: "Contactado", qualified: "Qualificado", negotiation: "Em negociação", active: "Ativo", inactive: "Inativo", blocked: "Bloqueado" };

export default async function ModulePage({ params, searchParams }: { params: Promise<{ module: string }>; searchParams: Promise<{ saved?: string }> }) {
  const { module } = await params;
  const query = await searchParams;
  if (!Object.prototype.hasOwnProperty.call(modules, module)) notFound();
  const selected = modules[module as ModuleKey];

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");

  const profileResult = await db.query(
    "select full_name, role, company_id, is_active from public.profiles where user_id = $1 limit 1",
    [session.user.id],
  );
  const profile = profileResult.rows[0] as { full_name: string | null; role: string; company_id: string | null; is_active: boolean } | undefined;
  if (!profile || !profile.is_active || !profile.company_id) redirect("/login?error=inactive");

  // Enforce read access on the server before loading tenant data. Hiding write
  // controls alone is not sufficient for confidential finance and HR records.
  const moduleReadRoles: Record<ModuleKey, string[]> = {
    customers: ["owner", "admin", "manager", "sales"],
    suppliers: ["owner", "admin", "manager", "sales"],
    products: ["owner", "admin", "manager", "sales"],
    inventory: ["owner", "admin", "manager", "warehouse"],
    sales: ["owner", "admin", "manager", "sales"],
    purchases: ["owner", "admin", "manager", "warehouse"],
    finance: ["owner", "admin", "manager", "finance"],
    reports: ["owner", "admin", "manager", "finance"],
    employees: ["owner", "admin", "manager"],
    invoicing: ["owner", "admin", "manager", "sales", "finance"],
    accounting: ["owner", "admin", "manager", "finance"],
  };
  if (!moduleReadRoles[module as ModuleKey].includes(profile.role)) {
    redirect("/dashboard?error=forbidden");
  }

  let records: RecordRow[] = [];
  let productSuppliers: {id:string;name:string}[] = [];
  let serviceRows: {id:string;service_code:string|null;name:string;category:string;unit:string;cost_price:string|number|null;sale_price:string|number|null;sale_price_aoa:string|number|null;currency:string;markup_percent:string|number;image_url:string|null;video_url:string|null}[] = [];
  if (profile.company_id && module === "customers") {
    const result = await db.query("select id, name, email, phone, created_at from public.customers where company_id = $1 order by created_at desc limit 100", [profile.company_id]);
    records = result.rows as RecordRow[];
  } else if (profile.company_id && module === "suppliers") {
    const result = await db.query("select id, name, email, phone, country, partnership_status, next_follow_up_at, created_at from public.suppliers where company_id = $1 order by next_follow_up_at asc nulls last, created_at desc limit 100", [profile.company_id]);
    records = result.rows as RecordRow[];
  } else if (profile.company_id && module === "products") {
    const [result, supplierResult, serviceResult] = await Promise.all([
      db.query("select p.id,p.name,p.sku,p.unit,p.cost_price,p.sale_price,p.sale_price_aoa,p.currency,p.markup_percent,p.price_is_estimate,p.pricing_basis,p.manufacturer,p.image_url,p.video_url,p.fx_rate_to_aoa,p.fx_rate_date,s.name as supplier_name,p.created_at from public.products p left join public.suppliers s on s.id=p.supplier_id and s.company_id=p.company_id where p.company_id=$1 and p.is_active=true order by p.created_at desc limit 500", [profile.company_id]),
      db.query("select id,name from public.suppliers where company_id=$1 order by name", [profile.company_id]),
      db.query("select id,service_code,name,category,unit,cost_price,sale_price,sale_price_aoa,currency,markup_percent,image_url,video_url from public.services where company_id=$1 and is_active=true order by category,name limit 300", [profile.company_id]),
    ]);
    records = result.rows as RecordRow[];
    productSuppliers = supplierResult.rows as typeof productSuppliers;
    serviceRows = serviceResult.rows as typeof serviceRows;
  }

  const operational = ["customers", "suppliers", "products"].includes(module);
  const salesCanWrite = ["owner", "admin", "manager", "sales"].includes(profile.role);
  let salesCustomers: { id: string; name: string }[] = [];
  let salesProducts: { id: string; name: string; sku: string | null; sale_price: string | number; currency:string }[] = [];
  let quotes: { id: string; quote_number: string; status: string; customer_name: string | null; total: string | number; currency: string; created_at: string | Date }[] = [];
  let salesOrders: {id:string;order_number:string;status:string;customer_name:string|null;total:string|number;currency:string;order_date:string|Date}[] = [];
  let salesWarehouses: {id:string;name:string}[] = [];
  let publicQuotationRequests: { id: string; reference: string; contact_name: string; company_name: string; tax_number: string | null; email: string; phone: string; notes: string | null; status: string; created_at: string | Date; items: { product_name: string; product_code: string; quantity: number }[] }[] = [];
  if (profile.company_id && module === "sales") {
    const [customerResult, productResult, quoteResult, salesOrderResult, salesWarehouseResult, publicRequestResult] = await Promise.all([
      db.query("select id, name from public.customers where company_id = $1 order by name limit 500", [profile.company_id]),
      db.query("select id,name,sku,sale_price_aoa as sale_price,'AOA'::char(3) as currency from public.products where company_id=$1 and is_active=true and sale_price_aoa is not null union all select id,name,service_code as sku,sale_price_aoa as sale_price,'AOA'::char(3) as currency from public.services where company_id=$1 and is_active=true and sale_price_aoa is not null order by name limit 500", [profile.company_id]),
      db.query("select q.id, q.quote_number, q.status, c.name as customer_name, q.total, q.currency, q.created_at from public.quotes q left join public.customers c on c.id = q.customer_id and c.company_id = q.company_id where q.company_id = $1 order by q.created_at desc limit 100", [profile.company_id]),
      db.query("select so.id,so.order_number,so.status,so.total,so.currency,so.order_date,c.name as customer_name from public.sales_orders so left join public.customers c on c.id=so.customer_id and c.company_id=so.company_id where so.company_id=$1 order by so.created_at desc limit 100",[profile.company_id]),
      db.query("select id,name from public.warehouses where company_id=$1 order by name",[profile.company_id]),
      db.query("select r.id, r.reference, r.contact_name, r.company_name, r.tax_number, r.email, r.phone, r.notes, r.status, r.created_at, coalesce(json_agg(json_build_object('product_name', i.product_name, 'product_code', i.product_code, 'quantity', i.quantity) order by i.created_at) filter (where i.id is not null), '[]'::json) as items from public.quotation_requests r left join public.quotation_request_items i on i.quotation_id = r.id where r.company_id = $1 group by r.id order by r.created_at desc limit 100", [profile.company_id]),
    ]);
    salesCustomers = customerResult.rows as typeof salesCustomers;
    salesProducts = productResult.rows as typeof salesProducts;
    quotes = quoteResult.rows as typeof quotes;
    salesOrders = salesOrderResult.rows as typeof salesOrders;
    salesWarehouses = salesWarehouseResult.rows as typeof salesWarehouses;
    publicQuotationRequests = publicRequestResult.rows as typeof publicQuotationRequests;
  }
  const inventoryCanWrite = ["owner", "admin", "manager", "warehouse"].includes(profile.role);
  const salesFulfillCanWrite = inventoryCanWrite;
  let inventoryProducts: { id: string; name: string; sku: string | null }[] = [];
  let inventoryWarehouses: { id: string; name: string }[] = [];
  let inventoryBalances: { product_id: string; product_name: string; sku: string | null; warehouse_name: string | null; quantity: string | number }[] = [];
  if (profile.company_id && module === "inventory") {
    const [productResult, warehouseResult, balanceResult] = await Promise.all([
      db.query("select id, name, sku from public.products where company_id = $1 and is_active = true order by name limit 500", [profile.company_id]),
      db.query("select id, name from public.warehouses where company_id = $1 order by name limit 200", [profile.company_id]),
      db.query("select p.id as product_id, p.name as product_name, p.sku, w.name as warehouse_name, sum(case when sm.movement_type = 'in' then sm.quantity when sm.movement_type = 'out' then -sm.quantity else 0 end) as quantity from public.stock_movements sm join public.products p on p.id = sm.product_id and p.company_id = sm.company_id left join public.warehouses w on w.id = sm.warehouse_id and w.company_id = sm.company_id where sm.company_id = $1 group by p.id, p.name, p.sku, w.name order by p.name, w.name", [profile.company_id]),
    ]);
    inventoryProducts = productResult.rows as typeof inventoryProducts;
    inventoryWarehouses = warehouseResult.rows as typeof inventoryWarehouses;
    inventoryBalances = balanceResult.rows as typeof inventoryBalances;
  }
  const purchasingCanWrite = ["owner", "admin", "manager"].includes(profile.role);
  const purchaseReceiveCanWrite = purchasingCanWrite || profile.role === "warehouse";
  let purchaseSuppliers: { id: string; name: string }[] = [];
  let purchaseProducts: { id: string; name: string; sku: string | null; cost_price: string | number; currency:string }[] = [];
  let purchaseOrders: { id: string; order_number: string; supplier_name: string | null; status: string; total: string | number; currency: string; order_date: string | Date; expected_date: string | Date | null; product_name: string; quantity: string | number; received_quantity: string | number }[] = [];
  let purchaseWarehouses: { id: string; name: string }[] = [];
  if (profile.company_id && module === "purchases") {
    const [supplierResult, productResult, orderResult, warehouseResult] = await Promise.all([
      db.query("select id, name from public.suppliers where company_id = $1 order by name limit 500", [profile.company_id]),
      db.query("select id, name, sku, cost_price, currency from public.products where company_id = $1 and is_active = true order by name limit 500", [profile.company_id]),
      db.query("select po.id, po.order_number, po.status, po.total, po.currency, po.order_date, po.expected_date, s.name as supplier_name, p.name as product_name, poi.quantity, poi.received_quantity from public.purchase_orders po left join public.suppliers s on s.id = po.supplier_id and s.company_id = po.company_id join public.purchase_order_items poi on poi.company_id=po.company_id and poi.purchase_order_id=po.id left join public.products p on p.id=poi.product_id and p.company_id=po.company_id where po.company_id = $1 order by po.created_at desc limit 100", [profile.company_id]),
      db.query("select id,name from public.warehouses where company_id=$1 order by name",[profile.company_id]),
    ]);
    purchaseSuppliers = supplierResult.rows as typeof purchaseSuppliers;
    purchaseProducts = productResult.rows as typeof purchaseProducts;
    purchaseOrders = orderResult.rows as typeof purchaseOrders;
    purchaseWarehouses = warehouseResult.rows as typeof purchaseWarehouses;
  }
  const financeCanWrite = ["owner", "admin", "manager", "finance"].includes(profile.role);
  let financeTransactions: { id: string; transaction_type: string; category: string; description: string; amount: string | number; currency: string; payment_method: string | null; transaction_date: string | Date; status: string }[] = [];
  let financeSummary = { income: 0, expense: 0 };
  if (profile.company_id && module === "finance") {
    const [transactionResult, summaryResult] = await Promise.all([
      db.query("select id, transaction_type, category, description, amount, currency, payment_method, transaction_date, status from public.finance_transactions where company_id = $1 order by transaction_date desc, created_at desc limit 100", [profile.company_id]),
      db.query("select coalesce(sum(amount) filter (where transaction_type = 'income' and status = 'posted'),0) as income, coalesce(sum(amount) filter (where transaction_type = 'expense' and status = 'posted'),0) as expense from public.finance_transactions where company_id = $1", [profile.company_id]),
    ]);
    financeTransactions = transactionResult.rows as typeof financeTransactions;
    financeSummary = { income: Number(summaryResult.rows[0]?.income ?? 0), expense: Number(summaryResult.rows[0]?.expense ?? 0) };
  }

  const employeesCanWrite = ["owner", "admin", "manager"].includes(profile.role);
  const payrollCanWrite = ["owner", "admin", "manager", "finance"].includes(profile.role);
  const payrollCanPay = ["owner", "admin", "finance"].includes(profile.role);
  let employees: { id: string; employee_number: string; full_name: string; email: string | null; job_title: string | null; department: string | null; employment_status: string; base_salary: string | number; hire_date: string | Date | null }[] = [];
  let leaveRequests: {id:string;employee_name:string;leave_type:string;start_date:string|Date;end_date:string|Date;reason:string|null;status:string}[] = [];
  let payrollRuns: {id:string;period_month:string|Date;status:string;employee_count:number|string;total:string|number}[] = [];
  let attendanceRecords: {id:string;employee_name:string;attendance_date:string|Date;status:string;check_in:string|Date|null;check_out:string|Date|null;notes:string|null}[] = [];
  if (profile.company_id && module === "employees") {
    const [employeeResult,leaveResult,payrollResult,attendanceResult] = await Promise.all([
      db.query("select id, employee_number, full_name, email, job_title, department, employment_status, base_salary, hire_date from public.employees where company_id = $1 order by created_at desc limit 200", [profile.company_id]),
      db.query("select l.id,e.full_name as employee_name,l.leave_type,l.start_date,l.end_date,l.reason,l.status from public.employee_leave_requests l join public.employees e on e.id=l.employee_id and e.company_id=l.company_id where l.company_id=$1 order by l.created_at desc limit 100",[profile.company_id]),
      db.query("select r.id,r.period_month,r.status,count(i.id)::int as employee_count,coalesce(sum(i.net_pay),0) as total from public.payroll_runs r left join public.payroll_items i on i.company_id=r.company_id and i.payroll_run_id=r.id where r.company_id=$1 group by r.id order by r.period_month desc limit 24",[profile.company_id]),
      db.query("select a.id,e.full_name as employee_name,a.attendance_date,a.status,a.check_in,a.check_out,a.notes from public.attendance_records a join public.employees e on e.id=a.employee_id and e.company_id=a.company_id where a.company_id=$1 order by a.attendance_date desc,a.created_at desc limit 100",[profile.company_id]),
    ]);
    employees = employeeResult.rows as typeof employees;
    leaveRequests = leaveResult.rows as typeof leaveRequests;
    payrollRuns = payrollResult.rows as typeof payrollRuns;
    attendanceRecords = attendanceResult.rows as typeof attendanceRecords;
  }
  const invoicingCanWrite = ["owner", "admin", "manager", "sales"].includes(profile.role);
  let invoiceCustomers: { id: string; name: string }[] = [];
  let invoiceProducts: { id: string; name: string; sku: string | null; sale_price: string | number; currency:string }[] = [];
  let invoices: { id: string; invoice_number: string; customer_name: string | null; status: string; total: string | number; paid_total: string | number; currency: string; issue_date: string | Date; due_date: string | Date | null }[] = [];
  if (profile.company_id && module === "invoicing") {
    const [customerResult, productResult, invoiceResult] = await Promise.all([
      db.query("select id, name from public.customers where company_id = $1 order by name limit 500", [profile.company_id]),
      db.query("select id,name,sku,sale_price,currency from public.products where company_id=$1 and is_active=true and sale_price is not null union all select id,name,service_code as sku,sale_price,currency from public.services where company_id=$1 and is_active=true and sale_price is not null order by name limit 500", [profile.company_id]),
      db.query("select i.id, i.invoice_number, i.status, i.total, i.paid_total, i.currency, i.issue_date, i.due_date, c.name as customer_name from public.invoices i left join public.customers c on c.id = i.customer_id and c.company_id = i.company_id where i.company_id = $1 order by i.created_at desc limit 100", [profile.company_id]),
    ]);
    invoiceCustomers = customerResult.rows as typeof invoiceCustomers;
    invoiceProducts = productResult.rows as typeof invoiceProducts;
    invoices = invoiceResult.rows as typeof invoices;
  }
  const accountingCanWrite = ["owner", "admin", "manager", "finance"].includes(profile.role);
  let accountingEntries: { id: string; entry_number: string; entry_date: string | Date; description: string; debit_account: string; credit_account: string; amount: string | number; status: string }[] = [];
  let accountingAccounts: { id: string; account_code: string; account_name: string; account_type: string }[] = [];
  if (profile.company_id && module === "accounting") {
    const [entryResult, accountResult] = await Promise.all([
      db.query("select id, entry_number, entry_date, description, debit_account, credit_account, amount, status from public.accounting_entries where company_id = $1 order by entry_date desc, created_at desc limit 200", [profile.company_id]),
      db.query("select id, account_code, account_name, account_type from public.accounting_accounts where company_id = $1 and is_active = true order by account_code limit 500", [profile.company_id]),
    ]);
    accountingEntries = entryResult.rows as typeof accountingEntries;
    accountingAccounts = accountResult.rows as typeof accountingAccounts;
  }

  const canWrite = ["owner", "admin", "manager"].includes(profile.role) || (["customers", "products"].includes(module) && profile.role === "sales");
  return (
    <main className="min-h-screen bg-slate-50 p-5 md:p-10">
      <div className="mx-auto max-w-5xl">
        <header className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <Link href="/dashboard" className="text-sm font-semibold text-blue-700">← Área de gestão</Link>
            <h1 className="mt-3 text-3xl font-bold text-slate-900">{selected.icon} {selected.title}</h1>
            <p className="mt-2 text-sm text-slate-600">{selected.description}</p>
          </div>
          <SignOutButton />
        </header>

        {!profile.company_id ? (
          <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-950">Associação à empresa pendente</h2>
            <p className="mt-2 text-sm text-amber-900">A conta está autenticada, mas ainda não tem uma empresa associada. Um administrador deve provisionar o perfil antes de ativar operações.</p>
          </section>
        ) : module === "inventory" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Operação de inventário guardada com sucesso.</p>}
            <InventoryPanel products={inventoryProducts} warehouses={inventoryWarehouses} balances={inventoryBalances} canWrite={inventoryCanWrite} />
          </>
        ) : module === "sales" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Cotação guardada com sucesso.</p>}
            <SalesPanel customers={salesCustomers} products={salesProducts} canWrite={salesCanWrite} />

            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div><h2 className="text-lg font-semibold text-slate-900">Pedidos recebidos pelo catálogo</h2><p className="mt-1 text-sm text-slate-500">Pedidos públicos associados exclusivamente à empresa desta sessão.</p></div>
                <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-800">{publicQuotationRequests.length} pedidos</span>
              </div>
              {publicQuotationRequests.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem pedidos públicos associados a esta empresa.</p> : (
                <div className="mt-4 space-y-4">
                  {publicQuotationRequests.map((request) => (
                    <article key={request.id} className="rounded-xl border border-slate-200 p-4">
                      <div className="flex flex-wrap items-start justify-between gap-3">
                        <div><p className="font-semibold text-slate-900">{request.reference} · {request.company_name}</p><p className="mt-1 text-sm text-slate-600">{request.contact_name} · {request.email} · {request.phone}</p><p className="text-xs text-slate-500">NIF: {request.tax_number || "Não indicado"} · {new Date(request.created_at).toLocaleString("pt-AO")}</p></div>
                        <span className="rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold capitalize">{({pending:"Pendente",reviewing:"Em análise",quoted:"Cotado",accepted:"Aceite",rejected:"Recusado",cancelled:"Cancelado"} as Record<string,string>)[request.status] || request.status}</span>
                      </div>
                      <ul className="mt-3 grid gap-1 text-sm text-slate-700 sm:grid-cols-2">{request.items.map((item,index)=><li key={index}>• {item.product_name} ({item.product_code}) — {item.quantity} un.</li>)}</ul>
                      {request.notes && <p className="mt-3 rounded-lg bg-slate-50 p-3 text-sm text-slate-600">Observações: {request.notes}</p>}
                      {salesCanWrite && ["pending","reviewing","quoted"].includes(request.status) && <form action={updatePublicQuotationRequestStatus} className="mt-3 flex flex-wrap items-center gap-2"><input type="hidden" name="request_id" value={request.id}/><label className="text-xs font-medium text-slate-600" htmlFor={`status-${request.id}`}>Atualizar estado</label><select id={`status-${request.id}`} name="status" defaultValue={request.status === "pending" ? "reviewing" : request.status === "reviewing" ? "quoted" : "accepted"} className="rounded-lg border border-slate-300 px-3 py-2 text-sm"><option value="reviewing">Em análise</option><option value="quoted">Cotado</option><option value="accepted">Aceite</option><option value="rejected">Recusado</option><option value="cancelled">Cancelado</option></select><button className="rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white">Guardar estado</button></form>}
                    </article>
                  ))}
                </div>
              )}
              <p className="mt-4 text-xs text-slate-500">Um pedido de cotação não é convertido automaticamente em encomenda ou fatura. A equipa comercial deve validar os artigos, preços e condições antes de criar uma cotação formal.</p>
            </section>
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Histórico de cotações</h2>
              {quotes.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem cotações nesta empresa.</p> : <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">N.º</th><th className="py-3 pr-4">Cliente</th><th className="py-3 pr-4">Estado</th><th className="py-3 pr-4">Data</th><th className="py-3 text-right">Total</th></tr></thead><tbody className="divide-y divide-slate-100">{quotes.map((quote) => <tr key={quote.id}><td className="py-3 pr-4 font-medium text-slate-900">{quote.quote_number}</td><td className="py-3 pr-4">{quote.customer_name || "Cliente removido"}</td><td className="py-3 pr-4"><span className="capitalize">{quote.status === "draft" ? "Rascunho" : quote.status}</span>{salesCanWrite && ["draft","sent"].includes(quote.status) && <form action={updateQuoteStatus} className="mt-2 flex flex-wrap gap-1"><input type="hidden" name="quote_id" value={quote.id}/>{quote.status==="draft"&&<button name="status" value="sent" className="rounded border px-2 py-1 text-xs">Marcar enviada</button>}<button name="status" value="accepted" className="rounded border border-emerald-300 px-2 py-1 text-xs text-emerald-800">Aceitar</button><button name="status" value="rejected" className="rounded border border-rose-300 px-2 py-1 text-xs text-rose-800">Rejeitar</button></form>}{salesCanWrite && quote.status==="accepted" && <form action={convertQuoteToSalesOrder} className="mt-2"><input type="hidden" name="quote_id" value={quote.id}/><button className="rounded bg-blue-700 px-2 py-1 text-xs text-white">Converter em encomenda</button></form>}</td><td className="py-3 pr-4">{new Date(quote.created_at).toLocaleDateString("pt-AO")}</td><td className="py-3 text-right font-semibold">{Number(quote.total).toLocaleString("pt-AO", { minimumFractionDigits: 2 })} {quote.currency}</td></tr>)}</tbody></table></div>}
            </section>
            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Encomendas de venda</h2>
              {salesOrders.length===0?<p className="mt-4 text-sm text-slate-500">Ainda não existem encomendas de venda.</p>:<div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Número</th><th className="py-3 pr-4">Cliente</th><th className="py-3 pr-4">Estado</th><th className="py-3 pr-4">Data</th><th className="py-3 text-right">Total</th><th className="py-3">Expedição</th></tr></thead><tbody className="divide-y divide-slate-100">{salesOrders.map(order=><tr key={order.id}><td className="py-3 pr-4 font-medium">{order.order_number}</td><td className="py-3 pr-4">{order.customer_name||"Cliente removido"}</td><td className="py-3 pr-4 capitalize">{order.status==="confirmed"?"Confirmada":order.status==="fulfilled"?"Expedida":order.status}</td><td className="py-3 pr-4">{new Date(order.order_date).toLocaleDateString("pt-AO")}</td><td className="py-3 text-right font-semibold">{Number(order.total).toLocaleString("pt-AO",{minimumFractionDigits:2})} {order.currency}</td><td className="py-3">{salesFulfillCanWrite&&["confirmed","processing"].includes(order.status)&&<form action={fulfillSalesOrder} className="grid gap-1"><input type="hidden" name="sales_order_id" value={order.id}/><select name="warehouse_id" className="rounded border border-slate-300 px-2 py-1 text-xs"><option value="">Stock sem armazém atribuído</option>{salesWarehouses.map(w=><option key={w.id} value={w.id}>{w.name}</option>)}</select><button className="rounded bg-emerald-700 px-2 py-1 text-xs text-white">Expedir e baixar stock</button></form>}</td></tr>)}</tbody></table></div>}
            </section>
          </>
        ) : module === "purchases" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Encomenda de compra registada com sucesso.</p>}
            <div className="mt-6"><Link href="/dashboard/supplier-offers" className="inline-flex items-center rounded-lg border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-800 hover:bg-orange-100">Comparar propostas de fornecedores →</Link><p className="mt-2 text-xs text-slate-500">Registe cotações internacionais, transporte, Incoterms, MOQ e prazos antes de aprovar uma compra.</p></div>
            <div className="mt-6"><Link href="/dashboard/import-logistics" className="inline-flex items-center rounded-lg border border-orange-300 bg-orange-50 px-4 py-2.5 text-sm font-bold text-orange-800 hover:bg-orange-100">Acompanhar logística e importação →</Link><p className="mt-2 text-xs text-slate-500">Registe expedições, tracking, datas previstas e custos de transporte, seguro, alfândega e manuseamento.</p></div>
            <div className="mt-3"><Link href="/dashboard/goods-receipts" className="inline-flex items-center rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100">Registar receção de mercadorias →</Link><p className="mt-2 text-xs text-slate-500">Conferir quantidades, registar guias e atualizar o stock a partir das encomendas.</p></div>
            <PurchasesPanel suppliers={purchaseSuppliers} products={purchaseProducts} orders={purchaseOrders} warehouses={purchaseWarehouses} canWrite={purchasingCanWrite} canReceive={purchaseReceiveCanWrite} action={createPurchaseOrder} receiveAction={receivePurchaseOrder} />
          </>
        ) : module === "finance" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Movimento financeiro registado com sucesso.</p>}
            <FinancePanel transactions={financeTransactions} summary={financeSummary} canWrite={financeCanWrite} action={createFinanceTransaction} />
          </>
        ) : module === "reports" ? (
          <ReportsPanel companyId={profile.company_id} />
        ) : module === "employees" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Colaborador registado com sucesso.</p>}
            <EmployeesPanel employees={employees} leaves={leaveRequests} payrollRuns={payrollRuns} canWrite={employeesCanWrite} canPayroll={payrollCanWrite} canPay={payrollCanPay} action={createEmployee} updateAction={updateEmployeeStatus} leaveAction={createLeaveRequest} reviewLeaveAction={reviewLeaveRequest} payrollAction={savePayrollItem} approvePayrollAction={approvePayrollRun} payPayrollAction={payPayrollRun} attendance={attendanceRecords} attendanceAction={saveAttendanceRecord} />
          </>
        ) : module === "invoicing" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Operação de faturação registada com sucesso.</p>}
            <InvoicingPanel customers={invoiceCustomers} products={invoiceProducts} invoices={invoices} canWrite={invoicingCanWrite} action={createInvoice} issueAction={issueInvoice} paymentAction={registerInvoicePayment} />
          </>
        ) : module === "accounting" ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Lançamento contabilístico registado com sucesso.</p>}
            <AccountingPanel entries={accountingEntries} accounts={accountingAccounts} canWrite={accountingCanWrite} action={createAccountingEntry} accountAction={createAccountingAccount} />
          </>
        ) : operational ? (
          <>
            {query.saved === "1" && <p role="status" className="mt-6 rounded-lg border border-green-200 bg-green-50 p-3 text-sm text-green-800">Registo criado com sucesso.</p>}
            <section className="mt-8 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <h2 className="text-lg font-semibold text-slate-900">Novo registo</h2>
              {!canWrite && <p className="mt-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-900">O seu perfil não tem permissão para criar registos neste módulo. Contacte o administrador da empresa.</p>}
              {canWrite && <>
              {module === "customers" && <form action={createCustomer} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field name="name" label="Nome do cliente" required />
                <Field name="email" label="E-mail" type="email" />
                <Field name="phone" label="Telefone / WhatsApp" />
                <Field name="tax_number" label="NIF" />
                <Field name="address" label="Morada" />
                <Field name="notes" label="Observações" />
                <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2">Guardar cliente</button>
              </form>}
              {module === "suppliers" && <form action={createSupplier} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field name="name" label="Nome do fornecedor / fábrica" required />
                <Field name="country" label="País" defaultValue="Angola" />
                <Field name="email" label="E-mail comercial" type="email" />
                <Field name="phone" label="Telefone / WhatsApp" />
                <Field name="website" label="Website (HTTPS)" type="url" />
                <Field name="tax_number" label="NIF / identificação fiscal" />
                <Field name="address" label="Morada" />
                <Field name="product_categories" label="Categorias (separadas por vírgulas)" />
                <label className="grid gap-1 text-sm font-medium text-slate-700">Estado da parceria<select name="partnership_status" defaultValue="prospect" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="prospect">Potencial fornecedor</option><option value="contacted">Contactado</option><option value="qualified">Qualificado</option><option value="negotiation">Em negociação</option><option value="active">Fornecedor ativo</option><option value="inactive">Inativo</option><option value="blocked">Bloqueado</option></select></label>
                <Field name="next_follow_up_at" label="Próximo acompanhamento" type="date" />
                <div className="sm:col-span-2"><Field name="notes" label="Observações comerciais / condições" /></div>
                <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2">Guardar fornecedor</button>
              </form>}
              {module === "products" && <form action={createProduct} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field name="name" label="Nome do produto / serviço" required />
                <Field name="sku" label="Referência / SKU" />
                <Field name="category" label="Categoria" />
                <Field name="unit" label="Unidade (un, kg, m...)" defaultValue="un" required />
                <Field name="cost_price" label="Preço de custo na moeda de origem" type="number" step="0.01" defaultValue="0" />
                <label className="grid gap-1 text-sm font-medium text-slate-700">Moeda<select name="currency" defaultValue="AOA" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option>AOA</option><option>USD</option><option>EUR</option><option>CNY</option><option>TRY</option><option>ZAR</option><option>GBP</option><option>BRL</option><option>AED</option><option>CAD</option><option>CHF</option></select></label>
                <label className="grid gap-1 text-sm font-medium text-slate-700">Fornecedor<select name="supplier_id" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option value="">Sem fornecedor associado</option>{productSuppliers.map((supplier)=><option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}</select></label>
                <input type="hidden" name="markup_percent" value="25" />
                <Field name="source_document" label="Documento de origem" />
                <Field name="pricing_basis" label="Base do preço / Incoterm / encargos" />
                <Field name="manufacturer" label="Fabricante / marca" />
                <Field name="product_origin" label="País de origem / fabricação" />
                <Field name="image_url" label="URL da fotografia do produto (HTTPS)" />
                <Field name="video_url" label="URL do vídeo demonstrativo (HTTPS)" />
                <div className="sm:col-span-2"><Field name="description" label="Descrição" /></div>
                <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-900 sm:col-span-2">O ERP mantém o custo na moeda original e calcula o preço de venda em AOA com taxa aprovada e acréscimo fixo de 25%. Adicione a fotografia real, fabricante e vídeo demonstrativo.</p>
                <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-800 sm:col-span-2">Guardar produto com margem</button>
              </form>}
              </>}
            </section>

            <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="text-lg font-semibold text-slate-900">Registos existentes</h2>
                <span className="text-xs text-slate-500">Até 100 registos recentes</span>
              </div>
              {records.length === 0 ? <p className="mt-4 text-sm text-slate-500">Ainda não existem registos nesta empresa.</p> : (
                <div className="mt-4 overflow-x-auto">
                  <table className="w-full min-w-[520px] text-left text-sm">
                    <thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Nome</th><th className="py-3 pr-4">{module === "products" ? "Referência / fornecedor" : module === "suppliers" ? "Estado comercial" : "E-mail"}</th><th className="py-3 pr-4">{module === "products" ? "Custo original → venda AOA" : module === "suppliers" ? "Próximo contacto" : "Telefone"}</th>{module === "products" && <th className="py-3 pr-4">Fotografia / vídeo</th>}</tr></thead>
                    <tbody className="divide-y divide-slate-100">{records.map((record) => <tr key={record.id}><td className="py-3 pr-4 font-medium text-slate-900">{record.name}{module === "suppliers" && record.country ? <span className="mt-1 block text-xs font-normal text-slate-500">{record.country}</span> : null}</td><td className="py-3 pr-4 text-slate-600">{module === "products" ? <>{record.sku || "—"}<span className="block text-xs text-slate-500">{record.supplier_name || "Fornecedor não associado"}</span></> : module === "suppliers" ? supplierStatusLabels[record.partnership_status || "prospect"] || "Potencial" : record.email || "—"}</td><td className="py-3 pr-4 text-slate-600">{module === "products" ? <><span className="block">{Number(record.cost_price || 0).toLocaleString("pt-AO")} {record.currency||"AOA"} → {record.sale_price_aoa == null ? "Sob orçamento" : Number(record.sale_price_aoa).toLocaleString("pt-AO") + " AOA"}</span><span className="block text-xs text-slate-500">{record.fx_rate_to_aoa ? "Câmbio: "+Number(record.fx_rate_to_aoa).toLocaleString("pt-AO")+" AOA · "+(record.fx_rate_date||"") : "Taxa cambial por validar"}</span><span className="block text-xs text-emerald-700">+{Number(record.markup_percent || 25)}% {record.price_is_estimate ? "· preço de referência" : ""}</span></> : module === "suppliers" ? record.next_follow_up_at ? new Date(record.next_follow_up_at).toLocaleDateString("pt-AO") : "Não agendado" : record.phone || "—"}</td>{module === "products" && <td className="py-3 pr-4 text-xs">{record.image_url ? <a href={record.image_url} target="_blank" rel="noreferrer" className="font-semibold text-blue-700">Ver fotografia ↗</a> : <a href={`https://www.google.com/search?tbm=isch&q=${encodeURIComponent(record.name+" produto")}`} target="_blank" rel="noreferrer" className="font-semibold text-blue-700">Pesquisar imagem ↗</a>}{record.video_url&&<a href={record.video_url} target="_blank" rel="noreferrer" className="mt-1 block text-blue-700">Vídeo ↗</a>}</td>}</tr>)}</tbody>
                  </table>
                </div>
              )}
            </section>
            {module === "products" && <>
              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Novo serviço</h2>
                {canWrite ? <form action={createService} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field name="service_code" label="Código do serviço"/>
                  <Field name="name" label="Nome do serviço" required/>
                  <Field name="category" label="Área / categoria" required/>
                  <Field name="unit" label="Unidade (serviço, visita, obra...)" defaultValue="serviço"/>
                  <Field name="cost_price" label="Custo base (deixar vazio se ainda não calculado)" type="number" step="0.01"/>
                  <label className="grid gap-1 text-sm font-medium text-slate-700">Moeda<select name="currency" className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal"><option>AOA</option><option>USD</option><option>EUR</option><option>CNY</option><option>TRY</option><option>ZAR</option><option>GBP</option><option>BRL</option><option>AED</option><option>CAD</option><option>CHF</option></select></label>
                  <div className="sm:col-span-2"><Field name="description" label="Descrição"/>
                  <Field name="image_url" label="Fotografia do serviço (HTTPS)"/>
                  <Field name="video_url" label="Vídeo demonstrativo (HTTPS)"/></div>
                  <p className="rounded-lg bg-blue-50 p-3 text-xs text-blue-900 sm:col-span-2">A margem de 25% fica configurada. O preço de venda só aparece quando o custo real da mão de obra, deslocação, materiais e outros recursos for preenchido.</p>
                  <button className="rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white sm:col-span-2">Guardar serviço</button>
                </form> : <p className="mt-3 text-sm text-slate-500">Sem permissão para criar serviços.</p>}
              </section>
              <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Serviços registados ({serviceRows.length})</h2>
                {serviceRows.length ? <div className="mt-4 overflow-x-auto"><table className="w-full text-left text-sm"><thead className="border-b text-xs uppercase text-slate-500"><tr><th className="py-3 pr-4">Serviço</th><th className="py-3 pr-4">Categoria</th><th className="py-3 pr-4">Custo</th><th className="py-3 pr-4">Venda AOA (+25%)</th></tr></thead><tbody className="divide-y">{serviceRows.map((service)=><tr key={service.id}><td className="py-3 pr-4 font-medium">{service.name}<span className="block text-xs text-slate-500">{service.service_code || service.unit}</span></td><td className="py-3 pr-4">{service.category}</td><td className="py-3 pr-4">{service.cost_price === null ? "Por calcular" : Number(service.cost_price).toLocaleString("pt-AO")} {service.currency}</td><td className="py-3 pr-4 font-semibold">{service.sale_price_aoa === null ? "Aguardar taxa / custo" : Number(service.sale_price_aoa).toLocaleString("pt-AO")} AOA</td></tr>)}</tbody></table></div> : <p className="mt-4 text-sm text-slate-500">Ainda não existem serviços.</p>}
              </section>
            </>}
          </>
        ) : (
          <section className="mt-8 rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-950">Módulo em preparação</h2>
            <p className="mt-2 text-sm leading-6 text-amber-900">A navegação está disponível, mas as operações ainda não foram ativadas. Estamos a concluir as regras de negócio, os fluxos de aprovação e os testes de segurança antes de permitir movimentos de stock, encomendas e lançamentos financeiros.</p>
          </section>
        )}

        <nav aria-label="Módulos do ERP" className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Object.entries(modules).map(([key, item]) => <Link key={key} href={`/dashboard/${key}`} aria-current={key === module ? "page" : undefined} className={`rounded-xl border p-4 transition hover:border-blue-300 hover:bg-blue-50 ${key === module ? "border-blue-400 bg-blue-50" : "border-slate-200 bg-white"}`}>
            <span className="text-lg">{item.icon}</span><span className="mt-2 block font-semibold text-slate-900">{item.title}</span><span className="mt-1 block text-xs leading-5 text-slate-500">{item.description}</span>
          </Link>)}
        </nav>
      </div>
    </main>
  );
}

function Field({ name, label, type = "text", required = false, defaultValue, step }: { name: string; label: string; type?: string; required?: boolean; defaultValue?: string; step?: string }) {
  return <label className="grid gap-1 text-sm font-medium text-slate-700">{label}<input name={name} type={type} required={required} defaultValue={defaultValue} step={step} className="rounded-lg border border-slate-300 px-3 py-2.5 font-normal outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100" /></label>;
}
