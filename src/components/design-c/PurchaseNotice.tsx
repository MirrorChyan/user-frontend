import { useTranslations } from "next-intl";

export default function PurchaseNotice() {
  const t = useTranslations("LayoutC");
  return (
    <div className="mb-4 space-y-2 text-sm leading-relaxed text-(--mc-muted) [&_a]:text-(--mc-accent) [&_a]:underline [&_a]:underline-offset-2">
      <p className="text-(--mc-ink)">{t("purchase")}</p>
      <p>
        {t.rich("limits", {
          refund: text => (
            <a href="/terms.html#refund" target="_blank" rel="noreferrer">
              {text}
            </a>
          ),
        })}
      </p>
      <p>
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
