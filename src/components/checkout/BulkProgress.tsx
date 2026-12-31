import { useTranslations } from "next-intl";
import { QQGroupAnchor } from "@/components/QQGroupLink";

export default function BulkProgress({
  count,
  total,
  stalled,
}: {
  count: number;
  total: number;
  stalled: boolean;
}) {
  const t = useTranslations("BulkResult");
  if (!stalled) return <p role="status">{t("issuing", { count, total })}</p>;
  return (
    <p role="alert">
      {t.rich("stalled", {
        count,
        total,
        support: text => (
          <QQGroupAnchor className="text-(--mc-accent) hover:underline">{text}</QQGroupAnchor>
        ),
      })}
    </p>
  );
}
