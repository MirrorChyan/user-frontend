import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { addToast } from "@/components/AppToast";
import { queryPaidOrder, type PaidOrder } from "@/app/requests/order";
import type { PendingOrder } from "@/lib/utils/pendingOrders";

const POLL_INTERVAL = 1500;
// 不用马上触发查询
const FIRST_POLL_DELAY = 1200;
// 40 分钟仍未支付则刷新页面
const RELOAD_AFTER = 40 * 60 * 1000;

export function useOrderPolling(order: PendingOrder | undefined) {
  const t = useTranslations("Checkout");
  // 按订单号记录支付结果，未拿到当前订单的结果前都视为轮询中
  const [paidOrder, setPaidOrder] = useState<PaidOrder>();
  const orderInfo = paidOrder?.customOrderId === order?.customOrderId ? paidOrder : undefined;
  const isPolling = !!order && !orderInfo;
  const [renewingId, setRenewingId] = useState<string>();
  const renewingOrderId =
    isPolling && renewingId === order.customOrderId ? order.customOrderId : undefined;

  useEffect(() => {
    if (!order) return;

    const controller = new AbortController();
    let pollTimer: ReturnType<typeof setTimeout> | undefined;
    const reloadTimer = setTimeout(() => location.reload(), RELOAD_AFTER);

    // 上一次请求结束后再排下一次，避免慢请求堆积
    const poll = async () => {
      try {
        const result = await queryPaidOrder(order, controller.signal);
        if (controller.signal.aborted) return;
        if (result) {
          clearTimeout(reloadTimer);
          if (!("renewing" in result)) {
            setPaidOrder(result);
            return;
          }
          setRenewingId(order.customOrderId);
        }
      } catch {
        if (controller.signal.aborted) return;
        addToast({
          type: "warning",
          title: t("errorWithPollingOrder"),
        });
      }
      pollTimer = setTimeout(poll, POLL_INTERVAL);
    };

    pollTimer = setTimeout(poll, FIRST_POLL_DELAY);

    return () => {
      controller.abort();
      clearTimeout(pollTimer);
      clearTimeout(reloadTimer);
    };
  }, [order, t]);

  return { orderInfo, isPolling, renewingOrderId };
}
