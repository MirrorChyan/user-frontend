import { useTranslations } from "next-intl";

export function usePlanTitle() {
  const t = useTranslations("GetStart");
  return (title: string) =>
    t.has(`planTitle.${title}`) ? t(`planTitle.${title}`) : title.replace(/^Mirror酱/, "Mirror 酱");
}

export default function PlanTitle({ title }: { title: string }) {
  const formatTitle = usePlanTitle();
  return formatTitle(title);
}
