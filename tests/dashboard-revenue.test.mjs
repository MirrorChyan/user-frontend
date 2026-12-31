import assert from "node:assert/strict";
import test from "node:test";
import { estimateRevenue } from "../src/app/[locale]/[g]/dashboard/utils.ts";

const sale = {
  platform: "alipay",
  activated_at: "2028-01-01T00:00:00",
  amount: "100.00",
  blocked: false,
};

test("同月激活的订单按各自费率计费，按平台汇总、舍入并排除退款", () => {
  // 这里用模拟费率检查混合汇总，实际费率由收益接口给出。
  const first = { ...sale, order_year: 2026, fee_rate: 0.006 };
  const second = { ...sale, order_year: 2028, fee_rate: 0.02 };
  const { platforms, total } = estimateRevenue([second, first, { ...sale, blocked: true }]);
  assert.equal(platforms.length, 1);
  assert.equal(platforms[0].feeRates, "0.6% / 2%");
  assert.equal(platforms[0].fee, 2.6);
  assert.equal(platforms[0].received, 197.4);
  assert.equal(total, 98.7);
  const cents = [first, second].map(item => ({ ...item, amount: "0.01" }));
  assert.equal(estimateRevenue(cents).total, 0.01);
});

test("旧接口缺少逐单费率时，仅对可确定费率的订单预估收益", () => {
  assert.equal(estimateRevenue([{ ...sale, activated_at: "2026-12-31T23:59:59" }]).total, 49.7);
  assert.equal(estimateRevenue([sale]).total, null);
  assert.equal(estimateRevenue([{ ...sale, fee_rate: NaN }]).total, null);
});

test("微信费率保持不变", () => {
  for (const year of [2026, 2027, 2028]) {
    assert.equal(estimateRevenue([{ ...sale, order_year: year, platform: "weixin" }]).total, 49.5);
  }
});
