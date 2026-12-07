import { CLIENT_BACKEND } from "./misc";
import type { PendingOrder } from "@/lib/utils/pendingOrders";

export interface PaidOrder {
  customOrderId: string;
  cdk: string;
  expired_at?: string;
  is_renewal: boolean;
}

export async function queryPaidOrder(
  order: PendingOrder,
  signal: AbortSignal,
  queryKey: "custom_order_id" | "order_id" = "custom_order_id"
): Promise<PaidOrder | null> {
  const params = new URLSearchParams({ [queryKey]: order.customOrderId });
  const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/query?${params}`, {
    cache: "no-store",
    signal,
  });
  if (!response.ok) return null;
  const { code, data } = await response.json();
  if (code !== 0 || typeof data?.cdk !== "string" || !data.cdk.trim()) return null;
  return {
    customOrderId: order.customOrderId,
    is_renewal: order.isRenewal,
    cdk: data.cdk,
    expired_at: data.expired_at,
  };
}
