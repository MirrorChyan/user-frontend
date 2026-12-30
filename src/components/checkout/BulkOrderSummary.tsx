import { ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Plan } from "@/app/requests/plan";
import PlanTitle from "@/components/PlanTitle";
import styles from "@/components/layout/flow.module.css";

export const bulkLimits = { min: 2, max: 200 };

interface BulkOrderSummaryProps {
  plans: Plan[];
  planId: string;
  planTitle: string;
  onPlanChange: (planId: string) => void;
  quantity: string;
  onQuantityChange: (value: string) => void;
  invalid: boolean;
  disabled: boolean;
  priceInfo: { currentPrice: string; finalPrice: string };
}

export default function BulkOrderSummary({
  plans,
  planId,
  planTitle,
  onPlanChange,
  quantity,
  onQuantityChange,
  invalid,
  disabled,
  priceInfo,
}: BulkOrderSummaryProps) {
  const t = useTranslations("Checkout");
  const symbol = useTranslations("GetStart")("priceSymbol");
  return (
    <section className={styles.card}>
      <h2 className={styles.sectionTitle}>
        <ReceiptText className="size-5" />
        {t("orderSummary")}
      </h2>
      <fieldset className="mb-5 min-w-0 space-y-4" disabled={disabled}>
        <label className="block">
          <span className={styles.label}>{t("bulkPlan")}</span>
          <select
            className={styles.input}
            value={planId}
            onChange={event => onPlanChange(event.target.value)}
          >
            {!plans.some(plan => plan.plan_id === planId) && (
              <option value={planId} hidden disabled>
                <PlanTitle title={planTitle} />
              </option>
            )}
            {plans.map(plan => (
              <option key={plan.plan_id} value={plan.plan_id}>
                <PlanTitle title={plan.title} />
              </option>
            ))}
          </select>
        </label>
        <label className="block">
          <span className={styles.label}>{t("bulkQuantity")}</span>
          <input
            className={styles.input}
            inputMode="numeric"
            autoComplete="off"
            value={quantity}
            aria-invalid={invalid}
            aria-describedby="buy-count-hint"
            onChange={event => onQuantityChange(event.target.value)}
          />
        </label>
        <p id="buy-count-hint" className={invalid ? "text-red-600" : "text-sm text-(--mc-muted)"}>
          {t(invalid ? "bulkQuantityError" : "bulkQuantityHint", bulkLimits)}
        </p>
      </fieldset>
      <dl className={styles.summary}>
        <div>
          <dt>{t("bulkUnitPrice")}</dt>
          <dd>
            {symbol} {priceInfo.currentPrice}
          </dd>
        </div>
        <div className={styles.total}>
          <dt>{t("totalAmount")}</dt>
          <dd aria-live="polite">{invalid ? "—" : `${symbol} ${priceInfo.finalPrice}`}</dd>
        </div>
      </dl>
    </section>
  );
}
