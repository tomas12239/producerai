#!/usr/bin/env node
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const PREBUILD_FORBIDDEN_RE =
  /localhost(?::\d+)?|127\.0\.0\.1|ngrok-free\.app|ngrok\.io|0\.0\.0\.0(?::\d+)?/i;

const ARTIFACT_LEAK_RE =
  /https?:\/\/(?:localhost:3000|127\.0\.0\.1(?::\d+)?|0\.0\.0\.0(?::\d+)?)|ngrok-free\.app|ngrok\.io/gi;

export function parseWranglerProdVars(tomlText) {
  const vars = {};
  let inProdVars = false;

  for (const rawLine of tomlText.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;

    if (line.startsWith("[")) {
      inProdVars = line === "[env.production.vars]";
      continue;
    }
    if (!inProdVars) continue;

    const eqIdx = line.indexOf("=");
    if (eqIdx === -1) continue;

    const key = line.slice(0, eqIdx).trim();
    let val = line.slice(eqIdx + 1).trim();

    if (val.startsWith('"')) {
      const match = val.match(/^"((?:[^"\\]|\\.)*)"/);
      if (match) {
        val = match[1].replace(/\\"/g, '"').replace(/\\\\/g, "\\");
      }
    } else if (val.startsWith("'")) {
      const match = val.match(/^'([^']*)'/);
      if (match) {
        val = match[1];
      }
    } else {
      val = val.replace(/\s+#.*$/, "").trim();
    }

    if (/^[A-Z0-9_]+$/.test(key)) {
      vars[key] = val;
    }
  }

  return vars;
}

export function extractCompileTimeProdEnv(prodVars) {
  const urlKeys = Object.keys(prodVars).filter((k) =>
    /(URL|DOMAIN|ENDPOINT)/.test(k),
  );
  for (const key of urlKeys) {
    const value = String(prodVars[key] ?? "");
    if (PREBUILD_FORBIDDEN_RE.test(value)) {
      throw new Error(
        `[build-worker-prod] Pre-build guard failed: ${key}=${JSON.stringify(value)} contains forbidden host`,
      );
    }
    if (value && !value.startsWith("https://")) {
      throw new Error(
        `[build-worker-prod] Pre-build guard failed: ${key}=${JSON.stringify(value)} must start with https://`,
      );
    }
  }

  const out = {};
  for (const [key, value] of Object.entries(prodVars)) {
    if (
      key.startsWith("NEXT_PUBLIC_") ||
      key === "AUTH_URL" ||
      key === "NEXTAUTH_URL" ||
      key === "STORAGE_DOMAIN"
    ) {
      out[key] = String(value);
    }
  }

  if (!out.NEXT_PUBLIC_WEB_URL || !out.NEXT_PUBLIC_WEB_URL.startsWith("https://")) {
    throw new Error(
      "[build-worker-prod] Pre-build guard failed: missing valid NEXT_PUBLIC_WEB_URL in [env.production.vars]",
    );
  }
  return out;
}

function collectJsFiles(dir, acc = []) {
  if (!fs.existsSync(dir)) return acc;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      // Skip vendored Next.js/OpenNext runtime node_modules internals
      if (entry.name === "node_modules") continue;
      collectJsFiles(full, acc);
    } else if (entry.name.endsWith(".js") || entry.name.endsWith(".mjs")) {
      acc.push(full);
    }
  }
  return acc;
}

function isAllowedBenignSnippet(token, snippet) {
  if (token.toLowerCase() === "http://localhost:3000") {
    // NextAuth built-in default URL literal inside auth core
    if (snippet.includes("http://localhost:3000/api/auth")) return true;
    // Pre-existing /api/test-country curl documentation string
    if (
      snippet.includes("curl_example") &&
      snippet.includes("http://localhost:3000/api/test-country")
    ) {
      return true;
    }
  }
  return false;
}

export function scanOpenNextArtifacts(rootDir) {
  const openNextDir = path.join(rootDir, ".open-next");
  if (!fs.existsSync(openNextDir)) {
    throw new Error("[build-worker-prod] Missing .open-next directory after build");
  }

  const assetsDir = path.join(openNextDir, "assets");
  if (fs.existsSync(assetsDir)) {
    const stack = [assetsDir];
    while (stack.length > 0) {
      const current = stack.pop();
      for (const entry of fs.readdirSync(current, { withFileTypes: true })) {
        const full = path.join(current, entry.name);
        if (entry.isDirectory()) {
          stack.push(full);
        } else if (entry.name.startsWith("._") || entry.name.startsWith(".env")) {
          throw new Error(
            `[build-worker-prod] Post-build guard failed: unexpected junk asset ${path.relative(openNextDir, full)}`,
          );
        }
      }
    }
  }

  const files = collectJsFiles(openNextDir);
  const forbiddenHits = [];
  for (const filePath of files) {
    const text = fs.readFileSync(filePath, "utf8");
    const globalRe = new RegExp(ARTIFACT_LEAK_RE.source, "gi");
    let match;
    while ((match = globalRe.exec(text)) !== null) {
      const start = Math.max(0, match.index - 60);
      const end = Math.min(text.length, match.index + match[0].length + 80);
      const snippet = text.slice(start, end).replace(/\s+/g, " ");
      if (isAllowedBenignSnippet(match[0], snippet)) {
        continue;
      }
      forbiddenHits.push({
        file: path.relative(rootDir, filePath),
        token: match[0],
        snippet,
      });
    }
  }

  if (forbiddenHits.length > 0) {
    const preview = forbiddenHits
      .slice(0, 10)
      .map((h) => `  - ${h.file} [${h.token}]: ${h.snippet}`)
      .join("\n");
    throw new Error(
      `[build-worker-prod] Post-build guard failed with ${forbiddenHits.length} forbidden host hit(s):\n${preview}`,
    );
  }

  return { scannedFiles: files.length };
}

function runStep(cmd, args, cwd, env) {
  console.log(`[build-worker-prod] + ${cmd} ${args.join(" ")}`);
  const res = spawnSync(cmd, args, {
    cwd,
    env,
    stdio: "inherit",
  });
  if (res.error) throw res.error;
  if (res.status !== 0) {
    process.exit(res.status ?? 1);
  }
}

function main() {
  const rootDir = process.cwd();
  const wranglerPath = path.join(rootDir, "wrangler.toml");
  const prodVars = parseWranglerProdVars(fs.readFileSync(wranglerPath, "utf8"));
  const compileEnv = extractCompileTimeProdEnv(prodVars);

  console.log(
    `[build-worker-prod] Loaded ${Object.keys(compileEnv).length} verified production vars from wrangler.toml (${compileEnv.NEXT_PUBLIC_WEB_URL})`,
  );

  // Strip any inherited localhost/dev public URLs before applying wrangler.toml prod vars
  const buildEnv = {};
  for (const [k, v] of Object.entries(process.env)) {
    if (
      k.startsWith("NEXT_PUBLIC_") ||
      k === "AUTH_URL" ||
      k === "NEXTAUTH_URL" ||
      k === "STORAGE_DOMAIN"
    ) {
      if (v && PREBUILD_FORBIDDEN_RE.test(v)) {
        continue;
      }
    }
    buildEnv[k] = v;
  }
  Object.assign(buildEnv, compileEnv, {
    NODE_ENV: "production",
    BUILD_FOR_WORKER: "1",
    NEXT_TELEMETRY_DISABLED: "1",
  });

  const binDir = path.join(rootDir, "node_modules", ".bin");
  const nextBin = path.join(binDir, "next");
  const openNextBin = path.join(binDir, "opennextjs-cloudflare");

  runStep(nextBin, ["build"], rootDir, buildEnv);

  const cleanScript = path.join(rootDir, "scripts", "clean-dot-underscore.js");
  if (fs.existsSync(cleanScript)) {
    runStep(process.execPath, [cleanScript, ".next"], rootDir, buildEnv);
  }

  runStep(
    openNextBin,
    ["build", "--skipBuild", "--dangerouslyUseUnsupportedNextVersion"],
    rootDir,
    buildEnv,
  );

  // Strip any macOS AppleDouble ._* files copied from public/ into .open-next/assets
  if (fs.existsSync(cleanScript) && fs.existsSync(path.join(rootDir, ".open-next", "assets"))) {
    runStep(process.execPath, [cleanScript, ".open-next/assets"], rootDir, buildEnv);
  }

  const { scannedFiles } = scanOpenNextArtifacts(rootDir);
  console.log(
    `[build-worker-prod] Post-build guard PASSED (${scannedFiles} JS/MJS artifacts scanned, 0 localhost/ngrok leaks, 0 junk assets).`,
  );
}

const isDirectRun =
  process.argv[1] &&
  path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));

if (isDirectRun) {
  main();
}
