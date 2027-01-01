import assert from "node:assert/strict";
import test from "node:test";
import {
  estimateRevenue,
  revenueCsv,
  revenueTotals,
} from "../src/app/[locale]/[g]/dashboard/utils.ts";

const sale = {
  platform: "alipay",
  activated_at: "2028-01-01T00:00:00",
  amount: "100.00",
  blocked: false,
};

test("100 张奖码中一张续费后退款，只扣续费单，保留停用奖码和另外 99 张的分成", () => {
  const gift = {
    ...sale,
    application: "MAA",
    plan: "月卡",
    user_agent: "mirrorchyan_batch",
    source: "web",
    platform: "weixin",
    buy_count: 1,
    amount: "1.23",
    order_year: 2028,
    refunded: false,
  };
  const gifts = Array.from({ length: 100 }, (_, i) => ({ ...gift, blocked: i === 0 }));
  const renewal = {
    ...gift,
    platform: "alipay",
    user_agent: "mirrorchyan_renew",
    blocked: true,
    refunded: true,
  };
  const rows = [...gifts, renewal];

  const summary = revenueTotals(rows);
  assert.equal(summary.totalCount, 101);
  assert.equal(summary.refundedCount, 1);
  assert.equal(summary.refundedAmount, 1.23);
  const { platforms, total } = estimateRevenue(rows);
  assert.equal(platforms.length, 1);
  assert.equal(platforms[0].name, "weixin");
  assert.equal(platforms[0].amount, 123);
  assert.equal(total, 60.88); // 微信 123 元扣 1% 手续费，分成一半，沿用按平台舍入。

  const [header, ...lines] = revenueCsv(rows).split("\n");
  assert.equal(
    header,
    "\uFEFFactivated_at,application,plan,user_agent,source,platform,amount,blocked,order_year,refunded"
  );
  assert.deepEqual(lines, [
    ...Array(100).fill("2028-01-01T00:00:00,MAA,月卡,mirrorchyan_batch,web,weixin,1.23,0,2028,0"),
    "2028-01-01T00:00:00,MAA,月卡,mirrorchyan_renew,web,alipay,1.23,1,2028,1",
  ]);
});

test("没有 refunded 的旧账单按 blocked 统计和导出", () => {
  const rows = [{ ...sale, blocked: true, buy_count: 1, order_year: 2026 }];
  assert.equal(revenueTotals(rows).refundedAmount, 100);
  assert.ok(revenueCsv(rows).endsWith(",1,2026,1"));
});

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

test("缺少逐单费率时，支付宝优先按下单年份，旧接口按北京时间判断已激活的历史订单", () => {
  const legacy = { ...sale, activated_at: "2026-12-31T23:59:59" };
  assert.equal(estimateRevenue([legacy]).total, 49.7);
  assert.equal(estimateRevenue([{ ...legacy, order_year: 2027 }]).total, 49.5);
  assert.equal(estimateRevenue([{ ...sale, order_year: 2026 }]).total, 49.7);
  assert.equal(estimateRevenue([{ ...sale, activated_at: "2026-12-31T16:00:00Z" }]).total, 49.5);
});

test("缺少或无法识别费率时按 1% 预估，保留已知渠道费率", () => {
  for (const item of [sale, { ...sale, fee_rate: NaN }, { ...sale, platform: "other" }]) {
    const { platforms, total } = estimateRevenue([item]);
    assert.equal(total, 49.5);
    assert.equal(platforms[0].feeRates, "1%");
  }
  assert.equal(estimateRevenue([{ ...sale, platform: "afdian" }]).total, 47);
  assert.equal(estimateRevenue([{ ...sale, platform: "yimapay" }]).total, 49);
});

test("微信费率保持不变", () => {
  for (const year of [2026, 2027, 2028]) {
    assert.equal(estimateRevenue([{ ...sale, order_year: year, platform: "weixin" }]).total, 49.5);
  }
});
