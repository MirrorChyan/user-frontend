import assert from "node:assert/strict";
import test from "node:test";
import { isTransferredCdk } from "../src/lib/utils/payment.ts";

test("续费和转入均拒绝已转出的普通码与奖码，允许当前码及大小写变体", () => {
  const current = { cdk: "a".repeat(24), transferred: 1 };
  assert.equal(isTransferredCdk("b".repeat(24), current), true);
  assert.equal(isTransferredCdk(current.cdk, { ...current, transferred: -1 }), true);
  assert.equal(isTransferredCdk(current.cdk, current), false);
  assert.equal(isTransferredCdk(current.cdk.toUpperCase(), current), false);
});
