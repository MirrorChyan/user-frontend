import { Copy } from "lucide-react";
import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { addToast } from "@/components/AppToast";
import { copyText } from "@/lib/utils/clipboard";
import { forgetPendingOrder } from "@/lib/utils/pendingOrders";
import styles from "@/components/layout/flow.module.css";

export function useForgetPendingOrder(customOrderId?: string) {
  // 支付 App 在前台时，原标签页可能已经拿到 CDK。等弹窗内容在前台渲染才清理。
  useEffect(() => {
    if (!customOrderId) return;
    let frame = 0;
    const onVisible = () => {
      cancelAnimationFrame(frame);
      if (document.visibilityState !== "visible") return;
      frame = requestAnimationFrame(() => {
        if (document.visibilityState !== "visible") return;
        forgetPendingOrder(customOrderId);
        const url = new URL(window.location.href);
        if (url.searchParams.get("payment_order") === customOrderId) {
          url.searchParams.delete("payment_order");
          window.history.replaceState(window.history.state, "", url);
        }
      });
    };
    onVisible();
    document.addEventListener("visibilitychange", onVisible);
    return () => {
      cancelAnimationFrame(frame);
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [customOrderId]);
}

export default function CdkDisplay({
  cdk,
  customOrderId,
}: {
  cdk: string;
  customOrderId?: string;
}) {
  const t = useTranslations("ShowKey");
  useForgetPendingOrder(customOrderId);

  const copy = async () => {
    const copied = await copyText(cdk);
    addToast({
      type: copied ? "success" : "danger",
      title: copied ? t("copySuccess") : t("copyFailed"),
    });
  };

  return (
    <>
      <p className="mb-2 text-sm text-(--mc-muted)">{t("yourKey")}</p>
      {/* 按钮内文字在 Safari 和 Firefox 中无法选中，复制失败时需要手动复制 CDK */}
      <div className={styles.keyBox}>
        <span className="font-mono select-all">{cdk}</span>
        <button type="button" className={styles.keyCopy} onClick={copy}>
          <Copy className="size-4" />
          {t("copy")}
        </button>
      </div>
    </>
  );
}
