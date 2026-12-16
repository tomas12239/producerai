import { siteAccessRestrictionEnabled } from "../lib/site-access-enabled.ts";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { accessBlockReason, parseBrowserSignals, usTimezones } from "../lib/site-access-policy.ts";
import { PAID_ACCESS_CUTOFF, paidBeforeRestriction, isSignInPath } from "../lib/site-access-paid-policy.ts";

test("regional access restriction is disabled while its rules stay available", () => {
  assert.equal(siteAccessRestrictionEnabled, false);
  const middleware = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8");
  const layout = readFileSync(new URL("../app/[locale]/layout.tsx", import.meta.url), "utf8");
  assert.match(middleware, /siteAccessRestrictionEnabled && accessBlockReason/);
  assert.match(layout, /siteAccessRestrictionEnabled && <script src="\/site-access-signals\.js"/);
});

test("only successful payments before the Producer AI access restriction qualify", () => {
  assert.equal(paidBeforeRestriction({ paid_at: "2026-10-07T07:02:03Z", created_at: "2026-10-07T06:00:00Z" }), true);
  assert.equal(paidBeforeRestriction({ paid_at: "2026-10-07T07:02:05Z", created_at: "2026-10-07T06:00:00Z" }), false);
  assert.equal(paidBeforeRestriction({ created_at: "2026-10-07T06:00:00Z" }), true);
  assert.equal(paidBeforeRestriction({}), false);
  assert.equal(PAID_ACCESS_CUTOFF, "2026-10-07T07:02:04.000Z");
});

test("Producer AI sign-in and email confirmation remain reachable", () => {
  assert.equal(isSignInPath("/auth/signin"), true);
  assert.equal(isSignInPath("/en/auth/signin"), true);
  assert.equal(isSignInPath("/login/confirm"), true);
  assert.equal(isSignInPath("/en/pricing"), false);
});

test("blocked response stays a plain 404 without a login link", () => {
  const source = readFileSync(new URL("../middleware.ts", import.meta.url), "utf8");
  assert.match(source, /new NextResponse\("404 Not Found", \{/);
  assert.match(source, /"Content-Type": "text\/plain; charset=utf-8"/);
  assert.doesNotMatch(source, /Existing customer\? Sign in|<a href=/);
});

test("US IP always receives a 404 decision", () => {
  assert.equal(accessBlockReason("US"), "ip_country");
  assert.equal(accessBlockReason("us", { timezone: "Europe/London", languages: ["fr-FR"] }), "ip_country");
});

test("known non-US IP stays available with its local timezone and any language", () => {
  for (const country of ["GB", "CA", "CN", "HK", "MO", "SG", "TW", "MY"]) {
    assert.equal(accessBlockReason(country, {
      timezone: "Europe/London", languages: ["en-US", "zh-CN"],
    }), null, country);
  }
});

test("every US timezone blocks regardless of IP country or browser language", () => {
  for (const country of [null, "XX", "CA", "GB"]) {
    assert.equal(accessBlockReason(country, { timezone: "America/New_York", languages: ["fr-FR"] }), "browser_timezone");
    assert.equal(accessBlockReason(country, { timezone: "America/Los_Angeles", languages: ["zh-Hant"] }), "browser_timezone");
    assert.equal(accessBlockReason(country, { timezone: "Pacific/Honolulu" }), "browser_timezone");
    assert.equal(accessBlockReason(country, { languages: ["en-US"] }), null);
  }
});

test("non-US timezones do not block, even with English or Chinese", () => {
  for (const timezone of ["Asia/Shanghai", "Asia/Hong_Kong", "Asia/Macau", "Asia/Singapore", "Asia/Taipei", "Asia/Kuala_Lumpur", "Europe/London", "America/Toronto"]) {
    assert.equal(accessBlockReason(null, { timezone, languages: ["en-US", "zh-CN"] }), null, timezone);
  }
});

test("malformed browser signal cookies do not fail the request", () => {
  assert.deepEqual(parseBrowserSignals("not-json"), {});
  assert.deepEqual(parseBrowserSignals(JSON.stringify({ timezone: "America/Chicago", languages: ["en-US", 123] })), {
    timezone: "America/Chicago", languages: ["en-US"],
  });
  assert.equal(parseBrowserSignals(encodeURIComponent('{"timezone":"America/Chicago"}')).timezone, "America/Chicago");
});

test("browser script detects every server-side US timezone regardless of language", () => {
  const source = readFileSync(new URL("../public/site-access-signals.js", import.meta.url), "utf8");
  for (const timezone of usTimezones) {
    let cookie = "";
    let reloads = 0;
    runInNewContext(source, {
      Intl: { DateTimeFormat: () => ({ resolvedOptions: () => ({ timeZone: timezone }) }) },
      navigator: { languages: ["fr-FR"], language: "fr-FR" },
      document: { get cookie() { return cookie; }, set cookie(value) { cookie = value; } },
      location: { protocol: "https:", href: "https://www.producerai.art/", replace() { reloads++; } },
    });
    assert.equal(reloads, 1, timezone);
    assert.match(cookie, /producer_ai_access_signals=/);
  }
});

test("the browser signal script is loaded from the main layout", () => {
  const layout = readFileSync(new URL("../app/[locale]/layout.tsx", import.meta.url), "utf8");
  assert.match(layout, /<script src="\/site-access-signals\.js" \/>/);
});
