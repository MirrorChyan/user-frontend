"use client";

import styles from "@/components/layout/flow.module.css";
import RenewalPending from "./RenewalPending";
import Spinner from "./Spinner";
import { useTranslations } from "next-intl";
import AppDialog from "@/components/AppDialog";
import ShowKeyInfo from "@/components/checkout/ShowKeyInfo";
import type { PaidOrder } from "@/app/requests/order";
import QQGroupLink from "@/components/QQGroupLink";

interface WaitForPayModalProps {
  open: boolean;
  paymentType: string;
  bulk?: { count: number; total: string };
  // 支付页面地址，自动打开的新窗口被拦截时供用户手动打开
  paymentUrl?: string;
  isLoading?: boolean;
  onClose?: () => void;
  orderInfo?: PaidOrder;
  renewingOrderId?: string;
}

export default function WaitForPayModal({
  open,
  paymentType,
  bulk,
  paymentUrl,
  isLoading = true,
  onClose,
  orderInfo,
  renewingOrderId,
}: WaitForPayModalProps) {
  const t = useTranslations("Checkout");
  const gT = useTranslations("GetStart");
  const orderT = useTranslations("Order");

  return (
    <AppDialog open={open} title={paymentType} onClose={onClose}>
      {renewingOrderId ? (
        <RenewalPending orderId={renewingOrderId} />
      ) : isLoading || !orderInfo ? (
        <div className="text-center text-sm text-(--mc-muted)">
          {bulk && (
            <p>
              {t("totalAmount")} {gT("priceSymbol")} {bulk.total}
            </p>
          )}
          <div
            role="status"
            className="flex flex-col items-center justify-center gap-4 py-8 text-base"
          >
            <Spinner className="text-(--mc-accent)" />
            {orderT("ProcessingOrder")}
          </div>
          {paymentUrl && (
            <>
              <p className="mb-3">{t("paymentPageNotOpened")}</p>
              <a
                href={paymentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.primary}
              >
                {t("openPaymentPage")}
              </a>
            </>
          )}
          <div className="mt-6 border-t border-(--mc-border) pt-5">
            <p>{bulk ? t("bulkPaymentNote", { count: bulk.count }) : t("paymentNote")}</p>
            <QQGroupLink text={t("paymentIssue")} />
          </div>
        </div>
      ) : (
        <ShowKeyInfo info={orderInfo} />
      )}
    </AppDialog>
  );
}
