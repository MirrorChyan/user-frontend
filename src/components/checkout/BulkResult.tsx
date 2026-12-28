"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Copy, Download } from "lucide-react";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { queryPaidOrder, type BulkOrder } from "@/app/requests/order";
import { getProjects } from "@/app/requests/project";
import { addToast } from "@/components/AppToast";
import PlanTitle from "@/components/PlanTitle";
import type { ProjectCardProps } from "@/components/ProjectCard";
import styles from "@/components/layout/flow.module.css";
import { copyText } from "@/lib/utils/clipboard";
import { formatExpiry, isPast } from "@/lib/utils/date";
import { useForgetPendingOrder } from "./CdkDisplay";

function unavailable(item: BulkOrder["items"][number]) {
  if (item.blocked) return "blocked";
  if (item.transferred < 0) return "transferred";
  if (isPast(item.expired_at)) return "expired";
}

export default function BulkResult({ order }: { order: BulkOrder }) {
  const t = useTranslations("BulkResult");
  const showKey = useTranslations("ShowKey");
  const format = useFormatter();
  const [batch, setBatch] = useState(order);
  const [paused, setPaused] = useState(false);
  const { items, buy_count: total, custom_order_id: id, plan } = batch;
  const ready = items.length === total;
  const available = items.filter(item => !unavailable(item));
  const codes = available.map(item => item.cdk).join("\n");
  const remaining = available.filter(item => !item.application).length;
  const confirming = batch.checking && remaining > 0;
  useForgetPendingOrder(ready ? id : undefined);

  // 发码和分成归属都以查单结果为准，每 2.5 秒查询一次，约两分钟后停止。
  const polling = !ready || confirming;
  useEffect(() => {
    if (!polling) return;
    const controller = new AbortController();
    let attempts = 0;
    async function refresh() {
      const result = await queryPaidOrder(
        { customOrderId: id, isRenewal: false },
        controller.signal
      ).catch(() => null);
      if (controller.signal.aborted) return;
      if (!result || !("bulk" in result)) return setPaused(true);
      setBatch(result.bulk);
      if (++attempts < 48) timer = setTimeout(refresh, 2500);
      else setPaused(true);
    }
    let timer = setTimeout(refresh, 2500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, polling]);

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
      {polling && paused && <p role="alert">{t("paused")}</p>}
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
      {ready && remaining > 0 && !confirming && (
        <SupportProject order={batch} remaining={remaining} onChecked={setBatch} />
      )}
      <p role="status" className="text-sm text-(--mc-muted)">
        {t("attributed", { count: items.filter(item => item.application).length, total })}
        {confirming && !paused && ` · ${t("confirming")}`}
      </p>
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

function SupportProject({
  order,
  remaining,
  onChecked,
}: {
  order: BulkOrder;
  remaining: number;
  onChecked: (order: BulkOrder) => void;
}) {
  const t = useTranslations("BulkResult");
  const [projects, setProjects] = useState<ProjectCardProps[]>();
  const [rid, setRid] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function checkIn() {
    setSubmitting(true);
    try {
      const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/batch/check_in`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          custom_order_id: order.custom_order_id,
          rid,
          confirm_rid: confirmation,
        }),
      });
      const { ec, data, msg } = await response.json();
      if (ec === 200) {
        onChecked(data);
      } else {
        addToast({
          type: "danger",
          title: t(msg === "Project unavailable" ? "unavailableProject" : "checkFailed"),
        });
      }
    } catch {
      addToast({ type: "danger", title: t("checkFailed") });
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <details
      onToggle={async event => {
        if (!event.currentTarget.open || projects?.length) return;
        const list = await getProjects(CLIENT_BACKEND);
        setProjects(list?.filter(project => project.type_id === order.plan.group) ?? []);
      }}
    >
      <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-(--mc-accent)">
        {t("support")}
      </summary>
      <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 gap-3 pt-1">
        <p className="text-sm">{t("supportNote", { count: remaining })}</p>
        <select
          className={styles.input}
          aria-label={t("target")}
          value={rid}
          onChange={event => {
            setRid(event.target.value);
            setConfirmation("");
          }}
        >
          <option value="" disabled>
            {t(!projects ? "loadingProjects" : projects.length ? "choose" : "noProjects")}
          </option>
          {projects?.map(project => (
            <option key={project.resource} value={project.resource}>
              {project.resource} - {project.name}
            </option>
          ))}
        </select>
        {rid && (
          <>
            <label>
              <span className={`${styles.label} wrap-anywhere`}>{t("confirmRid", { rid })}</span>
              <input
                className={styles.input}
                autoCapitalize="none"
                autoComplete="off"
                spellCheck={false}
                value={confirmation}
                onChange={event => setConfirmation(event.target.value)}
              />
            </label>
            <button className={styles.primary} disabled={confirmation !== rid} onClick={checkIn}>
              {submitting ? t("checking") : t("confirm", { count: remaining })}
            </button>
          </>
        )}
      </fieldset>
    </details>
  );
}
