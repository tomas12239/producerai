#!/bin/bash

echo "🔍 开始构建并检查体积..."

# 清理缓存
rm -rf .next
rm -rf .vercel

# 构建
echo "📦 正在构建..."
pnpm cf:build

# 检查 Worker 大小
echo ""
echo "📊 Worker 体积检查："
if [ -d ".vercel/output/static/_worker.js" ]; then
  cd .vercel/output/static/_worker.js
  
  # 计算总大小
  total_size=$(du -sh . | awk '{print $1}')
  echo "✅ 总体积: $total_size"
  
  # 列出最大的文件
  echo ""
  echo "📁 最大的文件:"
  find . -type f -exec du -h {} + | sort -rh | head -10
else
  echo "❌ 找不到构建产物"
fi
