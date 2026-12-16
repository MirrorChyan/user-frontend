"use client";

import { useTranslations } from "next-intl";
import styles from "@/components/design-a/flow.module.css";

function formatMonth(month: number) {
  return month.toString().padStart(2, "0");
}

export default function YearMonthPicker() {
  const t = useTranslations("Dashboard");
  const today = new Date();
  const currentYear = today.getFullYear();
  const startYear = 2025;
  const years = Array.from({ length: currentYear - startYear + 1 }, (_, i) => startYear + i);
  const months = Array.from({ length: 12 }, (_, i) => formatMonth(i + 1));

  return (
    <div className="grid grid-cols-2 gap-3">
      <label>
        <span className={styles.label}>{t("yearInput")}</span>
        <select id="dashboard-year" className={styles.input} name="year" defaultValue={currentYear}>
          {years.map(year => (
            <option key={year}>{year}</option>
          ))}
        </select>
      </label>
      <label>
        <span className={styles.label}>{t("monthInput")}</span>
        <select
          id="dashboard-month"
          className={styles.input}
          name="month"
          defaultValue={formatMonth(today.getMonth() + 1)}
        >
          {months.map(month => (
            <option key={month}>{month}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
