"use client";

import styles from "@/components/design-c/flow.module.css";
import { useTranslations } from "next-intl";
import AppDialog from "@/components/AppDialog";
import { useState } from "react";
import { Button } from "@heroui/react";
import { copyText } from "@/lib/utils/clipboard";

interface InAppBrowserWarningModalProps {
  open: boolean;
  onClose: () => void;
  onSwitchToWechat?: () => void;
}

export default function InAppBrowserWarningModal({
  open,
  onClose,
  onSwitchToWechat,
}: InAppBrowserWarningModalProps) {
  const t = useTranslations("Checkout");

  const [copied, setCopied] = useState(false);

  const handleSwitchToWechat = () => {
    onSwitchToWechat?.();
    onClose();
  };

  const handleCopyLink = async () => {
    if (await copyText(window.location.href)) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <AppDialog
      open={open}
      title={t("inAppBrowserWarningTitle")}
      onClose={onClose}
      dismissable
      size="md"
    >
      <p className="mb-3 text-(--a-muted)">{t("inAppBrowserWarningDesc")}</p>
      {onSwitchToWechat && (
        <Button onPress={handleSwitchToWechat} className={styles.primary}>
          {t("switchToWechatPay")}
        </Button>
      )}
      <Button
        onPress={handleCopyLink}
        className={onSwitchToWechat ? styles.secondary : styles.primary}
      >
        {copied ? t("linkCopied") : t("copyPageLink")}
      </Button>
    </AppDialog>
  );
}
