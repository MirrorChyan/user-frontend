"use client";

import Spinner from "./Spinner";
import { useTranslations } from "next-intl";
import React, { useEffect, useState } from "react";

interface QRCodeImageProps {
  value: string;
  size?: number;
  logo?: React.ReactNode;
  className?: string;
}

// qrcode 只在弹出支付二维码时才需要，按需加载
async function createQRCodeDataURL(value: string, size: number) {
  const { default: QRCode } = await import("qrcode");
  return QRCode.toDataURL(value, {
    width: size,
    margin: 1,
    color: {
      dark: "#000000",
      light: "#FFFFFF",
    },
  });
}

export default function QRCodeImage({ value, size = 256, logo }: QRCodeImageProps) {
  const t = useTranslations("Checkout");
  const [image, setImage] = useState<{ value: string; url: string }>();
  // 只显示按当前内容生成的图片，换成新订单时不会在生成完成前露出上一单的二维码
  const imageUrl = image?.value === value ? image.url : "";

  useEffect(() => {
    let cancelled = false;
    createQRCodeDataURL(value, size)
      .then(url => {
        if (!cancelled) {
          setImage({ value, url });
        }
      })
      .catch((err: Error) => {
        console.error("生成二维码失败:", err);
      });
    return () => {
      cancelled = true;
    };
  }, [value, size]);

  return (
    <div
      className="relative grid aspect-square max-w-full place-items-center"
      style={{ width: size }}
    >
      {imageUrl ? (
        <>
          <img src={imageUrl} alt={t("scanQRCodeToPay")} width={size} height={size} />
          {logo && <div className="absolute inset-0 flex items-center justify-center">{logo}</div>}
        </>
      ) : (
        <div role="status" className="text-(--mc-button)">
          <Spinner />
          <span className="sr-only">{t("generatingQRCode")}</span>
        </div>
      )}
    </div>
  );
}
