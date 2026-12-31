import type { RevenueType } from "./page";

// 销售构成、请求趋势与图例使用相同调色板，文字颜色仍随主题切换。
export const CHART_COLORS = [
  "var(--mc-accent)",
  "#12947e",
  "#9163d4",
  "#db772d",
  "#d34673",
  "#4795aa",
  "#ba9427",
  "#ad6672",
  "#627799",
];

export function getDashboardMonth(value: string) {
  return value.slice(4).padStart(2, "0");
}

export function formatDashboardDayKey(month: string | number, day: string | number) {
  return `${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

// 与趋势图一致取本地时间的月和日，不套用查询月份，避免跨时区时拼出错误日期
export function formatDashboardDayKeyFromDate(value: Date | string) {
  const parsedDate = new Date(value);

  if (Number.isNaN(parsedDate.getTime())) {
    return "";
  }

  return formatDashboardDayKey(parsedDate.getMonth() + 1, parsedDate.getDate());
}

export function parseDashboardAmount(value: unknown) {
  const amount = Number(value);
  return Number.isFinite(amount) ? amount : 0;
}

export function parseDashboardCount(value: unknown) {
  const count = Number(value);
  return Number.isFinite(count) ? count : 0;
}

const PLATFORM_FEE_RATES: Record<string, number> = {
  yimapay: 0.02,
  afdian: 0.06,
  weixin: 0.01,
  alipay: 0.006,
};

function getFeeRate(item: RevenueType) {
  const { platform, fee_rate: rate } = item;
  if (rate != null) return Number.isFinite(rate) && rate >= 0 && rate <= 1 ? rate : null;

  // 旧接口没有逐单费率。激活可能跨年，不能用激活年份推断新订单费率。
  if (platform === "alipay" && !(Number(item.activated_at.slice(0, 4)) < 2027)) return null;
  return Object.hasOwn(PLATFORM_FEE_RATES, platform) ? PLATFORM_FEE_RATES[platform] : 0;
}

export function estimateRevenue(filteredData: RevenueType[]) {
  const platformMap = new Map<
    string,
    { amount: number; fee: number; received: number; dividend: number; feeRates: Set<number> }
  >();

  for (const item of filteredData) {
    if (item.blocked) continue;

    const platform = String(item.platform);
    const amount = parseDashboardAmount(item.amount);
    const feeRate = getFeeRate(item);
    if (feeRate === null) return { platforms: [], total: null };
    const d = platformMap.get(platform) ?? {
      amount: 0,
      fee: 0,
      received: 0,
      dividend: 0,
      feeRates: new Set<number>(),
    };

    d.feeRates.add(feeRate);
    d.amount += amount;
    d.fee += amount * feeRate;
    d.received += amount * (1 - feeRate);
    d.dividend += amount * (1 - feeRate) * 0.5;
    platformMap.set(platform, d);
  }

  const platforms = [...platformMap]
    .map(([name, d]) => ({
      name,
      knownPlatform: Object.hasOwn(PLATFORM_FEE_RATES, name),
      amount: parseFloat(d.amount.toFixed(2)),
      fee: parseFloat(d.fee.toFixed(2)),
      received: parseFloat(d.received.toFixed(2)),
      dividend: parseFloat(d.dividend.toFixed(2)),
      feeRates: [...d.feeRates]
        .sort((a, b) => a - b)
        .map(rate => `${rate * 100}%`)
        .join(" / "),
    }))
    .sort((a, b) => b.amount - a.amount);

  const total = parseFloat(platforms.reduce((sum, d) => sum + d.dividend, 0).toFixed(2));

  return { platforms, total };
}
