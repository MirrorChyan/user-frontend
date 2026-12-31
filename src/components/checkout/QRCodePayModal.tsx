"use client";

import { useTranslations } from "next-intl";
import AppDialog from "@/components/AppDialog";
import PlanTitle from "@/components/PlanTitle";
import ShowKeyInfo from "@/components/checkout/ShowKeyInfo";
import RenewalPending from "./RenewalPending";
import Spinner from "./Spinner";
import QQGroupLink from "@/components/QQGroupLink";
import type { PaidOrder } from "@/app/requests/order";

export interface QRCodePayModalProps {
  open: boolean;
  paymentType: string;
  orderInfo?: PaidOrder;
  renewingOrderId?: string;
  planInfo: {
    title: string;
    price: string;
  };
  rate: number;
  bulk?: { count: number; total: string };
  isPolling: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function QRCodePayModal({
  open,
  paymentType,
  orderInfo,
  renewingOrderId,
  planInfo,
  isPolling,
  rate,
  bulk,
  onClose,
  children,
}: QRCodePayModalProps) {
  const gT = useTranslations("GetStart");
  const t = useTranslations("Checkout");
  const currentPrice = (+(planInfo.price ?? 0) * rate).toFixed(2);

  return (
    <AppDialog
      open={open}
      title={orderInfo || renewingOrderId ? t("paymentSuccess") : paymentType}
      onClose={onClose}
    >
      {orderInfo ? (
        <ShowKeyInfo info={orderInfo} />
      ) : renewingOrderId ? (
        <RenewalPending orderId={renewingOrderId} />
      ) : (
        <div className="text-center">
          <p className="text-sm text-(--mc-muted)">
            {t("productTitle")}: <PlanTitle title={planInfo.title} />
            {bulk && ` × ${bulk.count}`}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            <span className="sr-only">{t("amountToPay")}</span>
            {gT("priceSymbol")} {bulk?.total ?? currentPrice}
          </p>
          <div className="mx-auto my-5 w-fit max-w-full rounded-2xl border border-(--mc-border) bg-white p-2">
            {children}
          </div>
          <p className="font-medium">{t("scanQRCodeToPay")}</p>
          {isPolling && (
            <div
              role="status"
              className="mt-2 flex items-center justify-center gap-2 text-sm text-(--mc-muted)"
            >
              <Spinner size="sm" />
              {t("checkingPaymentStatus")}
            </div>
          )}
          <div className="mt-6 border-t border-(--mc-border) pt-5 text-sm text-(--mc-muted)">
            <p>{bulk ? t("bulkPaymentNote", { count: bulk.count }) : t("paymentNote")}</p>
            <QQGroupLink text={t("paymentIssue")} />
          </div>
        </div>
      )}
    </AppDialog>
  );
}
