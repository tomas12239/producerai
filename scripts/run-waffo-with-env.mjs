#!/usr/bin/env node
import fs from "node:fs";

const [envFile, script, ...args] = process.argv.slice(2);
if (!envFile || !script) throw new Error("Usage: run-waffo-with-env.mjs <env-file> <script> [...args]");
for (const line of fs.readFileSync(envFile, "utf8").split(/\r?\n/)) {
  const match = line.match(/^(WAFFO_MERCHANT_ID|WAFFO_PRIVATE_KEY)\s*=\s*(.*)$/);
  if (!match) continue;
  process.env[match[1]] = match[2].trim().replace(/^["']|["']$/g, "");
}
process.argv = [process.argv[0], script, ...args];
await import(new URL(`../${script}`, import.meta.url));
