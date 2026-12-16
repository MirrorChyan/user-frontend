import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowUpRightIcon,
  ArrowsRightLeftIcon,
  ChatBubbleLeftRightIcon,
  KeyIcon,
  CreditCardIcon,
} from "@heroicons/react/24/outline";

import { Link } from "@/i18n/routing";
import IcpInfo from "@/components/home/IcpInfo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import styles from "./design-a.module.css";
import flow from "./flow.module.css";

async function Brand({ dashboard = false }: { dashboard?: boolean }) {
  const locale = await getLocale();
  return (
    <Link href={dashboard ? "/dashboard" : "/get-start"} className={styles.brand}>
      <img src="/brand/mirrorchyan-logo.webp" alt="" width="36" height="36" />
      {locale === "zh" ? "Mirror 酱" : "MirrorChyan"}
    </Link>
  );
}

export async function HeaderA({ current }: { current?: "home" | "projects" | "lookup" }) {
  const t = await getTranslations("GetStart");
  const a = await getTranslations("LayoutA");
  return (
    <header className={styles.header}>
      <div className={styles.navbar}>
        <Brand />
        <nav aria-label={a("navigation")}>
          <Link href="/get-start" aria-current={current === "home" ? "page" : undefined}>
            {a("subscribe")}
          </Link>
          <Link href="/projects" aria-current={current === "projects" ? "page" : undefined}>
            {a("projects")}
          </Link>
          <Link href="/get-key" aria-current={current === "lookup" ? "page" : undefined}>
            {a("lookup")}
          </Link>
          <a href="https://github.com/MirrorChyan/docs" target="_blank" rel="noreferrer">
            {t("apiDoc")} <ArrowUpRightIcon />
          </a>
        </nav>
        <LanguageSwitcher className={styles.language} />
      </div>
    </header>
  );
}

export function PageFrameA({ children, lookup }: { children: React.ReactNode; lookup?: boolean }) {
  return (
    <div className={styles.page}>
      <HeaderA current={lookup ? "lookup" : undefined} />
      <main className={flow.main}>{children}</main>
      <FooterA />
    </div>
  );
}

/** Developer workspace: keep its navigation separate from the public website. */
export async function DashboardFrameA({ children }: { children: React.ReactNode }) {
  const t = await getTranslations("Dashboard");
  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <div className={`${styles.navbar} ${styles.dashboardBar}`}>
          <Brand dashboard />
          <span>{t("title")}</span>
          <LanguageSwitcher className={styles.language} />
        </div>
      </header>
      <main className={styles.dashboardMain}>{children}</main>
    </div>
  );
}

export async function ShortcutsA({ showSubscribe = false }: { showSubscribe?: boolean }) {
  const t = await getTranslations("GetStart");
  const a = await getTranslations("LayoutA");
  const p = await getTranslations("Projects");
  return (
    <nav className={styles.shortcuts} aria-label={p("shortcuts")}>
      {showSubscribe && (
        <Link href="/get-start">
          <CreditCardIcon /> {a("subscribe")}
        </Link>
      )}
      <Link href="/get-key">
        <KeyIcon /> {a("lookup")}
      </Link>
      <Link href="/transfer">
        <ArrowsRightLeftIcon /> {a("transfer")}
      </Link>
      <a href="https://pd.qq.com/g/MirrorChyan" target="_blank" rel="noreferrer">
        <ChatBubbleLeftRightIcon /> {t("discussion")}
      </a>
    </nav>
  );
}

/** 只有首页显式开启备案信息。 */
export async function FooterA({ showIcp = false }: { showIcp?: boolean }) {
  const t = await getTranslations("GetStart");
  const a = await getTranslations("LayoutA");
  return (
    <footer className={styles.footer}>
      <div className={styles.footerLinks}>
        <a href="https://github.com/MirrorChyan/docs" target="_blank" rel="noreferrer">
          {t("apiDoc")} <ArrowUpRightIcon />
        </a>
        <a href="https://github.com/MirrorChyan/user-frontend" target="_blank" rel="noreferrer">
          {a("source")} <ArrowUpRightIcon />
        </a>
        <a href="/disclaimer.html" target="_blank" rel="noreferrer">
          {t("disclaimer")}
        </a>
      </div>
      {showIcp && <IcpInfo className={styles.footerIcp} />}
    </footer>
  );
}
