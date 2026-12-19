"use client";

import { ReactNode, useEffect, useState } from "react";
import { useDisclosure } from "@heroui/react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";
import { addToast, closeAll } from "@/components/AppToast";

// 公告弹窗只有点击通知后才需要，按需加载
const AnnouncementModal = dynamic(() => import("@/components/home/AnnouncementModal"));

type PropsType = {
  summary: string;
  // 公告详情已在服务端渲染为 Markdown，客户端不需要加载 react-markdown
  content: ReactNode;
};

export default function Announcement({ content, summary }: PropsType) {
  const t = useTranslations("Component.Announcement");
  // model state
  const { isOpen, onOpen, onOpenChange } = useDisclosure();
  // 首次打开后保持挂载，保留关闭动画
  const [modalLoaded, setModalLoaded] = useState(false);

  useEffect(() => {
    const openModal = () => {
      setModalLoaded(true);
      onOpen();
    };

    closeAll();
    addToast({
      title: (
        <button type="button" onClick={openModal} className="min-h-11 cursor-pointer text-left">
          {t("newAnnouncement")} - {summary}
        </button>
      ),
      timeout: 60 * 1000,
    });
  }, [summary, t, onOpen]);

  return modalLoaded ? (
    <AnnouncementModal
      summary={summary}
      content={content}
      isOpen={isOpen}
      onOpenChange={onOpenChange}
    />
  ) : null;
}
