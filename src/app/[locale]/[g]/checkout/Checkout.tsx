"use client";

import styles from "@/components/design-a/flow.module.css";

import React, { useEffect, useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { ArrowLeft } from "lucide-react";
import {
  isInAppBrowser,
  isMobileDevice,
  shouldUseQRCodePayment,
} from "@/lib/utils/browserDetection";
import NoOrder from "@/app/[locale]/[g]/checkout/NoOrder";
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
import { ApiPaymentMethod, getDefaultPaymentMethod, PaymentMethod } from "@/lib/utils/payment";
import { track } from "@/lib/analytics";
import { rememberPendingOrder, type PendingOrder } from "@/lib/utils/pendingOrders";

export interface CheckoutProps {
  planId: Array<string>;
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

  const planId = params.planId[0] ?? "";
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
  const priceInfo = usePriceCalculation({ planInfo, rate: params.rate });
  const { orderInfo, isPolling } = useOrderPolling(pendingOrder);

  const reportedPaidOrder = useRef<string>(undefined);
  useEffect(() => {
    if (!orderInfo || !customOrderId || reportedPaidOrder.current === customOrderId) return;
    reportedPaidOrder.current = customOrderId;
    track("pay_success", {
      plan_id: planId,
      amount: Number(priceInfo.finalPriceCny),
      pay: paymentMethod,
      renew: !!orderInfo.is_renewal,
    });
  }, [orderInfo, customOrderId, planId, priceInfo.finalPriceCny, paymentMethod]);

  const reportOrderCreate = () => {
    track("order_create", { plan_id: planId, pay: paymentMethod, renew: renewCdk.length > 0 });
  };

  // afdian 支付在 handlePurchase 中单独处理，不会调用 createPayment
  const { createPayment, loading: paymentLoading } = usePaymentCreation({
    planInfo,
    paymentMethod: paymentMethod as ApiPaymentMethod,
    canTryH5,
    renewCdk,
  });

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
    // 填了续费 CDK 时前面有 await 校验，弹窗可能被拦截，等待弹窗里保留支付链接兜底
    startOrder(customOrderId);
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
    setPayOnNewPage(result.payOnNewPage ?? false);

    // 如果是移动端H5支付且有支付链接，自动打开
    // 此时已经过了多次 await，Safari 等可能拦截弹窗，等待弹窗里提供手动打开的按钮
    if (result.payOnNewPage && orderInfo.pay_url) {
      window.open(orderInfo.pay_url, "_blank");
    }

    // 设置支付URL或HTML，同时清掉另一项，避免残留上一次的支付信息
    setPaymentUrl(orderInfo.pay_url || "");
    setPaymentHtml(orderInfo.pay_url ? "" : orderInfo.html || "");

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

  // 参数校验
  if (params.planId.length !== 1 || hasError) {
    return (
      <>
        <NoOrder />
        <PendingOrderRecovery />
      </>
    );
  }

  return (
    <div>
      <div>
        {/* 返回按钮 */}
        <div className="mb-8">
          <button
            onClick={() => router.replace("/")}
            className="flex items-center text-gray-600 transition-colors hover:text-indigo-600 dark:text-gray-300 dark:hover:text-indigo-400"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            <span>{t("backToPlans")}</span>
          </button>
        </div>

        {/* 标题 */}
        <h1 className={styles.title}>{t("checkoutTitle")}</h1>
        <p className={`${styles.description} mb-8`}>{t("completeYourOrder")}</p>

        {/* 加载状态 */}
        {planInfoLoading ? (
          <div className="flex items-center justify-center py-32">
            <div className="flex flex-col items-center">
              <Spinner size="lg" className="mb-4 text-indigo-600" />
              <p className="text-lg text-gray-600 dark:text-gray-300">{t("loadingPlanInfo")}</p>
            </div>
          </div>
        ) : (
          <div className={styles.checkoutGrid}>
            {/* 主内容卡片 */}
            <div className={styles.card}>
              {/* 订单摘要 */}
              {planInfo && (
                <OrderSummaryCard
                  planInfo={planInfo}
                  paymentMethod={paymentMethod}
                  priceInfo={priceInfo}
                />
              )}

              {/* 续期CDK输入 */}
              <RenewalCdkInput ref={renewalCdkInputRef} value={renewCdk} onChange={setRenewCdk} />
            </div>

            {/* 支付按钮和安全提示,神秘小样式 */}
            <div className={styles.card}>
              {/* 支付方式选择 */}
              {planInfo && (
                <PaymentMethodSelector
                  planInfo={planInfo}
                  value={paymentMethod}
                  onChange={setPaymentMethod}
                />
              )}

              <div className={styles.paymentAction}>
                <PaymentButton
                  onClick={handlePayment}
                  loading={validatingPayment || paymentLoading}
                />
                <SecurityFooter />
              </div>
            </div>
          </div>
        )}

        {!pendingOrder && !validatingPayment && !paymentLoading && !showInAppWarning && (
          <PendingOrderRecovery />
        )}
        {/* 支付弹窗 */}
        <PaymentModalsContainer
          showModal={showModal}
          paymentUrl={paymentUrl}
          paymentHtml={paymentHtml}
          planInfo={planInfo}
          rate={params.rate}
          orderInfo={orderInfo}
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
      </div>
    </div>
  );
}
