"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import OrderInfoModal from "@/components/OrderInfoModal";
import PendingOrderRecovery from "@/components/checkout/PendingOrderRecovery";
import { useLocale } from "next-intl";

export default function OrderInfoModalWrapper({ returnedOrderId }: { returnedOrderId?: string }) {
  const searchParams = useSearchParams();
  const locale = useLocale();
  const orderId = searchParams.get("order_id");
  // 记录被用户关闭的订单号，URL 中换成其他订单号时会再次弹出
  const [closedOrderId, setClosedOrderId] = useState<string | null>(null);
  const showModal = orderId !== closedOrderId;

  const handleClose = () => {
    setClosedOrderId(orderId);
    // 使用 history API 直接修改 URL，避免 next-intl 中间件重复添加 locale 前缀
    const params = new URLSearchParams(searchParams.toString());
    params.delete("order_id");
    const queryString = params.toString();
    const newUrl = `/${locale}/projects${queryString ? `?${queryString}` : ""}`;
    window.history.replaceState(null, "", newUrl);
  };

  if (!orderId || !showModal) {
    return (
      <PendingOrderRecovery key={returnedOrderId} returnedOrderId={returnedOrderId} showDialog />
    );
  }

  return <OrderInfoModal orderId={orderId} onClose={handleClose} />;
}
