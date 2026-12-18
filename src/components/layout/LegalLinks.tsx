"use client";

import { useTranslations } from "next-intl";
import { useIsLayoutC } from "@/components/GroupProvider";

export default function LegalLinks() {
  const isC = useIsLayoutC();
  const t = useTranslations();
  return (
    <>
      <a href={isC ? "/terms.html" : "/disclaimer.html"} target="_blank" rel="noreferrer">
        {isC ? t("LayoutC.terms") : t("GetStart.disclaimer")}
      </a>
      {isC && (
        <a href="/privacy.html" target="_blank" rel="noreferrer">
          {t("LayoutC.privacy")}
        </a>
      )}
    </>
  );
}
