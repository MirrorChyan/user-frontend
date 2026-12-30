"use client";

import { use, useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { useTranslations } from "next-intl";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { queryPaidOrder, type BulkOrder } from "@/app/requests/order";
import { getProjects } from "@/app/requests/project";
import { addToast } from "@/components/AppToast";
import PlanTitle from "@/components/PlanTitle";
import type { ProjectCardProps } from "@/components/ProjectCard";
import styles from "@/components/layout/flow.module.css";
import { useBulkOrder } from "@/hooks/checkout/useBulkOrder";
import { Link } from "@/i18n/routing";

export default function AttributionPage({
  searchParams,
}: {
  searchParams: Promise<{ order_id?: string }>;
}) {
  const { order_id } = use(searchParams);
  const t = useTranslations("BulkResult");
  return (
    <div className={styles.center}>
      <section className={styles.formCard}>
        <div className={styles.formIcon}>
          <HeartHandshake />
        </div>
        <h1 className={styles.title}>{t("title")}</h1>
        <div className={styles.form}>
          <Attribution key={order_id} orderId={order_id} />
        </div>
      </section>
    </div>
  );
}

function Attribution({ orderId }: { orderId?: string }) {
  const t = useTranslations("ShowKey");
  const layout = useTranslations("Layout");
  const [order, setOrder] = useState<BulkOrder | null>();

  useEffect(() => {
    if (!orderId) return;
    const controller = new AbortController();
    queryPaidOrder({ customOrderId: orderId, isRenewal: false }, controller.signal)
      .catch(() => null)
      .then(result => {
        if (!controller.signal.aborted) {
          setOrder(result && "bulk" in result ? result.bulk : null);
        }
      });
    return () => controller.abort();
  }, [orderId]);

  if (!orderId || order === null) {
    return (
      <>
        <p role="alert" className="text-center">
          {t("queryFailed")}
        </p>
        <Link href="/get-key" className={styles.secondary}>
          {layout("lookup")}
        </Link>
      </>
    );
  }
  if (!order)
    return (
      <p role="status" className="text-center">
        {t("loading")}
      </p>
    );
  return <OrderAttribution order={order} />;
}

function OrderAttribution({ order }: { order: BulkOrder }) {
  const t = useTranslations("BulkResult");
  const { batch, setBatch, ready, remaining, confirming, paused } = useBulkOrder(order);
  const { items, buy_count: total, custom_order_id: id, plan } = batch;
  const assigned = items.filter(item => item.application);
  return (
    <>
      <div className="rounded-xl bg-(--mc-soft) p-4">
        <h2 className="font-semibold">
          <PlanTitle title={plan.title} /> × {total}
        </h2>
        <code className="text-sm break-all text-(--mc-muted)">{id}</code>
        <p role="status" className="mt-2 text-sm wrap-anywhere">
          {t("attributed", { count: assigned.length, total })}
          {assigned.length > 0 &&
            ` · ${[...new Set(assigned.map(item => item.application))].join(", ")}`}
        </p>
      </div>
      {paused && <p role="alert">{t("paused")}</p>}
      {!paused && !ready && <p role="status">{t("issuing", { count: items.length, total })}</p>}
      {!paused && confirming && <p role="status">{t("confirming")}</p>}
      {ready && remaining > 0 && !confirming && (
        <SupportProject order={batch} remaining={remaining} onChecked={setBatch} />
      )}
      {ready && !remaining && assigned.length < total && <p>{t("noneEligible")}</p>}
      <Link href={{ pathname: "/projects", query: { order_id: id } }} className={styles.secondary}>
        {t("viewOrder")}
      </Link>
    </>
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
  const [projects, setProjects] = useState<ProjectCardProps[] | null>();
  const [rid, setRid] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    getProjects(CLIENT_BACKEND).then(list => {
      setProjects(list?.filter(project => project.type_id === order.plan.group) ?? null);
    });
  }, [order.plan.group]);

  if (projects === null) return <p role="alert">{t("projectsFailed")}</p>;
  if (!projects) return <p role="status">{t("loadingProjects")}</p>;
  if (!projects.length) return <p>{t("noProjects")}</p>;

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
    <fieldset disabled={submitting} className="grid min-w-0 grid-cols-1 gap-4">
      <p className="text-sm">{t("supportNote", { count: remaining })}</p>
      <label>
        <span className={styles.label}>{t("target")}</span>
        <select
          className={styles.input}
          value={rid}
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
  );
}
