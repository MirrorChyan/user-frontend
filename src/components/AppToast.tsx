"use client";

import {
  CheckCircleIcon,
  ExclamationTriangleIcon,
  InformationCircleIcon,
  XCircleIcon,
  XMarkIcon,
} from "@heroicons/react/24/solid";
import { getToastQueue, isToastClosing, ToastProvider } from "@heroui/toast";
import { useTranslations } from "next-intl";
import type { ReactNode } from "react";
import Spinner from "@/components/checkout/Spinner";
import styles from "@/components/layout/toast.module.css";

export { closeAll, closeToast } from "@heroui/toast";

const icons = {
  info: <InformationCircleIcon className="text-(--mc-accent)" />,
  success: <CheckCircleIcon className="text-emerald-700 dark:text-emerald-400" />,
  warning: <ExclamationTriangleIcon className="text-amber-700 dark:text-amber-400" />,
  danger: <XCircleIcon className="text-red-700 dark:text-red-400" />,
  loading: <Spinner className="text-(--mc-accent)" />,
};

type ToastOptions = {
  type?: keyof typeof icons;
  title: ReactNode;
  description?: string;
  timeout?: number;
};

// 自然退场期间 isToastClosing 仍为 false，只复用 HeroUI 默认 6 秒内还不会退场的提示
const DEFAULT_TIMEOUT = 6000;
const REUSE_WINDOW = DEFAULT_TIMEOUT - 1000;
const shortToastCreatedAt = new Map<string, number>();

export function addToast({ type = "info", ...options }: ToastOptions) {
  const queue = getToastQueue();
  const loading = type === "loading";
  const timeout = loading ? 0 : options.timeout;
  // 连续点击或轮询失败时只显示一次相同的短提示。常驻消息按各自的订单独立关闭。
  if (timeout === undefined) {
    const now = Date.now();
    for (const [key, createdAt] of shortToastCreatedAt) {
      if (now - createdAt >= REUSE_WINDOW) shortToastCreatedAt.delete(key);
    }
    const existing = queue.visibleToasts.find(
      toast =>
        shortToastCreatedAt.has(toast.key) &&
        toast.content.title === options.title &&
        toast.content.description === options.description &&
        !isToastClosing(toast.key)
    );
    if (existing) return existing.key;
  }
  const key = queue.add({
    ...options,
    timeout,
    icon: () => icons[type],
    endContent: !loading && <CloseButton onClose={() => queue.close(key)} />,
    motionProps: {
      // 常驻提示包含需要选中复制的订单号。普通提示保留上滑关闭。
      drag: timeout === 0 ? false : "y",
      // 不同长度的消息按实际高度排列，避免默认的缩放堆叠露出后方文字。
      layout: "position",
      initial: { opacity: 0, y: -8 },
      animate: { opacity: 1, y: 0 },
      transition: { duration: 0.2, ease: "easeOut" },
      exit: { opacity: 0, transition: { duration: 0.15 } },
    },
  });
  if (timeout === undefined) shortToastCreatedAt.set(key, Date.now());
  return key;
}

// HeroUI 的内置关闭按钮固定使用英文标签，改用站内的中英文文案。
function CloseButton({ onClose }: { onClose: () => void }) {
  const t = useTranslations("Common");
  return (
    <button type="button" className={styles.close} aria-label={t("close")} onClick={onClose}>
      <XMarkIcon />
    </button>
  );
}

export default function AppToastProvider() {
  return (
    <ToastProvider
      placement="top-center"
      regionProps={{ className: styles.region }}
      toastProps={{
        hideCloseButton: true,
        classNames: {
          motionDiv: styles.position,
          base: styles.toast,
          content: styles.content,
          wrapper: "contents",
          title: styles.title,
          description: styles.description,
        },
      }}
    />
  );
}
