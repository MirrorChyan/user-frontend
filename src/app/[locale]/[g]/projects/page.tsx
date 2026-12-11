import { Suspense } from "react";
import { getProjects } from "@/app/requests/project";
import SourceTracker from "@/components/SourceTracker";
import OrderInfoModalWrapper from "@/components/OrderInfoModalWrapper";
import DownloadModalWrapper from "@/components/DownloadModalWrapper";
import Exposure from "@/components/Exposure";
import { Slot } from "@/config/group";
import { groupOf } from "@/lib/group";
import ProjectsA from "@/components/design-a/ProjectsA";
import { listedProjects } from "@/lib/utils/project";
import { isAlipayOrderId } from "@/lib/utils/payment";

const projectsLayouts = { b: ProjectsA };

export default async function ProjectsPage({
  searchParams,
  params,
}: {
  searchParams: Promise<{ source?: string; payment_order?: string }>;
  params: Promise<{ g: string }>;
}) {
  const projects = await getProjects();
  const { source, payment_order } = await searchParams;
  const returnedOrderId = isAlipayOrderId(payment_order) ? payment_order : undefined;
  const { g } = await params;
  const ProjectsLayout = projectsLayouts[groupOf(g, Slot.PageGroup)];

  return (
    <>
      <SourceTracker source={source} />
      <Exposure slot={Slot.PageGroup} />
      <Suspense fallback={null}>
        <OrderInfoModalWrapper returnedOrderId={returnedOrderId} />
        <DownloadModalWrapper />
      </Suspense>
      <ProjectsLayout projects={listedProjects(projects)} />
    </>
  );
}
