import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PlusIcon, ArrowUpRightIcon } from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import { displayAppCount } from "@/lib/utils/project";
import { Footer, Header } from "@/components/layout/Shell";
import shell from "@/components/layout/shell.module.css";
import ShortcutsC from "./ShortcutsC";
import ProjectsCatalogC from "./ProjectsCatalogC";
import styles from "./catalog.module.css";

export default async function ProjectsC({ projects }: { projects: ProjectCardProps[] | null }) {
  const layout = await getTranslations("Layout");
  const c = await getTranslations("LayoutC");
  const t = await getTranslations("GetStart");
  const p = await getTranslations("Projects");
  const appCount = displayAppCount(projects?.length ?? 0);

  return (
    <div className={shell.page} data-page-design="c">
      <Header current="projects" />
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1>{layout("projects")}</h1>
          {appCount > 0 && <span>{appCount}+</span>}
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
