"use client";

import React, { useState } from "react";
import { EyeIcon, EyeSlashIcon } from "@heroicons/react/16/solid";
import { ChartBarIcon } from "@heroicons/react/24/outline";
import controls from "@/components/design-c/controls.module.css";
import styles from "@/components/layout/flow.module.css";
import { useTranslations } from "next-intl";
import { Button, Input, Tooltip } from "@heroui/react";
import { Waypoints } from "lucide-react";
import { addToast, closeAll } from "@/components/AppToast";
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
  const [showToken, setShowToken] = useState(false);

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
        title: t("requiredFields"),
        type: "warning",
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
      const errorKey = result ? `errors.${result.revenueRes.ec}` : "errors.network";
      closeAll();
      addToast({
        title: t.has(errorKey) ? t(errorKey) : t("errors.default"),
        type: "danger",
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
          <div className="flex gap-3">
            <Input
              id="dashboard-rid"
              name="rid"
              label="RID"
              placeholder={t("ridPlaceholder")}
              autoCapitalize="none"
              spellCheck="false"
              classNames={{ base: "min-w-0", input: "text-base", inputWrapper: controls.input }}
            />
            <Tooltip content={t("tooltip")} placement="right" className={styles.sourceTooltip}>
              <button
                type="button"
                aria-label={t("tooltip")}
                aria-pressed={isUa}
                onClick={() => setIsUa(value => !value)}
                className={`${styles.sourceToggle} pointer-coarse:min-w-max pointer-coarse:content-center pointer-coarse:gap-0.5 pointer-coarse:px-2`}
              >
                <Waypoints size={22} className="pointer-coarse:size-5" aria-hidden="true" />
                <span className="hidden text-xs pointer-coarse:block">{t("checkInSource")}</span>
              </button>
            </Tooltip>
          </div>
          <Input
            name="token"
            label={t("token")}
            placeholder={t("tokenPlaceholder")}
            type={showToken ? "text" : "password"}
            autoComplete="off"
            autoCapitalize="none"
            spellCheck="false"
            classNames={{ input: "text-base", inputWrapper: controls.input }}
            endContent={
              <button
                type="button"
                aria-label={showToken ? t("hideToken") : t("showToken")}
                onClick={() => setShowToken(value => !value)}
                className="grid size-11 shrink-0 cursor-pointer place-items-center rounded-full"
              >
                {showToken ? <EyeSlashIcon /> : <EyeIcon />}
              </button>
            }
          />
          <Button type="submit" isLoading={isLoading} className={styles.primary}>
            {t("confirm")}
          </Button>
        </form>
      </section>
    </div>
  );
}
