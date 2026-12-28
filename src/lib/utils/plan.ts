import type { Plan } from "@/app/requests/plan";

// 只在首页同时展示同系列的三档套餐时做比价。
export function getStandardPlans(plans: Plan[]) {
  const monthly = plans.find(plan => plan.plan_id === "gametools_monthly");
  const quarterly = plans.find(plan => plan.plan_id === "gametools_quarterly");
  const annual = plans.find(plan => plan.plan_id === "gametools_annual");
  if (monthly && quarterly && annual) return { monthly, quarterly, annual };
}
