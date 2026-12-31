"use client";

import { use, useEffect, useState } from "react";
import { HeartHandshake } from "lucide-react";
import { useTranslations } from "next-intl";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { queryPaidOrder, type BulkOrder } from "@/app/requests/order";
import { getProjects } from "@/app/requests/project";
import { addToast } from "@/components/AppToast";
import BulkProgress from "@/components/checkout/BulkProgress";
import SelectC from "@/components/design-c/SelectC";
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
  const { batch, ready, available, stalled } = useBulkOrder(order);
  const { items, buy_count: total, custom_order_id: id, plan } = batch;
  return (
    <>
      <div className="rounded-xl bg-(--mc-soft) p-4">
        <h2 className="font-semibold">
          <PlanTitle title={plan.title} /> × {total}
        </h2>
        <code className="text-sm break-all text-(--mc-muted)">{id}</code>
      </div>
      {!ready && <BulkProgress count={items.length} total={total} stalled={stalled} />}
      {ready && (available.length ? <SupportProject orderId={id} /> : <p>{t("noneEligible")}</p>)}
      <Link href={{ pathname: "/projects", query: { order_id: id } }} className={styles.secondary}>
        {t("viewOrder")}
      </Link>
    </>
  );
}

function SupportProject({ orderId }: { orderId: string }) {
  const t = useTranslations("BulkResult");
  const [projects, setProjects] = useState<ProjectCardProps[] | null>();
  const [rid, setRid] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<"completed" | "noneEligible">();

  useEffect(() => {
    getProjects(CLIENT_BACKEND).then(setProjects);
  }, []);

  if (result === "noneEligible") return <p role="status">{t("noneEligible")}</p>;
  if (result === "completed") {
    return (
      <>
        <p role="status">{t("completed")}</p>
        <Link href="/dashboard" target="_blank" rel="noopener" className={styles.primary}>
          {t("openDashboard")}
        </Link>
      </>
    );
  }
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
          custom_order_id: orderId,
          rid,
          confirm_rid: confirmation,
        }),
      });
      const { ec, msg, completed } = await response.json();
      if (response.ok && ec === 200 && completed === true) {
        setResult("completed");
      } else if (ec === 409 && msg === "No eligible codes") {
        setResult("noneEligible");
      } else if (ec === 429) {
        addToast({ type: "danger", title: t("retryLater") });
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
      <p className="text-sm">{t("supportNote")}</p>
      <SelectC
        label={t("target")}
        placeholder={t("choose")}
        options={projects.map(project => ({
          value: project.resource,
          label: `${project.resource} - ${project.name}`,
        }))}
        value={rid}
        onChange={value => {
          setRid(value);
          setConfirmation("");
        }}
        disabled={submitting}
      />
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
            {submitting ? t("submitting") : t("confirm")}
          </button>
        </>
      )}
    </fieldset>
  );
}
