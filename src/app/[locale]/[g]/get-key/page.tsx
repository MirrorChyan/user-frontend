"use client";

import { useState, type FormEvent } from "react";
import { useTranslations } from "next-intl";
import { KeyIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import styles from "@/components/layout/flow.module.css";
import PaymentIcon from "@/components/checkout/PaymentIcon";
import { useRouter } from "@/i18n/routing";
import QQGroupLink from "@/components/QQGroupLink";

export default function GetKey() {
  const t = useTranslations("GetKey");
  const router = useRouter();
  const [missing, setMissing] = useState(false);

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const input = e.currentTarget.elements.namedItem("key") as HTMLInputElement;
    const orderId = input.value.trim();
    if (!orderId) {
      setMissing(true);
      input.focus();
      return;
    }
    router.push(`/projects?order_id=${encodeURIComponent(orderId)}`);
  };

  return (
    <div className={styles.center}>
      <section className={styles.formCard}>
        <div className={styles.formIcon}>
          <KeyIcon />
        </div>
        <h1 className={styles.title}>{t("title")}</h1>
        <form method="dialog" onSubmit={handleSubmit} className={styles.form} noValidate>
          <div>
            <label htmlFor="key" className={styles.label}>
              {t("inputPlaceholder")}
            </label>
            <input
              id="key"
              name="key"
              type="text"
              autoComplete="off"
              autoCapitalize="none"
              spellCheck={false}
              aria-invalid={missing}
              aria-describedby={missing ? "key-error order-hints" : "order-hints"}
              onChange={event => {
                if (event.target.value.trim()) setMissing(false);
              }}
              required
              className={styles.input}
            />
            {missing && (
              <p
                id="key-error"
                role="alert"
                className="mt-2 text-sm text-red-700 dark:text-red-400"
              >
                {t("required")}
              </p>
            )}
          </div>
          <button type="submit" className={styles.primary}>
            {t("getKey")}
            <ArrowRightIcon />
          </button>
        </form>
        <ul id="order-hints" className={styles.orderHints}>
          <li>
            <PaymentIcon type="wechat" className="size-6 shrink-0" />
            {t("wechatOrderId")}
          </li>
          <li>
            <PaymentIcon type="alipay" className="size-6 shrink-0" />
            {t("alipayOrderId")}
          </li>
        </ul>
        <div className="mt-3 text-center text-sm">
          <QQGroupLink text={t("haveQuestion")} />
        </div>
      </section>
    </div>
  );
}
