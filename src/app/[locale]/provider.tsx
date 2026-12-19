"use client";

import { HeroUIProvider } from "@heroui/react";
import { MotionConfig } from "framer-motion";
import { ThemeProvider as NextThemesProvider } from "next-themes";
import AppToastProvider from "@/components/AppToast";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    // HeroUIProvider 内部的 MotionConfig 默认 "never"，需单独传入；外层覆盖通知区
    <MotionConfig reducedMotion="user">
      <NextThemesProvider attribute="class">
        {/* 弹窗会对 HeroUIProvider 内的页面设置 aria-hidden，通知区需要保持可读。 */}
        <AppToastProvider />
        <HeroUIProvider reducedMotion="user">{children}</HeroUIProvider>
      </NextThemesProvider>
    </MotionConfig>
  );
}
