"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useState } from "react";
import { queryPaidOrder, type PaidOrder } from "@/app/requests/order";
import AppDialog from "@/components/AppDialog";
import {
  getPendingOrders,
  hasPendingOrder,
  rememberPendingOrder,
  type PendingOrder,
} from "@/lib/utils/pendingOrders";

const ShowKeyInfo = dynamic(() => import("./ShowKeyInfo"));

// 从回到前台算起。慢请求跨过某个时间点时，跳过那次重试。
const RETRY_AT_MS = [3_000, 10_000, 30_000];

function currentReturnId() {
  return new URLSearchParams(window.location.search).get("payment_order");
}

function startRecovery(
  returnedOrderId: string | undefined,
  allowUnstoredReturn: boolean,
  onPaid: (order: PaidOrder) => void
) {
  const orders = getPendingOrders();
  const returned = orders.find(order => order.customOrderId === returnedOrderId);
  const priority =
    returned ??
    (allowUnstoredReturn && returnedOrderId
      ? { customOrderId: returnedOrderId, isRenewal: false }
      : orders[0]);
  if (!priority) return;
  const priorityId = priority.customOrderId;

  const requests = new Map<string, AbortController>();
  let stopped = false;
  const timers = RETRY_AT_MS.map(delay => setTimeout(() => void check(priority), delay));

  async function check(order: PendingOrder) {
    const id = order.customOrderId;
    const isReturn = id === returnedOrderId;
    // 换浏览器回跳且存储不可用时，仍可凭 URL 里的订单号取回 CDK。
    const pending = () => (isReturn && allowUnstoredReturn) || hasPendingOrder(id);
    if (stopped || requests.has(id) || !pending()) return;

    const request = new AbortController();
    requests.set(id, request);
    const timeout = setTimeout(() => request.abort(), 10_000);
    // order_id 支持后端向支付宝确认尚未入账的回跳订单。
    const result = await queryPaidOrder(
      order,
      request.signal,
      isReturn ? "order_id" : "custom_order_id"
    ).catch(() => null);
    clearTimeout(timeout);
    requests.delete(id);
    if (result && !stopped && pending()) {
      if (id === priorityId) timers.forEach(clearTimeout);
      onPaid(result);
    }
  }

  // 先取本次付款的结果，再依次查旧单。慢旧单不会推迟本次付款的重试。
  void (async () => {
    await check(priority);
    for (const order of orders) {
      if (stopped) return;
      if (order.customOrderId !== priorityId) await check(order);
    }
  })();

  return () => {
    stopped = true;
    timers.forEach(clearTimeout);
    requests.forEach(request => request.abort());
  };
}

export default function PendingOrderRecovery({ returnedOrderId }: { returnedOrderId?: string }) {
  const t = useTranslations("Checkout");
  const [paidOrders, setPaidOrders] = useState<PaidOrder[]>([]);
  const paidOrder = paidOrders[0];

  useEffect(() => {
    let allowUnstoredReturn = false;
    if (
      returnedOrderId &&
      currentReturnId() === returnedOrderId &&
      !hasPendingOrder(returnedOrderId)
    ) {
      rememberPendingOrder({ customOrderId: returnedOrderId, isRenewal: false });
      allowUnstoredReturn = !hasPendingOrder(returnedOrderId);
    }
    let stop: (() => void) | undefined;
    function onVisibilityChange() {
      stop?.();
      if (document.visibilityState !== "visible") return;
      const id = currentReturnId() === returnedOrderId ? returnedOrderId : undefined;
      stop = startRecovery(id, allowUnstoredReturn, result => {
        setPaidOrders(queue =>
          queue.some(order => order.customOrderId === result.customOrderId)
            ? queue
            : [...queue, result]
        );
      });
    }
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop?.();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [returnedOrderId]);

  if (!paidOrder) return null;
  function showNextOrder() {
    // 等待上一个弹窗关闭期间，其他标签页可能已经展示了队列中的 CDK。
    const remaining = new Set(getPendingOrders().map(order => order.customOrderId));
    if (returnedOrderId && returnedOrderId === currentReturnId()) remaining.add(returnedOrderId);
    setPaidOrders(queue => queue.slice(1).filter(order => remaining.has(order.customOrderId)));
  }
  return (
    <AppDialog open title={t("paymentSuccess")} onClose={showNextOrder}>
      <ShowKeyInfo key={paidOrder.customOrderId} info={paidOrder} />
    </AppDialog>
  );
}
