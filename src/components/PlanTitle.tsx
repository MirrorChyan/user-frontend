import { useTranslations } from "next-intl";

export default function PlanTitle({ title }: { title: string }) {
  const t = useTranslations("GetStart");
  return t.has(`planTitle.${title}`)
    ? t(`planTitle.${title}`)
    : title.replace(/^Mirror酱/, "Mirror 酱");
}
