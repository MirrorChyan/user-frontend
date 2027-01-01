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

// 旧版 Billing 只返回 blocked。新版关联卡可能停用，但该笔付款没有退款。
function isRefunded(item: RevenueType) {
  return item.refunded ?? item.blocked;
}

export function revenueTotals(data: RevenueType[]) {
  return data.reduce(
    (acc, cur) => {
      const buyCount = parseDashboardCount(cur.buy_count);
      const amount = parseDashboardAmount(cur.amount);

      acc.totalCount += buyCount;
      acc.totalAmount += amount;

      if (isRefunded(cur)) {
        acc.refundedCount += buyCount;
        acc.refundedAmount += amount;
      }

      return acc;
    },
    { totalCount: 0, totalAmount: 0, refundedCount: 0, refundedAmount: 0 }
  );
}

function csvCell(value: string | number | boolean | Date | null | undefined) {
  let text = value == null ? "" : String(value);
  // 防止 source 等外部字段被表格软件当公式执行，合法数字保持原样
  if (/^[=+\-@\t\r]/.test(text) && !Number.isFinite(Number(text))) {
    text = "'" + text;
  }
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

export function revenueCsv(data: RevenueType[]) {
  const rows = data.map(d => {
    // 旧结算脚本用 blocked 扣退款，保留列位置并与 refunded 同步。
    const refunded = isRefunded(d) ? 1 : 0;
    return [
      d.activated_at,
      d.application,
      d.plan,
      d.user_agent,
      d.source,
      d.platform,
      d.amount,
      refunded,
      d.order_year,
      refunded,
    ]
      .map(csvCell)
      .join(",");
  });
  return (
    "\uFEFFactivated_at,application,plan,user_agent,source,platform,amount,blocked,order_year,refunded\n" +
    rows.join("\n")
  );
}

const DEFAULT_FEE_RATE = 0.01;
const PLATFORM_FEE_RATES: Record<string, number> = {
  yimapay: 0.02,
  afdian: 0.06,
  weixin: DEFAULT_FEE_RATE,
  alipay: DEFAULT_FEE_RATE,
};

function getFeeRate(item: RevenueType) {
  const { platform, fee_rate: rate, order_year: year, activated_at: activatedAt } = item;
  if (rate != null && Number.isFinite(rate) && rate >= 0 && rate <= 1) return rate;

  if (platform === "alipay") {
    // 下单年份优先。旧接口只给激活时间时，只有优惠期内激活的订单能确定享受优惠。
    if (year != null && Number.isInteger(year) && year >= 1000) {
      return year < 2027 ? 0.006 : DEFAULT_FEE_RATE;
    }
    const time = /(?:Z|[+-]\d\d:\d\d)$/.test(activatedAt) ? activatedAt : `${activatedAt}+08:00`;
    if (Date.parse(time) < Date.parse("2027-01-01T00:00:00+08:00")) return 0.006;
  }
  return Object.hasOwn(PLATFORM_FEE_RATES, platform)
    ? PLATFORM_FEE_RATES[platform]
    : DEFAULT_FEE_RATE;
}

export function estimateRevenue(filteredData: RevenueType[]) {
  const platformMap = new Map<
    string,
    { amount: number; fee: number; received: number; dividend: number; feeRates: Set<number> }
  >();

  for (const item of filteredData) {
    if (isRefunded(item)) continue;

    const platform = String(item.platform);
    const amount = parseDashboardAmount(item.amount);
    const feeRate = getFeeRate(item);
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
