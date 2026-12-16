import assert from "node:assert/strict";
import test from "node:test";
import vm from "node:vm";
import ts from "typescript";
import { readFileSync } from "node:fs";

const source = ts.transpileModule(
  readFileSync(new URL("../../lib/payment/waffo-period.ts", import.meta.url), "utf8"),
  {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2022,
    },
  },
).outputText;
const exports = {};
vm.runInNewContext(source, { exports, Date, Error, Number });

const monthly = { interval: "month", valid_months: 1 };

test("Waffo renewal derives a fresh monthly period from paymentDate", () => {
  assert.deepEqual(
    { ...exports.resolveWaffoPaidPeriod(
      monthly,
      { paymentDate: "2026-09-21" },
      "2026-09-21T11:40:34.116Z",
    ) },
    {
      periodStart: 1789948800,
      periodEnd: 1792540800,
      expiredAt: "2026-10-21T23:59:59.999Z",
    },
  );
});

test("explicit provider period wins over the derived period", () => {
  const period = exports.resolveWaffoPaidPeriod(
    monthly,
    {
      paymentDate: "2026-09-21",
      currentPeriodStart: "2026-09-22",
      currentPeriodEnd: "2026-10-22",
    },
    "2026-09-21T11:40:34.116Z",
  );
  assert.equal(period.periodStart, 1790035200);
  assert.equal(period.periodEnd, 1792627200);
  assert.equal(period.expiredAt, "2026-10-22T23:59:59.999Z");
});

test("calendar-month fallback clamps end-of-month renewals", () => {
  const period = exports.resolveWaffoPaidPeriod(
    monthly,
    { paymentDate: "2027-01-31" },
    "2027-01-31T12:00:00.000Z",
  );
  assert.equal(period.expiredAt, "2027-02-28T23:59:59.999Z");
});

test("non-subscription intervals fail closed", () => {
  assert.throws(() =>
    exports.resolveWaffoPaidPeriod(
      { interval: "one-time" },
      { paymentDate: "2026-09-21" },
      "2026-09-21T11:40:34.116Z",
    ),
  );
});
