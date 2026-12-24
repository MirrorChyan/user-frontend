"use client";

import styles from "@/components/layout/flow.module.css";
import Spinner from "./Spinner";
import { useTranslations } from "next-intl";
import AppDialog from "@/components/AppDialog";
import ShowKeyInfo from "@/components/checkout/ShowKeyInfo";
import type { PaidOrder } from "@/app/requests/order";
import QQGroupLink from "@/components/QQGroupLink";

interface WaitForPayModalProps {
  open: boolean;
  paymentType: string;
  paymentSummary?: React.ReactNode;
  paymentNote: string;
  // 支付页面地址，自动打开的新窗口被拦截时供用户手动打开
  paymentUrl?: string;
  isLoading?: boolean;
  onClose?: () => void;
  orderInfo?: PaidOrder;
}

export default function WaitForPayModal({
  open,
  paymentType,
  paymentSummary,
  paymentNote,
  paymentUrl,
  isLoading = true,
  onClose,
  orderInfo,
}: WaitForPayModalProps) {
  const t = useTranslations("Checkout");
  const orderT = useTranslations("Order");

  return (
    <AppDialog open={open} title={paymentType} onClose={onClose}>
      {isLoading || !orderInfo ? (
        <div className="text-center text-sm text-(--mc-muted)">
          {paymentSummary}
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
            <p>{paymentNote}</p>
            <QQGroupLink text={t("paymentIssue")} />
          </div>
        </div>
      ) : (
        <ShowKeyInfo info={orderInfo} />
      )}
    </AppDialog>
  );
}
