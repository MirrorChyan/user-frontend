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
  paymentSummary: React.ReactNode;
  paymentNote: string;
  isPolling: boolean;
  onClose: () => void;
  children: React.ReactNode;
}

export default function QRCodePayModal({
  open,
  paymentType,
  orderInfo,
  paymentSummary,
  paymentNote,
  isPolling,
  onClose,
  children,
}: QRCodePayModalProps) {
  const t = useTranslations("Checkout");

  return (
    <AppDialog open={open} title={orderInfo ? t("paymentSuccess") : paymentType} onClose={onClose}>
      {orderInfo ? (
        <ShowKeyInfo info={orderInfo} />
      ) : (
        <div className="text-center">
          {paymentSummary}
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
            <p>{paymentNote}</p>
            <QQGroupLink text={t("paymentIssue")} />
          </div>
        </div>
      )}
    </AppDialog>
  );
}
