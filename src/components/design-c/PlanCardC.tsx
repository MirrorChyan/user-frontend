"use client";

import { useTranslations } from "next-intl";
import type { Plan } from "@/app/requests/plan";
import { Link } from "@/i18n/routing";
import { track } from "@/lib/analytics";
import { usePlanDisplay } from "@/hooks/usePlanDisplay";
import PlanTitle from "@/components/PlanTitle";
import styles from "./design-c.module.css";

export default function PlanCardC({
  plan,
  C2URate,
  months,
  monthlyPrice,
  referencePrice,
  badge,
}: {
  plan: Plan;
  C2URate: number;
  months?: number;
  monthlyPrice?: string;
  referencePrice?: string | null;
  badge?: string;
}) {
  const t = useTranslations("GetStart");
  const c = useTranslations("LayoutC");
  const { price, originalPrice, formatPrice } = usePlanDisplay(plan, C2URate, referencePrice);
  const symbol = t("priceSymbol").trim();
  return (
    <article className={`${styles.planCard} ${plan.popular ? styles.popularPlan : ""}`}>
      <div className={styles.planHeading}>
        <h3 id={plan.plan_id}>
          <PlanTitle title={plan.title} />
        </h3>
        {!!plan.popular && <span>{badge ?? c("popular")}</span>}
      </div>
      <p className={styles.planPrice}>
        <span>{t("priceSymbol")}</span>
        <strong>{price}</strong>
        {originalPrice !== null && (
          <del>
            {t("priceSymbol")}
            {originalPrice}
          </del>
        )}
        {months && (
          <small>{c("monthlyPrice", { price: symbol + (price / months).toFixed(2) })}</small>
        )}
        {months && monthlyPrice && (
          <small className={styles.comparison}>
            {c("monthlyComparison", {
              months,
              price: symbol + Number((formatPrice(monthlyPrice) * months).toFixed(2)),
            })}
          </small>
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
