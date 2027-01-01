"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import LoginForm from "@/app/[locale]/[g]/dashboard/LoginForm";
import RevenueSkeleton from "@/app/[locale]/[g]/dashboard/RevenueSkeleton";

// 看板依赖 recharts 等较大的库，登录成功后才加载
const Revenue = dynamic(() => import("@/app/[locale]/[g]/dashboard/Revenue"), {
  loading: () => <RevenueSkeleton />,
});

export type RevenueType = {
  activated_at: string;
  order_year?: number;
  fee_rate?: number;
  amount: string;
  application: string;
  buy_count: number;
  blocked: boolean;
  refunded?: boolean;
  plan: string;
  user_agent: string;
  platform: string;
  source: string;
};

export type RevenueResponse = {
  data: RevenueType[];
  notice?: { id: string; zh: string; en: string };
  ec: number;
};

export type StatDayStat = { request: number; count: number };
export type StatData = Record<string, Record<string, StatDayStat>>;

export default function Dashboard() {
  const [revenue, setRevenue] = useState<RevenueResponse | null>(null);
  const [statData, setStatData] = useState<StatData>({});
  const [currentRid, setCurrentRid] = useState<string>("");
  const [currentDate, setCurrentDate] = useState<string>("");

  const handleLoginSuccess = (data: RevenueResponse, rid: string, date: string, stat: StatData) => {
    setRevenue(data);
    setStatData(stat);
    setCurrentRid(rid);
    setCurrentDate(date);
  };

  const handleLogOut = () => {
    setRevenue(null);
    setCurrentRid("");
    setCurrentDate("");
  };

  if (revenue) {
    return (
      <Revenue
        onLogOut={handleLogOut}
        revenueData={revenue.data}
        notice={revenue.notice}
        statData={statData}
        date={currentDate}
        rid={currentRid}
      />
    );
  }

  return <LoginForm onLoginSuccess={handleLoginSuccess} />;
}
