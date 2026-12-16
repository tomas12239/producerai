#!/usr/bin/env node
/**
 * 删除指定目录下的 macOS 资源叉文件 (._*)，避免 OpenNext 将 ._page.js 误识别为 route 导致构建失败。
 * 用法: node scripts/clean-dot-underscore.js [dir]
 * 默认清理 .next
 */

const fs = require("fs");
const path = require("path");

const root = path.resolve(process.cwd(), process.argv[2] || ".next");

function clean(dir) {
  if (!fs.existsSync(dir)) return;
  const entries = fs.readdirSync(dir, { withFileTypes: true });
  for (const e of entries) {
    const full = path.join(dir, e.name);
    if (e.name.startsWith("._")) {
      try {
        fs.unlinkSync(full);
        console.log("Removed:", full);
      } catch (err) {
        console.warn("Skip:", full, err.message);
      }
    } else if (e.isDirectory()) {
      clean(full);
    }
  }
}

clean(root);
console.log("Done cleaning", root);
