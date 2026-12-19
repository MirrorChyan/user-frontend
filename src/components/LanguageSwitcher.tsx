"use client";

import { useTransition } from "react";
import { useLocale } from "next-intl";
import { usePathname, useRouter } from "@/i18n/routing";
import Spinner from "@/components/checkout/Spinner";
import styles from "./language-switcher.module.css";

export default function LanguageSwitcher({ className = "" }: { className?: string }) {
  const locale = useLocale();
  const router = useRouter();
  const pathname = usePathname();
  const [isPending, startTransition] = useTransition();

  const isZh = locale === "zh";
  const otherLocale = isZh ? "en" : "zh";

  const toggleLocale = () => {
    // usePathname 不含查询参数和锚点
    const { search, hash } = window.location;
    startTransition(() => {
      router.replace(`${pathname}${search}${hash}`, { locale: otherLocale });
    });
  };

  return (
    <button
      type="button"
      onClick={toggleLocale}
      disabled={isPending}
      aria-label={isZh ? "中 EN，切换至英文" : "中 EN, switch to Chinese"}
      aria-busy={isPending}
      className={`${styles.switcher} ${className}`}
    >
      {isPending && <Spinner size="sm" className="absolute text-(--mc-accent)" />}
      <span data-active={isZh}>中</span>
      <span data-active={!isZh}>EN</span>
    </button>
  );
}
