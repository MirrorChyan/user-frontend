import { connection } from "next/server";
import { setRequestLocale } from "next-intl/server";
import { getPlans } from "@/app/requests/plan";
import { getUSDRate } from "@/app/requests/rate";
import Checkout from "../Checkout";

export default async function BulkCheckout({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  // SERVER_BACKEND 只在运行时配置，构建时不能预渲染空的套餐列表。
  await connection();
  const [{ homePlans, morePlans }, rate] = await Promise.all([
    getPlans(),
    locale === "zh" ? 1 : getUSDRate(),
  ]);
  return <Checkout bulkPlans={[...homePlans, ...morePlans]} rate={rate} />;
}
