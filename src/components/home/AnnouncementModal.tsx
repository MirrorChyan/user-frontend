"use client";

import { Button } from "@heroui/react";
import { useTranslations } from "next-intl";
import { ReactNode } from "react";
import AppDialog from "@/components/AppDialog";
import styles from "@/components/layout/flow.module.css";

type AnnouncementModalProps = {
  summary: string;
  content: ReactNode;
  isOpen: boolean;
  onClose: () => void;
};

export default function AnnouncementModal({
  summary,
  content,
  isOpen,
  onClose,
}: AnnouncementModalProps) {
  const t = useTranslations("Component.Announcement");

  return (
    <AppDialog open={isOpen} title={summary} onClose={onClose} dismissable>
      <div className="space-y-3 wrap-anywhere [&_a]:text-(--mc-accent) [&_a]:underline">
        {content}
      </div>
      <Button className={`${styles.primary} mt-3 self-end`} onPress={onClose}>
        {t("close")}
      </Button>
    </AppDialog>
  );
}
