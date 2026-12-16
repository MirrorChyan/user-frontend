import styles from "@/components/design-a/flow.module.css";
import { useTranslations } from "next-intl";
import type { PaymentMethod } from "@/lib/utils/payment";
import PaymentIcon from "./PaymentIcon";

export default function PaymentOption({
  method,
  checked,
  onChange,
  recommend = false,
}: {
  method: PaymentMethod;
  checked: boolean;
  onChange: (method: PaymentMethod) => void;
  recommend?: boolean;
}) {
  const t = useTranslations("Checkout");
  return (
    <label className={styles.paymentOption}>
      <PaymentIcon type={method === "wechatPay" ? "wechat" : method} className="size-8 shrink-0" />
      <span className="flex flex-wrap items-center gap-x-2 gap-y-0.5 font-medium">
        {t(method)}
        {recommend && <span className="text-sm text-(--a-accent)">{t("recommend")}</span>}
      </span>
      <input
        type="radio"
        name="payment"
        value={method}
        checked={checked}
        onChange={() => onChange(method)}
      />
    </label>
  );
}
