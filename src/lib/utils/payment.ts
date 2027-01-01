import type { PlanInfoDetail } from "@/app/[locale]/[g]/checkout/Checkout";

export function isAlipayOrderId(value: unknown): value is string {
  return typeof value === "string" && /^ALN[a-zA-Z0-9]{29}$/.test(value);
}

// 查已转出的普通卡会返回接收卡，查已转出的奖码仍返回原码。
export function isTransferredCdk(input: string, order: { cdk: string; transferred: number }) {
  return order.transferred < 0 || order.cdk.toLowerCase() !== input.toLowerCase();
}

export type PaymentMethod = "alipay" | "wechatPay" | "afdian";

// 用于 API 支付创建的支付方式（不包括 afdian，因为它有独立的处理流程）
export type ApiPaymentMethod = Exclude<PaymentMethod, "afdian">;

export interface PaymentParams {
  platform: string;
  planId: string;
  payType?: string;
  payOnNewPage: boolean;
}

/**
 * 取出支付宝 PC 收银台页面中的二维码链接，取不到时返回空字符串
 * 页面上的二维码就是这个链接，直接用它生成二维码，不必在 iframe 中运行整个页面再截图。
 * 部分 WebView 浏览器（如 Via 电脑模式）会拦截 iframe 加载 blob 地址，截图方式会一直卡在加载中
 */
export function extractAlipayQRCode(html: string | undefined): string {
  if (!html || typeof DOMParser === "undefined") return "";
  // DOMParser 解析出的文档不会执行脚本，也不会加载资源
  const doc = new DOMParser().parseFromString(html, "text/html");
  const value = doc.querySelector<HTMLInputElement>("#J_qrCode")?.value ?? "";
  return value.startsWith("https://qr.alipay.com/") ? value : "";
}

export function getDefaultPaymentMethod(planInfo: PlanInfoDetail): PaymentMethod {
  return planInfo.alipay_id ? "alipay" : "wechatPay";
}

export function buildPaymentParams(
  paymentMethod: ApiPaymentMethod,
  planInfo: PlanInfoDetail,
  canTryH5: boolean
): PaymentParams {
  let platform = "";
  let planId = "";
  let payType: string | undefined;
  let payOnNewPage = false;

  if (canTryH5 && paymentMethod === "alipay") {
    platform = "alipay";
    planId = planInfo.alipay_id;
    payType = "H5";
    payOnNewPage = true;
  } else if (paymentMethod === "alipay") {
    platform = "alipay";
    planId = planInfo.alipay_id;
  } else if (paymentMethod === "wechatPay") {
    platform = "weixin";
    planId = planInfo.weixin_id;
  }

  return { platform, planId, payType, payOnNewPage };
}
