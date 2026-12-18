import { ShieldCheck } from "lucide-react";
import { useTranslations } from "next-intl";

export default function SecurityFooter() {
  const t = useTranslations("Checkout");
  return (
    <div className="mt-5 text-center text-sm text-(--mc-muted)">
      <p className="flex items-center justify-center gap-1.5">
        <ShieldCheck className="size-4" />
        {t("securePayment")}
      </p>
      <a
        href="/disclaimer.html"
        target="_blank"
        rel="noreferrer"
        className="inline-flex min-h-11 items-center text-[0.8125rem] text-balance underline-offset-2 hover:underline pointer-coarse:underline"
      >
        {t("privacyNotice")}
      </a>
    </div>
  );
}
