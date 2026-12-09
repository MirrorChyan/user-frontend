import { getLocale } from "next-intl/server";
import ReactMarkdown from "react-markdown";

import { getUSDRate } from "@/app/requests/rate";
import { getAnnouncement } from "@/app/requests/announcement";
import { getPlans } from "@/app/requests/plan";
import { getProjects } from "@/app/requests/project";
import SourceTracker from "@/components/SourceTracker";
import Exposure from "@/components/Exposure";
import Announcement from "@/components/home/Announcement";
import { Slot } from "@/config/group";
import { groupOf } from "@/lib/group";
import HomeA from "@/components/design-a/HomeA";
import HomeD from "@/components/design-d/HomeD";

const homeLayouts = { b: HomeA, d: HomeD };

export default async function GetStart({
  searchParams,
  params,
}: {
  searchParams: Promise<{ type_id?: string; source?: string }>;
  params: Promise<{ g: string }>;
}) {
  const locale = await getLocale();

  const { type_id, source } = await searchParams;
  const { g } = await params;
  const HomeLayout = homeLayouts[groupOf(g, Slot.PageGroup)];

  const [plans, announcement, C2URate, projects] = await Promise.all([
    getPlans(type_id),
    getAnnouncement(locale as "zh" | "en"),
    // 人民币->美元汇率
    locale === "zh" ? 1 : getUSDRate(),
    getProjects(),
  ]);
  const { homePlans, morePlans } = plans;

  return (
    <>
      <SourceTracker source={source} />
      <Exposure slot={Slot.PageGroup} />
      <HomeLayout homePlans={homePlans} morePlans={morePlans} C2URate={C2URate} projects={projects}>
        {announcement.ec === 200 && (
          <Announcement
            summary={announcement.data.summary}
            content={<ReactMarkdown>{announcement.data.details}</ReactMarkdown>}
          />
        )}
      </HomeLayout>
    </>
  );
}
