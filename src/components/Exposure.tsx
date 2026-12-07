"use client";

import { Suspense, useEffect } from "react";
import {
  ExposureScope,
  GROUP_COOKIE,
  PREVIEW_COOKIE,
  PREVIEW_PARAM,
  SLOTS,
  type Slot,
} from "@/config/group";
import { track } from "@/lib/analytics";
import { exposureOf } from "@/lib/group";
import { usePathname, useSearchParams } from "@/i18n/routing";

const reported = new Set<string>();

function readCookie(name: string): string | undefined {
  const prefix = `${name}=`;
  return document.cookie
    .split("; ")
    .find(c => c.startsWith(prefix))
    ?.slice(prefix.length);
}

function ExposureReporter({ slot }: { slot: Slot }) {
  const pathname = usePathname();
  // 同一路径上的预览切换通过查询参数触发上报检查。
  const previewParam = useSearchParams().get(PREVIEW_PARAM);
  useEffect(() => {
    const exposure = exposureOf(readCookie(GROUP_COOKIE), slot, readCookie(PREVIEW_COOKIE));
    if (!exposure) return;
    const scope = SLOTS.find(item => item.name === slot)?.exposure;
    const id = `${slot}:${scope === ExposureScope.Page ? pathname : "global"}:${exposure.e}_${exposure.v}`;
    if (reported.has(id)) return;
    reported.add(id);
    track("exp", exposure);
  }, [slot, pathname, previewParam]);

  return null;
}

export default function Exposure({ slot }: { slot: Slot }) {
  return (
    <Suspense fallback={null}>
      <ExposureReporter slot={slot} />
    </Suspense>
  );
}
