"use client";

import { ArrowUpRightIcon, ArrowDownTrayIcon } from "@heroicons/react/24/outline";
import { useTranslations } from "next-intl";

import type { ProjectCardProps } from "@/components/ProjectCard";
import { supportedSystems, systemLabel } from "../design-a/platform";
import styles from "./catalog.module.css";

export default function ProjectCardC({
  project,
  avatarText,
  onOpen,
}: {
  project: ProjectCardProps;
  avatarText: string;
  onOpen: () => void;
}) {
  const t = useTranslations("Projects");
  const a = useTranslations("LayoutA");
  const d = useTranslations("Download");
  const platforms = supportedSystems(project.support);
  const action = project.download ? d("download") : a("internalUpdate");

  return (
    <article className={styles.card}>
      <div className={styles.summary}>
        {project.image ? (
          <img
            className={styles.icon}
            src={project.image}
            alt=""
            width="64"
            height="64"
            loading="lazy"
          />
        ) : (
          <span className={styles.icon} aria-hidden="true">
            {avatarText}
          </span>
        )}
        <div>
          <h2>{project.name}</h2>
          <p className={project.download ? styles.preview : undefined}>{project.desc}</p>
        </div>
        {project.url && (
          <a
            className={styles.website}
            href={project.url}
            target="_blank"
            rel="noreferrer"
            title={t("openProjectHomepage")}
            aria-label={`${project.name}: ${t("openProjectHomepage")}`}
          >
            <ArrowUpRightIcon />
          </a>
        )}
      </div>
      <div className={styles.actions}>
        <span>
          {platforms.map(system => systemLabel(system, a("genericResource"))).join(" · ")}
        </span>
        <button
          type="button"
          className={styles.download}
          onClick={onOpen}
          aria-label={`${action} ${project.name}`}
        >
          {project.download && <ArrowDownTrayIcon />}
          {action}
        </button>
      </div>
    </article>
  );
}
