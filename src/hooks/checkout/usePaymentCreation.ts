import { useCallback, useState } from "react";
import { useTranslations } from "next-intl";
import { PlanInfoDetail } from "@/app/[locale]/[g]/checkout/Checkout";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { addToast } from "@/components/AppToast";
import { getSource } from "@/components/SourceTracker";
import { ApiPaymentMethod, buildPaymentParams } from "@/lib/utils/payment";

interface CreateOrderType {
  pay_url?: string;
  html?: string;
  custom_order_id: string;
  amount: number;
  buy_count?: number;
  title: string;
}

interface UsePaymentCreationProps {
  planInfo: PlanInfoDetail | undefined;
  paymentMethod: ApiPaymentMethod;
  canTryH5: boolean;
  renewCdk: string;
  buyCount: number;
}

interface UsePaymentCreationResult {
  createPayment: () => Promise<{
    success: boolean;
    data?: CreateOrderType;
    payOnNewPage?: boolean;
  }>;
  loading: boolean;
}

// 构建请求参数
function buildURLParams(
  planId: string,
  payType: string | null | undefined,
  renewCdk: string,
  buyCount: number
): URLSearchParams {
  const params = new URLSearchParams();
  params.append("plan_id", planId);
  if (payType) {
    params.append("pay", payType);
  }
  params.append("source", getSource());
  if (buyCount > 1) {
    params.append("buy_count", String(buyCount));
  } else if (renewCdk) {
    params.append("renew", renewCdk);
  }
  return params;
}

// 发起订单创建请求
async function createOrder(
  platform: string,
  params: URLSearchParams
): Promise<{ code: number; data?: CreateOrderType }> {
  const options = params.has("buy_count") ? { signal: AbortSignal.timeout(35_000) } : undefined;
  const resp = await fetch(
    `${CLIENT_BACKEND}/api/billing/order/${platform}/create?${params}`,
    options
  );
  return await resp.json();
}

async function requestPayment(
  planInfo: PlanInfoDetail,
  paymentMethod: ApiPaymentMethod,
  canTryH5: boolean,
  renewCdk: string,
  buyCount: number
) {
  // 构建主要支付参数
  const { platform, planId, payType, payOnNewPage } = buildPaymentParams(
    paymentMethod,
    planInfo,
    canTryH5
  );
  const params = buildURLParams(planId, payType, renewCdk, buyCount);
  const response = await createOrder(platform, params);
  return { response, payOnNewPage };
}

export function usePaymentCreation({
  planInfo,
  paymentMethod,
  canTryH5,
  renewCdk,
  buyCount,
}: UsePaymentCreationProps): UsePaymentCreationResult {
  const t = useTranslations("Checkout");
  const [loading, setLoading] = useState(false);

  const createPayment = useCallback(async () => {
    if (!planInfo) {
      return { success: false };
    }

    setLoading(true);
    const result = await requestPayment(
      planInfo,
      paymentMethod,
      canTryH5,
      renewCdk,
      buyCount
    ).catch((error: unknown) => {
      console.log(error);
      return null;
    });
    setLoading(false);

    const data = result?.response.data;
    // 没有支付链接和表单时无从付款
    if (
      !result ||
      result.response.code !== 0 ||
      !data?.custom_order_id ||
      (!data.pay_url && !data.html)
    ) {
      addToast({
        type: "danger",
        title: t("createOrderError"),
      });
      return { success: false };
    }

    // 展示价格和支付订单来自不同服务。打开支付链接前先核对批量订单的数量和总价（分）。
    if (
      buyCount > 1 &&
      (data.buy_count !== buyCount ||
        data.amount !== Math.round(Number(planInfo.price) * 100) * buyCount)
    ) {
      addToast({ type: "danger", title: t("bulkOrderChanged") });
      return { success: false };
    }

    return {
      success: true,
      data: result.response.data,
      payOnNewPage: result.payOnNewPage,
    };
  }, [planInfo, paymentMethod, canTryH5, renewCdk, buyCount, t]);

  return { createPayment, loading };
}
