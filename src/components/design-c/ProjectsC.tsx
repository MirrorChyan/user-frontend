import { Suspense } from "react";
import { getLocale, getTranslations } from "next-intl/server";
import { ChevronRightIcon } from "@heroicons/react/20/solid";
import { PlusIcon, ArrowUpRightIcon } from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import { Link } from "@/i18n/routing";
import { Footer, Header } from "@/components/layout/Shell";
import shell from "@/components/layout/shell.module.css";
import ShortcutsC from "./ShortcutsC";
import ProjectsCatalogC from "./ProjectsCatalogC";
import styles from "./catalog.module.css";

export default async function ProjectsC({ projects }: { projects: ProjectCardProps[] | null }) {
  const locale = await getLocale();
  const c = await getTranslations("LayoutC");
  const t = await getTranslations("GetStart");
  const p = await getTranslations("Projects");

  return (
    <div className={shell.page} data-page-design="c">
      <Header current="projects" />
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1>{t("title")}</h1>
          <p>{c.rich("description", { br: () => (locale === "zh" ? <br /> : " ") })}</p>
          <Link href="/get-start#plans-title">
            {c("viewPlans")}
            <ChevronRightIcon />
          </Link>
        </div>
        {projects?.length ? (
          <Suspense fallback={null}>
            <ProjectsCatalogC projects={projects} />
          </Suspense>
        ) : (
          <p className={styles.empty} role="status">
            {projects ? p("empty") : p("loadFailed")}
          </p>
        )}
        <a
          className={styles.integration}
          href="https://github.com/MirrorChyan/docs"
          target="_blank"
          rel="noreferrer"
        >
          <span>
            <PlusIcon />
          </span>
          <div>
            <h2>{p("joinUs")}</h2>
            <p>{c("contactUs")}</p>
          </div>
          <span className={styles.integrationAction}>
            {t("apiDoc")}
            <ArrowUpRightIcon />
          </span>
        </a>
        <ShortcutsC showSubscribe />
      </main>
      <Footer />
    </div>
  );
}
