import { CLIENT_BACKEND } from "./misc";
import type { PendingOrder } from "@/lib/utils/pendingOrders";

export interface BulkOrder {
  custom_order_id: string;
  buy_count: number;
  checking: boolean;
  expired_at: string;
  plan: { title: string; group: string };
  items: {
    cdk: string;
    application: string;
    blocked: boolean;
    transferred: number;
    expired_at: string;
  }[];
}

export type PaidOrder = PendingOrder &
  ({ bulk: BulkOrder } | { bulk?: never; cdk: string; expired_at?: string });

async function fetchOrder(query: URLSearchParams, signal?: AbortSignal) {
  const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/query?${query}`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) return null;
  const { code, data } = await response.json();
  return code === 0 ? data : null;
}

export async function queryBulkOrder(
  customOrderId: string,
  signal?: AbortSignal
): Promise<BulkOrder> {
  const data = await fetchOrder(new URLSearchParams({ custom_order_id: customOrderId }), signal);
  if (!Array.isArray(data?.items)) throw new Error("Batch order unavailable");
  return data;
}

export async function queryPaidOrder(
  order: PendingOrder,
  signal: AbortSignal,
  queryKey: "custom_order_id" | "order_id" = "custom_order_id"
): Promise<PaidOrder | null> {
  const data = await fetchOrder(new URLSearchParams({ [queryKey]: order.customOrderId }), signal);
  if (Array.isArray(data?.items)) return { ...order, bulk: data };
  if (typeof data?.cdk !== "string" || !data.cdk.trim()) return null;
  return { ...order, cdk: data.cdk, expired_at: data.expired_at };
}
