"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDownIcon } from "@heroicons/react/20/solid";

import type { Plan } from "@/app/requests/plan";
import PlanCardC from "./PlanCardC";
import styles from "./design-c.module.css";

export default function PlansC({
  homePlans,
  morePlans,
  C2URate,
}: {
  homePlans: Plan[];
  morePlans: Plan[];
  C2URate: number;
}) {
  const t = useTranslations("GetStart");
  const c = useTranslations("LayoutC");
  const [expanded, setExpanded] = useState(false);
  return (
    <section className={styles.plans} aria-labelledby="plans-title">
      <h2 id="plans-title">{c("choosePlan")}</h2>
      {!homePlans.length && !morePlans.length && <p role="status">{t("noPlans")}</p>}
      <div className={styles.planGrid}>
        {homePlans.map(plan => (
          <PlanCardC key={plan.plan_id} plan={plan} C2URate={C2URate} />
        ))}
      </div>
      {morePlans.length > 0 && (
        <>
          <button
            type="button"
            className={styles.morePlans}
            aria-expanded={expanded}
            aria-controls="additional-plans"
            onClick={() => setExpanded(!expanded)}
          >
            {expanded ? t("hide") : c("morePlans")} <ChevronDownIcon />
          </button>
          {expanded && (
            <div className={styles.planGrid} id="additional-plans">
              {morePlans.map(plan => (
                <PlanCardC key={plan.plan_id} plan={plan} C2URate={C2URate} />
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}
