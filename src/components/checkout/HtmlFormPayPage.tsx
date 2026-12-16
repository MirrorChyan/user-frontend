import Spinner from "./Spinner";
import { useTranslations } from "next-intl";
import React, { useEffect, useRef, useState } from "react";

export interface HtmlFormPayPageProps {
  paymentHtml: string;
}

/** 把 iframe 中渲染好的支付页面截成 canvas，html2canvas 较大，用到时才加载 */
async function captureIframe(iframe: HTMLIFrameElement): Promise<HTMLCanvasElement | null> {
  const doc = iframe.contentDocument;
  if (!doc?.body) return null;

  // 等待内部图片等资源加载完成
  const images = doc.querySelectorAll("img");
  await Promise.all(
    Array.from(images).map(
      img =>
        new Promise<void>(resolve => {
          if (img.complete) return resolve();
          img.onload = () => resolve();
          img.onerror = () => resolve();
        })
    )
  );

  const { default: html2canvas } = await import("html2canvas");
  return html2canvas(doc.body, {
    useCORS: true,
    backgroundColor: "#ffffff",
    windowWidth: 200,
    windowHeight: 200,
  });
}

export default function HtmlFormPayPage({ paymentHtml }: HtmlFormPayPageProps) {
  const t = useTranslations("Checkout");
  const [ready, setReady] = useState(false);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const canvasContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const blob = new Blob([paymentHtml], { type: "text/html" });
    const url = URL.createObjectURL(blob);

    const iframe = iframeRef.current;
    if (!iframe) return;

    iframe.src = url;

    const handleLoad = () => {
      captureIframe(iframe)
        .then(canvas => {
          const container = canvasContainerRef.current;
          if (!canvas || !container) return;
          canvas.style.width = "100%";
          canvas.style.height = "100%";
          canvas.style.display = "block";
          container.innerHTML = "";
          container.appendChild(canvas);
          setReady(true);
        })
        .catch(() => {
          // 截图失败时保持 loading 状态
        });
    };

    iframe.addEventListener("load", handleLoad);

    return () => {
      iframe.removeEventListener("load", handleLoad);
      URL.revokeObjectURL(url);
    };
  }, [paymentHtml]);

  return (
    <div className="flex justify-center">
      {/* 隐藏的 iframe 用于渲染 HTML */}
      <iframe
        ref={iframeRef}
        sandbox="allow-scripts allow-same-origin"
        title={t("alipayPayment")}
        style={{
          position: "absolute",
          left: "-9999px",
          width: 240,
          height: 240,
          visibility: "hidden",
        }}
      />
      <div
        ref={canvasContainerRef}
        className={`box-border aspect-square w-60 max-w-full p-1 ${ready ? "" : "hidden"}`}
      />
      {!ready && (
        <div
          role="status"
          className="flex aspect-square w-60 max-w-full items-center justify-center text-(--mc-button)"
        >
          <Spinner />
          <span className="sr-only">{t("generatingQRCode")}</span>
        </div>
      )}
    </div>
  );
}
