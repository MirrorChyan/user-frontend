import { ChevronDown, ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import type { Plan } from "@/app/requests/plan";
import PlanTitle from "@/components/PlanTitle";
import styles from "@/components/layout/flow.module.css";

const limits = { min: 2, max: 200 };

export function isValidBulkQuantity(value: string) {
  return /^\d+$/.test(value) && Number(value) >= limits.min && Number(value) <= limits.max;
}

interface BulkOrderSummaryProps {
  plans: Plan[];
  planId: string;
  onPlanChange: (planId: string) => void;
  quantity: string;
  onQuantityChange: (value: string) => void;
  disabled: boolean;
  priceInfo?: { currentPrice: string; finalPrice: string };
}

export default function BulkOrderSummary({
  plans,
  planId,
  onPlanChange,
  quantity,
  onQuantityChange,
  disabled,
  priceInfo,
}: BulkOrderSummaryProps) {
  const t = useTranslations("Checkout");
  const gT = useTranslations("GetStart");
  const valid = isValidBulkQuantity(quantity);
  return (
    <>
      <h2 className={styles.sectionTitle}>
        <ReceiptText className="size-5" />
        {t("orderSummary")}
      </h2>
      <fieldset className="mb-5 min-w-0 space-y-4" disabled={disabled}>
        <label className="block">
          <span className={styles.label}>{t("bulkPlan")}</span>
          <span className="relative block">
            <select
              className={`${styles.input} cursor-pointer appearance-none pe-10`}
              value={planId}
              onChange={event => onPlanChange(event.target.value)}
            >
              {plans.map(plan => (
                <option key={plan.plan_id} value={plan.plan_id}>
                  <PlanTitle title={plan.title} />
                </option>
              ))}
            </select>
            <ChevronDown className="pointer-events-none absolute end-3 top-1/2 size-5 -translate-y-1/2 text-(--mc-muted)" />
          </span>
        </label>
        <div>
          <label className={styles.label} htmlFor="buy-count">
            {t("bulkQuantity")}
          </label>
          <div className="flex flex-wrap gap-2">
            <input
              id="buy-count"
              className={`${styles.input} min-w-0 flex-[1_1_5rem] tabular-nums`}
              inputMode="numeric"
              autoComplete="off"
              value={quantity}
              aria-describedby="buy-count-hint"
              aria-invalid={!valid}
              onChange={event => onQuantityChange(event.target.value)}
            />
            {[10, 50, 100].map(count => (
              <button
                key={count}
                type="button"
                className="min-h-11 min-w-11 cursor-pointer rounded-xl bg-(--mc-soft) px-2 font-medium tabular-nums hover:bg-(--mc-tint) aria-pressed:bg-(--mc-tint) aria-pressed:text-(--mc-accent)"
                aria-pressed={valid && Number(quantity) === count}
                onClick={() => onQuantityChange(String(count))}
              >
                {count}
              </button>
            ))}
          </div>
          <p
            id="buy-count-hint"
            className={`mt-2 text-sm ${valid ? "text-(--mc-muted)" : "text-red-700 dark:text-red-400"}`}
          >
            {t(valid ? "bulkQuantityHint" : "bulkQuantityError", limits)}
          </p>
        </div>
      </fieldset>
      <dl className={styles.summary}>
        <div>
          <dt>{t("bulkUnitPrice")}</dt>
          <dd>{priceInfo ? `${gT("priceSymbol")} ${priceInfo.currentPrice}` : "—"}</dd>
        </div>
        <div className={styles.total}>
          <dt>{t("totalAmount")}</dt>
          <dd aria-live="polite">
            {valid && priceInfo ? `${gT("priceSymbol")} ${priceInfo.finalPrice}` : "—"}
          </dd>
        </div>
      </dl>
    </>
  );
}
