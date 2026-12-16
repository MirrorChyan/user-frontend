"use client";

import styles from "@/components/layout/flow.module.css";

import {
  ArrowDownTrayIcon,
  ArrowPathIcon,
  ArrowUpRightIcon,
  ExclamationTriangleIcon,
} from "@heroicons/react/24/outline";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { useEffect, useRef, useState } from "react";
import { CLIENT_BACKEND } from "@/app/requests/misc";
import { Button, Modal, ModalBody, ModalContent, ModalFooter } from "@heroui/react";
import { getGroupUrl } from "@/lib/utils/constant";
import { isInAppBrowser } from "@/lib/utils/browserDetection";
import InAppDownloadNotice from "@/components/InAppDownloadNotice";

export default function DownloadModalWrapper() {
  const searchParams = useSearchParams();
  const download = searchParams.get("download");
  const t = useTranslations("Download");
  const common = useTranslations("Common");

  const [showDownloadModal, setShowDownloadModal] = useState(false);
  const [isLoadingAnimation, setIsLoadingAnimation] = useState(false);
  const [downloadUrl, setDownloadUrl] = useState("");
  const [inAppBrowser, setInAppBrowser] = useState(false);
  // 确保只触发一次下载
  const downloadTriggeredRef = useRef(false);

  // 触发下载的 effect
  useEffect(() => {
    if (download && !downloadTriggeredRef.current) {
      downloadTriggeredRef.current = true;

      const url = new URL(
        `${CLIENT_BACKEND}/api/resources/download/${encodeURIComponent(download)}`,
        window.location.href
      ).href;
      // 分享链接常被贴到微信、QQ 里打开，内置浏览器会拦截下载，改为引导到系统浏览器
      const inApp = isInAppBrowser();
      if (!inApp) {
        window.location.href = url;
      }

      setDownloadUrl(url);
      setInAppBrowser(inApp);
      setShowDownloadModal(true);
      setIsLoadingAnimation(!inApp);

      console.log(`downloading ${url}`);

      const s = new URLSearchParams(window.location.search);
      s.delete("download");
      const newUrl = s.toString() ? `${window.location.pathname}?${s}` : window.location.pathname;
      window.history.replaceState(null, "", newUrl);
    }
  }, [download]);

  // 单独处理加载动画的 timer，避免 React 严格模式下 cleanup 导致 timer 被清除
  useEffect(() => {
    if (showDownloadModal && isLoadingAnimation) {
      const timerId = setTimeout(() => {
        setIsLoadingAnimation(false);
      }, 1000);

      return () => {
        clearTimeout(timerId);
      };
    }
  }, [showDownloadModal, isLoadingAnimation]);

  const handleCloseModal = () => {
    setShowDownloadModal(false);
    setIsLoadingAnimation(false);
  };

  if (!download && !showDownloadModal) {
    return null;
  }

  return (
    <Modal
      isDismissable={false}
      isOpen={showDownloadModal}
      onOpenChange={setShowDownloadModal}
      onClose={handleCloseModal}
      backdrop="opaque"
      size="2xl"
      placement="center"
      scrollBehavior="inside"
      aria-label={t("download")}
      classNames={{
        wrapper: styles.dialogViewport,
        base: `${styles.dialog} max-sm:mx-3 max-sm:my-2 max-sm:max-h-[calc(100%-1rem)]`,
        body: styles.dialogBody,
        closeButton: styles.dialogClose,
      }}
    >
      <ModalContent>
        <ModalBody>
          <DownloadStatus
            title={inAppBrowser ? t("downloadReadyForShare") : t("downloadStartedForShare")}
            loading={isLoadingAnimation}
            url={downloadUrl}
            inAppBrowser={inAppBrowser}
            autoDownloaded={!inAppBrowser}
          />
        </ModalBody>
        <ModalFooter>
          <Button onPress={handleCloseModal} className={`${styles.primary} w-full`}>
            {common("close")}
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

/** 直接下载与分享链接都需要手动下载和内置浏览器提示。 */
export function DownloadStatus({
  title,
  loading,
  url,
  autoDownloaded,
  inAppBrowser,
  newTab,
}: {
  title: string;
  loading: boolean;
  url: string;
  autoDownloaded: boolean;
  inAppBrowser: boolean;
  newTab?: boolean;
}) {
  const t = useTranslations("Download");

  return (
    <div className="space-y-4 pt-6 text-(--mc-ink)">
      <div className="text-center" role="status">
        <span className="mb-4 inline-grid size-16 place-items-center rounded-full bg-(--mc-tint) text-(--mc-accent)">
          {loading ? (
            <ArrowPathIcon className="size-8 motion-safe:animate-spin" />
          ) : (
            <ArrowDownTrayIcon className="size-8" />
          )}
        </span>
        <h3 className="mb-2 text-xl font-semibold wrap-anywhere">{title}</h3>
        {autoDownloaded && (
          <p className="text-(--mc-muted)">{loading ? t("pleaseWait") : t("downloadInProgress")}</p>
        )}
        {!loading &&
          !inAppBrowser &&
          (autoDownloaded ? (
            <p className="mt-2 text-sm text-(--mc-muted)">
              {t("manualDownloadHint")}
              <a
                href={url}
                target={newTab ? "_blank" : undefined}
                rel="noopener noreferrer"
                className="ml-1 inline-flex min-h-11 items-center text-(--mc-accent) underline"
              >
                {t("manualDownloadLink")}
              </a>
            </p>
          ) : (
            <Button
              as="a"
              href={url}
              target="_blank"
              rel="noopener noreferrer"
              className={`${styles.primary} mt-4`}
            >
              {t("clickToDownload")}
            </Button>
          ))}
      </div>

      {inAppBrowser && <InAppDownloadNotice url={url} />}

      <div className="space-y-3 rounded-2xl bg-(--mc-soft) p-4 text-sm">
        <div className="flex gap-3">
          <ExclamationTriangleIcon className="size-5 shrink-0 text-amber-700 dark:text-amber-400" />
          <div>
            <h4 className="font-semibold">{t("importantNote")}</h4>
            <p className="mt-1 text-(--mc-muted)">{t("downloadWarning")}</p>
          </div>
        </div>
        <button
          type="button"
          className="flex min-h-11 w-full cursor-pointer flex-wrap items-center gap-x-2 border-t border-(--mc-border) pt-3 text-left text-(--mc-accent) hover:underline"
          onClick={() => {
            getGroupUrl().then(url => {
              window.open(url, "_blank");
            });
          }}
        >
          {t("downloadProblems")} {t("troubleshoot1")}
          <ArrowUpRightIcon className="size-4" />
        </button>
      </div>
    </div>
  );
}
