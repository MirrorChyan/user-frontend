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
