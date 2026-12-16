import styles from "@/components/dashboard/dashboard.module.css";
import { Skeleton } from "@heroui/react";

/** 收益看板按需加载期间的占位骨架 */
export default function RevenueSkeleton() {
  return (
    <div className={styles.dashboard} aria-busy="true">
      <Skeleton className="mb-6 h-16 w-1/2 rounded-2xl" />
      <Skeleton className="h-32 rounded-[22px]" />
      <div className={styles.trend}>
        <Skeleton className="h-80 rounded-[22px]" />
        <Skeleton className="h-80 rounded-[22px]" />
      </div>
      <div className={styles.breakdowns}>
        {[1, 2, 3, 4].map(i => (
          <Skeleton key={i} className="h-60 rounded-[22px]" />
        ))}
      </div>
    </div>
  );
}
