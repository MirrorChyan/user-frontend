import { getProjects } from "@/app/requests/project";
import SourceTracker from "@/components/SourceTracker";
import OrderInfoModalWrapper from "@/components/OrderInfoModalWrapper";
import DownloadModalWrapper from "@/components/DownloadModalWrapper";
import { Suspense } from "react";
import Exposure from "@/components/Exposure";
import { Slot } from "@/config/group";
import { groupOf } from "@/lib/group";
import ProjectsB from "@/components/design-b/ProjectsB";
import ProjectsC from "@/components/design-c/ProjectsC";
import { listedProjects } from "@/lib/utils/project";
import { isAlipayOrderId } from "@/lib/utils/payment";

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

  const group = groupOf((await params).g, Slot.PageGroup);
  const Projects = group === "c" ? ProjectsC : ProjectsB;

  return (
    <>
      <SourceTracker source={source} />
      <Exposure slot={Slot.PageGroup} />
      <Suspense fallback={null}>
        <OrderInfoModalWrapper returnedOrderId={returnedOrderId} />
        <DownloadModalWrapper />
      </Suspense>
      <Projects projects={projects && listedProjects(projects)} />
    </>
  );
}
