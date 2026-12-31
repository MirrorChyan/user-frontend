"use client";

import dynamic from "next/dynamic";
import { addToast, closeToast } from "@/components/AppToast";
import { useTranslations } from "next-intl";
import { useRouter } from "@/i18n/routing";
import { useEffect, useState } from "react";
import { queryPaidOrder, type PaidOrder } from "@/app/requests/order";
import AppDialog from "@/components/AppDialog";
import { isKnownStalled } from "@/hooks/checkout/useBulkOrder";
import {
  getPendingOrders,
  hasPendingOrder,
  rememberPendingOrder,
  type PendingOrder,
} from "@/lib/utils/pendingOrders";

const ShowKeyInfo = dynamic(() => import("./ShowKeyInfo"));

// 从回到前台算起。慢请求跨过某个时间点时，跳过那次重试。
const RETRY_AT_MS = [3_000, 10_000, 30_000];

function currentReturnId() {
  return new URLSearchParams(window.location.search).get("payment_order");
}

interface RecoveryCallbacks {
  onPaid: (order: PaidOrder) => void;
  onReturnSettled?: (paid: boolean, renewing?: boolean) => void;
}

function startRecovery(
  returnedOrderId: string | undefined,
  allowUnstoredReturn: boolean,
  includeBulk: boolean,
  { onPaid, onReturnSettled }: RecoveryCallbacks
) {
  // 普通收银台和首页只找回单买订单，批量订单不占用本次付款的补查机会。
  const orders = getPendingOrders().filter(
    order => includeBulk || !/^(ALNB|WeNB)/.test(order.customOrderId)
  );
  const returned = orders.find(order => order.customOrderId === returnedOrderId);
  const priority =
    returned ??
    (allowUnstoredReturn && returnedOrderId
      ? { customOrderId: returnedOrderId, isRenewal: false }
      : orders[0]);
  const watchReturn = !!returnedOrderId && priority?.customOrderId === returnedOrderId;
  // 回跳订单的记录已被清除，说明其他标签页已经展示过 CDK。
  if (returnedOrderId && !watchReturn) onReturnSettled?.(true);
  if (!priority) return;
  const priorityId = priority.customOrderId;

  const requests = new Map<string, { controller: AbortController; paid: Promise<boolean> }>();
  let stopped = false;
  let returnSettled = false;
  let renewing = false;
  function settleReturn(paid: boolean) {
    if (!watchReturn || returnSettled || stopped) return;
    returnSettled = true;
    onReturnSettled?.(paid, renewing);
  }

  const timers = RETRY_AT_MS.map((delay, index) =>
    setTimeout(async () => {
      const paid = await check(priority);
      if (index === RETRY_AT_MS.length - 1) settleReturn(paid);
    }, delay)
  );

  function check(order: PendingOrder): Promise<boolean> {
    const id = order.customOrderId;
    const inflight = requests.get(id);
    if (inflight) return inflight.paid;
    if (stopped) return Promise.resolve(false);
    // 换浏览器回跳且存储不可用时，仍可凭 URL 里的订单号取回 CDK。
    const pending = () => (id === returnedOrderId && allowUnstoredReturn) || hasPendingOrder(id);
    if (!pending()) return Promise.resolve(true);

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 10_000);
    // order_id 查不到账单时后端会向支付平台确认，只对本次付款使用，避免旧单反复请求平台。
    const paid = queryPaidOrder(
      order,
      controller.signal,
      id === priorityId ? "order_id" : "custom_order_id"
    )
      .catch(() => null)
      .then(result => {
        clearTimeout(timeout);
        requests.delete(id);
        if (!result || stopped || !pending()) return false;
        if ("renewing" in result) {
          if (id === priorityId) renewing = true;
          return false;
        }
        if (id === priorityId) {
          timers.forEach(clearTimeout);
          settleReturn(true);
        }
        onPaid(result);
        return true;
      });
    requests.set(id, { controller, paid });
    return paid;
  }

  // 先取本次付款的结果，再依次查旧单。慢旧单不会推迟本次付款的重试。
  void (async () => {
    if (await check(priority)) settleReturn(true);
    for (const order of orders) {
      if (stopped) return;
      if (order.customOrderId !== priorityId) await check(order);
    }
  })();

  return () => {
    stopped = true;
    timers.forEach(clearTimeout);
    requests.forEach(({ controller }) => controller.abort());
  };
}

export default function PendingOrderRecovery({
  returnedOrderId,
  showDialog = false,
}: {
  returnedOrderId?: string;
  // 项目页和批量购买页直接展示 CDK，其他页面找回后跳转到项目页。
  showDialog?: boolean;
}) {
  const t = useTranslations("Checkout");
  const router = useRouter();
  const [paidOrders, setPaidOrders] = useState<PaidOrder[]>([]);
  const paidOrder = paidOrders[0];

  useEffect(() => {
    let allowUnstoredReturn = false;
    if (
      returnedOrderId &&
      currentReturnId() === returnedOrderId &&
      !hasPendingOrder(returnedOrderId)
    ) {
      rememberPendingOrder({ customOrderId: returnedOrderId, isRenewal: false });
      allowUnstoredReturn = !hasPendingOrder(returnedOrderId);
    }
    let stop: (() => void) | undefined;
    let returnSettled = false;
    let checkingToast: string | null = null;
    function closeCheckingToast() {
      if (checkingToast) closeToast(checkingToast);
      checkingToast = null;
    }
    function onVisibilityChange() {
      stop?.();
      closeCheckingToast();
      if (document.visibilityState !== "visible") return;
      const id = currentReturnId() === returnedOrderId ? returnedOrderId : undefined;
      if (id && !returnSettled) {
        checkingToast = addToast({
          type: "loading",
          title: t("checkingPaymentStatus"),
        });
      }
      stop = startRecovery(id, allowUnstoredReturn, showDialog, {
        onPaid: result => {
          if ("bulk" in result && isKnownStalled(result.bulk)) return;
          if (!showDialog) {
            stop?.();
            router.push("/projects");
            return;
          }
          setPaidOrders(queue =>
            queue.some(order => order.customOrderId === result.customOrderId)
              ? queue
              : [...queue, result]
          );
        },
        onReturnSettled: (paid, renewing) => {
          // 每次回到前台都会重新补查，警告只在本页首次得出结论时提示一次。
          const firstSettle = !returnSettled;
          returnSettled = true;
          closeCheckingToast();
          if (!firstSettle || paid || !id) return;
          addToast({
            type: "warning",
            title: t(renewing ? "renewalPending" : "paymentNotConfirmed"),
            description: t(renewing ? "renewalPendingDesc" : "paymentNotConfirmedDesc", {
              orderId: id,
            }),
            timeout: 0,
          });
        },
      });
    }
    onVisibilityChange();
    document.addEventListener("visibilitychange", onVisibilityChange);
    return () => {
      stop?.();
      closeCheckingToast();
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, [returnedOrderId, showDialog, router, t]);

  if (!paidOrder) return null;
  function showNextOrder() {
    // 等待上一个弹窗关闭期间，其他标签页可能已经展示了队列中的 CDK。
    const remaining = new Set(getPendingOrders().map(order => order.customOrderId));
    if (returnedOrderId && returnedOrderId === currentReturnId()) remaining.add(returnedOrderId);
    setPaidOrders(queue => queue.slice(1).filter(order => remaining.has(order.customOrderId)));
  }
  return (
    <AppDialog open title={t("paymentSuccess")} onClose={showNextOrder}>
      <ShowKeyInfo key={paidOrder.customOrderId} info={paidOrder} />
    </AppDialog>
  );
}
