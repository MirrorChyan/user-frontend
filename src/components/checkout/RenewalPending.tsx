import { useTranslations } from "next-intl";
import QQGroupLink from "@/components/QQGroupLink";
import Spinner from "./Spinner";

export default function RenewalPending({ orderId }: { orderId: string }) {
  const t = useTranslations("Checkout");
  return (
    <div className="text-center">
      <div role="status" className="flex flex-col items-center gap-4 py-8 font-medium">
        <Spinner className="text-(--mc-accent)" />
        {t("renewalPending")}
      </div>
      <div className="border-t border-(--mc-border) pt-5 text-sm wrap-anywhere text-(--mc-muted)">
        <p>{t("renewalPendingDesc", { orderId })}</p>
        <QQGroupLink text={t("paymentIssue")} />
      </div>
    </div>
  );
}
