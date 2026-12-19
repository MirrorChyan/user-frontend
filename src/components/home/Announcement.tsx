"use client";

import { ReactNode, useState } from "react";
import { ChevronRightIcon, MegaphoneIcon } from "@heroicons/react/24/outline";
import { useDisclosure } from "@heroui/react";
import dynamic from "next/dynamic";
import { useTranslations } from "next-intl";

// 公告弹窗只有点击通知后才需要，按需加载
const AnnouncementModal = dynamic(() => import("@/components/home/AnnouncementModal"));

type PropsType = {
  summary: string;
  // 公告详情已在服务端渲染为 Markdown，客户端不需要加载 react-markdown
  content: ReactNode;
};

export default function Announcement({ content, summary }: PropsType) {
  const t = useTranslations("Component.Announcement");
  const { isOpen, onOpen, onClose } = useDisclosure();
  // 首次打开后保持挂载，保留关闭动画
  const [modalLoaded, setModalLoaded] = useState(false);

  return (
    <>
      <button
        type="button"
        aria-haspopup="dialog"
        className="mx-auto mt-4 flex min-h-11 max-w-full cursor-pointer items-center gap-2 text-sm font-medium text-(--mc-accent) hover:underline"
        onClick={() => {
          setModalLoaded(true);
          onOpen();
        }}
      >
        <MegaphoneIcon aria-hidden="true" />
        <span className="sr-only">{t("newAnnouncement")}</span>
        <span className="text-pretty wrap-anywhere">{summary}</span>
        <ChevronRightIcon aria-hidden="true" className="size-4" />
      </button>
      {modalLoaded && (
        <AnnouncementModal summary={summary} content={content} isOpen={isOpen} onClose={onClose} />
      )}
    </>
  );
}
