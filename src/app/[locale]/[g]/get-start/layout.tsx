import { Metadata } from "next";
import { getTranslations } from "next-intl/server";
import PendingOrderRecovery from "@/components/checkout/PendingOrderRecovery";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: "Metadata" });
  return {
    title: t("getStart"),
  };
}

export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <>
      {children}
      <PendingOrderRecovery />
    </>
  );
}
