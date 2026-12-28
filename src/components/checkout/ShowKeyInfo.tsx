import styles from "@/components/layout/flow.module.css";
import { useFormatter, useLocale, useTranslations } from "next-intl";
import { CheckCircle, Gift, Layers, MessageCircle, TrendingUp } from "lucide-react";
import type { PaidOrder, SinglePaidOrder } from "@/app/requests/order";
import BulkResult from "./BulkResult";
import CdkDisplay from "./CdkDisplay";
import { addToast } from "@/components/AppToast";
import { getGroupUrl } from "@/lib/utils/constant";
import { useState } from "react";
import { DAY_MS, formatExpiry } from "@/lib/utils/date";
import { Link } from "@/i18n/routing";

// 先展示少一天的到期时间，抽取额外天数后再加回来；
// relativeDays 为抽取前的剩余天数，抽取后展示为 relativeDays + extraDays
function getInitialExpiry(expiredAt: string | undefined) {
  const now = Date.now();
  const initialExpiredTime = (expiredAt ? new Date(expiredAt).getTime() : now) - DAY_MS;
  return {
    initialExpiredTime,
    relativeDays: Math.round((initialExpiredTime - now) / DAY_MS),
  };
}

const CONFETTI_COLORS = ["#ff0000", "#00ff00", "#0000ff", "#ffff00", "#ff00ff", "#00ffff"];

// 只有点击抽奖时才加载 canvas-confetti，避免打进结账页的首屏包
async function fireConfetti() {
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const { default: confetti } = await import("canvas-confetti");
  const end = Date.now() + 100;

  const frame = () => {
    confetti({
      particleCount: 20,
      angle: 60,
      spread: 70,
      origin: { x: 0, y: 0.5 },
      colors: CONFETTI_COLORS,
      zIndex: 1000,
    });
    confetti({
      particleCount: 20,
      angle: 120,
      spread: 70,
      origin: { x: 1, y: 0.5 },
      colors: CONFETTI_COLORS,
      zIndex: 1000,
    });
    confetti({
      particleCount: 30,
      spread: 120,
      origin: { x: 0.5, y: 0 },
      colors: CONFETTI_COLORS,
      zIndex: 1000,
    });

    if (Date.now() < end) {
      requestAnimationFrame(frame);
    }
  };
  frame();
}

export default function ShowKeyInfo({ info }: { info: PaidOrder }) {
  if ("bulk" in info) return <BulkResult key={info.customOrderId} order={info.bulk} />;
  return <SingleKeyInfo info={info} />;
}

function SingleKeyInfo({ info }: { info: SinglePaidOrder }) {
  const t = useTranslations("ShowKey");
  const layout = useTranslations("Layout");
  const locale = useLocale();
  const format = useFormatter();
  const [showConfetti, setShowConfetti] = useState(false);
  const [extraDays, setExtraDays] = useState(0);
  const randomDays = 1;

  // 到期时间和剩余天数只在首次渲染时计算
  const [{ initialExpiredTime, relativeDays }] = useState(() => getInitialExpiry(info.expired_at));
  const expiredTime = initialExpiredTime + extraDays * DAY_MS;

  const handleJoinQQGroup = async () => {
    window.open(await getGroupUrl(), "_blank");
  };

  const handleViewProjects = () => {
    window.open(`/${locale}/projects`, "_blank");
  };

  const handleGetExtraDays = () => {
    setExtraDays(randomDays);
    setShowConfetti(true);

    addToast({
      type: "success",
      title: t("confettiText", { randomDays }),
    });

    fireConfetti().catch(error => console.error(error));
  };

  return (
    <div className="text-center">
      <CheckCircle className="mx-auto mb-4 size-12 text-emerald-700 dark:text-emerald-400" />
      <h2 className="mb-5 text-xl font-semibold">
        {info.is_renewal ? t("renewalSuccess") : t("thanksForBuying")}
      </h2>
      <CdkDisplay cdk={info.cdk} customOrderId={info.customOrderId} />
      {info.expired_at && (
        <div className="mb-4 text-sm text-(--mc-muted)" role="status">
          {showConfetti ? (
            <>
              {t.rich("timeConfettiAfter", {
                addDay: extraDays,
                time: formatExpiry(format, expiredTime),
              })}
              <div className="mt-2 flex flex-wrap items-center justify-center gap-1 text-emerald-700 dark:text-emerald-400">
                {t.rich("remainingDays", { originDay: relativeDays })}
                <TrendingUp className="mx-1 size-3" />
                <span className="font-semibold">
                  {relativeDays + extraDays} {t("day")}
                </span>
              </div>
            </>
          ) : (
            t.rich("timeConfettiBefore", {
              time: formatExpiry(format, expiredTime),
              days: relativeDays,
            })
          )}
        </div>
      )}

      <button onClick={handleGetExtraDays} disabled={showConfetti} className={styles.secondary}>
        <Gift />
        {showConfetti ? t.rich("confettiGotText", { days: randomDays }) : t("getRandomDaysText")}
      </button>
      <p className="mt-6 text-sm text-(--mc-muted)">
        {t.rich("lostCDK", {
          lookup: text => (
            <Link href="/get-key" target="_blank" className="text-(--mc-accent) hover:underline">
              {text}
            </Link>
          ),
        })}
      </p>
      <div className="mt-6 flex flex-col justify-center gap-3 sm:flex-row">
        <button onClick={handleJoinQQGroup} className={styles.secondary}>
          <MessageCircle />
          {t("joinQQGroup")}
        </button>
        <button onClick={handleViewProjects} className={styles.primary}>
          <Layers />
          {layout("projects")}
        </button>
      </div>
    </div>
  );
}
