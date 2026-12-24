"use client";

import { useEffect, useState } from "react";
import { useFormatter, useTranslations } from "next-intl";
import { Copy, Download } from "lucide-react";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { queryBulkOrder, type BulkOrder } from "@/app/requests/order";
import { getProjects } from "@/app/requests/project";
import { addToast } from "@/components/AppToast";
import PlanTitle from "@/components/PlanTitle";
import type { ProjectCardProps } from "@/components/ProjectCard";
import styles from "@/components/layout/flow.module.css";
import { copyText } from "@/lib/utils/clipboard";
import { formatExpiry, isPast } from "@/lib/utils/date";
import { useForgetPendingOrder } from "./CdkDisplay";
import Spinner from "./Spinner";

function unavailable(item: BulkOrder["items"][number]) {
  if (item.blocked) return "blocked";
  if (item.transferred < 0) return "transferred";
  if (isPast(item.expired_at)) return "expired";
}

function exportCodes(text: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([text], { type: "text/plain;charset=utf-8" }));
  link.download = "MirrorChyan-CDK.txt";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

const copyButton =
  "grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl text-(--mc-accent) hover:bg-(--mc-tint)";

export default function BulkResult({ order }: { order: BulkOrder }) {
  const t = useTranslations("BulkResult");
  const showKey = useTranslations("ShowKey");
  const format = useFormatter();
  const [batch, setBatch] = useState(order);
  const [pollFailed, setPollFailed] = useState(false);
  const [checked, setChecked] = useState(order.checking);
  const { items, buy_count: total, custom_order_id: id, plan } = batch;
  const ready = items.length >= total;
  const issuing = !ready && !isPast(batch.expired_at);
  const available = items.filter(item => !unavailable(item));
  const codes = available.map(item => item.cdk).join("\n");
  const remaining = available.filter(item => !item.application).length;
  const confirming = batch.checking && remaining > 0;
  useForgetPendingOrder(ready ? id : undefined);

  // 每次最多自动查两分钟，仍未发齐时可手动继续。
  useEffect(() => {
    if (pollFailed || !issuing) return;
    const timer = setTimeout(() => setPollFailed(true), 120_000);
    return () => clearTimeout(timer);
  }, [pollFailed, issuing]);

  // 分成等待 auth 异步上报，刷新或换标签页后仍从订单恢复进度。
  useEffect(() => {
    if (pollFailed || (!issuing && !confirming)) return;
    const controller = new AbortController();
    const timer = setTimeout(async () => {
      try {
        const next = await queryBulkOrder(batch.custom_order_id, controller.signal);
        setBatch(next);
      } catch {
        if (!controller.signal.aborted) setPollFailed(true);
      }
    }, 2500);
    const timeout = setTimeout(() => setPollFailed(true), 12_500);
    return () => {
      clearTimeout(timer);
      clearTimeout(timeout);
      controller.abort();
    };
  }, [batch, issuing, confirming, pollFailed]);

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
        {batch.expired_at && (
          <p className="text-sm text-(--mc-muted)">
            {t("expiry", { date: formatExpiry(format, batch.expired_at) })}
          </p>
        )}
      </div>
      <div className="rounded-xl bg-(--mc-soft) px-3 py-2">
        <div className="flex items-center justify-between gap-2">
          <code className="text-[0.8125rem] break-all select-all sm:text-sm">{id}</code>
          <button
            type="button"
            className={copyButton}
            aria-label={t("copyId")}
            onClick={() => copy(id)}
          >
            <Copy className="size-4" />
          </button>
        </div>
        <p className="pb-1 text-sm text-(--mc-muted)">{t("privateOrder")}</p>
      </div>
      {!ready && !issuing && <p role="alert">{t("incompleteExpired")}</p>}
      {issuing && (
        <div role="status">
          <p>{t("issuing", { count: items.length, total })}</p>
          <progress
            aria-label={t("progress")}
            max={total}
            value={items.length}
            className="h-2 w-full accent-(--mc-accent)"
          />
        </div>
      )}
      {pollFailed && (issuing || confirming) && (
        <div role="alert" className="flex flex-wrap items-center justify-between gap-2 text-sm">
          {issuing ? t("paused") : showKey("queryFailed")}
          <button type="button" className={styles.secondary} onClick={() => setPollFailed(false)}>
            {t("retry")}
          </button>
        </div>
      )}
      {!issuing && items.length > 0 && (
        <>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={!codes}
              className={`${styles.primary} grow`}
              onClick={() => copy(codes)}
            >
              <Copy />
              {t("copyAll", { count: available.length })}
            </button>
            <button
              type="button"
              disabled={!codes}
              className={`${styles.secondary} grow`}
              onClick={() => exportCodes(codes)}
            >
              <Download />
              {t("export")}
            </button>
          </div>
          {available.length < total && <p className="text-sm text-(--mc-muted)">{t("skipped")}</p>}
          {ready && remaining > 0 && (
            <SupportProject
              order={batch}
              remaining={remaining}
              confirming={confirming}
              onChecked={data => {
                setBatch(data ?? { ...batch, checking: true });
                setChecked(true);
              }}
            />
          )}
          <p role="status" className="text-sm text-(--mc-muted)">
            {t("attributed", { count: items.filter(item => item.application).length, total })}
            {confirming && !pollFailed && ` · ${t("confirming")}`}
            {checked &&
              !confirming &&
              remaining > 0 &&
              ` · ${t("unconfirmed", { count: remaining })}`}
          </p>
          <ol className="max-h-[40dvh] divide-y divide-(--mc-border) overflow-y-auto overscroll-contain">
            {items.map((item, index) => {
              const reason = unavailable(item);
              return (
                <li key={item.cdk} className="flex items-center gap-2 py-2 pr-1">
                  <span className="text-sm text-(--mc-muted) tabular-nums">{index + 1}.</span>
                  <div className="min-w-0 grow">
                    <code className="text-sm break-all select-all">{item.cdk}</code>
                    <p className="text-sm wrap-anywhere text-(--mc-muted)">
                      {reason && `${t(reason)} · `}
                      {item.application ? t("project", { rid: item.application }) : t("unassigned")}
                      {item.expired_at !== batch.expired_at &&
                        ` · ${t("expiry", { date: formatExpiry(format, item.expired_at) })}`}
                    </p>
                  </div>
                  {!reason && (
                    <button
                      type="button"
                      className={copyButton}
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
        </>
      )}
    </div>
  );
}

function SupportProject({
  order,
  remaining,
  confirming,
  onChecked,
}: {
  order: BulkOrder;
  remaining: number;
  confirming: boolean;
  onChecked: (order?: BulkOrder) => void;
}) {
  const t = useTranslations("BulkResult");
  const [projects, setProjects] = useState<ProjectCardProps[] | null>();
  const [rid, setRid] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const busy = submitting || confirming;

  async function loadProjects() {
    setProjects(undefined);
    const projects = await getProjects(CLIENT_BACKEND);
    setProjects(projects?.filter(project => project.type_id === order.plan.group) ?? null);
  }

  async function checkIn() {
    setSubmitting(true);
    try {
      const response = await fetch(`${CLIENT_BACKEND}/api/billing/order/batch/check_in`, {
        method: "POST",
        signal: AbortSignal.timeout(30_000),
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          custom_order_id: order.custom_order_id,
          rid,
          confirm_rid: confirmation,
        }),
      });
      const { ec, data, msg } = await response.json();
      if (msg === "Check-in in progress") {
        onChecked();
        return;
      }
      if (msg === "Project unavailable") {
        addToast({ type: "danger", title: t("unavailableProject") });
        return;
      }
      if (!response.ok || ec !== 200) throw new Error(msg);
      onChecked(data);
    } catch {
      // 断网或中途有一组检查失败，之前的 CDK 可能已归属，先查单再重试。
      addToast({ type: "warning", title: t("checkFailed") });
      onChecked();
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <details
      onToggle={event => {
        if (event.currentTarget.open && !projects) void loadProjects();
      }}
    >
      <summary className="min-h-11 cursor-pointer py-2.5 font-medium text-(--mc-accent)">
        {t("support")}
      </summary>
      <div className="grid grid-cols-1 gap-3 pt-1">
        <p className="text-sm">{t("supportNote", { count: remaining })}</p>
        {projects === undefined ? (
          <p role="status">{t("loadingProjects")}</p>
        ) : !projects?.length ? (
          <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
            {t("noProjects")}
            <button type="button" className={styles.secondary} onClick={loadProjects}>
              {t("retry")}
            </button>
          </div>
        ) : (
          <>
            <label className={styles.downloadSelect}>
              <span>{t("target")}</span>
              <select
                value={rid}
                disabled={busy}
                onChange={event => {
                  setRid(event.target.value);
                  setConfirmation("");
                }}
              >
                <option value="" disabled>
                  {t("choose")}
                </option>
                {projects.map(project => (
                  <option key={project.resource} value={project.resource}>
                    {project.resource} - {project.name}
                  </option>
                ))}
              </select>
            </label>
            {rid && (
              <>
                <label>
                  <span className={`${styles.label} wrap-anywhere`}>
                    {t("confirmRid", { rid })}
                  </span>
                  <input
                    className={styles.input}
                    disabled={busy}
                    autoCapitalize="none"
                    autoComplete="off"
                    spellCheck={false}
                    value={confirmation}
                    onChange={event => setConfirmation(event.target.value)}
                  />
                </label>
                <button
                  type="button"
                  className={styles.primary}
                  disabled={busy || confirmation !== rid}
                  onClick={checkIn}
                >
                  {busy && <Spinner size="sm" />}
                  {submitting
                    ? t("checking")
                    : confirming
                      ? t("confirming")
                      : t("confirm", { count: remaining })}
                </button>
              </>
            )}
          </>
        )}
      </div>
    </details>
  );
}
