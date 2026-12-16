import { ChevronRightIcon, CloudArrowDownIcon } from "@heroicons/react/24/solid";
import { getTranslations } from "next-intl/server";
import ReactMarkdown from "react-markdown";

import type { Plan } from "@/app/requests/plan";
import type { ProjectCardProps } from "@/components/ProjectCard";
import { displayAppCount, listedProjects } from "@/lib/utils/project";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { Link } from "@/i18n/routing";
import { FooterA, HeaderA, ShortcutsA } from "./Shell";
import PlansA from "./PlansA";
import styles from "./design-a.module.css";

export default async function HomeA({
  homePlans,
  morePlans,
  C2URate,
  projects,
  announcement,
}: {
  homePlans: Plan[];
  morePlans: Plan[];
  C2URate: number;
  projects: ProjectCardProps[];
  announcement?: { summary: string; details: string };
}) {
  const a = await getTranslations("LayoutA");
  const listed = listedProjects(projects);
  const appCount = displayAppCount(listed.length);
  const featuredProjects = listed.filter(project => project.image).slice(0, 6);
  return (
    <div className={styles.page} data-page-design="a">
      <HeaderA current="home" />
      <main className={styles.homeMain}>
        {announcement && (
          <details className={styles.announcement}>
            <summary>{announcement.summary}</summary>
            <ReactMarkdown>{announcement.details}</ReactMarkdown>
          </details>
        )}
        <div className={styles.hero}>
          <h1>{a.rich("headline", { br: () => <br /> })}</h1>
          <p>{a.rich("intro", { br: () => <br /> })}</p>
          <Link href="/projects" className={styles.browse}>
            {appCount ? a("browse", { appCount }) : a("projects")}
            <ChevronRightIcon />
            <span className={styles.artwork} aria-hidden="true">
              <span className={styles.cloud}>
                <CloudArrowDownIcon />
              </span>
              {featuredProjects.map(project => (
                <img
                  key={project.resource}
                  src={CLIENT_BACKEND + project.image}
                  alt=""
                  width="80"
                  height="80"
                />
              ))}
            </span>
          </Link>
        </div>
        <PlansA homePlans={homePlans} morePlans={morePlans} C2URate={C2URate} />
        <ShortcutsA />
      </main>
      <FooterA showIcp />
    </div>
  );
}
