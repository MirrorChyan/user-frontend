import { getStandardPlans } from "@/lib/utils/plan";
import { SERVER_BACKEND } from "./misc";

export type Plan = {
  title: string;
  price: string;
  original_price: string;
  checkout_price?: string;
  popular: number;
  plan_id: string;
};

type PlansRes = {
  ec: number;
  data?: {
    home: Plan[];
    more: Plan[];
  };
};

const EMPTY_PLANS = { homePlans: [], morePlans: [] };

// 列表的 original_price 与收银台划线价是两个字段。只在划线价组并行读取详情。
async function withCheckoutPrice(plan: Plan): Promise<Plan> {
  try {
    const res = await fetch(`${SERVER_BACKEND}/api/misc/plan/${plan.plan_id}`, {
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(1_000),
    });
    if (!res.ok) return plan;
    const { ec, data } = await res.json();
    if (
      ec === 200 &&
      Number(data?.price) === Number(plan.price) &&
      Number(data.checkout_price) > Number(plan.price)
    ) {
      return { ...plan, checkout_price: data.checkout_price };
    }
  } catch (error) {
    console.error("Get checkout price error:", error);
  }
  return plan;
}

export const getPlans = async (type_id?: string, showCheckoutPrices = false) => {
  try {
    const query = type_id ? `?${new URLSearchParams({ type_id })}` : "";
    const res = await fetch(`${SERVER_BACKEND}/api/misc/plan${query}`, {
      // 套餐信息变化不频繁，缓存 60 秒，避免每个首页请求都打到后端
      next: { revalidate: 60 },
      signal: AbortSignal.timeout(10_000),
    });
    if (!res.ok) {
      console.error("Get Plans resp error:", res.status);
      return EMPTY_PLANS;
    }
    const { ec, data }: PlansRes = await res.json();
    if (ec !== 200 || !data) return EMPTY_PLANS;
    const home = Array.isArray(data.home) ? data.home : [];
    const standard = showCheckoutPrices && getStandardPlans(home);
    const targets = standard && Object.values(standard);
    const homePlans = targets
      ? await Promise.all(
          home.map(plan => (targets.includes(plan) ? withCheckoutPrice(plan) : plan))
        )
      : home;
    return {
      homePlans,
      morePlans: Array.isArray(data.more) ? data.more : [],
    };
  } catch (error) {
    console.error("Get Plans error:", error);
    return EMPTY_PLANS;
  }
};
