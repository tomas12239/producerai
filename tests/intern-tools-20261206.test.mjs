import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
import test from "node:test";
import { buildVocalRemoverTracks, extractKieVocalOutputMap } from "../lib/vocal-remover-parser.ts";
import { assertSafeRemoteMediaUrl } from "../lib/safe-remote-media-url.ts";

const read = (rel) => readFileSync(new URL(rel, import.meta.url), "utf8");
const SLUGS = [
  "ai-vocal-remover",
  "ai-music-remixer",
  "ai-cover-generator",
  "add-vocals-to-music",
  "ai-instrumental-generator",
  "ai-voice-changer",
  "image-to-music",
];

test("All 7 new tools are registered in i18n/locale.ts, i18n/public-routes.ts, sidebar, footer, and related tools", () => {
  const locale = read("../i18n/locale.ts");
  const routes = read("../i18n/public-routes.ts");
  const sidebar = read("../components/music/sidebar.tsx");
  const footer = read("../components/blocks/footer/index.tsx");
  const data = read("../components/blocks/ai-music-tool-links/data.ts");
  for (const slug of SLUGS) {
    assert.match(locale, new RegExp(`"/${slug}"`), `locale missing /${slug}`);
    assert.match(routes, new RegExp(`path: "${slug}"`), `public-routes missing ${slug}`);
    assert.match(sidebar, new RegExp(`href: "/${slug}"`), `sidebar missing /${slug}`);
    assert.match(footer, new RegExp(`href: "/${slug}"`), `footer missing /${slug}`);
    assert.match(data, new RegExp(`"href": "/${slug}"`), `tool-links data missing /${slug}`);
  }
});

test("Each of the 7 new tool pages has its own unique 1200x630 OG PNG with distinct SHA-256", () => {
  const hashes = new Set();
  for (const slug of SLUGS) {
    const imgUrl = new URL(`../public/imgs/tools-og/${slug}.png`, import.meta.url);
    assert.equal(existsSync(imgUrl), true, `missing OG image for ${slug}`);
    const hash = createHash("sha256").update(readFileSync(imgUrl)).digest("hex");
    assert.equal(hashes.has(hash), false, `duplicate OG image hash for ${slug}`);
    hashes.add(hash);

    const page = read(`../app/[locale]/(default)/${slug}/page.tsx`);
    assert.match(page, new RegExp(`/imgs/tools-og/${slug}\\.png`), `page.tsx missing unique OG for ${slug}`);
  }
  assert.equal(hashes.size, 7);
});

test("KIE add-vocals and add-instrumental always send non-null negativeTags string", () => {
  const addVocals = read("../app/api/add-vocals-to-music/generate/route.ts");
  const addInst = read("../app/api/ai-instrumental-generator/add-instrumental/route.ts");
  assert.match(addVocals, /negativeTags,/);
  assert.match(addInst, /negativeTags:\s*negativeTags \|\| ""/);
  assert.doesNotMatch(addInst, /negativeTags:\s*negativeTags \|\| undefined/);
});

test("KIE upload-cover routes (ai-cover-generator and ai-voice-changer) always include model and customMode for vocalGender", () => {
  const cover = read("../app/api/ai-cover-generator/generate/route.ts");
  const vc = read("../app/api/ai-voice-changer/generate/route.ts");
  assert.match(cover, /ALLOWED_MODELS/);
  assert.match(cover, /uploadUrl:\s*sourceAudioUrl,\s*\n\s*model,/);
  assert.match(vc, /ALLOWED_MODELS/);
  assert.match(vc, /useCustomGenderMode\s*=\s*vocalGender === "m" \|\| vocalGender === "f"/);
  assert.match(vc, /customMode:\s*true/);
});

test("AI vocal remover uses Kie vocal-removal endpoints and parses both 2-stem and multi-stem outputs", () => {
  const svc = read("../services/replicate-vocal-remover.ts");
  assert.match(svc, /\/api\/v1\/vocal-removal\/generate/);
  assert.match(svc, /\/api\/v1\/vocal-removal\/record-info/);
  assert.doesNotMatch(svc, /api\.replicate\.com/);

  const extracted = extractKieVocalOutputMap({
    vocalUrl: "https://tempfile.aiquickdraw.com/r/abc_Vocals.mp3",
    instrumentalUrl: "https://tempfile.aiquickdraw.com/r/abc_Instrumental.mp3",
    drumsUrl: "https://tempfile.aiquickdraw.com/r/abc_Drums.mp3",
    bassUrl: "https://tempfile.aiquickdraw.com/r/abc_Bass.mp3",
  });

  const twoStem = buildVocalRemoverTracks(extracted, "separate_vocal", assertSafeRemoteMediaUrl);
  assert.equal(twoStem.length, 2);
  assert.equal(twoStem[0].title, "Vocals");
  assert.equal(twoStem[1].title, "Instrumental");

  const multiStem = buildVocalRemoverTracks(extracted, "split_stem", assertSafeRemoteMediaUrl);
  assert.equal(multiStem.length, 4);
  assert.deepEqual(multiStem.map((t) => t.title), ["Vocals", "Instrumental", "Drums", "Bass"]);
});

test("Image-to-music analyze route supports Gemini Vision fallback and enforces credits guard", () => {
  const route = read("../app/api/image-to-music/analyze/route.ts");
  assert.match(route, /generativelanguage\.googleapis\.com\/v1beta\/models/);
  assert.match(route, /GEMINI_API_KEY/);
  assert.match(route, /insufficient_credits/);
  assert.match(route, /rejectVpnProxyRequest/);
});
