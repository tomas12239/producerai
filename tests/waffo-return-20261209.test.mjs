import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";

test("waffo-return helper exists and has no foreign brand residue", () => {
  const src = fs.readFileSync("lib/payment/waffo-return.ts", "utf8");
  assert.ok(src.includes("parseWaffoPaymentReturn"));
  assert.ok(src.includes("rememberPendingWaffoReturn"));
  assert.ok(src.includes("hasWaffoPaymentCredited"));
  assert.ok(src.includes("stripWaffoReturnParams"));
  assert.ok(!src.includes("upscayl"), "must not leak foreign brand name");
});

test("waffo checkout records return baseline and guides login on 401/guest error without click lock", () => {
  const src = fs.readFileSync("components/waffo/waffo-pricing-checkout.tsx", "utf8");
  assert.ok(src.includes("rememberPendingWaffoReturn"));
  assert.ok(src.includes("onRequireLogin"));
  assert.ok(!src.includes("inFlightRef"), "must not add button click lock");
});

test("AppContext polls user credits on Waffo payment return", () => {
  const src = fs.readFileSync("contexts/app.tsx", "utf8");
  assert.ok(src.includes("parseWaffoPaymentReturn"));
  assert.ok(src.includes("hasWaffoPaymentCredited"));
  assert.ok(src.includes("stripWaffoReturnParams"));
});
