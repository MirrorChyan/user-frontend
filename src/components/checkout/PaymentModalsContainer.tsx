import { useTranslations } from "next-intl";
import QRCodePayModal from "./QRCodePayModal";
import WaitForPayModal from "./WaitForPayModal";
import HtmlFormPayPage from "./HtmlFormPayPage";
import QRCodeImage from "./QRCodeImage";
import PaymentIcon from "./PaymentIcon";
import { PlanInfoDetail } from "@/app/[locale]/[g]/checkout/Checkout";
import type { PaidOrder } from "@/app/requests/order";

type ShowedType = "none" | "alipay" | "wechatPay" | "afdian";

interface PaymentModalsContainerProps {
  showModal: ShowedType;
  paymentUrl: string;
  paymentHtml: string;
  planInfo: PlanInfoDetail | undefined;
  rate: number;
  bulk?: { count: number; total: string };
  orderInfo: PaidOrder | undefined;
  renewingOrderId: string | undefined;
  isPolling: boolean;
  payOnNewPage: boolean;
  onClose: () => void;
}

export default function PaymentModalsContainer({
  showModal,
  paymentUrl,
  paymentHtml,
  planInfo,
  rate,
  bulk,
  orderInfo,
  renewingOrderId,
  isPolling,
  payOnNewPage,
  onClose,
}: PaymentModalsContainerProps) {
  const t = useTranslations("Checkout");
  if (!planInfo) return null;

  return (
    <>
      {!payOnNewPage && (
        <>
          <QRCodePayModal
            open={paymentHtml !== ""}
            paymentType={t("alipay")}
            planInfo={planInfo}
            rate={rate}
            bulk={bulk}
            orderInfo={orderInfo}
            renewingOrderId={renewingOrderId}
            isPolling={isPolling}
            onClose={onClose}
          >
            <HtmlFormPayPage paymentHtml={paymentHtml} />
          </QRCodePayModal>
          <QRCodePayModal
            open={(showModal === "alipay" || showModal === "wechatPay") && paymentUrl !== ""}
            paymentType={showModal === "wechatPay" ? t("wechatPay") : t("alipay")}
            planInfo={planInfo}
            rate={rate}
            bulk={bulk}
            orderInfo={orderInfo}
            renewingOrderId={renewingOrderId}
            isPolling={isPolling}
            onClose={onClose}
          >
            <QRCodeImage
              size={240}
              value={paymentUrl}
              logo={
                <PaymentIcon
                  type={showModal === "wechatPay" ? "wechat" : "alipay"}
                  className="size-10 rounded-lg bg-white"
                />
              }
            />
          </QRCodePayModal>
        </>
      )}
      {payOnNewPage && (
        <>
          <WaitForPayModal
            open={showModal === "wechatPay"}
            paymentType={t("wechatPay")}
            paymentUrl={paymentUrl}
            bulk={bulk}
            isLoading={isPolling}
            orderInfo={orderInfo}
            renewingOrderId={renewingOrderId}
            onClose={onClose}
          />
          <WaitForPayModal
            open={showModal === "alipay"}
            paymentType={t("alipay")}
            paymentUrl={paymentUrl}
            bulk={bulk}
            isLoading={isPolling}
            orderInfo={orderInfo}
            renewingOrderId={renewingOrderId}
            onClose={onClose}
          />
        </>
      )}
      {planInfo.afdian_info && (
        <WaitForPayModal
          open={showModal === "afdian"}
          paymentType={t("afdianPayment")}
          paymentUrl={paymentUrl}
          isLoading={isPolling}
          orderInfo={orderInfo}
          renewingOrderId={renewingOrderId}
          onClose={onClose}
        />
      )}
    </>
  );
}
