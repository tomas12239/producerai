#!/bin/bash

# 清除Next.js缓存脚本
echo "🧹 清除Next.js缓存..."

# 删除.next构建文件夹
rm -rf .next
echo "✅ 已删除 .next 文件夹"

# 删除node_modules缓存
rm -rf node_modules/.cache
echo "✅ 已删除 node_modules/.cache"

# 可选：删除ts构建信息
rm -f tsconfig.tsbuildinfo
echo "✅ 已删除 tsconfig.tsbuildinfo"

echo ""
echo "🎉 缓存清除完成！"
echo ""
echo "📝 接下来请执行："
echo "   1. 重启开发服务器: pnpm dev"
echo "   2. 在浏览器中按 Ctrl+Shift+R (或 Cmd+Shift+R) 强制刷新页面"
echo ""

