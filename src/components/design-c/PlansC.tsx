"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { ChevronDownIcon } from "@heroicons/react/20/solid";

import type { Plan } from "@/app/requests/plan";
import Exposure from "@/components/Exposure";
import { useGroup } from "@/components/GroupProvider";
import { Slot } from "@/config/group";
import { getStandardPlans } from "@/lib/utils/plan";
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
  const card = useGroup(Slot.PlanCard);
  const badge = useGroup(Slot.AnnualBadge);
  const plans = getStandardPlans(homePlans);
  const testPrices =
    plans && (card !== "c" || Object.values(plans).every(plan => plan.checkout_price));
  const testBadge =
    plans &&
    !!plans.annual.popular &&
    Number(plans.annual.price) / 12 <
      Math.min(Number(plans.monthly.price), Number(plans.quarterly.price) / 3);
  const annualBadge = testBadge && badge !== "o" ? c(`annualBadge.${badge}`) : undefined;

  return (
    <section className={styles.plans} aria-labelledby="plans-title">
      {testPrices && <Exposure slot={Slot.PlanCard} />}
      {testBadge && <Exposure slot={Slot.AnnualBadge} />}
      <h2 id="plans-title">{c("choosePlan")}</h2>
      {!homePlans.length && !morePlans.length && <p role="status">{t("noPlans")}</p>}
      <div className={styles.planGrid}>
        {homePlans.map(plan => {
          const months = plan === plans?.annual ? 12 : plan === plans?.quarterly ? 3 : undefined;
          const showDetails =
            testPrices && card !== "o" && (months !== undefined || plan === plans.monthly);
          const referencePrice =
            showDetails && card === "c" ? plan.checkout_price : plan.original_price;
          return (
            <PlanCardC
              key={plan.plan_id}
              plan={plan}
              C2URate={C2URate}
              months={showDetails ? months : undefined}
              monthlyPrice={showDetails && card === "b" ? plans.monthly.price : undefined}
              referencePrice={referencePrice}
              badge={plan === plans?.annual ? annualBadge : undefined}
            />
          );
        })}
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
