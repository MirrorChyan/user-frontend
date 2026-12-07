import { useEffect } from "react";
import { useTranslations } from "next-intl";
import { addToast } from "@heroui/toast";
import { copyText } from "@/lib/utils/clipboard";
import { forgetPendingOrder } from "@/lib/utils/pendingOrders";
import styles from "@/components/design-a/flow.module.css";

export default function CdkDisplay({
  cdk,
  customOrderId,
}: {
  cdk: string;
  customOrderId?: string;
}) {
  const t = useTranslations("ShowKey");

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

  const copy = async () => {
    const copied = await copyText(cdk);
    addToast({
      color: copied ? "success" : "danger",
      description: copied ? t("copySuccess") : t("copyFailed"),
    });
  };

  return (
    <>
      <p className="mb-2 text-base text-gray-600 dark:text-gray-300">{t("yourKey")}</p>
      <div className={styles.keyBox} onClick={copy}>
        <span className="cursor-pointer font-mono text-indigo-600 select-all dark:text-indigo-400">
          {cdk}
        </span>
        <button className="ml-2 text-gray-500 hover:text-indigo-600 dark:text-gray-400 dark:hover:text-indigo-400">
          {t("copy")}
        </button>
      </div>
    </>
  );
}
