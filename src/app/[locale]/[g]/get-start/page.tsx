import { getLocale } from "next-intl/server";

import { getUSDRate } from "@/app/requests/rate";
import { getAnnouncement } from "@/app/requests/announcement";
import { getPlans } from "@/app/requests/plan";
import { getProjects } from "@/app/requests/project";
import SourceTracker from "@/components/SourceTracker";
import Exposure from "@/components/Exposure";
import { Slot } from "@/config/group";
import { groupOf } from "@/lib/group";
import HomeC from "@/components/design-c/HomeC";

export default async function GetStart({
  searchParams,
  params,
}: {
  searchParams: Promise<{ type_id?: string; source?: string }>;
  params: Promise<{ g: string }>;
}) {
  const locale = await getLocale();
  const { type_id, source } = await searchParams;
  const group = groupOf((await params).g, Slot.PageGroup);
  const Home = { c: HomeC }[group];

  const [plans, announcement, C2URate, projects] = await Promise.all([
    getPlans(type_id),
    getAnnouncement(locale as "zh" | "en"),
    // 人民币->美元汇率
    locale === "zh" ? 1 : getUSDRate(),
    getProjects(),
  ]);
  const notice = announcement.ec === 200 ? announcement.data : undefined;

  return (
    <>
      <SourceTracker source={source} />
      <Exposure slot={Slot.PageGroup} />
      <Home {...plans} C2URate={C2URate} projects={projects ?? []} announcement={notice} />
    </>
  );
}
