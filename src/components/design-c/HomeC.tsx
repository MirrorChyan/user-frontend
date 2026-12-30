import { ChevronDownIcon, ChevronRightIcon } from "@heroicons/react/20/solid";
import { CloudArrowDownIcon } from "@heroicons/react/24/solid";
import { getLocale, getTranslations } from "next-intl/server";
import ReactMarkdown from "react-markdown";

import type { Plan } from "@/app/requests/plan";
import type { ProjectCardProps } from "@/components/ProjectCard";
import type { Slot } from "@/config/group";
import type { SlotValue } from "@/lib/group";
import { displayAppCount, GAME_TOOLS_TYPE_ID } from "@/lib/utils/project";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { Link } from "@/i18n/routing";
import { Footer, Header } from "@/components/layout/Shell";
import shell from "@/components/layout/shell.module.css";
import AppOrbitLink from "./AppOrbitLink";
import ShortcutsC from "./ShortcutsC";
import PlansC from "./PlansC";
import styles from "./design-c.module.css";

export default async function HomeC({
  slogan,
  homePlans,
  morePlans,
  C2URate,
  projects,
  announcement,
}: {
  slogan: SlotValue<Slot.Slogan>;
  homePlans: Plan[];
  morePlans: Plan[];
  C2URate: number;
  projects: ProjectCardProps[];
  announcement?: { summary: string; details: string };
}) {
  const locale = await getLocale();
  const t = await getTranslations(slogan === "o" ? "GetStart" : `GetStart.slogan.${slogan}`);
  const c = await getTranslations("LayoutC");
  const apps = projects.filter(project => project.type_id === GAME_TOOLS_TYPE_ID);
  const appCount = displayAppCount(apps.length);
  const browseLabel = appCount ? c("browseWithCount", { appCount }) : c("browse");
  const featuredProjects = apps.filter(project => project.image).slice(0, 6);
  return (
    <div className={shell.page} data-page-design="c">
      <Header current="home" />
      <main className={styles.homeMain}>
        {announcement && (
          <details className={styles.announcement}>
            <summary>
              {announcement.summary}
              <ChevronDownIcon />
            </summary>
            <ReactMarkdown>{announcement.details}</ReactMarkdown>
          </details>
        )}
        <div className={styles.hero}>
          <h1 className={slogan === "o" ? undefined : styles.slogan}>{t("title")}</h1>
          <p>{t.rich("description", { br: () => (locale === "zh" ? <br /> : " ") })}</p>
          <Link href="/projects" className={styles.browse}>
            {browseLabel}
            <ChevronRightIcon />
          </Link>
          <AppOrbitLink label={browseLabel}>
            {appCount ? (
              <span className={styles.appCount}>
                <strong>
                  {appCount}
                  <span>+</span>
                </strong>
                <span className={styles.appCaption}>{c("connected")}</span>
                <span className={styles.appPrompt} aria-hidden="true">
                  {c("browse")} <ChevronRightIcon />
                </span>
              </span>
            ) : (
              <span className={styles.cloud}>
                <CloudArrowDownIcon />
              </span>
            )}
            <span className={styles.orbit}>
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
          </AppOrbitLink>
        </div>
        <PlansC homePlans={homePlans} morePlans={morePlans} C2URate={C2URate} />
        <ShortcutsC />
      </main>
      <Footer showIcp />
    </div>
  );
}
