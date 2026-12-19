"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  TooltipContentProps,
  XAxis,
  YAxis,
} from "recharts";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";
import { CHART_COLORS } from "@/app/[locale]/[g]/dashboard/utils";
import styles from "@/components/dashboard/dashboard.module.css";
import { StatData } from "@/app/[locale]/[g]/dashboard/page";

type Props = {
  statData: StatData;
  /** 变化时重播描线动画（见 globals.css 的 stat-line-chart） */
  animationCycle: number;
};

const stopPropagation = (e: React.SyntheticEvent) => e.stopPropagation();

type StatChartProps = {
  data: object[];
  title: string;
  rids: string[];
  animationCycle: number;
};

function StatChart({ data, title, rids, animationCycle }: StatChartProps) {
  const t = useTranslations("Dashboard");
  // 悬停时鼠标移向悬浮窗会经过相邻日期导致悬浮窗跳走，需点击固定后才能滚动查看
  const [pinned, setPinned] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!pinned) return;
    const onPointerDown = (e: PointerEvent) => {
      if (!containerRef.current?.contains(e.target as Node)) setPinned(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPinned(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [pinned]);

  const renderTooltip = ({ active, payload, label }: TooltipContentProps) => {
    if (!active || !payload?.length) return null;
    return (
      // 悬浮窗在 recharts-wrapper 内，事件冒泡回图表会按指针位置改掉固定的日期
      <div
        className={styles.tooltip}
        onClick={stopPropagation}
        onMouseMove={stopPropagation}
        onTouchMove={stopPropagation}
      >
        <div className="mb-1 flex items-center justify-between gap-2">
          <p className="font-medium">{label}</p>
          {pinned && (
            <button
              type="button"
              aria-label={t("statChart.unpin")}
              className="flex size-11 items-center justify-center rounded-full bg-[var(--mc-soft)] text-[var(--mc-ink)]"
              onClick={() => setPinned(false)}
            >
              <X size={14} />
            </button>
          )}
        </div>
        <div className="max-h-36 overflow-y-auto overscroll-contain">
          {[...payload]
            .sort((a, b) => (b.value as number) - (a.value as number))
            .map((entry, i) => (
              <p key={i} className="flex items-center gap-2">
                <span className={styles.dot} style={{ backgroundColor: entry.color }} />
                {entry.name}: {(entry.value as number).toLocaleString()}
              </p>
            ))}
        </div>
        <p className="mt-2 text-xs text-[var(--mc-muted)]">
          <span className="pointer-coarse:hidden">
            {pinned ? t("statChart.unpinHint") : t("statChart.pinHint")}
          </span>
          <span className="hidden pointer-coarse:inline">
            {t(pinned ? "statChart.unpinTouchHint" : "statChart.pinTouchHint")}
          </span>
        </p>
      </div>
    );
  };

  return (
    <section className={`stat-line-chart ${styles.panel}`} data-cycle={animationCycle % 2}>
      <h2>{title}</h2>
      <div ref={containerRef} className="relative">
        <ResponsiveContainer width="100%" height={250} debounce={200}>
          <LineChart
            data={data}
            title={title}
            margin={{ left: 0, right: 12, top: 8, bottom: 8 }}
            onClick={state => {
              if (state.isTooltipActive && state.activeTooltipIndex != null) setPinned(true);
            }}
          >
            <CartesianGrid stroke="var(--mc-border)" vertical={false} />
            <XAxis
              dataKey="date"
              tick={{ fill: "var(--mc-muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              minTickGap={20}
            />
            <YAxis
              tickFormatter={yTickFormatter}
              tick={{ fill: "var(--mc-muted)", fontSize: 12 }}
              tickLine={false}
              axisLine={false}
              tickMargin={8}
              allowDecimals={false}
            />
            {rids.map((rid, i) => (
              <Line
                key={rid}
                type="monotone"
                dataKey={rid}
                stroke={CHART_COLORS[i % CHART_COLORS.length]}
                strokeWidth={2}
                dot={
                  data.length < 15
                    ? { fill: CHART_COLORS[i % CHART_COLORS.length], strokeWidth: 0, r: 3 }
                    : false
                }
                activeDot={{
                  r: 6,
                  fill: "var(--mc-bg)",
                  stroke: CHART_COLORS[i % CHART_COLORS.length],
                  strokeWidth: 2,
                }}
                // 资源多时会有上百条线，recharts 3 的 JS 入场动画每帧都要重渲染所有线并测量路径长度，
                // 切换到本页时会连续卡顿 1 秒以上，改用下方的遮罩实现入场动画
                isAnimationActive={false}
              />
            ))}
            {/* recharts 3 按 JSX 顺序决定层级，Tooltip 放在最后才不会被折线遮挡 */}
            <Tooltip
              content={renderTooltip}
              trigger={pinned ? "click" : "hover"}
              wrapperStyle={{ pointerEvents: pinned ? "auto" : "none" }}
            />
          </LineChart>
        </ResponsiveContainer>
        {/*
        入场动画：与卡片同色的遮罩盖住绘图区（左侧 60px 为 Y 轴），向右收起，折线从左到右出现。
        只对遮罩做 transform 动画，由合成线程完成，不会逐帧重绘上百条折线
      */}
        <div
          aria-hidden
          className="stat-line-reveal pointer-events-none absolute inset-y-0 right-0 left-[60px] bg-[var(--mc-bg)]"
        />
      </div>
    </section>
  );
}

const yTickFormatter = (value: number) => (value >= 1000 ? `${value / 1000}k` : String(value));

export default function StatLineChart({ statData, animationCycle }: Props) {
  const t = useTranslations("Dashboard");

  const rids = useMemo(() => Object.keys(statData), [statData]);

  const dates = useMemo(() => {
    const dateSet = new Set<string>();
    rids.forEach(rid => Object.keys(statData[rid] ?? {}).forEach(d => dateSet.add(d)));
    return [...dateSet].sort();
  }, [statData, rids]);

  const requestData = useMemo(
    () =>
      dates.map(date => ({
        date,
        ...Object.fromEntries(rids.map(rid => [rid, statData[rid]?.[date]?.request ?? 0])),
      })),
    [statData, rids, dates]
  );

  const countData = useMemo(
    () =>
      dates.map(date => ({
        date,
        ...Object.fromEntries(rids.map(rid => [rid, statData[rid]?.[date]?.count ?? 0])),
      })),
    [statData, rids, dates]
  );

  return (
    <div className="grid grid-cols-1 gap-5">
      <ul className="flex max-h-24 flex-wrap gap-x-5 gap-y-2 overflow-auto text-sm">
        {rids.map((rid, i) => (
          <li key={rid} className="flex items-center gap-2 wrap-anywhere">
            <span
              className={styles.dot}
              style={{ backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }}
            />
            {rid}
          </li>
        ))}
      </ul>
      <StatChart
        data={requestData}
        title={t("statChart.request")}
        rids={rids}
        animationCycle={animationCycle}
      />
      <StatChart
        data={countData}
        title={t("statChart.count")}
        rids={rids}
        animationCycle={animationCycle}
      />
    </div>
  );
}
