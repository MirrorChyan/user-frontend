"use client";

import React, { useState } from "react";
import { ChartBarIcon } from "@heroicons/react/24/outline";
import styles from "@/components/layout/flow.module.css";
import { useTranslations } from "next-intl";
import { Button, Switch } from "@heroui/react";
import { addToast, closeAll } from "@heroui/toast";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import YearMonthPicker from "@/components/YearMonthPicker";
import { RevenueResponse, RevenueType, StatData } from "@/app/[locale]/[g]/dashboard/page";

type LoginFormProps = {
  onLoginSuccess: (data: RevenueType[], rid: string, date: string, statData: StatData) => void;
};

type StatResponse = { ec: number; data?: StatData };

async function fetchDashboardData(rid: string, token: string, month: string, isUa: boolean) {
  const headers = { Authorization: token };
  const revenueQuery = new URLSearchParams({ rid, date: month, is_ua: String(+isUa) });
  const statQuery = new URLSearchParams({ rid });
  const [revenueRes, statRes] = await Promise.all([
    fetch(`${CLIENT_BACKEND}/api/billing/revenue?${revenueQuery}`, { headers }).then(
      res => res.json() as Promise<RevenueResponse>
    ),
    // 统计数据是可选的，失败时不影响收益数据展示
    fetch(`${CLIENT_BACKEND}/api/billing/stat/resources?${statQuery}`, { headers })
      .then(res => res.json() as Promise<StatResponse>)
      .catch((): StatResponse => ({ ec: -1 })),
  ]);
  return { revenueRes, statRes };
}

export default function LoginForm({ onLoginSuccess }: LoginFormProps) {
  const t = useTranslations("Dashboard");

  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isUa, setIsUa] = useState<boolean>(false);

  // Form submission
  const onSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    const formData = new FormData(e.currentTarget);
    const month = `${formData.get("year")}${formData.get("month")}`;
    const rid = (formData.get("rid") as string)?.trim();
    const token = (formData.get("token") as string)?.trim();

    if (!rid || !token) {
      closeAll();
      addToast({
        description: t("requiredFields"),
        color: "warning",
      });
      return;
    }

    setIsLoading(true);
    const result = await fetchDashboardData(rid, token, month, isUa).catch((error: unknown) => {
      console.error("Error:", error);
      return null;
    });
    setIsLoading(false);

    if (!result || result.revenueRes.ec !== 200) {
      closeAll();
      addToast({
        description: t("error"),
        color: "warning",
      });
      return;
    }

    const { revenueRes, statRes } = result;
    const statData: StatData = statRes.ec === 200 ? (statRes.data ?? {}) : {};
    onLoginSuccess(revenueRes.data, rid, month, statData);
  };

  return (
    <div className={styles.center}>
      <section className={styles.formCard}>
        <div className={styles.formIcon}>
          <ChartBarIcon />
        </div>
        <h1 className={styles.title}>{t("title")}</h1>
        <form className={styles.form} method="dialog" onSubmit={onSubmit} autoComplete="off">
          <YearMonthPicker />
          <label>
            <span className={styles.label}>{t("rid")}</span>
            <input
              className={styles.input}
              name="rid"
              type="text"
              autoCapitalize="none"
              spellCheck={false}
            />
          </label>
          <label>
            <span className={styles.label}>{t("token")}</span>
            <input className={styles.input} name="token" type="password" autoComplete="off" />
          </label>
          <Switch
            isSelected={isUa}
            onValueChange={setIsUa}
            classNames={{
              base: "min-h-11 max-w-none flex-row-reverse justify-between",
              wrapper: "me-0 group-data-[selected=true]:bg-[var(--mc-button)]",
              label: "text-[var(--mc-ink)] text-sm",
            }}
          >
            {t("tooltip")}
          </Switch>
          <Button type="submit" isLoading={isLoading} className={styles.primary}>
            {t("confirm")}
          </Button>
        </form>
      </section>
    </div>
  );
}
