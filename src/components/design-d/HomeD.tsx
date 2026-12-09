import type { Plan } from "@/app/requests/plan";
import type { ProjectCardProps } from "@/components/ProjectCard";
import PlansA from "@/components/design-a/PlansA";
import ProjectBanner from "@/components/design-a/ProjectBanner";
import { FooterA, HeaderA, HeroA, ShortcutsA } from "@/components/design-a/Shell";
import base from "@/components/design-a/design-a.module.css";
import styles from "./design-d.module.css";

export default function HomeD({
  homePlans,
  morePlans,
  C2URate,
  projects,
  children,
}: {
  homePlans: Plan[];
  morePlans: Plan[];
  C2URate: number;
  projects: ProjectCardProps[];
  children?: React.ReactNode;
}) {
  return (
    <div className={`${base.page} ${base.homePage} ${styles.page}`} data-page-design="d">
      <HeaderA current="home" />
      <main className={styles.main}>
        <div className={styles.split}>
          <div className={styles.intro}>
            <HeroA />
          </div>
          <ProjectBanner projects={projects} wide className={styles.banner} />
          <div className={styles.subscriptions}>
            <PlansA homePlans={homePlans} morePlans={morePlans} C2URate={C2URate} rows />
          </div>
        </div>
        {children}
        <ShortcutsA />
      </main>
      <FooterA showIcp />
    </div>
  );
}
