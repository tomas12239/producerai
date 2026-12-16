import assert from "node:assert/strict";
import test from "node:test";
import ts from "typescript";
import vm from "node:vm";
import { readFileSync } from "node:fs";

const source = readFileSync(
  new URL("../../lib/payment/checkout-localization.ts", import.meta.url),
  "utf8",
);
const compiled = ts.transpileModule(source, {
  compilerOptions: {
    module: ts.ModuleKind.CommonJS,
    target: ts.ScriptTarget.ES2022,
  },
}).outputText;
const exports = {};
vm.runInNewContext(compiled, { exports });

test("trusted edge country takes precedence over stored country", () => {
  const headers = new Headers({ "cf-ipcountry": "BR" });
  assert.equal(exports.resolveCheckoutCountry(headers, "IN"), "BR");
});

test("Stripe adaptive pricing is limited to the rollout countries", () => {
  for (const country of [
    "IN", "BR", "ID", "NL", "BE", "AT", "PL", "PT", "KR", "PH", "MY", "HK",
  ]) {
    assert.equal(exports.usesStripeAdaptivePricing(country), true, country);
  }
  for (const country of ["US", "GB", "JP", undefined, "XX", "invalid"]) {
    assert.equal(exports.usesStripeAdaptivePricing(country), false, String(country));
  }
});
