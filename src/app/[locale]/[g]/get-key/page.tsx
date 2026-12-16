"use client";

import type { FormEvent } from "react";
import { useTranslations } from "next-intl";
import { KeyIcon, ArrowRightIcon } from "@heroicons/react/24/outline";
import styles from "@/components/design-c/flow.module.css";
import PaymentIcon from "@/components/checkout/PaymentIcon";
import { useRouter } from "@/i18n/routing";
import QQGroupLink from "@/components/QQGroupLink";

export default function GetKey() {
  const t = useTranslations("GetKey");
  const router = useRouter();

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const orderId = (new FormData(e.currentTarget).get("key") as string).trim();
    if (!orderId) return;
    router.push(`/projects?order_id=${encodeURIComponent(orderId)}`);
  };

  return (
    <div className={styles.center}>
      <section className={styles.formCard}>
        <div className={styles.formIcon}>
          <KeyIcon />
        </div>
        <h1 className={styles.title}>{t("title")}</h1>
        <form method="dialog" onSubmit={handleSubmit} className={styles.form}>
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
              aria-describedby="order-hints"
              required
              className={styles.input}
            />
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
