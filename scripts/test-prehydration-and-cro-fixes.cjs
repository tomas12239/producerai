const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ts = require("typescript");

function loadTsModule(relPath) {
  const fullPath = path.join(__dirname, "..", relPath);
  const source = fs.readFileSync(fullPath, "utf8");
  const transpiled = ts.transpileModule(source, {
    compilerOptions: {
      module: ts.ModuleKind.CommonJS,
      target: ts.ScriptTarget.ES2020,
    },
    fileName: fullPath,
  }).outputText;

  const mod = { exports: {} };
  const fn = new Function("require", "module", "exports", transpiled);
  fn(require, mod, mod.exports);
  return mod.exports;
}

const prehydration = loadTsModule("lib/prehydration-checkout.ts");
const trustedHost = loadTsModule("lib/trusted-audio-host.ts");
const studioHandoff = loadTsModule("lib/studio-handoff.ts");

function createFakeDomButton(attrs = {}) {
  const map = new Map(Object.entries(attrs));
  return {
    disabled: false,
    getAttribute(name) {
      return map.has(name) ? map.get(name) : null;
    },
    setAttribute(name, value) {
      map.set(name, String(value));
    },
    removeAttribute(name) {
      map.delete(name);
    },
    closest(selector) {
      const m = selector.match(/^\[([a-z0-9-]+)\]$/i);
      if (m && map.has(m[1])) return this;
      return null;
    },
  };
}

test("formatUsdMinorPrice always includes leading $ sign", () => {
  assert.equal(prehydration.formatUsdMinorPrice(0), "$0.00");
  assert.equal(prehydration.formatUsdMinorPrice(-50), "$0.00");
  assert.equal(prehydration.formatUsdMinorPrice(990), "$9.90");
  assert.equal(prehydration.formatUsdMinorPrice(1490), "$14.90");
  assert.equal(prehydration.formatUsdMinorPrice(4290), "$42.90");
  assert.equal(prehydration.formatUsdMinorPrice(2000), "$20.00");
});

test("pre-hydration inline script captures first checkout click, shows busy state, replays once, and ignores post-hydration clicks", () => {
  let clickListener = null;
  const checkoutBtn = createFakeDomButton({
    "data-prehydration-checkout": "waffo:lite_monthly",
  });
  const tabBtn = createFakeDomButton({
    "data-prehydration-tab": "one-time",
  });
  const pendingNodes = () =>
    [checkoutBtn, tabBtn].filter((n) => n.getAttribute("data-prehydration-pending") === "1");

  const fakeDoc = {
    addEventListener(type, fn) {
      if (type === "click") clickListener = fn;
    },
    querySelectorAll() {
      return pendingNodes();
    },
  };
  const timers = [];
  const fakeWin = {
    setTimeout(fn, ms) {
      timers.push({ fn, ms });
      return timers.length;
    },
  };

  vm.runInNewContext(prehydration.PREHYDRATION_INLINE_BOOTSTRAP_SCRIPT, {
    window: fakeWin,
    document: fakeDoc,
    Date,
  });

  assert.equal(typeof clickListener, "function");
  assert.equal(fakeWin.__producerPrehydrationGuardInstalled, true);

  // 1. Pre-hydration click on checkout button captures & sets instant pending feedback
  let prevented = false;
  let stopped = false;
  clickListener({
    target: checkoutBtn,
    preventDefault() {
      prevented = true;
    },
    stopPropagation() {
      stopped = true;
    },
  });

  assert.equal(prevented, true);
  assert.equal(stopped, true);
  assert.equal(checkoutBtn.getAttribute("data-prehydration-pending"), "1");
  assert.equal(checkoutBtn.getAttribute("aria-busy"), null);
  assert.equal(fakeWin.__producerPendingCheckout.key, "waffo:lite_monthly");

  // 2. Non-matching key does NOT consume the click
  assert.equal(
    prehydration.consumePendingPrehydrationCheckout("waffo:starter_pack", Date.now(), fakeWin, fakeDoc),
    false,
  );
  assert.equal(fakeWin.__producerPendingCheckout.key, "waffo:lite_monthly");

  // 3. Matching key consumes atomically & clears visual pending attributes (single-fire!)
  assert.equal(
    prehydration.consumePendingPrehydrationCheckout("waffo:lite_monthly", Date.now(), fakeWin, fakeDoc),
    true,
  );
  assert.equal(fakeWin.__producerPendingCheckout, null);
  assert.equal(checkoutBtn.getAttribute("data-prehydration-pending"), null);
  assert.equal(checkoutBtn.getAttribute("aria-busy"), null);
  assert.equal(prehydration.hasRecentPrehydrationInteraction(Date.now(), fakeWin), true);

  // Second call must NOT replay again
  assert.equal(
    prehydration.consumePendingPrehydrationCheckout("waffo:lite_monthly", Date.now(), fakeWin, fakeDoc),
    false,
  );

  // 4. Pre-hydration tab click captures & consumes
  clickListener({
    target: tabBtn,
    preventDefault() {},
    stopPropagation() {},
  });
  assert.equal(prehydration.consumePendingPrehydrationTab(Date.now(), fakeWin), "one-time");
  assert.equal(prehydration.consumePendingPrehydrationTab(Date.now(), fakeWin), null);

  // 5. After markProducerAppHydrated(), inline listener stops intercepting clicks
  prehydration.markProducerAppHydrated(fakeWin, fakeDoc);
  assert.equal(fakeWin.__producerHydrated, true);
  let preventedAfter = false;
  clickListener({
    target: checkoutBtn,
    preventDefault() {
      preventedAfter = true;
    },
    stopPropagation() {},
  });
  assert.equal(preventedAfter, false);
  assert.equal(fakeWin.__producerPendingCheckout, null);
});

test("expired pre-hydration checkout clicks are rejected cleanly", () => {
  const fakeWin = {
    __producerPendingCheckout: {
      key: "waffo:lite_monthly",
      ts: 1000,
    },
  };
  assert.equal(
    prehydration.consumePendingPrehydrationCheckout("waffo:lite_monthly", 1000 + 20_000, fakeWin, null),
    false,
  );
  assert.equal(fakeWin.__producerPendingCheckout, null);
});

test("isTrustedExternalAudioUrl allows trusted HTTPS music CDNs and blocks SSRF vectors", () => {
  // Allowed trusted hosts
  assert.equal(
    trustedHost.isTrustedExternalAudioUrl("https://pub-12345.r2.dev/generated-music/track.mp3"),
    true,
  );
  assert.equal(
    trustedHost.isTrustedExternalAudioUrl("https://audios.runware.ai/v1/song.mp3"),
    true,
  );
  assert.equal(
    trustedHost.isTrustedExternalAudioUrl("https://musicfile.kie.ai/abc.mp3"),
    true,
  );
  assert.equal(
    trustedHost.isTrustedExternalAudioUrl("https://cdn1.suno.ai/track-1.mp3"),
    true,
  );
  assert.equal(
    trustedHost.isTrustedExternalAudioUrl(
      "https://media.producerai.art/generated-music/demo.mp3",
      "https://media.producerai.art",
    ),
    true,
  );

  // Blocked SSRF & untrusted vectors
  assert.equal(trustedHost.isTrustedExternalAudioUrl("http://audios.runware.ai/v1/song.mp3"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://169.254.169.254/latest/meta-data/"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://127.0.0.1/secret"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://localhost/secret"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://[::1]/secret"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://runware.ai.evil.com/song.mp3"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://user:pass@audios.runware.ai/song.mp3"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://audios.runware.ai:8443/song.mp3"), false);
  assert.equal(trustedHost.isTrustedExternalAudioUrl("https://evil.example.com/song.mp3"), false);
});

test("buildHandoffAudioCandidates prioritizes same-origin proxy before direct CORS URL", () => {
  const withR2 = studioHandoff.buildHandoffAudioCandidates(
    "https://pub-abc.r2.dev/generated-music/song.mp3",
    "my-song.mp3",
    "generated-music/song.mp3",
  );
  assert.ok(withR2[0].startsWith("/api/download-music?key=generated-music%2Fsong.mp3"));
  assert.ok(withR2[0].includes("inline=1"));
  assert.ok(withR2[1].startsWith("/api/download-music?url="));
  assert.equal(withR2[2], "https://pub-abc.r2.dev/generated-music/song.mp3");

  const externalOnly = studioHandoff.buildHandoffAudioCandidates(
    "https://audios.runware.ai/track.mp3",
    "track.mp3",
  );
  assert.ok(externalOnly[0].startsWith("/api/download-music?url=https%3A%2F%2Faudios.runware.ai%2Ftrack.mp3"));
  assert.equal(externalOnly[1], "https://audios.runware.ai/track.mp3");
});
