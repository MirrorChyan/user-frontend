import styles from "@/components/layout/flow.module.css";
import { CreditCard } from "lucide-react";
import { useTranslations } from "next-intl";
import { PlanInfoDetail } from "@/app/[locale]/[g]/checkout/Checkout";
import PaymentOption from "./PaymentOption";
import type { PaymentMethod } from "@/lib/utils/payment";

interface PaymentMethodSelectorProps {
  planInfo: PlanInfoDetail;
  value: PaymentMethod;
  onChange: (method: PaymentMethod) => void;
  disabled?: boolean;
}

export default function PaymentMethodSelector({
  planInfo,
  value,
  onChange,
  disabled,
}: PaymentMethodSelectorProps) {
  const t = useTranslations("Checkout");
  return (
    <fieldset className="mb-6 min-w-0 space-y-3" disabled={disabled}>
      <legend className={styles.sectionTitle}>
        <CreditCard className="size-5" />
        {t("paymentMethod")}
      </legend>
      {planInfo.alipay_id && (
        <PaymentOption method="alipay" checked={value === "alipay"} onChange={onChange} recommend />
      )}
      {planInfo.weixin_id && (
        <PaymentOption method="wechatPay" checked={value === "wechatPay"} onChange={onChange} />
      )}
      {/* 爱发电支付暂时禁用 */}
    </fieldset>
  );
}
