import type { Plan } from "@/app/requests/plan";
import type { ProjectCardProps } from "@/components/ProjectCard";
import { FooterA, HeaderA, HeroA, ShortcutsA } from "./Shell";
import PlansA from "./PlansA";
import ProjectBanner from "./ProjectBanner";
import styles from "./design-a.module.css";

export default async function HomeA({
  homePlans,
  morePlans,
  C2URate,
  projects,
  children,
}: {
  homePlans: Plan[];
  morePlans: Plan[];
  C2URate: number;
  /** 由页面和其他请求并行获取，避免在这里串行等待 */
  projects: ProjectCardProps[];
  children?: React.ReactNode;
}) {
  return (
    <div className={`${styles.page} ${styles.homePage}`} data-page-design="a">
      <HeaderA current="home" />
      <main className={styles.homeMain}>
        <HeroA />
        {children}
        <ProjectBanner projects={projects} />
        <PlansA homePlans={homePlans} morePlans={morePlans} C2URate={C2URate} />
        <ShortcutsA />
      </main>
      <FooterA showIcp />
    </div>
  );
}
