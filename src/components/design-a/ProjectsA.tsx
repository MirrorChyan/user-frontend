import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { PlusIcon, ArrowUpRightIcon } from "@heroicons/react/24/outline";

import type { ProjectCardProps } from "@/components/ProjectCard";
import { displayAppCount } from "@/lib/utils/project";
import { FooterA, HeaderA, ShortcutsA } from "./Shell";
import ProjectsCatalogA from "./ProjectsCatalogA";
import shell from "./design-a.module.css";
import styles from "./catalog.module.css";

export default async function ProjectsA({ projects }: { projects: ProjectCardProps[] }) {
  const a = await getTranslations("LayoutA");
  const t = await getTranslations("GetStart");
  const p = await getTranslations("Projects");

  return (
    <div className={shell.page} data-page-design="a1">
      <HeaderA current="projects" />
      <main className={styles.main}>
        <div className={styles.intro}>
          <h1>{a("projects")}</h1>
          <span>{displayAppCount(projects.length)}+</span>
        </div>
        <Suspense fallback={null}>
          <ProjectsCatalogA projects={projects} />
        </Suspense>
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
            <p>{p("contactUs")}</p>
          </div>
          <span className={styles.integrationAction}>
            {t("apiDoc")}
            <ArrowUpRightIcon />
          </span>
        </a>
        <ShortcutsA showSubscribe />
      </main>
      <FooterA />
    </div>
  );
}
