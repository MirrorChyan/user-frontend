"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Button } from "@heroui/react";
import { copyText } from "@/lib/utils/clipboard";

/** 微信、QQ 等 App 内置浏览器会拦截文件下载，引导用户复制链接到系统浏览器中下载 */
export default function InAppDownloadNotice({ url }: { url: string }) {
  const t = useTranslations("Download");
  const [copied, setCopied] = useState<boolean | null>(null);

  const handleCopy = async () => {
    setCopied(await copyText(url));
  };

  return (
    <div className="rounded-2xl bg-(--mc-soft) p-4 text-left">
      <h4 className="text-sm font-semibold">{t("inAppBrowserTitle")}</h4>
      <p className="mt-1 text-sm leading-relaxed text-(--mc-muted)">{t("inAppBrowserDesc")}</p>
      <Button
        className="mt-3 h-auto min-h-11 rounded-full bg-(--mc-button) py-2 whitespace-normal text-white"
        onPress={handleCopy}
      >
        {copied ? t("linkCopied") : t("copyDownloadLink")}
      </Button>
      {copied === false && <p className="mt-2 text-sm break-all select-all">{url}</p>}
    </div>
  );
}
