import { useEffect, useState } from "react";
import { queryPaidOrder, type BulkOrder } from "@/app/requests/order";
import { isPast } from "@/lib/utils/date";

export function unavailable(item: BulkOrder["items"][number]) {
  if (item.blocked) return "blocked";
  if (item.transferred < 0) return "transferred";
  if (isPast(item.expired_at)) return "expired";
}

// 已提示过缺码的订单，补齐前不再自动弹出。刷新页面后重新计算。
const stalledIds = new Set<string>();

export function isKnownStalled({ custom_order_id: id, items, buy_count: total }: BulkOrder) {
  return stalledIds.has(id) && items.length < total;
}

export function useBulkOrder(order: BulkOrder) {
  const [batch, setBatch] = useState(order);
  const [stalled, setStalled] = useState(false);
  const { items, buy_count: total, custom_order_id: id } = batch;
  const ready = items.length === total;
  const available = items.filter(item => !unavailable(item));
  const initialCount = order.items.length;

  // 等待发码时每 2.5 秒查询一次，约两分钟后停止。连续 3 次没有新码就提示缺码，但继续查询。
  useEffect(() => {
    if (ready) return;
    const controller = new AbortController();
    let attempts = 0;
    let idle = 0;
    let issued = initialCount;
    async function refresh() {
      const result = await queryPaidOrder(
        { customOrderId: id, isRenewal: false },
        controller.signal
      ).catch(() => null);
      if (controller.signal.aborted) return;
      idle++;
      if (result && "bulk" in result) {
        setBatch(result.bulk);
        if (result.bulk.items.length > issued) idle = 0;
        issued = result.bulk.items.length;
      }
      setStalled(idle >= 3);
      if (++attempts < 48) timer = setTimeout(refresh, 2500);
    }
    let timer = setTimeout(refresh, 2500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, ready, initialCount]);

  const missing = !ready && stalled;
  useEffect(() => {
    if (missing) stalledIds.add(id);
  }, [missing, id]);

  return { batch, ready, available, stalled: missing };
}
