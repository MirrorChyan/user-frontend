"use client";

import { useFormatter, useTranslations } from "next-intl";
import { ChevronRight, Copy, Download } from "lucide-react";
import type { BulkOrder } from "@/app/requests/order";
import { unavailable, useBulkOrder } from "@/hooks/checkout/useBulkOrder";
import { Link } from "@/i18n/routing";
import { addToast } from "@/components/AppToast";
import PlanTitle from "@/components/PlanTitle";
import styles from "@/components/layout/flow.module.css";
import { copyText } from "@/lib/utils/clipboard";
import { formatExpiry } from "@/lib/utils/date";
import { useForgetPendingOrder } from "./CdkDisplay";

export default function BulkResult({ order }: { order: BulkOrder }) {
  const t = useTranslations("BulkResult");
  const showKey = useTranslations("ShowKey");
  const format = useFormatter();
  const { batch, ready, available, remaining, confirming, paused } = useBulkOrder(order);
  const { items, buy_count: total, custom_order_id: id, plan } = batch;
  const codes = available.map(item => item.cdk).join("\n");
  useForgetPendingOrder(ready ? id : undefined);

  async function copy(text: string) {
    const copied = await copyText(text);
    addToast({
      type: copied ? "success" : "danger",
      title: copied ? showKey("copySuccess") : showKey("copyFailed"),
    });
  }

  return (
    <div className="grid min-w-0 grid-cols-1 gap-4 text-left">
      <div>
        <h2 className="text-lg font-semibold">
          <PlanTitle title={plan.title} /> × {total}
        </h2>
        <p className="text-sm text-(--mc-muted)">
          {t("expiry", { date: formatExpiry(format, batch.expired_at) })}
        </p>
      </div>
      <div>
        <div className={styles.keyBox}>
          <code className="text-sm select-all">{id}</code>
          <button className={styles.keyCopy} onClick={() => copy(id)}>
            <Copy className="size-4" />
            {t("copyId")}
          </button>
        </div>
        <p className="text-sm text-(--mc-muted)">{t("privateOrder")}</p>
      </div>
      {!ready && <p role="status">{t("issuing", { count: items.length, total })}</p>}
      {paused && <p role="alert">{t("paused")}</p>}
      {ready && codes && (
        <div className="flex flex-wrap gap-2">
          <button className={`${styles.primary} grow`} onClick={() => copy(codes)}>
            <Copy /> {t("copyAll", { count: available.length })}
          </button>
          <a
            className={`${styles.secondary} grow`}
            download="MirrorChyan-CDK.txt"
            href={`data:text/plain;charset=utf-8,${encodeURIComponent(codes)}`}
          >
            <Download /> {t("export")}
          </a>
        </div>
      )}
      {available.length < items.length && (
        <p className="text-sm text-(--mc-muted)">{t("skipped")}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <p role="status" className="text-sm text-(--mc-muted)">
          {t("attributed", { count: items.filter(item => item.application).length, total })}
          {confirming && !paused && ` · ${t("confirming")}`}
        </p>
        {ready && remaining > 0 && !confirming && (
          <Link
            href={{ pathname: "/checkout/bulk/attribution", query: { order_id: id } }}
            className={styles.secondary}
          >
            {t("support")} <ChevronRight />
          </Link>
        )}
      </div>
      <ol className="max-h-[40dvh] divide-y divide-(--mc-border) overflow-y-auto overscroll-contain">
        {items.map((item, index) => {
          const reason = unavailable(item);
          return (
            <li key={item.cdk} className="flex items-center gap-2 py-2 pr-1">
              <span className="text-sm text-(--mc-muted)">{index + 1}.</span>
              <div className="min-w-0 grow">
                <code className="text-sm break-all select-all">{item.cdk}</code>
                <p className="text-sm wrap-anywhere text-(--mc-muted)">
                  {reason
                    ? t(reason)
                    : item.application
                      ? t("project", { rid: item.application })
                      : t("unassigned")}
                  {item.expired_at !== batch.expired_at &&
                    ` · ${t("expiry", { date: formatExpiry(format, item.expired_at) })}`}
                </p>
              </div>
              {!reason && (
                <button
                  className="grid size-11 shrink-0 cursor-pointer place-items-center text-(--mc-accent)"
                  aria-label={t("copyOne", { number: index + 1 })}
                  onClick={() => copy(item.cdk)}
                >
                  <Copy className="size-4" />
                </button>
              )}
            </li>
          );
        })}
      </ol>
    </div>
  );
}
