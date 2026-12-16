import { getLocale, getTranslations } from "next-intl/server";
import { ArrowUpRightIcon, KeyIcon } from "@heroicons/react/24/outline";

import { Link } from "@/i18n/routing";
import IcpInfo from "@/components/home/IcpInfo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import styles from "./design-b.module.css";

export async function HeaderB({ current }: { current?: "home" | "projects" }) {
  const t = await getTranslations("GetStart");
  const layout = await getTranslations("Layout");
  const locale = await getLocale();
  return (
    <header className={styles.header}>
      <Link href="/get-start" className={styles.brand} aria-label={layout("home")}>
        <img
          className={styles.brandIcon}
          src="/brand/mirrorchyan-logo.webp"
          alt=""
          width="40"
          height="40"
        />
        <span>
          {locale === "zh" ? "Mirror酱" : "MirrorChyan"}
          <small>MIRRORCHYAN</small>
        </span>
      </Link>
      <nav aria-label={layout("navigation")}>
        <Link href="/get-start" aria-current={current === "home" ? "page" : undefined}>
          {t("subscribeCdk")}
        </Link>
        <Link href="/projects" aria-current={current === "projects" ? "page" : undefined}>
          {layout("projects")}
        </Link>
        <a href="https://github.com/MirrorChyan/docs" target="_blank" rel="noreferrer">
          {t("apiDoc")} <ArrowUpRightIcon />
        </a>
      </nav>
      <div className={styles.headerTools}>
        <Link href="/get-key" className={styles.lookup} aria-label={t("getKey")}>
          <KeyIcon />
          <span>{t("getKey")}</span>
          <ArrowUpRightIcon />
        </Link>
        <LanguageSwitcher />
      </div>
    </header>
  );
}

export async function HeroB({ compact = false }: { compact?: boolean }) {
  const t = await getTranslations("GetStart");
  const locale = await getLocale();
  const title = t("title");
  const brand = locale === "zh" ? "Mirror酱" : "MirrorChyan";
  // 标题里找不到品牌名时整句正常显示，不做强调
  const brandIndex = locale === "zh" ? title.indexOf(brand) : -1;
  const split = brandIndex >= 0 ? brandIndex + brand.length : -1;
  return (
    <div className={compact ? styles.compactHero : styles.hero}>
      <h1>
        {split > 0 ? (
          <>
            {title.slice(0, split)}
            <span>{title.slice(split)}</span>
          </>
        ) : (
          title
        )}
      </h1>
      <p>
        {t.rich("description", {
          br: () => (
            <>
              {locale === "en" && " "}
              <br className={styles.descriptionBreak} />
            </>
          ),
        })}
      </p>
    </div>
  );
}

export async function ShortcutsB({ showSubscribe = false }: { showSubscribe?: boolean }) {
  const t = await getTranslations("GetStart");
  const p = await getTranslations("Projects");
  return (
    <section className={styles.shortcuts} aria-label={p("shortcuts")}>
      <span>
        <KeyIcon />
        {p("shortcuts")}
      </span>
      <div>
        {showSubscribe && (
          <Link href="/get-start">
            {t("subscribeCdk")} <ArrowUpRightIcon />
          </Link>
        )}
        <Link href="/get-key">
          {t("getKey")} <ArrowUpRightIcon />
        </Link>
        <Link href="/transfer">
          {t("transfer")} <ArrowUpRightIcon />
        </Link>
        <a href="https://pd.qq.com/g/MirrorChyan" target="_blank" rel="noreferrer">
          {t("discussion")} <ArrowUpRightIcon />
        </a>
      </div>
    </section>
  );
}

/** 只有首页显式开启备案信息。 */
export async function FooterB({ showIcp = false }: { showIcp?: boolean }) {
  const t = await getTranslations("GetStart");
  return (
    <footer className={styles.footer}>
      <div className={styles.footerLinks}>
        <a href="https://github.com/MirrorChyan/docs" target="_blank" rel="noreferrer">
          {t("apiDoc")} <ArrowUpRightIcon />
        </a>
        <a href="https://github.com/MirrorChyan/user-frontend" target="_blank" rel="noreferrer">
          {t("openSource")} <ArrowUpRightIcon />
        </a>
        <a href="/disclaimer.html" target="_blank" rel="noreferrer">
          {t("disclaimer")}
        </a>
      </div>
      {showIcp && <IcpInfo className={styles.footerIcp} />}
    </footer>
  );
}
