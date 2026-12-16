"use client";

import { useTranslations } from "next-intl";
import { useSyncExternalStore } from "react";
import styles from "@/components/layout/flow.module.css";

const startYear = 2025;
const subscribe = () => () => {};

function formatMonth(month: number) {
  return month.toString().padStart(2, "0");
}

function currentMonth() {
  const today = new Date();
  return `${today.getFullYear()}${formatMonth(today.getMonth() + 1)}`;
}

export default function YearMonthPicker() {
  const t = useTranslations("Dashboard");
  // 静态页和水合首帧都不写入构建日期，浏览器接管后只补全用户还没选过的字段。
  const today = useSyncExternalStore(subscribe, currentMonth, () => "");
  const currentYear = Number(today.slice(0, 4)) || startYear;
  const years = Array.from({ length: currentYear - startYear + 1 }, (_, i) => startYear + i);
  const months = Array.from({ length: 12 }, (_, i) => formatMonth(i + 1));

  return (
    <div className="grid grid-cols-2 gap-3">
      <label>
        <span className={styles.label}>{t("yearInput")}</span>
        <select
          id="dashboard-year"
          className={styles.input}
          name="year"
          defaultValue=""
          ref={select => {
            if (select && !select.value) select.value = today.slice(0, 4);
          }}
        >
          <option value="" hidden>
            {t("thisYear")}
          </option>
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
          defaultValue=""
          ref={select => {
            if (select && !select.value) select.value = today.slice(4);
          }}
        >
          <option value="" hidden>
            {t("thisMonth")}
          </option>
          {months.map(month => (
            <option key={month}>{month}</option>
          ))}
        </select>
      </label>
    </div>
  );
}
