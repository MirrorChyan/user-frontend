import { getLocale, getTranslations } from "next-intl/server";
import { ArrowUpRightIcon } from "@heroicons/react/24/outline";

import { Link } from "@/i18n/routing";
import LegalLinks from "./LegalLinks";
import IcpInfo from "@/components/home/IcpInfo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import styles from "./shell.module.css";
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

export async function Header({ current }: { current?: "home" | "projects" | "lookup" }) {
  const t = await getTranslations("GetStart");
  const layout = await getTranslations("Layout");
  return (
    <header className={styles.header}>
      <div className={styles.navbar}>
        <Brand />
        <nav aria-label={layout("navigation")}>
          <Link href="/get-start" aria-current={current === "home" ? "page" : undefined}>
            {layout("subscribe")}
          </Link>
          <Link href="/projects" aria-current={current === "projects" ? "page" : undefined}>
            {layout("projects")}
          </Link>
          <Link href="/get-key" aria-current={current === "lookup" ? "page" : undefined}>
            {layout("lookup")}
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

export function PageFrame({ children, lookup }: { children: React.ReactNode; lookup?: boolean }) {
  return (
    <div className={styles.page}>
      <Header current={lookup ? "lookup" : undefined} />
      <main className={flow.main}>{children}</main>
      <Footer />
    </div>
  );
}

/** Developer workspace: keep its navigation separate from the public website. */
export async function DashboardFrame({ children }: { children: React.ReactNode }) {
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

/** 只有首页显式开启备案信息。 */
export async function Footer({ showIcp = false }: { showIcp?: boolean }) {
  const t = await getTranslations("GetStart");
  const layout = await getTranslations("Layout");
  return (
    <footer className={styles.footer}>
      <div className={styles.footerLinks}>
        <a href="https://github.com/MirrorChyan/docs" target="_blank" rel="noreferrer">
          {t("apiDoc")} <ArrowUpRightIcon />
        </a>
        <a href="https://github.com/MirrorChyan/user-frontend" target="_blank" rel="noreferrer">
          {layout("source")} <ArrowUpRightIcon />
        </a>
        <LegalLinks />
      </div>
      {showIcp && (
        <div className="flex flex-wrap items-center justify-center gap-x-4 text-center">
          <span lang="zh-CN">铜陵市铜官区米诺斯互联网科技工作室（个体工商户）</span>
          <IcpInfo className={styles.footerIcp} />
        </div>
      )}
    </footer>
  );
}
