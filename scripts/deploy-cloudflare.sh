#!/bin/bash

# Cloudflare Workers 部署脚本（已从 Pages 迁移，见 docs/50.md）
# 使用方法: ./scripts/deploy-cloudflare.sh [environment]

set -e

ENVIRONMENT=${1:-production}

echo "🚀 开始部署到 Cloudflare Workers..."
echo "环境: $ENVIRONMENT"

# 检查依赖
if ! command -v pnpm &> /dev/null; then
    echo "❌ pnpm 未安装，请先安装 pnpm"
    exit 1
fi

if ! command -v wrangler &> /dev/null; then
    echo "❌ wrangler 未安装，请先安装 wrangler"
    exit 1
fi

# 安装依赖
echo "📦 安装依赖..."
pnpm install

# 构建并部署 Workers（OpenNext）
echo "🔨 构建并部署 Cloudflare Workers..."
if [ "$ENVIRONMENT" = "staging" ]; then
    pnpm cf:deploy:staging
else
    pnpm cf:deploy:prod
fi

echo "✅ 部署完成！"
echo "🌐 生产: https://www.producerai.art （需在 Dashboard 绑定自定义域名）"
