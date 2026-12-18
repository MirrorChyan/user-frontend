import { ChevronRightIcon } from "@heroicons/react/20/solid";
import { CloudArrowDownIcon } from "@heroicons/react/24/solid";
import { getTranslations } from "next-intl/server";
import ReactMarkdown from "react-markdown";

import type { Plan } from "@/app/requests/plan";
import type { ProjectCardProps } from "@/components/ProjectCard";
import { displayAppCount, GAME_TOOLS_TYPE_ID } from "@/lib/utils/project";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { Link } from "@/i18n/routing";
import { Footer, Header } from "@/components/layout/Shell";
import shell from "@/components/layout/shell.module.css";
import ShortcutsC from "./ShortcutsC";
import PlansC from "./PlansC";
import styles from "./design-c.module.css";

export default async function HomeC({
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
  const c = await getTranslations("LayoutC");
  const apps = projects.filter(project => project.type_id === GAME_TOOLS_TYPE_ID);
  const appCount = displayAppCount(apps.length);
  const featuredProjects = apps.filter(project => project.image).slice(0, 6);
  return (
    <div className={shell.page} data-page-design="c">
      <Header current="home" />
      <main className={styles.homeMain}>
        {announcement && (
          <details className={styles.announcement}>
            <summary>{announcement.summary}</summary>
            <ReactMarkdown>{announcement.details}</ReactMarkdown>
          </details>
        )}
        <div className={styles.hero}>
          <h1>{c.rich("headline", { br: () => <br /> })}</h1>
          <p>{c.rich("intro", { br: () => <br /> })}</p>
          <Link href="/projects" className={styles.browse}>
            {c("browse")}
            <ChevronRightIcon />
            <span className={styles.artwork}>
              {appCount ? (
                <span className={styles.appCount}>
                  {c.rich("connected", {
                    appCount,
                    count: value => (
                      <strong>
                        {value}
                        <span>+</span>
                      </strong>
                    ),
                  })}
                </span>
              ) : (
                <span className={styles.cloud}>
                  <CloudArrowDownIcon />
                </span>
              )}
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
        <PlansC homePlans={homePlans} morePlans={morePlans} C2URate={C2URate} />
        <ShortcutsC />
      </main>
      <Footer showIcp />
    </div>
  );
}
