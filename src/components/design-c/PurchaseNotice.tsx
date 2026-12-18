import { useTranslations } from "next-intl";

export default function PurchaseNotice() {
  const t = useTranslations("LayoutC");
  return (
    <div className="mb-4 space-y-2 text-sm leading-relaxed text-(--mc-muted) [&_a]:text-(--mc-accent) [&_a]:underline-offset-2 pointer-coarse:[&_a]:underline [&_a:hover]:underline">
      <p className="flex flex-wrap items-baseline justify-between gap-x-2">
        <span className="font-medium text-(--mc-ink)">{t("purchase")}</span>
        <a href="/terms.html#usage" target="_blank" rel="noreferrer">
          {t("usage")}
        </a>
      </p>
      <p className="text-[0.8125rem] text-pretty">
        {t.rich("notice", {
          terms: text => (
            <a href="/terms.html" target="_blank" rel="noreferrer">
              {text}
            </a>
          ),
          privacy: text => (
            <a href="/privacy.html" target="_blank" rel="noreferrer">
              {text}
            </a>
          ),
        })}
      </p>
    </div>
  );
}
