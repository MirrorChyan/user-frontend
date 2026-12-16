import { BackgroundLines } from "@/components/BackgroundLines";
import ProjectIntegratedCard from "@/components/ProjectIntegratedCard";
import { getTranslations } from "next-intl/server";
import { getProjects } from "@/app/requests/project";
import ProjectCardView from "@/components/ProjectCardView";
import HomeButton from "@/components/HomeButton";
import SourceTracker from "@/components/SourceTracker";
import OrderInfoModalWrapper from "@/components/OrderInfoModalWrapper";
import DownloadModalWrapper from "@/components/DownloadModalWrapper";
import { Suspense } from "react";
import { Divider } from "@heroui/divider";
import HomeFooter from "@/components/home/HomeFooter";
import Exposure from "@/components/Exposure";
import { Slot } from "@/config/group";
import { groupOf } from "@/lib/group";
import ProjectsA from "@/components/design-a/ProjectsA";
import ProjectsC from "@/components/design-c/ProjectsC";
import { LanguageToolbar } from "@/components/LanguageSwitcher";
import { DEPENDENCIES_TYPE_ID, GAME_TOOLS_TYPE_ID, listedProjects } from "@/lib/utils/project";
import { isAlipayOrderId } from "@/lib/utils/payment";

export default async function ProjectsPage({
  searchParams,
  params,
}: {
  searchParams: Promise<{ source?: string; payment_order?: string }>;
  params: Promise<{ g: string }>;
}) {
  const t = await getTranslations("GetStart");
  const p = await getTranslations("Projects");
  const projects = await getProjects();
  const { source, payment_order } = await searchParams;
  const returnedOrderId = isAlipayOrderId(payment_order) ? payment_order : undefined;

  const mainProjects = projects.filter(project => project.type_id === GAME_TOOLS_TYPE_ID);
  const dependenciesProjects = projects.filter(project => project.type_id === DEPENDENCIES_TYPE_ID);

  const group = groupOf((await params).g, Slot.PageGroup);
  if (group === "b" || group === "c") {
    const Projects = group === "c" ? ProjectsC : ProjectsA;
    return (
      <>
        <SourceTracker source={source} />
        <Exposure slot={Slot.PageGroup} />
        <Suspense fallback={null}>
          <OrderInfoModalWrapper returnedOrderId={returnedOrderId} />
          <DownloadModalWrapper />
        </Suspense>
        <Projects projects={listedProjects(projects)} />
      </>
    );
  }

  return (
    <>
      <SourceTracker source={source} />
      <Exposure slot={Slot.PageGroup} />
      <Suspense fallback={null}>
        <OrderInfoModalWrapper returnedOrderId={returnedOrderId} />
        <DownloadModalWrapper />
      </Suspense>
      <LanguageToolbar />
      <BackgroundLines className="min-h-screen">
        <div className="container mx-auto px-3 py-10">
          <HomeButton className="absolute" />
          <div className="px-6 py-12 sm:px-6 sm:py-8 lg:px-8">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-4xl font-semibold tracking-tight text-gray-900 sm:text-5xl dark:text-white">
                {t("title")}
              </h2>
              <p className="mx-auto mt-6 max-w-xl text-lg/8 text-gray-600">
                {t.rich("description", {
                  br: () => <br />,
                })}
              </p>
            </div>
          </div>

          <div className="mt-12 grid auto-rows-auto grid-cols-1 gap-4 sm:grid-cols-2 md:mt-10 md:grid-cols-3 lg:grid-cols-4">
            <ProjectCardView projects={mainProjects} />
            <ProjectIntegratedCard />
          </div>

          {dependenciesProjects.length > 0 && (
            <>
              <div className="my-12 flex items-center">
                <Divider className="flex-1" />
                <span className="mx-4 flex-shrink-0 text-lg font-medium text-gray-500 dark:text-gray-400">
                  {p("dependencies")}
                </span>
                <Divider className="flex-1" />
              </div>

              <div className="grid auto-rows-auto grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4">
                <ProjectCardView projects={dependenciesProjects} />
                <ProjectIntegratedCard />
              </div>
            </>
          )}

          <div className="my-12 flex items-center">
            <Divider className="flex-1" />
            <span className="mx-4 flex-shrink-0 text-lg font-medium text-gray-500 dark:text-gray-400">
              {p("shortcuts")}
            </span>
            <Divider className="flex-1" />
          </div>
          <HomeFooter showSubscribe compact />
        </div>
      </BackgroundLines>
    </>
  );
}
