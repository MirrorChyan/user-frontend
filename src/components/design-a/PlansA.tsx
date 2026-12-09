"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";

import type { Plan } from "@/app/requests/plan";
import PlanCardA from "./PlanCardA";
import styles from "./design-a.module.css";

export default function PlansA({
  homePlans,
  morePlans,
  C2URate,
  rows = false,
}: {
  homePlans: Plan[];
  morePlans: Plan[];
  C2URate: number;
  rows?: boolean;
}) {
  const t = useTranslations("GetStart");
  const [expanded, setExpanded] = useState(false);
  const gridClassName = rows ? styles.planRows : styles.planGrid;
  const heading = t(rows ? "plansHeading" : "subscribeCdk");
  return (
    <section className={rows ? styles.planPanel : styles.plans} aria-label={heading}>
      {rows && <h2>{heading}</h2>}
      <div className={gridClassName}>
        {homePlans.map(plan => (
          <PlanCardA key={plan.plan_id} plan={plan} C2URate={C2URate} row={rows} />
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
            {expanded ? t("hide") : t("more")}
          </button>
          <div
            className={expanded ? gridClassName : undefined}
            id="additional-plans"
            hidden={!expanded}
          >
            {expanded &&
              morePlans.map(plan => (
                <PlanCardA key={plan.plan_id} plan={plan} C2URate={C2URate} row={rows} />
              ))}
          </div>
        </>
      )}
    </section>
  );
}
