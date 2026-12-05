"use client";

import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { queryPaidOrder, type PaidOrder } from "@/app/requests/order";
import AppDialog from "@/components/AppDialog";
import { getPendingOrders, hasPendingOrder } from "@/lib/utils/pendingOrders";

const ShowKeyInfo = dynamic(() => import("./ShowKeyInfo"));

export default function PendingOrderRecovery() {
  const t = useTranslations("Checkout");
  const [paidOrder, setPaidOrder] = useState<PaidOrder>();
  const checked = useRef(new Set<string>());

  useEffect(() => {
    if (paidOrder) return;
    let currentRequest: AbortController | undefined;
    function stop() {
      currentRequest?.abort();
      currentRequest = undefined;
    }
    async function check() {
      stop();
      if (document.visibilityState !== "visible") return;
      for (const order of getPendingOrders()) {
        if (checked.current.has(order.customOrderId)) continue;
        const request = new AbortController();
        currentRequest = request;
        const timeout = setTimeout(() => request.abort(), 10_000);
        const result = await queryPaidOrder(order, request.signal).catch(() => null);
        clearTimeout(timeout);
        if (currentRequest !== request) return;
        checked.current.add(order.customOrderId);
        // 查询期间其他页面可能已经展示并清理了这一单。
        if (result && hasPendingOrder(order.customOrderId)) {
          setPaidOrder(result);
          return;
        }
      }
    }
    function onVisibilityChange() {
      checked.current.clear();
      void check();
    }
    void check();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [paidOrder]);

  if (!paidOrder) return null;
  return (
    <AppDialog open title={t("paymentSuccess")} onClose={() => setPaidOrder(undefined)}>
      <ShowKeyInfo key={paidOrder.customOrderId} info={paidOrder} />
    </AppDialog>
  );
}
