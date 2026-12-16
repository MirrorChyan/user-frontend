import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PlusIcon, ArrowRightIcon } from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import { displayAppCount } from "@/lib/utils/project";
import { FooterB, HeaderB, HeroB, ShortcutsB } from "./Shell";
import ProjectsCatalogB from "./ProjectsCatalogB";
import styles from "./design-b.module.css";

export default async function ProjectsB({ projects }: { projects: ProjectCardProps[] | null }) {
  const t = await getTranslations("GetStart");
  const p = await getTranslations("Projects");
  const b = await getTranslations("LayoutB");
  const appCount = displayAppCount(projects?.length ?? 0);
  const count = `${appCount}+`;
  const countLabel = t("viewProjects", { appCount });
  const countPosition = countLabel.indexOf(count);
  return (
    <div className={styles.page} data-page-design="b">
      <HeaderB current="projects" />
      <main className={styles.projectsMain}>
        <div className={styles.projectsIntro}>
          <HeroB compact />
          {appCount > 0 && (
            <span className={styles.catalogTotal}>
              {countPosition >= 0 ? (
                <>
                  <span>{countLabel.slice(0, countPosition)}</span>
                  <strong>{count}</strong>
                  <span>{countLabel.slice(countPosition + count.length)}</span>
                </>
              ) : (
                countLabel
              )}
            </span>
          )}
        </div>
        {projects?.length ? (
          <Suspense fallback={null}>
            <ProjectsCatalogB projects={projects} />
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
            <p>{b("contactUs")}</p>
          </div>
          <span className={styles.integrationAction}>
            {t("apiDoc")}
            <ArrowRightIcon />
          </span>
        </a>
        <ShortcutsB showSubscribe />
      </main>
      <FooterB />
    </div>
  );
}
