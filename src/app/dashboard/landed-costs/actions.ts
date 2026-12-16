"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";

const schema = z.object({
  shipment_id: z.string().uuid(),
  purchase_currency_rate_to_aoa: z.coerce.number().positive().max(1_000_000_000),
  shipment_currency_rate_to_aoa: z.coerce.number().positive().max(1_000_000_000),
});

export async function approveLandedCost(formData: FormData) {
  const input = schema.safeParse({
    shipment_id: formData.get("shipment_id"),
    purchase_currency_rate_to_aoa: formData.get("purchase_currency_rate_to_aoa"),
    shipment_currency_rate_to_aoa: formData.get("shipment_currency_rate_to_aoa"),
  });
  if (!input.success) throw new Error("Indique taxas de câmbio válidas e superiores a zero.");

  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) redirect("/login");
  const profileResult = await db.query(
    "select company_id, role, is_active from public.profiles where user_id=$1 limit 1",
    [session.user.id],
  );
  const profile = profileResult.rows[0] as { company_id: string | null; role: string; is_active: boolean } | undefined;
  if (!profile?.is_active || !profile.company_id || !["owner", "admin", "manager", "finance"].includes(profile.role)) {
    throw new Error("Sem permissões para aprovar custos de importação.");
  }

  const client = await db.connect();
  try {
    await client.query("begin");
    const shipmentResult = await client.query(
      `select sh.id, sh.purchase_order_id, sh.currency::text shipment_currency,
        sh.freight_cost, sh.insurance_cost, sh.customs_cost, sh.local_handling_cost,
        po.currency::text purchase_currency, po.status order_status
       from public.import_shipments sh
       join public.purchase_orders po on po.id=sh.purchase_order_id and po.company_id=sh.company_id
       where sh.id=$1 and sh.company_id=$2 and sh.status <> 'cancelled'
       for update of sh, po`,
      [input.data.shipment_id, profile.company_id],
    );
    if (shipmentResult.rowCount !== 1) throw new Error("Expedição não encontrada nesta empresa.");
    const shipment = shipmentResult.rows[0] as {
      id: string; purchase_order_id: string; shipment_currency: string; purchase_currency: string;
      freight_cost: string | number; insurance_cost: string | number; customs_cost: string | number;
      local_handling_cost: string | number; order_status: string;
    };
    const existing = await client.query(
      "select id from public.import_landed_cost_reviews where company_id=$1 and shipment_id=$2",
      [profile.company_id, shipment.id],
    );
    if (existing.rowCount) throw new Error("O custo desta expedição já foi aprovado. Não é permitido aplicar o custo duas vezes.");

    await client.query("select id from public.purchase_order_items where company_id=$1 and purchase_order_id=$2 for update", [profile.company_id, shipment.purchase_order_id]);
    const lineResult = await client.query(
      `select poi.id, poi.product_id, poi.quantity, poi.received_quantity, poi.unit_cost,
        coalesce(poi.line_total, poi.quantity * poi.unit_cost) line_value,
        coalesce(sum(gri.quantity_received) filter (where gri.condition='good'),0) good_quantity,
        coalesce(sum(gri.quantity_received),0) total_received
       from public.purchase_order_items poi
       left join public.goods_receipt_items gri
         on gri.purchase_order_item_id=poi.id and gri.company_id=poi.company_id
       where poi.company_id=$1 and poi.purchase_order_id=$2
       group by poi.id
       order by poi.id`,
      [profile.company_id, shipment.purchase_order_id],
    );
    if (!lineResult.rowCount) throw new Error("A encomenda não contém linhas de produtos.");
    const lines = lineResult.rows as Array<{
      id: string; product_id: string | null; quantity: string | number;
      received_quantity: string | number; unit_cost: string | number;
      line_value: string | number; good_quantity: string | number; total_received: string | number;
    }>;
    if (lines.some((line) => Number(line.total_received) < Number(line.quantity))) {
      throw new Error("A encomenda ainda não foi totalmente recebida. Conclua as receções antes de aprovar o custo posto.");
    }

    const purchaseRate = input.data.purchase_currency_rate_to_aoa;
    const shipmentRate = input.data.shipment_currency_rate_to_aoa;
    const orderValueAoa = lines.reduce((sum, line) => sum + Number(line.line_value) * purchaseRate, 0);
    const logisticsAoa = (
      Number(shipment.freight_cost) + Number(shipment.insurance_cost) +
      Number(shipment.customs_cost) + Number(shipment.local_handling_cost)
    ) * shipmentRate;
    if (orderValueAoa <= 0) throw new Error("O valor total da encomenda deve ser superior a zero para distribuir os custos.");

    const reviewResult = await client.query(
      `insert into public.import_landed_cost_reviews
       (company_id, shipment_id, purchase_currency_rate_to_aoa, shipment_currency_rate_to_aoa, status, created_by)
       values ($1,$2,$3,$4,'approved',$5) returning id`,
      [profile.company_id, shipment.id, purchaseRate, shipmentRate, session.user.id],
    );
    const reviewId = reviewResult.rows[0].id as string;

    const productGroups = new Map<string, { received: number; cost: number }>();
    for (const line of lines) {
      const lineValueAoa = Number(line.line_value) * purchaseRate;
      const allocated = logisticsAoa * lineValueAoa / orderValueAoa;
      const goodQty = Number(line.good_quantity);
      const landedUnit = (Number(line.unit_cost) * purchaseRate) + allocated / Number(line.quantity);
      let previousCost: number | null = null;
      let newAverage: number | null = null;
      if (line.product_id && goodQty > 0) {
        const productResult = await client.query(
          "select cost_price from public.products where id=$1 and company_id=$2 for update",
          [line.product_id, profile.company_id],
        );
        if (productResult.rowCount !== 1) throw new Error("Produto associado à linha não encontrado na empresa.");
        previousCost = Number(productResult.rows[0].cost_price);
        const group = productGroups.get(line.product_id) ?? { received: 0, cost: 0 };
        group.received += goodQty;
        group.cost += landedUnit * goodQty;
        productGroups.set(line.product_id, group);
      }
      await client.query(
        `insert into public.import_landed_cost_allocations
         (company_id, review_id, purchase_order_item_id, product_id, order_line_value_aoa,
          allocated_logistics_cost_aoa, good_received_quantity, landed_unit_cost_aoa,
          previous_average_cost_aoa, new_average_cost_aoa)
         values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)`,
        [profile.company_id, reviewId, line.id, line.product_id, lineValueAoa, allocated,
          goodQty, landedUnit, previousCost, null],
      );
    }

    for (const [productId, group] of productGroups) {
      const stockResult = await client.query(
        `select coalesce(sum(case when sm.movement_type='in' then sm.quantity when sm.movement_type='out' then -sm.quantity else 0 end),0) on_hand
         from public.stock_movements sm
         where sm.company_id=$1 and sm.product_id=$2
           and sm.created_at < (
             select min(gr.created_at)
             from public.goods_receipts gr
             join public.goods_receipt_items gri on gri.goods_receipt_id=gr.id and gri.company_id=gr.company_id
             where gr.company_id=$1 and gr.purchase_order_id=$3 and gri.product_id=$2
           )`,
        [profile.company_id, productId, shipment.purchase_order_id],
      );
      const oldOnHand = Math.max(0, Number(stockResult.rows[0].on_hand));
      const productResult = await client.query(
        "select cost_price from public.products where id=$1 and company_id=$2 for update",
        [productId, profile.company_id],
      );
      const previousCost = Number(productResult.rows[0].cost_price);
      const landedAverage = group.cost / group.received;
      const denominator = oldOnHand + group.received;
      const nextCost = denominator > 0
        ? ((oldOnHand * previousCost) + group.cost) / denominator
        : landedAverage;
      await client.query(
        "update public.products set cost_price=$1 where id=$2 and company_id=$3",
        [nextCost, productId, profile.company_id],
      );
      await client.query(
        "update public.import_landed_cost_allocations set new_average_cost_aoa=$1 where company_id=$2 and review_id=$3 and product_id=$4",
        [nextCost, profile.company_id, reviewId, productId],
      );
    }

    await client.query(
      `insert into public.audit_logs(company_id,actor_user_id,action,entity_type,entity_id,metadata)
       values($1,$2,'approve_landed_cost','import_landed_cost_review',$3,$4::jsonb)`,
      [profile.company_id, session.user.id, reviewId, JSON.stringify({
        shipment_id: shipment.id, purchase_currency: shipment.purchase_currency,
        shipment_currency: shipment.shipment_currency, purchase_rate_to_aoa: purchaseRate,
        shipment_rate_to_aoa: shipmentRate, logistics_cost_aoa: logisticsAoa,
        products_updated: productGroups.size,
      })],
    );
    await client.query("commit");
  } catch (error) {
    await client.query("rollback");
    throw error;
  } finally {
    client.release();
  }
  revalidatePath("/dashboard/landed-costs");
  revalidatePath("/dashboard/inventory");
  redirect("/dashboard/landed-costs?approved=1");
}
