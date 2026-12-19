"use client";

import { Key, useCallback, useEffect, useMemo, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import {
  ArrowDownTrayIcon,
  ChartBarIcon,
  ChevronRightIcon,
  ServerStackIcon,
  XMarkIcon,
} from "@heroicons/react/24/outline";
import styles from "@/components/dashboard/dashboard.module.css";
import { Popover, PopoverContent, PopoverTrigger } from "@heroui/react";
import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip, TooltipContentProps } from "recharts";
import { RevenueType, StatData } from "@/app/[locale]/[g]/dashboard/page";
import SalesList from "@/app/[locale]/[g]/dashboard/SalesList";
import SalesLineChart from "@/app/[locale]/[g]/dashboard/SalesLineChart";
import StatLineChart from "@/app/[locale]/[g]/dashboard/StatLineChart";
import { cn } from "@/lib/utils/css";
import {
  CHART_COLORS,
  formatDashboardDayKeyFromDate,
  getDashboardMonth,
  parseDashboardAmount,
  parseDashboardCount,
} from "@/app/[locale]/[g]/dashboard/utils";

type RevenueProps = {
  date: string;
  onLogOut: () => void;
  revenueData: RevenueType[];
  rid: string;
  statData: StatData;
};

type ChartDataItem = {
  name: string;
  amount: number;
  count: number;
  percentage?: number;
};

type FilterField = "application" | "plan" | "user_agent" | "source";
type FilterMap = Partial<Record<FilterField, string>>;

type SalesPieChartProps = {
  data: ChartDataItem[];
  field: FilterField;
  title: string;
  activeValue: string | undefined;
  onToggle: (field: FilterField, value: string) => void;
  /** 变化时重播入场动画（见 globals.css 的 sales-pie-chart） */
  animationCycle: number;
};

const PLATFORM_FEE_RATES: Record<string, number> = {
  yimapay: 0.02,
  afdian: 0.06,
  weixin: 0.01,
  alipay: 0.006,
};

function csvCell(value: string | number | boolean | Date | null | undefined) {
  let text = value == null ? "" : String(value);
  // 防止 source 等外部字段被表格软件当公式执行，合法数字保持原样
  if (/^[=+\-@\t\r]/.test(text) && !Number.isFinite(Number(text))) {
    text = "'" + text;
  }
  return /[",\r\n]/.test(text) ? '"' + text.replaceAll('"', '""') + '"' : text;
}

// Function to prepare chart data by grouping
function prepareChartData(data: RevenueType[], key: keyof RevenueType): ChartDataItem[] {
  // 分组值来自客户端，用 Map 避免命中 "constructor" 等原型属性
  const grouped = new Map<string, { amount: number; count: number }>();
  data.forEach(item => {
    const keyValue = String(item[key]);
    const group = grouped.get(keyValue) ?? { amount: 0, count: 0 };
    group.amount += parseDashboardAmount(item.amount);
    group.count += parseDashboardCount(item.buy_count);
    grouped.set(keyValue, group);
  });

  return [...grouped].map(([name, { amount, count }]) => ({
    name,
    amount: parseFloat(amount.toFixed(2)),
    count,
  }));
}

function calculatePercentages(data: ChartDataItem[]): ChartDataItem[] {
  const total = data.reduce((sum, item) => sum + item.count, 0);

  if (total === 0) {
    return data.map(item => ({
      ...item,
      percentage: 0,
    }));
  }

  return data
    .map(item => ({
      ...item,
      percentage: parseFloat(((item.count / total) * 100).toFixed(1)),
    }))
    .sort((a, b) => (b.count == a.count ? b.amount - a.amount : b.count - a.count));
}

// 未激活的标签页保持挂载但隐藏：高度收为 0 且不可交互，图表宽度不变，切换时无需重新渲染
const INACTIVE_PANEL_CLASS = "invisible h-0 overflow-hidden";

// 饼图需要定义在组件外部，否则父组件每次渲染都会让它重新挂载并重播动画
function SalesPieChart({
  data,
  field,
  title,
  activeValue,
  onToggle,
  animationCycle,
}: SalesPieChartProps) {
  const t = useTranslations("Dashboard");
  const customTooltip = ({ active, payload }: TooltipContentProps) => {
    if (!active || !payload?.length) return null;
    const entry = payload[0].payload as ChartDataItem;
    return (
      <div className={styles.tooltip}>
        <strong>
          {entry.name} · {entry.percentage}%
        </strong>
        <p>
          {entry.count} {t("unit.count")} · {entry.amount.toFixed(2)} {t("unit.amount")}
        </p>
      </div>
    );
  };

  return (
    <section className={cn(styles.panel, "sales-pie-chart")} data-cycle={animationCycle % 2}>
      <h2>{title}</h2>
      <div className={styles.distribution}>
        <ResponsiveContainer width="100%" height={158}>
          <PieChart title={title}>
            <Pie
              data={data}
              outerRadius="98%"
              innerRadius="72%"
              stroke="var(--mc-bg)"
              dataKey="count"
              // recharts 3 的饼图动画每帧都会重建全部扇区，改用 CSS 入场动画
              isAnimationActive={false}
            >
              {data.map((entry, index) => (
                <Cell key={entry.name} fill={CHART_COLORS[index % CHART_COLORS.length]} />
              ))}
            </Pie>
            <Tooltip content={customTooltip} />
          </PieChart>
        </ResponsiveContainer>
        <ul className={styles.legend}>
          {data.map((entry, index) => (
            <li key={entry.name}>
              <button
                type="button"
                onClick={() => onToggle(field, entry.name)}
                aria-pressed={activeValue === entry.name}
              >
                <span
                  className={styles.dot}
                  style={{ backgroundColor: CHART_COLORS[index % CHART_COLORS.length] }}
                />
                <span className={styles.name}>{entry.name || "—"}</span>
                <strong>{entry.percentage}%</strong>
                <small>
                  {entry.count} {t("unit.count")} · {entry.amount.toFixed(2)} {t("unit.amount")}
                </small>
              </button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default function Revenue({ revenueData, statData, onLogOut, rid, date }: RevenueProps) {
  const t = useTranslations("Dashboard");
  const [activeTab, setActiveTab] = useState<string>("sales");
  // 请求统计首次打开后保持挂载，之后切换标签页只切换显示，不再重建图表
  const [statVisited, setStatVisited] = useState(false);
  // 每次切换到对应标签页或筛选条件变化时递增，用于重播 CSS 入场动画
  const [salesAnimationCycle, setSalesAnimationCycle] = useState(0);
  const [statAnimationCycle, setStatAnimationCycle] = useState(0);
  const [filters, setFilters] = useState<FilterMap>({});
  const [filterDate, setFilterDate] = useState<string | null>(null);
  const hasFilters = Object.keys(filters).length > 0 || filterDate !== null;
  const isSalesTab = activeTab === "sales";
  const targetMonth = getDashboardMonth(date);

  const FILTER_FIELD_LABELS: Record<FilterField, string> = {
    application: t("application"),
    plan: t("plan"),
    user_agent: t("userAgent"),
    source: t("source"),
  };

  const handleFilterToggle = useCallback((field: FilterField, value: string) => {
    setSalesAnimationCycle(c => c + 1);
    setFilters(prev => {
      const next = { ...prev };
      if (next[field] === value) {
        delete next[field];
      } else {
        next[field] = value;
      }
      return next;
    });
  }, []);

  const removeFilter = useCallback((field: FilterField) => {
    setSalesAnimationCycle(c => c + 1);
    setFilters(prev => {
      const next = { ...prev };
      delete next[field];
      return next;
    });
  }, []);

  const handleDateFilterToggle = useCallback((dateStr: string) => {
    setSalesAnimationCycle(c => c + 1);
    setFilterDate(prev => (prev === dateStr ? null : dateStr));
  }, []);

  const filteredData = useMemo(() => {
    let data = revenueData;

    const entries = Object.entries(filters) as [FilterField, string][];
    if (entries.length > 0) {
      data = data.filter(item => entries.every(([field, value]) => String(item[field]) === value));
    }

    if (filterDate) {
      data = data.filter(item => {
        return formatDashboardDayKeyFromDate(item.activated_at) === filterDate;
      });
    }

    return data;
  }, [revenueData, filters, filterDate]);

  const { totalCount, totalAmount, refundedCount, refundedAmount } = useMemo(() => {
    return filteredData.reduce(
      (acc, cur) => {
        const buyCount = parseDashboardCount(cur.buy_count);
        const amount = parseDashboardAmount(cur.amount);

        acc.totalCount += buyCount;
        acc.totalAmount += amount;

        if (cur.blocked) {
          acc.refundedCount += buyCount;
          acc.refundedAmount += amount;
        }

        return acc;
      },
      { totalCount: 0, totalAmount: 0, refundedCount: 0, refundedAmount: 0 }
    );
  }, [filteredData]);
  useEffect(() => {
    if (!revenueData) {
      onLogOut();
    }
  }, [onLogOut, revenueData]);

  // Prepare chart data
  const applicationData = useMemo(() => {
    const data = prepareChartData(filteredData, "application");
    return calculatePercentages(data);
  }, [filteredData]);

  const userAgentData = useMemo(() => {
    const data = prepareChartData(filteredData, "user_agent");
    return calculatePercentages(data);
  }, [filteredData]);

  const planData = useMemo(() => {
    const data = prepareChartData(filteredData, "plan");
    return calculatePercentages(data);
  }, [filteredData]);

  const sourceData = useMemo(() => {
    const data = prepareChartData(filteredData, "source");
    return calculatePercentages(data);
  }, [filteredData]);

  const estimatedRevenue = useMemo(() => {
    const platformMap = new Map<
      string,
      { amount: number; fee: number; received: number; dividend: number; feeRate: number }
    >();

    filteredData.forEach(item => {
      if (item.blocked) return;

      const platform = String(item.platform);
      const amount = parseDashboardAmount(item.amount);
      const feeRate = Object.hasOwn(PLATFORM_FEE_RATES, platform)
        ? PLATFORM_FEE_RATES[platform]
        : 0;
      const d = platformMap.get(platform) ?? {
        amount: 0,
        fee: 0,
        received: 0,
        dividend: 0,
        feeRate,
      };

      d.amount += amount;
      d.fee += amount * feeRate;
      d.received += amount * (1 - feeRate);
      d.dividend += amount * (1 - feeRate) * 0.5;
      platformMap.set(platform, d);
    });

    const platforms = [...platformMap]
      .map(([name, d]) => ({
        name,
        label: Object.hasOwn(PLATFORM_FEE_RATES, name) ? t(`platforms.${name}`) : name,
        amount: parseFloat(d.amount.toFixed(2)),
        fee: parseFloat(d.fee.toFixed(2)),
        received: parseFloat(d.received.toFixed(2)),
        dividend: parseFloat(d.dividend.toFixed(2)),
        feeRate: d.feeRate,
      }))
      .sort((a, b) => b.amount - a.amount);

    const total = parseFloat(platforms.reduce((sum, d) => sum + d.dividend, 0).toFixed(2));

    return { platforms, total };
  }, [filteredData, t]);

  // 在点击回调中同步触发下载，Safari 才不会拦截
  const handleExport = () => {
    const filename = `MirrorChyan Sales ${rid} ${date}.csv`;
    const csvContent =
      "\uFEFF" +
      "activated_at,application,plan,user_agent,source,platform,amount,blocked\n" +
      filteredData
        .map(d =>
          [
            d.activated_at,
            d.application,
            d.plan,
            d.user_agent,
            d.source,
            d.platform,
            d.amount,
            d.blocked ? 1 : 0,
          ]
            .map(csvCell)
            .join(",")
        )
        .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const link = document.createElement("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    // 立即释放会导致部分浏览器取消下载，稍后再回收
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
  };

  const hasStatData = Object.keys(statData).length > 0;

  const handleTabChange = (key: Key) => {
    const tab = String(key);
    if (tab === activeTab) return;
    setActiveTab(tab);
    if (tab === "stat") {
      setStatVisited(true);
      setStatAnimationCycle(c => c + 1);
    } else {
      setSalesAnimationCycle(c => c + 1);
    }
  };

  const { platforms } = estimatedRevenue;
  const locale = useLocale();
  const month = new Date(Number(date.slice(0, 4)), Number(targetMonth) - 1).toLocaleDateString(
    locale,
    { year: "numeric", month: "long" }
  );

  return (
    <div className={styles.dashboard}>
      <div className={styles.heading}>
        <div className="min-w-0">
          <h1 aria-label={t("dashboardTitle", { rid, date: month })}>{rid}</h1>
          <time dateTime={`${date.slice(0, 4)}-${targetMonth}`}>{month}</time>
        </div>
        {hasStatData && (
          <nav className={styles.segments} aria-label={t("title")}>
            <button
              type="button"
              aria-pressed={isSalesTab}
              onClick={() => handleTabChange("sales")}
            >
              <ChartBarIcon />
              {t("lineChart.title")}
            </button>
            <button
              type="button"
              aria-pressed={!isSalesTab}
              onClick={() => handleTabChange("stat")}
            >
              <ServerStackIcon />
              {t("statChart.title")}
            </button>
          </nav>
        )}
        {isSalesTab && (
          <button type="button" className={styles.export} onClick={handleExport}>
            <ArrowDownTrayIcon />
            {t("export")}
          </button>
        )}
      </div>

      {isSalesTab && hasFilters && (
        <div className={styles.filters}>
          {(Object.entries(filters) as [FilterField, string][]).map(([field, value]) => (
            <button type="button" key={field} onClick={() => removeFilter(field)}>
              {FILTER_FIELD_LABELS[field]}: {value || "—"}
              <XMarkIcon />
            </button>
          ))}
          {filterDate && (
            <button type="button" onClick={() => handleDateFilterToggle(filterDate)}>
              {t("list.date")}: {filterDate}
              <XMarkIcon />
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setSalesAnimationCycle(c => c + 1);
              setFilters({});
              setFilterDate(null);
            }}
          >
            {t("resetFilter")}
          </button>
        </div>
      )}

      {(!isSalesTab || statVisited) && (
        <div className={cn(isSalesTab && INACTIVE_PANEL_CLASS)} inert={isSalesTab}>
          <StatLineChart statData={statData} animationCycle={statAnimationCycle} />
        </div>
      )}
      <div className={cn(!isSalesTab && INACTIVE_PANEL_CLASS)} inert={!isSalesTab}>
        <div className={styles.summary}>
          <div>
            <span>{t(hasFilters ? "count" : "monthlyCount")}</span>
            <strong>
              {totalCount}
              <small>{t("unit.count")}</small>
            </strong>
            {refundedCount > 0 && <small>{t("refundedCount", { count: refundedCount })}</small>}
          </div>
          <div>
            <span>{t(hasFilters ? "amount" : "monthlyAmount")}</span>
            <strong>
              {totalAmount.toFixed(2)}
              <small>{t("unit.amount")}</small>
            </strong>
            {refundedAmount > 0 && (
              <small>{t("refundedAmount", { amount: refundedAmount.toFixed(2) })}</small>
            )}
          </div>
          <Popover placement="bottom-end">
            <PopoverTrigger>
              <button type="button">
                <span>{t("estimatedRevenue")}</span>
                <strong>
                  {estimatedRevenue.total.toFixed(2)}
                  <small>{t("unit.amount")}</small>
                </strong>
                <small>
                  {t("clickToViewDetail")} <ChevronRightIcon />
                </small>
              </button>
            </PopoverTrigger>
            <PopoverContent className={styles.popover} aria-label={t("estimatedRevenue")}>
              {platforms.length > 0 && (
                <div className="w-full overflow-auto">
                  <table aria-label={t("estimatedRevenue")}>
                    <thead>
                      <tr>
                        <th scope="col">{t("estimatedRevenueDetail.platform")}</th>
                        {platforms.map(p => (
                          <th key={p.name} scope="col">
                            {p.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      <tr>
                        <th scope="row">{t("estimatedRevenueDetail.feeRate")}</th>
                        {platforms.map(p => (
                          <td key={p.name}>{(p.feeRate * 100).toFixed(1)}%</td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row">{t("estimatedRevenueDetail.sales")}</th>
                        {platforms.map(p => (
                          <td key={p.name}>{p.amount.toFixed(2)}</td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row">{t("estimatedRevenueDetail.platformFee")}</th>
                        {platforms.map(p => (
                          <td key={p.name}>-{p.fee.toFixed(2)}</td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row">{t("estimatedRevenueDetail.received")}</th>
                        {platforms.map(p => (
                          <td key={p.name}>{p.received.toFixed(2)}</td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row">{t("estimatedRevenueDetail.shareRate")}</th>
                        {platforms.map(p => (
                          <td key={p.name}>50%</td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row">{t("estimatedRevenueDetail.dividend")}</th>
                        {platforms.map(p => (
                          <td key={p.name}>{p.dividend.toFixed(2)}</td>
                        ))}
                      </tr>
                    </tbody>
                  </table>
                </div>
              )}
              <div className="flex w-full flex-wrap justify-between gap-2 pt-2 font-semibold">
                {t("estimatedRevenueDetail.total")}
                <span>
                  {estimatedRevenue.total.toFixed(2)} {t("unit.amount")}
                </span>
              </div>
              <p>{t("estimatedRevenueDetail.disclaimer")}</p>
            </PopoverContent>
          </Popover>
        </div>

        <div className={styles.overview}>
          {filteredData.length ? (
            (
              [
                ["application", applicationData],
                ["plan", planData],
                ["user_agent", userAgentData],
                ["source", sourceData],
              ] as const
            ).map(([field, data]) => (
              <SalesPieChart
                key={field}
                animationCycle={salesAnimationCycle}
                data={data}
                field={field}
                title={FILTER_FIELD_LABELS[field]}
                activeValue={filters[field]}
                onToggle={handleFilterToggle}
              />
            ))
          ) : (
            <p className={styles.empty}>{t("noSales")}</p>
          )}
          <section className={cn(styles.panel, styles.daily)}>
            <div className={styles.dailyHeading}>
              <h2>{t("list.title")}</h2>
              {filterDate && (
                <button
                  type="button"
                  aria-label={t("list.clearDate", { date: filterDate })}
                  className="inline-flex min-h-11 items-center gap-1 text-sm text-(--mc-accent)"
                  onClick={() => handleDateFilterToggle(filterDate)}
                >
                  {filterDate}
                  <XMarkIcon />
                </button>
              )}
            </div>
            <SalesList
              listData={filteredData}
              date={date}
              activeDate={filterDate}
              onDateClick={handleDateFilterToggle}
            />
          </section>
        </div>
        <SalesLineChart revenueData={filteredData} date={date} />
      </div>
    </div>
  );
}
