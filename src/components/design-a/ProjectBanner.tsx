import { ArrowRightIcon } from "@heroicons/react/24/outline";
import { getTranslations } from "next-intl/server";

import { CLIENT_BACKEND } from "@/app/requests/misc";
import type { ProjectCardProps } from "@/components/ProjectCard";
import { Link } from "@/i18n/routing";
import { displayAppCount, listedProjects } from "@/lib/utils/project";
import styles from "./design-a.module.css";

export default async function ProjectBanner({
  projects,
  wide = false,
  className,
}: {
  projects: ProjectCardProps[];
  wide?: boolean;
  className?: string;
}) {
  const t = await getTranslations("GetStart");
  const listed = listedProjects(projects);
  const appCount = displayAppCount(listed.length);
  const featuredProjects = listed.filter(project => project.image).slice(0, 6);

  return (
    <Link
      href="/projects"
      className={[styles.projectBanner, wide && styles.wideBanner, className]
        .filter(Boolean)
        .join(" ")}
    >
      <span className={styles.bannerCopy}>
        {t("viewProjects", { appCount })}
        <ArrowRightIcon aria-hidden="true" />
      </span>
      <span className={styles.avatars}>
        {featuredProjects.map(project => (
          <img
            key={project.resource}
            src={CLIENT_BACKEND + project.image}
            alt=""
            width="40"
            height="40"
          />
        ))}
      </span>
    </Link>
  );
}
