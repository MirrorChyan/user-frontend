import { Table, TableBody, TableCell, TableColumn, TableHeader, TableRow } from "@heroui/react";
import { RevenueType } from "@/app/[locale]/[g]/dashboard/page";
import {
  formatDashboardDayKey,
  formatDashboardDayKeyFromDate,
  getDashboardMonth,
  parseDashboardAmount,
  parseDashboardCount,
} from "@/app/[locale]/[g]/dashboard/utils";
import { useTranslations } from "next-intl";
import { useMemo, useState } from "react";
import styles from "@/components/dashboard/dashboard.module.css";
import { groupBy } from "lodash";

type PropsType = {
  listData: RevenueType[];
  date: string;
  activeDate?: string | null;
  onDateClick?: (date: string) => void;
};

type DataType = {
  amount: string;
  count: number;
  date: string;
};

export default function SalesList({ listData, date, activeDate, onDateClick }: PropsType) {
  const t = useTranslations("Dashboard");
  const [sortBy, setSortBy] = useState<string>("date");
  const [sortOrder, setSortOrder] = useState<"asc" | "desc">("asc");
  const targetMonth = getDashboardMonth(date);

  const dateRange = useMemo(() => {
    const targetYear = Number(date.slice(0, 4));
    const targetMonth = Number(date.slice(4));
    // 使用 Date 对象计算该月的天数（月份传入下一个月，日期传0会回到上个月最后一天）
    const daysInMonth = new Date(targetYear, targetMonth, 0).getDate();

    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;

    const dates: number[] = [];
    // 当月只列到今天，未来月份不列出全是 0 的日期
    const target = targetYear * 12 + targetMonth;
    const current = currentYear * 12 + currentMonth;
    const lastDay = target > current ? 0 : target === current ? now.getDate() : daysInMonth;

    for (let i = 1; i <= lastDay; i++) {
      dates.push(i);
    }
    return dates;
  }, [date]);

  // 初始化日期范围
  const resolveData = useMemo(() => {
    const groupedData = groupBy(
      listData.map(item => ({
        ...item,
        activated_at: formatDashboardDayKeyFromDate(item.activated_at),
      })),
      item => item.activated_at
    );
    const dateMap = new Map<string, DataType>();

    dateRange.forEach(day => {
      const key = formatDashboardDayKey(targetMonth, day);

      if (groupedData[key] === undefined) {
        dateMap.set(key, {
          count: 0,
          amount: "0.00",
          date: key,
        });
      } else {
        const count = groupedData[key].reduce(
          (acc, cur) => acc + parseDashboardCount(cur.buy_count),
          0
        );
        const amount = groupedData[key]
          .reduce((acc, cur) => acc + parseDashboardAmount(cur.amount), 0)
          .toFixed(2);
        dateMap.set(key, {
          count,
          amount,
          date: key,
        });
      }
    });
    return Array.from(dateMap.values());
  }, [dateRange, listData, targetMonth]);

  const processedData = useMemo(() => {
    const data = activeDate ? resolveData.filter(d => d.date === activeDate) : resolveData;
    return [...data].sort((a, b) => {
      if (sortBy === "date") {
        return sortOrder === "asc" ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date);
      } else if (sortBy === "amount") {
        return sortOrder === "asc"
          ? Number(a.amount) - Number(b.amount)
          : Number(b.amount) - Number(a.amount);
      } else {
        return sortOrder === "asc" ? a.count - b.count : b.count - a.count;
      }
    });
  }, [resolveData, sortBy, sortOrder, activeDate]);

  const columns = [
    {
      key: "date",
      label: t("list.date"),
    },
    {
      key: "count",
      label: t("list.count"),
    },
    {
      key: "amount",
      label: t("list.amount"),
    },
  ];

  return (
    <Table
      shadow="none"
      classNames={{
        base: styles.salesTable,
        wrapper: styles.salesList,
        th: styles.column,
        td: styles.cell,
        sortIcon: "shrink-0",
      }}
      isHeaderSticky
      aria-label={t("list.title")}
      onRowAction={onDateClick ? key => onDateClick(String(key)) : undefined}
      sortDescriptor={{
        column: sortBy,
        direction: sortOrder === "asc" ? "ascending" : "descending",
      }}
      onSortChange={({ column, direction }) => {
        setSortBy(String(column));
        setSortOrder(direction === "ascending" ? "asc" : "desc");
      }}
    >
      <TableHeader columns={columns}>
        {column => (
          <TableColumn
            key={column.key}
            allowsSorting
            align={column.key === "date" ? "start" : "end"}
          >
            {column.label}
          </TableColumn>
        )}
      </TableHeader>
      <TableBody items={processedData}>
        {item => (
          <TableRow key={item.date} className={styles.row} data-active={activeDate === item.date}>
            <TableCell>{item.date}</TableCell>
            <TableCell>{item.count}</TableCell>
            <TableCell>{item.amount}</TableCell>
          </TableRow>
        )}
      </TableBody>
    </Table>
  );
}
