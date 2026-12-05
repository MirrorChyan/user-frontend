import { permanentRedirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { isAlipayOrderId } from "@/lib/utils/payment";

type Props = {
  searchParams: Promise<{ order_id?: string }>;
};

export default async function ShowKey({ searchParams }: Props) {
  const locale = await getLocale();
  const { order_id } = await searchParams;

  const query = new URLSearchParams();
  if (order_id) {
    // 支付宝的默认回跳地址带商户订单号。旧的查单和 CDK 链接继续打开查询结果。
    query.set(isAlipayOrderId(order_id) ? "payment_order" : "order_id", order_id);
  }
  permanentRedirect(`/${locale}/projects${query.size ? `?${query}` : ""}`);
}
