import { useEffect, useState } from "react";
import { queryPaidOrder, type BulkOrder } from "@/app/requests/order";
import { isPast } from "@/lib/utils/date";

export function unavailable(item: BulkOrder["items"][number]) {
  if (item.blocked) return "blocked";
  if (item.transferred < 0) return "transferred";
  if (isPast(item.expired_at)) return "expired";
}

export function useBulkOrder(order: BulkOrder) {
  const [batch, setBatch] = useState(order);
  const [paused, setPaused] = useState(false);
  const { items, buy_count: total, custom_order_id: id } = batch;
  const ready = items.length === total;
  const available = items.filter(item => !unavailable(item));
  const remaining = available.filter(item => !item.application).length;
  const confirming = batch.checking && remaining > 0;

  // 发码和分成归属都以查单结果为准，每 2.5 秒查询一次，约两分钟后停止。
  const polling = !ready || confirming;
  useEffect(() => {
    if (!polling) return;
    const controller = new AbortController();
    let attempts = 0;
    async function refresh() {
      const result = await queryPaidOrder(
        { customOrderId: id, isRenewal: false },
        controller.signal
      ).catch(() => null);
      if (controller.signal.aborted) return;
      if (!result || !("bulk" in result)) return setPaused(true);
      setBatch(result.bulk);
      if (++attempts < 48) timer = setTimeout(refresh, 2500);
      else setPaused(true);
    }
    let timer = setTimeout(refresh, 2500);
    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [id, polling]);

  return { batch, setBatch, ready, available, remaining, confirming, paused: polling && paused };
}
