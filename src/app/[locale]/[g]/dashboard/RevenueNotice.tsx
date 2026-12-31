import { useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import { InformationCircleIcon, XMarkIcon } from "@heroicons/react/24/outline";
import styles from "@/components/dashboard/dashboard.module.css";
import { getStorageItem, setStorageItem } from "@/lib/utils/storage";
import type { RevenueResponse } from "./page";

export default function RevenueNotice({
  notice,
}: {
  notice: NonNullable<RevenueResponse["notice"]>;
}) {
  const locale = useLocale();
  const t = useTranslations("Dashboard");
  const storageKey = `dashboard.notice.${notice.id}.dismissed`;
  const [dismissed, setDismissed] = useState(() => getStorageItem(storageKey) === "1");
  if (dismissed) return null;

  return (
    <aside className={styles.notice}>
      <InformationCircleIcon className="size-5" aria-hidden="true" />
      <p>{locale === "zh" ? notice.zh : notice.en}</p>
      <button
        type="button"
        aria-label={t("dismissNotice")}
        onClick={() => {
          setDismissed(true);
          setStorageItem(storageKey, "1");
        }}
      >
        <XMarkIcon className="size-5" aria-hidden="true" />
      </button>
    </aside>
  );
}
