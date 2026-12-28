"use client";

import { useTranslations, useFormatter } from "next-intl";
import AppDialog from "@/components/AppDialog";
import { useEffect, useMemo, useState } from "react";
import styles from "@/components/layout/flow.module.css";
import Spinner from "@/components/checkout/Spinner";
import type { BulkOrder } from "@/app/requests/order";
import BulkResult from "@/components/checkout/BulkResult";
import CdkDisplay from "@/components/checkout/CdkDisplay";
import { AlertCircle, CheckCircle } from "lucide-react";
import QQGroupLink from "@/components/QQGroupLink";
import { Link } from "@/i18n/routing";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { formatExpiry, isPast } from "@/lib/utils/date";

interface OrderInfoModalProps {
  orderId: string;
  onClose: () => void;
}

type OrderQueryResult = {
  orderInfo:
    | BulkOrder
    | {
        cdk?: string;
        expired_at?: string;
        order_id?: string;
        custom_order_id?: string;
      }
    | null;
  isExpired: boolean;
  error: string | null;
};

async function queryOrder(orderId: string): Promise<OrderQueryResult> {
  const queryValue = orderId.trim();
  // 24 位的是 CDK，其余按订单号查询
  const queryKey = queryValue.length === 24 ? "cdk" : "order_id";
  const query = new URLSearchParams({ [queryKey]: queryValue });
  const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/query?${query}`);
  const { ec, msg, data } = await response.json();
  if (ec !== 200) {
    return { orderInfo: null, isExpired: false, error: msg };
  }
  if (data.transferred < 0) {
    return { orderInfo: null, isExpired: false, error: "transferred" };
  }
  return { orderInfo: data, isExpired: isPast(data.expired_at), error: null };
}

export default function OrderInfoModal({ orderId, onClose }: OrderInfoModalProps) {
  const t = useTranslations("ShowKey");
  const format = useFormatter();
  // 按 orderId 记录查询结果，orderId 变化后旧结果自动失效，加载状态由此推导
  const [result, setResult] = useState<OrderQueryResult & { orderId: string }>();
  const current = result?.orderId === orderId ? result : undefined;
  const loading = !current;
  const orderInfo = current?.orderInfo ?? null;
  const isExpired = current?.isExpired ?? false;
  const errorKey = current?.error ? `msg.${current.error}` : "orderNotFound";

  // 依赖需与 React Compiler 推断的一致，否则整个组件会被跳过优化
  const expiredAt = orderInfo?.expired_at;

  const formattedTime = useMemo(() => {
    if (!expiredAt) return null;
    return formatExpiry(format, expiredAt);
  }, [expiredAt, format]);

  // 由 next-intl 按当前语言格式化，如"3个月后" / "in 3 months"
  const relativeTime = useMemo(() => {
    if (!expiredAt) return null;
    return format.relativeTime(new Date(expiredAt), new Date());
  }, [expiredAt, format]);

  useEffect(() => {
    if (!orderId) return;
    let cancelled = false;

    queryOrder(orderId)
      .catch((): OrderQueryResult => ({ orderInfo: null, isExpired: false, error: "networkError" }))
      .then(queryResult => {
        if (!cancelled) {
          setResult({ ...queryResult, orderId });
        }
      });

    return () => {
      cancelled = true;
    };
  }, [orderId]);

  return (
    <AppDialog open title={t("orderInfo")} onClose={onClose} dismissable>
      {loading ? (
        <div
          role="status"
          className="flex flex-col items-center justify-center gap-4 py-12 text-(--mc-muted)"
        >
          <Spinner className="text-(--mc-accent)" />
          {t("loading")}
        </div>
      ) : orderInfo && "items" in orderInfo ? (
        <BulkResult key={orderInfo.custom_order_id} order={orderInfo} />
      ) : orderInfo && orderInfo.cdk ? (
        <div className="text-center">
          {isExpired ? (
            <AlertCircle className="mx-auto mb-4 size-12 text-amber-700 dark:text-amber-400" />
          ) : (
            <CheckCircle className="mx-auto mb-4 size-12 text-emerald-700 dark:text-emerald-400" />
          )}
          <h2 className="mb-5 text-xl font-semibold">
            {isExpired ? t("orderExpired") : t("thanksForBuying")}
          </h2>
          <CdkDisplay
            cdk={orderInfo.cdk}
            customOrderId={
              orderInfo.order_id === orderId || orderInfo.cdk === orderId
                ? orderInfo.custom_order_id
                : orderId
            }
          />
          {orderInfo.expired_at && formattedTime && (
            <p className="text-sm text-(--mc-muted)">
              <span>{t("expireAt", { time: formattedTime })}</span>
              {!isExpired && relativeTime && <span>{t("timeLeft", { relativeTime })}</span>}
            </p>
          )}
        </div>
      ) : (
        <div className="text-center">
          <AlertCircle className="mx-auto mb-4 size-12 text-red-700 dark:text-red-400" />
          <h2 className="mb-6 text-xl font-semibold">
            {t.has(errorKey) ? t(errorKey) : t("queryFailed")}
          </h2>
          <Link href="/get-key" className={styles.primary}>
            {t("goBack")}
          </Link>
        </div>
      )}
      {!loading && (
        <p className="text-center text-sm">
          <QQGroupLink text={t("haveQuestion")} />
        </p>
      )}
    </AppDialog>
  );
}
