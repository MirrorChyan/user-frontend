import { DAY_MS } from "./date";
import { getStorageItem, removeStorageItem, setStorageItem } from "./storage";

export interface PendingOrder {
  customOrderId: string;
  isRenewal: boolean;
}

// 每单一个键，多个标签页下单或清理时不会覆盖彼此。
const PREFIX = "mc_pending_order:";

export function rememberPendingOrder({ customOrderId, isRenewal }: PendingOrder) {
  setStorageItem(PREFIX + customOrderId, JSON.stringify({ createdAt: Date.now(), isRenewal }));
}

export function forgetPendingOrder(customOrderId: string) {
  removeStorageItem(PREFIX + customOrderId);
}

function readPendingOrder(key: string): (PendingOrder & { createdAt: number }) | null {
  const value = getStorageItem(key);
  if (value === null) return null;
  const customOrderId = key.slice(PREFIX.length);
  try {
    const record = JSON.parse(value);
    if (
      customOrderId &&
      Number.isFinite(record?.createdAt) &&
      record.createdAt > Date.now() - DAY_MS
    ) {
      return { customOrderId, isRenewal: record.isRenewal === true, createdAt: record.createdAt };
    }
  } catch {
    // 单条记录损坏也继续检查其他订单。
  }
  removeStorageItem(key);
  return null;
}

export function hasPendingOrder(customOrderId: string) {
  return readPendingOrder(PREFIX + customOrderId) !== null;
}

export function getPendingOrders(): PendingOrder[] {
  try {
    return Object.keys(localStorage)
      .filter(key => key.startsWith(PREFIX))
      .map(readPendingOrder)
      .filter(order => order !== null)
      .sort((a, b) => b.createdAt - a.createdAt);
  } catch {
    return [];
  }
}
