import { CLIENT_BACKEND } from "./misc";
import type { PendingOrder } from "@/lib/utils/pendingOrders";

export interface BulkOrder {
  custom_order_id: string;
  buy_count: number;
  expired_at: string;
  plan: { title: string; group: string };
  items: {
    cdk: string;
    blocked: boolean;
    transferred: number;
    expired_at: string;
  }[];
}

export type PaidOrder =
  SinglePaidOrder | { customOrderId: string; is_renewal: false; bulk: BulkOrder };

export interface SinglePaidOrder {
  customOrderId: string;
  cdk: string;
  expired_at?: string;
  is_renewal: boolean;
}

// 已付款，但续期还没完成。此时后端不返回 CDK。
export interface RenewingOrder {
  renewing: true;
}

export async function queryPaidOrder(
  order: PendingOrder,
  signal: AbortSignal,
  queryKey: "custom_order_id" | "order_id" = "custom_order_id"
): Promise<PaidOrder | RenewingOrder | null> {
  const params = new URLSearchParams({ [queryKey]: order.customOrderId });
  const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/query?${params}`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) return null;
  const { ec, code, data } = await response.json();
  if (ec === 202) return { renewing: true };
  if (code !== 0) return null;
  // 已付款但尚未发出第一张码时，items 是空数组。
  if (Array.isArray(data?.items) && data.buy_count > 1) {
    return { customOrderId: order.customOrderId, is_renewal: false, bulk: data };
  }
  if (typeof data?.cdk !== "string" || !data.cdk.trim()) return null;
  return {
    customOrderId: order.customOrderId,
    is_renewal: order.isRenewal,
    cdk: data.cdk,
    expired_at: data.expired_at,
  };
}
