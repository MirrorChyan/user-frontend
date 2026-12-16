import styles from "@/components/design-a/flow.module.css";
import { ReceiptText } from "lucide-react";
import { useTranslations } from "next-intl";
import { PlanInfoDetail } from "@/app/[locale]/[g]/checkout/Checkout";

interface PriceInfo {
  finalPrice: string;
  originPrice: string;
  currentPrice: string;
  hasDiscount: boolean;
}

interface OrderSummaryCardProps {
  planInfo: PlanInfoDetail;
  paymentMethod: string;
  priceInfo: PriceInfo;
}

export default function OrderSummaryCard({
  planInfo,
  paymentMethod,
  priceInfo,
}: OrderSummaryCardProps) {
  const t = useTranslations("Checkout");
  const gT = useTranslations("GetStart");
  const { finalPrice, originPrice, currentPrice, hasDiscount } = priceInfo;

  return (
    <>
      <h2 className={styles.sectionTitle}>
        <ReceiptText className="size-5" />
        {t("orderSummary")}
      </h2>
      <dl className={styles.summary}>
        <div>
          <dt>{t("productName")}</dt>
          <dd>
            {gT.has(`planTitle.${planInfo.title}`)
              ? gT(`planTitle.${planInfo.title}`)
              : planInfo.title}
          </dd>
        </div>
        <div>
          <dt>{t(hasDiscount ? "originalPrice" : "Price")}</dt>
          <dd className={hasDiscount ? "text-(--a-muted) line-through" : undefined}>
            {gT("priceSymbol")} {originPrice}
          </dd>
        </div>
        {hasDiscount && (
          <div>
            <dt>{t("discountPrice")}</dt>
            <dd className="text-emerald-700 dark:text-emerald-400">
              {gT("priceSymbol")} {currentPrice}
            </dd>
          </div>
        )}
        <div>
          <dt>{t("paymentMethod")}</dt>
          <dd>{t(paymentMethod)}</dd>
        </div>
        <div className={styles.total}>
          <dt>{t("totalAmount")}</dt>
          <dd>
            {gT("priceSymbol")} {finalPrice}
          </dd>
        </div>
      </dl>
    </>
  );
}
