import React, { useMemo, useState } from "react";
import {
  Brush,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import {
  eachDayOfInterval,
  eachHourOfInterval,
  endOfMonth,
  format,
  parseISO,
  startOfDay,
  startOfHour,
  startOfMonth,
} from "date-fns";
import { RevenueType } from "@/app/[locale]/[g]/dashboard/page";
import { parseDashboardAmount, parseDashboardCount } from "@/app/[locale]/[g]/dashboard/utils";
import styles from "@/components/dashboard/dashboard.module.css";
import { useTranslations } from "next-intl";

type PropsType = {
  revenueData: RevenueType[];
  date: string;
};

type DataType = {
  amount: number;
  count: number;
  time: Date;
};

// 时间格式化
function formatTime(date: Date, timeRange: string) {
  switch (timeRange) {
    case "minute":
      return format(date, "MM-dd HH:00");
    case "hour":
      return format(date, "MM-dd HH:00");
    case "day":
      return format(date, "yyyy-MM-dd");
    default:
      return format(date, "MM-dd HH:mm");
  }
}

export default function SalesLineChart({ revenueData, date }: PropsType) {
  const t = useTranslations("Dashboard");
  // 状态管理
  const [showSales, setShowSales] = useState(true);
  const [timeRange, setTimeRange] = useState<string>("day");

  const timeFormatter = (value: Date) =>
    format(value, timeRange === "day" ? "MM-dd" : "MM-dd HH:mm");

  // 处理原始数据
  const processedData = useMemo(() => {
    const groupedData: Record<string, { sumAmount: number; sumCount: number; time: Date }> = {};

    function createDataMap(data: DataType[]): Map<string, DataType> {
      const map = new Map<string, DataType>();
      data.forEach(item => {
        map.set(formatTime(item.time, timeRange), {
          amount: item.amount,
          count: item.count,
          time: item.time,
        });
      });
      return map;
    }

    function generateTimeSeries(start: Date, end: Date): Date[] {
      const interval = { start, end };

      switch (timeRange) {
        case "day":
          return eachDayOfInterval(interval);
        case "hour":
          return eachHourOfInterval(interval);
        default:
          throw new Error("不支持的时间粒度");
      }
    }

    function fillTimeSeries(originalData: DataType[]): DataType[] {
      const currentYear = Number(date.slice(0, 4));
      const currentMonth = Number(date.slice(4));
      // 用数字构造本地时间，"2026-9-1 00:00:00" 这类非 ISO 字符串在 Safari 中会解析失败
      const firstDay = new Date(currentYear, currentMonth - 1, 1);
      const start = startOfMonth(firstDay);
      const end = endOfMonth(firstDay);

      const completeTimes = generateTimeSeries(start, end);
      const dataMap = createDataMap(originalData);

      return completeTimes.map(time => {
        const key = formatTime(time, timeRange);
        return (
          dataMap.get(key) || {
            amount: 0,
            count: 0,
            time: time,
          }
        );
      });
    }

    revenueData.forEach(item => {
      const date = parseISO(String(item.activated_at));
      if (Number.isNaN(date.getTime())) return;
      let key: Date;

      switch (timeRange) {
        case "hour":
          key = startOfHour(date);
          break;
        case "day":
          key = startOfDay(date);
          break;
        default:
          key = startOfHour(date);
      }

      const isoKey = key.toISOString();

      if (!groupedData[isoKey]) {
        groupedData[isoKey] = {
          sumAmount: 0,
          sumCount: 0,
          time: key,
        };
      }

      groupedData[isoKey].sumAmount += parseDashboardAmount(item.amount);
      groupedData[isoKey].sumCount += parseDashboardCount(item.buy_count);
    });
    const result = Object.values(groupedData)
      .sort((a, b) => a.time.getTime() - b.time.getTime())
      .map(item => ({
        time: item.time,
        amount: item.sumAmount,
        count: item.sumCount,
      }));
    return fillTimeSeries(result);
  }, [revenueData, timeRange, date]);

  // 自定义 Tooltip，以渲染函数传给 recharts，避免在组件内定义组件
  const renderTooltip = ({ active, payload }: TooltipContentProps) => {
    if (active && payload && payload.length) {
      const data = payload[0].payload as DataType;
      return (
        <div className={styles.tooltip}>
          <p className="font-medium">
            {timeRange === "day"
              ? format(data.time, "yyyy-MM-dd")
              : format(data.time, "yyyy-MM-dd HH:mm")}
          </p>
          <p className="text-[var(--mc-accent)]">
            {showSales
              ? `${t("amount")}: ${data.amount.toFixed(2)}${t("unit.amount")}`
              : `${t("count")}: ${data.count}${t("unit.count")}`}
          </p>
        </div>
      );
    }
    return null;
  };

  const startIndex = 0;
  const endIndex =
    timeRange === "day" ? processedData.length - 1 : Math.floor(processedData.length * 0.25);

  return (
    <section className={styles.panel}>
      <div className={styles.chartControls}>
        <h2>{showSales ? t("lineChart.labelAmount") : t("lineChart.labelCount")}</h2>
        <div className={styles.segments}>
          <button type="button" aria-pressed={showSales} onClick={() => setShowSales(true)}>
            {t("amount")}
          </button>
          <button type="button" aria-pressed={!showSales} onClick={() => setShowSales(false)}>
            {t("count")}
          </button>
        </div>
        <div className={styles.segments}>
          {(["day", "hour"] as const).map(range => (
            <button
              key={range}
              type="button"
              aria-pressed={timeRange === range}
              onClick={() => setTimeRange(range)}
            >
              {t(`unit.${range}`)}
            </button>
          ))}
        </div>
      </div>
      <ResponsiveContainer width="100%" height={240} debounce={200}>
        {/* 切换时间粒度时数据长度和 Brush 区间都会变化，重新挂载避免过渡帧计算出 NaN 坐标 */}
        <LineChart
          key={timeRange}
          title={showSales ? t("lineChart.labelAmount") : t("lineChart.labelCount")}
          data={processedData}
          margin={{
            left: 0,
            right: 12,
            top: 12,
            bottom: 8,
          }}
        >
          <CartesianGrid stroke="var(--mc-border)" vertical={false} />

          {/* 数据已按天/小时补齐为连续序列，用分类轴即可等距排布（recharts 3 不再支持分类轴配合 time 比例尺） */}
          <XAxis
            dataKey="time"
            tickFormatter={timeFormatter}
            minTickGap={20}
            tick={{ fill: "var(--mc-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
          />

          <YAxis
            width="auto"
            tick={{ fill: "var(--mc-muted)", fontSize: 12 }}
            tickLine={false}
            axisLine={false}
            tickMargin={8}
            allowDecimals={showSales}
          />

          <Brush
            dataKey="time"
            ariaLabel={t("lineChart.slide")}
            startIndex={startIndex}
            endIndex={endIndex}
            stroke="var(--mc-accent)"
            tickFormatter={timeFormatter}
            fill="var(--mc-soft)"
            travellerWidth={12}
            height={36}
          >
            <LineChart>
              <Line
                dataKey={showSales ? "amount" : "count"}
                stroke="var(--mc-accent)"
                dot={false}
                isAnimationActive={false}
              />
            </LineChart>
          </Brush>

          <Line
            isAnimationActive={false}
            type="monotone"
            dataKey={showSales ? "amount" : "count"}
            stroke="var(--mc-accent)"
            strokeWidth={2}
            // 不画数据点（按小时统计时有 720 个），悬停时仍显示 activeDot
            dot={false}
            activeDot={{
              r: 6,
              fill: "var(--mc-bg)",
              stroke: "var(--mc-accent)",
              strokeWidth: 2,
            }}
          />

          {/* recharts 3 按 JSX 顺序决定层级，Tooltip 放在最后才不会被折线遮挡 */}
          <Tooltip
            content={renderTooltip}
            cursor={{ stroke: "var(--mc-muted)", strokeDasharray: "3 3" }}
          />
        </LineChart>
      </ResponsiveContainer>
    </section>
  );
}
