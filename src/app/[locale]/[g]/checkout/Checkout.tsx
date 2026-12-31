"use client";

import styles from "@/components/layout/flow.module.css";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter, useSearchParams } from "@/i18n/routing";
import { ArrowLeft } from "lucide-react";
import {
  isInAppBrowser,
  isMobileDevice,
  shouldUseQRCodePayment,
} from "@/lib/utils/browserDetection";
import NoOrder from "@/app/[locale]/[g]/checkout/NoOrder";
import type { Plan } from "@/app/requests/plan";
import BulkOrderSummary, { bulkLimits } from "@/components/checkout/BulkOrderSummary";
import RenewalCdkInput, { RenewalCdkInputRef } from "@/components/checkout/RenewalCdkInput";
import OrderSummaryCard from "@/components/checkout/OrderSummaryCard";
import PaymentMethodSelector from "@/components/checkout/PaymentMethodSelector";
import PaymentButton from "@/components/checkout/PaymentButton";
import SecurityFooter from "@/components/checkout/SecurityFooter";
import PaymentModalsContainer from "@/components/checkout/PaymentModalsContainer";
import PendingOrderRecovery from "@/components/checkout/PendingOrderRecovery";
import InAppBrowserWarningModal from "@/components/checkout/InAppBrowserWarningModal";
import Spinner from "@/components/checkout/Spinner";
import { usePlanInfo } from "@/hooks/checkout/usePlanInfo";
import { usePriceCalculation } from "@/hooks/checkout/usePriceCalculation";
import { useOrderPolling } from "@/hooks/checkout/useOrderPolling";
import { usePaymentCreation } from "@/hooks/checkout/usePaymentCreation";
import {
  ApiPaymentMethod,
  extractAlipayQRCode,
  getDefaultPaymentMethod,
  PaymentMethod,
} from "@/lib/utils/payment";
import { track } from "@/lib/analytics";
import { rememberPendingOrder, type PendingOrder } from "@/lib/utils/pendingOrders";

export interface CheckoutProps {
  planId?: string[];
  bulkPlans?: Plan[];
  rate: number;
}

export interface PlanInfoDetail {
  title: string;
  price: string;
  original_price: string;
  checkout_price: string;
  popular: boolean;
  afdian_info: {
    plan_id: string;
    sku_id: string;
  };
  weixin_id: string;
  alipay_id: string;
}

type ShowedType = "none" | PaymentMethod;

export default function Checkout(params: CheckoutProps) {
  const t = useTranslations("Checkout");
  const router = useRouter();

  const { bulkPlans } = params;
  const searchParams = useSearchParams();
  const planId = bulkPlans
    ? (searchParams.get("plan_id") ?? bulkPlans[0]?.plan_id ?? "")
    : (params.planId?.[0] ?? "");
  const [quantity, setQuantity] = useState("10");
  const buyCount = bulkPlans ? Number(quantity) : undefined;
  const invalidCount =
    buyCount !== undefined &&
    (!/^\d+$/.test(quantity) || buyCount < bulkLimits.min || buyCount > bulkLimits.max);

  // 用户手动选择的支付方式，未选择时使用套餐的默认支付方式
  const [selectedPaymentMethod, setPaymentMethod] = useState<PaymentMethod>();
  const [showModal, setShowModal] = useState<ShowedType>("none");
  const [paymentUrl, setPaymentUrl] = useState<string>("");
  const [paymentHtml, setPaymentHtml] = useState<string>("");
  const [pendingOrder, setPendingOrder] = useState<PendingOrder>();
  const customOrderId = pendingOrder?.customOrderId;
  const [renewCdk, setRenewCdk] = useState("");
  const [validatingPayment, setValidatingPayment] = useState(false);
  const [showInAppWarning, setShowInAppWarning] = useState(false);
  const [payOnNewPage, setPayOnNewPage] = useState(false);
  const isMobile = isMobileDevice();
  const canTryH5 = shouldUseQRCodePayment() ? false : isMobile;

  const renewalCdkInputRef = useRef<RenewalCdkInputRef>(null);

  const { planInfo, loading: planInfoLoading, hasError } = usePlanInfo({ planId });
  const paymentMethod: PaymentMethod =
    selectedPaymentMethod ?? (planInfo ? getDefaultPaymentMethod(planInfo) : "alipay");
  const priceInfo = usePriceCalculation({ planInfo, rate: params.rate, buyCount });
  const { orderInfo, isPolling, renewingOrderId } = useOrderPolling(pendingOrder);

  const reportedPaidOrder = useRef<string>(undefined);
  useEffect(() => {
    if (!orderInfo || !customOrderId || reportedPaidOrder.current === customOrderId) return;
    reportedPaidOrder.current = customOrderId;
    // 批量购买的人群和入口与单买不同，用单独的事件名，不计入现有实验指标。
    if ("bulk" in orderInfo) {
      track("bulk_pay_success", {
        plan_id: planId,
        count: orderInfo.bulk.buy_count,
        amount: Number(priceInfo.finalPriceCny),
        pay: paymentMethod,
      });
      return;
    }
    track("pay_success", {
      plan_id: planId,
      amount: Number(priceInfo.finalPriceCny),
      pay: paymentMethod,
      renew: !!orderInfo.is_renewal,
    });
  }, [orderInfo, customOrderId, planId, priceInfo.finalPriceCny, paymentMethod]);

  const reportOrderCreate = () => {
    if (buyCount !== undefined) {
      track("bulk_order_create", {
        plan_id: planId,
        count: buyCount,
        amount: Number(priceInfo.finalPriceCny),
        pay: paymentMethod,
      });
      return;
    }
    track("order_create", { plan_id: planId, pay: paymentMethod, renew: renewCdk.length > 0 });
  };

  // afdian 支付在 handlePurchase 中单独处理，不会调用 createPayment
  const { createPayment, loading: paymentLoading } = usePaymentCreation({
    planInfo,
    paymentMethod: paymentMethod as ApiPaymentMethod,
    canTryH5,
    renewCdk,
    buyCount,
  });

  const bulkLocked = !!bulkPlans && (validatingPayment || paymentLoading || !!pendingOrder);

  const startOrder = (customOrderId: string) => {
    const order = { customOrderId, isRenewal: renewCdk.length > 0 };
    rememberPendingOrder(order);
    setPendingOrder(order);
  };

  // 爱发电支付处理
  const handleAfdianPayment = () => {
    if (!planInfo) return;

    const customOrderId = Date.now() + Math.random().toString(36).slice(2);
    const base = "https://ifdian.net/order/create?product_type=1";
    const planId = planInfo.afdian_info.plan_id;
    const skuId = planInfo.afdian_info.sku_id;
    const url =
      base +
      `&plan_id=${planId}&sku=%5B%7B%22sku_id%22%3A%22${skuId}%22%2C%22count%22%3A1%7D%5D&viokrz_ex=0&custom_order_id=${customOrderId}`;
    startOrder(customOrderId);
    // 填了续费 CDK 时前面有 await 校验，弹窗可能被拦截，等待弹窗里保留支付链接兜底
    window.open(url, "_blank");

    setPaymentUrl(url);
    setPaymentHtml("");
    setShowModal(paymentMethod);
    reportOrderCreate();
  };

  // 支付处理
  const handlePayment = async () => {
    // 验证续费CDK
    setValidatingPayment(true);
    try {
      if ((await renewalCdkInputRef.current?.validate()) === false) return;
    } finally {
      setValidatingPayment(false);
    }

    // 在移动端的 App 内浏览器中使用支付宝时，弹出警告提示
    if (isMobile && isInAppBrowser() && paymentMethod === "alipay") {
      setShowInAppWarning(true);
      return;
    }

    if (paymentMethod === "afdian") {
      handleAfdianPayment();
      return;
    }

    const result = await createPayment();
    if (!result.success || !result.data) {
      return;
    }
    reportOrderCreate();

    const orderInfo = result.data;
    startOrder(orderInfo.custom_order_id);
    // 只返回表单时按表单支付展示，等待弹窗没有可跳转的链接
    setPayOnNewPage(Boolean(result.payOnNewPage && orderInfo.pay_url));

    // 如果是移动端H5支付且有支付链接，自动打开
    // 此时已经过了多次 await，Safari 等可能拦截弹窗，等待弹窗里提供手动打开的按钮
    if (result.payOnNewPage && orderInfo.pay_url) {
      window.open(orderInfo.pay_url, "_blank");
    }

    // 设置支付URL或HTML，同时清掉另一项，避免残留上一次的支付信息
    // 支付宝 PC 收银台页面能取到二维码链接时直接生成二维码，取不到再退回渲染整个页面
    const payUrl = orderInfo.pay_url || extractAlipayQRCode(orderInfo.html);
    setPaymentUrl(payUrl);
    setPaymentHtml(payUrl ? "" : orderInfo.html || "");

    setShowModal(paymentMethod);
  };

  // 关闭弹窗只停止当前轮询，第三方支付仍可能完成。
  const handleCloseModal = () => {
    setShowModal("none");
    setPendingOrder(undefined);
    // 表单支付弹窗按 paymentHtml 是否为空决定显示，需要一并清空
    setPaymentUrl("");
    setPaymentHtml("");
  };

  const handleSwitchToWechat = () => {
    setPaymentMethod("wechatPay");
  };

  const invalidOrder = (bulkPlans ? !planId : params.planId?.length !== 1) || hasError;
  if (invalidOrder || (!planInfoLoading && !planInfo)) {
    return (
      <>
        <NoOrder unavailable={!invalidOrder} />
        <PendingOrderRecovery showDialog={!!bulkPlans} />
      </>
    );
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <h1 className={styles.title}>{t(bulkPlans ? "bulkTitle" : "checkoutTitle")}</h1>
        <button
          onClick={() => router.replace("/")}
          className="flex min-h-11 cursor-pointer items-center gap-1.5 text-(--mc-accent) hover:underline"
        >
          <ArrowLeft className="size-4" />
          {t("backToPlans")}
        </button>
      </div>
      <p className={styles.description}>{t(bulkPlans ? "bulkDescription" : "completeYourOrder")}</p>

      {!planInfo ? (
        <div role="status" className="flex flex-col items-center gap-4 py-32 text-(--mc-muted)">
          <Spinner className="text-(--mc-accent)" />
          {t("loadingPlanInfo")}
        </div>
      ) : (
        <div className={styles.checkoutGrid}>
          {bulkPlans ? (
            <BulkOrderSummary
              plans={bulkPlans}
              planId={planId}
              planTitle={planInfo.title}
              onPlanChange={id => {
                const url = new URL(window.location.href);
                url.searchParams.set("plan_id", id);
                window.history.replaceState(null, "", url);
                setPaymentMethod(undefined);
              }}
              quantity={quantity}
              onQuantityChange={setQuantity}
              invalid={invalidCount}
              disabled={bulkLocked}
              priceInfo={priceInfo}
            />
          ) : (
            <section className={styles.card}>
              <OrderSummaryCard
                planInfo={planInfo}
                paymentMethod={paymentMethod}
                priceInfo={priceInfo}
              />
              <RenewalCdkInput ref={renewalCdkInputRef} value={renewCdk} onChange={setRenewCdk} />
            </section>
          )}
          <section className={styles.card}>
            <PaymentMethodSelector
              planInfo={planInfo}
              value={paymentMethod}
              onChange={setPaymentMethod}
              disabled={bulkLocked}
            />
            <PaymentButton
              onClick={handlePayment}
              disabled={invalidCount || bulkLocked}
              loading={validatingPayment || paymentLoading}
            />
            <SecurityFooter />
          </section>
        </div>
      )}

      {!pendingOrder && !validatingPayment && !paymentLoading && !showInAppWarning && (
        <PendingOrderRecovery showDialog={!!bulkPlans} />
      )}
      {/* 支付弹窗 */}
      <PaymentModalsContainer
        showModal={showModal}
        paymentUrl={paymentUrl}
        paymentHtml={paymentHtml}
        planInfo={planInfo}
        rate={params.rate}
        bulk={buyCount ? { count: buyCount, total: priceInfo.finalPrice } : undefined}
        orderInfo={orderInfo}
        renewingOrderId={renewingOrderId}
        isPolling={isPolling}
        payOnNewPage={payOnNewPage}
        onClose={handleCloseModal}
      />

      {/* App内浏览器警告弹窗 */}
      <InAppBrowserWarningModal
        open={showInAppWarning}
        onClose={() => setShowInAppWarning(false)}
        onSwitchToWechat={planInfo?.weixin_id ? handleSwitchToWechat : undefined}
      />
    </>
  );
}
