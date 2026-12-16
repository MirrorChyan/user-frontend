"use client";

import { useTranslations } from "next-intl";
import AppDialog from "@/components/AppDialog";
import ShowKeyInfo from "@/components/checkout/ShowKeyInfo";
import Spinner from "./Spinner";
import QQGroupLink from "@/components/QQGroupLink";
import type { PaidOrder } from "@/app/requests/order";

export interface QRCodePayModalProps {
  open: boolean;
  paymentType: string;
  orderInfo?: PaidOrder;
  planInfo: {
    title: string;
    price: string;
  };
  rate: number;
  isPolling: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function QRCodePayModal({
  open,
  paymentType,
  orderInfo,
  planInfo,
  isPolling,
  rate,
  onClose,
  children,
}: QRCodePayModalProps) {
  const gT = useTranslations("GetStart");
  const t = useTranslations("Checkout");
  const currentPrice = (+(planInfo.price ?? 0) * rate).toFixed(2);

  return (
    <AppDialog open={open} title={orderInfo ? t("paymentSuccess") : paymentType} onClose={onClose}>
      {orderInfo?.cdk ? (
        <ShowKeyInfo info={orderInfo} />
      ) : (
        <div className="text-center">
          <p className="text-sm text-(--a-muted)">
            {t("productTitle")}:{" "}
            {gT.has(`planTitle.${planInfo.title}`)
              ? gT(`planTitle.${planInfo.title}`)
              : planInfo.title}
          </p>
          <p className="mt-2 text-3xl font-semibold tracking-tight tabular-nums">
            <span className="sr-only">{t("amountToPay")}</span>
            {gT("priceSymbol")} {currentPrice}
          </p>
          <div className="mx-auto my-5 w-fit max-w-full rounded-2xl border border-(--a-border) bg-white p-2">
            {children}
          </div>
          <p className="font-medium">{t("scanQRCodeToPay")}</p>
          {isPolling && (
            <div
              role="status"
              className="mt-2 flex items-center justify-center gap-2 text-sm text-(--a-muted)"
            >
              <Spinner size="sm" />
              {t("checkingPaymentStatus")}
            </div>
          )}
          <div className="mt-6 border-t border-(--a-border) pt-5 text-sm text-(--a-muted)">
            <p>{t("paymentNote")}</p>
            <QQGroupLink text={t("paymentIssue")} />
          </div>
        </div>
      )}
    </AppDialog>
  );
}
