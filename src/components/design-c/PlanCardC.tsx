"use client";

import { useTranslations } from "next-intl";
import type { Plan } from "@/app/requests/plan";
import { Link } from "@/i18n/routing";
import { track } from "@/lib/analytics";
import { usePlanDisplay } from "@/hooks/usePlanDisplay";
import PlanTitle from "@/components/PlanTitle";
import styles from "./design-c.module.css";

export default function PlanCardC({ plan, C2URate }: { plan: Plan; C2URate: number }) {
  const t = useTranslations("GetStart");
  const c = useTranslations("LayoutC");
  const { price, originalPrice } = usePlanDisplay(plan, C2URate);
  const isAnnual = plan.plan_id === "gametools_annual";
  const months = isAnnual ? 12 : plan.plan_id === "gametools_quarterly" ? 3 : null;
  return (
    <article className={`${styles.planCard} ${plan.popular ? styles.popularPlan : ""}`}>
      <div className={styles.planHeading}>
        <h3 id={plan.plan_id}>
          <PlanTitle title={plan.title} />
        </h3>
        {!!plan.popular && <span>{c(isAnnual ? "annualBadge" : "popular")}</span>}
      </div>
      <p className={styles.planPrice}>
        <span>{t("priceSymbol")}</span>
        <strong>{price}</strong>
        {months && (
          <small>
            {c("monthlyPrice", { price: t("priceSymbol").trim() + (price / months).toFixed(2) })}
          </small>
        )}
        {originalPrice !== null && (
          <del>
            {t("priceSymbol")}
            {originalPrice}
          </del>
        )}
      </p>
      <Link
        href={`/checkout/${plan.plan_id}`}
        id={`subscribe-${plan.plan_id}`}
        aria-labelledby={`subscribe-${plan.plan_id} ${plan.plan_id}`}
        onClick={() => track("plan_click", { plan_id: plan.plan_id })}
        className={styles.planAction}
      >
        {c("planAction")}
      </Link>
    </article>
  );
}
