import { useTranslations } from "next-intl";
import QRCodePayModal from "./QRCodePayModal";
import WaitForPayModal from "./WaitForPayModal";
import HtmlFormPayPage from "./HtmlFormPayPage";
import QRCodeImage from "./QRCodeImage";
import PaymentIcon from "./PaymentIcon";
import PlanTitle from "@/components/PlanTitle";
import { PlanInfoDetail } from "@/app/[locale]/[g]/checkout/Checkout";
import type { PaidOrder } from "@/app/requests/order";

type ShowedType = "none" | "alipay" | "wechatPay" | "afdian";

interface PaymentModalsContainerProps {
  showModal: ShowedType;
  paymentUrl: string;
  paymentHtml: string;
  planInfo: PlanInfoDetail | undefined;
  finalPrice: string;
  buyCount: number;
  orderInfo: PaidOrder | undefined;
  isPolling: boolean;
  payOnNewPage: boolean;
  onClose: () => void;
}

export default function PaymentModalsContainer({
  showModal,
  paymentUrl,
  paymentHtml,
  planInfo,
  finalPrice,
  buyCount,
  orderInfo,
  isPolling,
  payOnNewPage,
  onClose,
}: PaymentModalsContainerProps) {
  const t = useTranslations("Checkout");
  const gT = useTranslations("GetStart");
  if (!planInfo) return null;

  const paymentSummary = (
    <>
      <p className="text-sm text-(--mc-muted)">
        {t("productTitle")}: <PlanTitle title={planInfo.title} />
        {buyCount > 1 && ` × ${buyCount}`}
      </p>
      <p className="mt-2 text-3xl font-semibold tracking-tight text-(--mc-ink) tabular-nums">
        <span className="sr-only">{t("amountToPay")}</span>
        {gT("priceSymbol")} {finalPrice}
      </p>
    </>
  );
  const paymentNote = buyCount > 1 ? t("bulkPaymentNote", { count: buyCount }) : t("paymentNote");

  return (
    <>
      {!payOnNewPage && (
        <>
          <QRCodePayModal
            open={paymentHtml !== ""}
            paymentType={t("alipay")}
            paymentSummary={paymentSummary}
            paymentNote={paymentNote}
            orderInfo={orderInfo}
            isPolling={isPolling}
            onClose={onClose}
          >
            <HtmlFormPayPage paymentHtml={paymentHtml} />
          </QRCodePayModal>
          <QRCodePayModal
            open={(showModal === "alipay" || showModal === "wechatPay") && paymentUrl !== ""}
            paymentType={showModal === "wechatPay" ? t("wechatPay") : t("alipay")}
            paymentSummary={paymentSummary}
            paymentNote={paymentNote}
            orderInfo={orderInfo}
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
            paymentSummary={buyCount > 1 && paymentSummary}
            paymentNote={paymentNote}
            paymentUrl={paymentUrl}
            isLoading={isPolling}
            orderInfo={orderInfo}
            onClose={onClose}
          />
          <WaitForPayModal
            open={showModal === "alipay"}
            paymentType={t("alipay")}
            paymentSummary={buyCount > 1 && paymentSummary}
            paymentNote={paymentNote}
            paymentUrl={paymentUrl}
            isLoading={isPolling}
            orderInfo={orderInfo}
            onClose={onClose}
          />
        </>
      )}
      {planInfo.afdian_info && (
        <WaitForPayModal
          open={showModal === "afdian"}
          paymentType={t("afdianPayment")}
          paymentNote={paymentNote}
          paymentUrl={paymentUrl}
          isLoading={isPolling}
          orderInfo={orderInfo}
          onClose={onClose}
        />
      )}
    </>
  );
}
