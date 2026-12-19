"use client";

import { useTranslations } from "next-intl";
import { useState, useSyncExternalStore } from "react";
import SelectC from "@/components/design-c/SelectC";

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
  const [year, setYear] = useState<string>();
  const [month, setMonth] = useState<string>();
  const currentYear = Math.max(Number(today.slice(0, 4)) || startYear, startYear);
  const years = Array.from({ length: currentYear - startYear + 1 }, (_, i) =>
    String(startYear + i)
  );
  const months = Array.from({ length: 12 }, (_, i) => formatMonth(i + 1));

  return (
    <div className="grid grid-cols-2 gap-3">
      <SelectC
        name="year"
        label={t("yearInput")}
        placeholder={t("thisYear")}
        options={years}
        value={year ?? today.slice(0, 4)}
        onChange={setYear}
      />
      <SelectC
        name="month"
        label={t("monthInput")}
        placeholder={t("thisMonth")}
        options={months}
        value={month ?? today.slice(4)}
        onChange={setMonth}
      />
    </div>
  );
}
