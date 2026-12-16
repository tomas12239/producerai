#!/bin/bash

# 品牌更新脚本
# 使用方法: ./scripts/update-brand.sh

echo "🚀 开始更新品牌信息..."

# 检查参数
if [ $# -ne 2 ]; then
    echo "❌ 使用方法: $0 <新域名> <新品牌名>"
    echo "   例如: $0 mynewsite.com \"My New Brand\""
    exit 1
fi

NEW_DOMAIN=$1
NEW_BRAND=$2
NEW_EMAIL="support@$NEW_DOMAIN"

echo "📝 更新信息:"
echo "   域名: $NEW_DOMAIN"
echo "   品牌名: $NEW_BRAND"
echo "   邮箱: $NEW_EMAIL"
echo ""

# 确认操作
read -p "确认要更新吗？(y/N): " confirm
if [[ $confirm != [yY] ]]; then
    echo "❌ 操作已取消"
    exit 0
fi

echo "🔄 开始替换文件..."

# 定义文件类型模式（覆盖所有相关文件）
FILE_PATTERN="\( -name \"*.tsx\" -o -name \"*.ts\" -o -name \"*.json\" -o -name \"*.md\" -o -name \"*.txt\" -o -name \"*.mjs\" -o -name \"*.mdx\" -o -name \"robots.txt\" -o -name \"sitemap.ts\" -o -name \"sitemap.xml\" \)"

# 替换域名相关
echo "  📍 替换域名: producerai.art -> $NEW_DOMAIN"
find . -type f $FILE_PATTERN -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/producerai.art/$NEW_DOMAIN/g" {} \;

echo "  📍 替换域名: www.producerai.art -> www.$NEW_DOMAIN"
find . -type f $FILE_PATTERN -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/www.producerai.art/www.$NEW_DOMAIN/g" {} \;

echo "  📍 替换域名: https://www.producerai.art -> https://www.$NEW_DOMAIN"
find . -type f $FILE_PATTERN -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s|https://www.producerai.art|https://www.$NEW_DOMAIN|g" {} \;

echo "  📍 替换邮箱: support@producerai.art -> $NEW_EMAIL"
find . -type f $FILE_PATTERN -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/support@flow-music\.app/$NEW_EMAIL/g" {} \;

# 替换品牌名相关
echo "  📍 替换品牌名: Gemini Music -> $NEW_BRAND"
find . -type f $FILE_PATTERN -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/Gemini Music/$NEW_BRAND/g" {} \;

echo "  📍 替换品牌名: gemini-music -> $NEW_BRAND"
find . -type f $FILE_PATTERN -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/gemini-music/$NEW_BRAND/g" {} \;

# 特殊处理：package.json 中的 author 字段
echo "  📍 更新 package.json 中的 author 字段"
sed -i '' "s/\"author\": \"gemini-music\"/\"author\": \"$NEW_BRAND\"/g" package.json

# 特殊处理：robots.txt 中的 sitemap URL
echo "  📍 更新 robots.txt 中的 sitemap URL"
if [ -f "app/robots.txt" ]; then
    sed -i '' "s|Sitemap: https://www.producerai.art/sitemap\.xml|Sitemap: https://www.$NEW_DOMAIN/sitemap.xml|g" app/robots.txt
fi

# 特殊处理：sitemap.ts 中的 baseUrl
echo "  📍 更新 sitemap.ts 中的 baseUrl"
if [ -f "app/sitemap.ts" ]; then
    sed -i '' "s|const baseUrl = 'https://www.producerai.art'|const baseUrl = 'https://www.$NEW_DOMAIN'|g" app/sitemap.ts
fi

# 特殊处理：README.md 中的项目信息
echo "  📍 更新 README.md 中的项目信息"
if [ -f "README.md" ]; then
    sed -i '' "s|# GemPix AI Template|# $NEW_BRAND Template|g" README.md
    sed -i '' "s|Ship Any AI SaaS Startups in hours\.|$NEW_BRAND - AI SaaS Platform|g" README.md
fi

# 特殊处理：LICENSE 文件
echo "  📍 更新 LICENSE 文件"
if [ -f "LICENSE" ]; then
    sed -i '' "s|Gemini Music SaaS Boilerplate License Agreement|$NEW_BRAND SaaS Boilerplate License Agreement|g" LICENSE
    sed -i '' "s|This License Agreement (\"Agreement\") is made between Gemini Music (\"Licensor\")|This License Agreement (\"Agreement\") is made between $NEW_BRAND (\"Licensor\")|g" LICENSE
    sed -i '' "s|Gemini Music grants you|$NEW_BRAND grants you|g" LICENSE
    sed -i '' "s|Website: https://www.producerai.art|Website: https://www.$NEW_DOMAIN|g" LICENSE
    sed -i '' "s|Contact: support@flow-music\.app|Contact: $NEW_EMAIL|g" LICENSE
fi

# 特殊处理：package.json 中的 name 字段
echo "  📍 更新 package.json 中的 name 字段"
sed -i '' "s/\"name\": \"gemini-music\"/\"name\": \"$NEW_BRAND\"/g" package.json

# 特殊处理：site.webmanifest 文件
echo "  📍 更新 site.webmanifest 文件"
if [ -f "public/favicon_io/site.webmanifest" ]; then
    sed -i '' "s/\"name\":\"\"/\"name\":\"$NEW_BRAND\"/g" public/favicon_io/site.webmanifest
    sed -i '' "s/\"short_name\":\"\"/\"short_name\":\"$NEW_BRAND\"/g" public/favicon_io/site.webmanifest
fi

# 特殊处理：not-found.tsx 中的按钮文字
echo "  📍 更新 not-found.tsx 中的按钮文字"
if [ -f "app/[locale]/not-found.tsx" ]; then
    sed -i '' "s/Go to Gemini Music/Go to $NEW_BRAND/g" app/[locale]/not-found.tsx
    sed -i '' "s/Page Not Found - Gemini Music/Page Not Found - $NEW_BRAND/g" app/[locale]/not-found.tsx
fi

# 特殊处理：组件中的品牌相关文字
echo "  📍 更新组件中的品牌相关文字"
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/Gemini Music Logo/$NEW_BRAND Logo/g" {} \;
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/Sora2 AI Logo/$NEW_BRAND Logo/g" {} \;

# 特殊处理：结构化数据中的品牌名
echo "  📍 更新结构化数据中的品牌名"
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/\"name\": \"Gemini Music\"/\"name\": \"$NEW_BRAND\"/g" {} \;
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/\"serviceType\": \"Gemini Music\"/\"serviceType\": \"$NEW_BRAND\"/g" {} \;
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/\"provider\": {[^}]*\"name\": \"Gemini Music\"/\"provider\": {\"@type\": \"Organization\", \"name\": \"$NEW_BRAND\"/g" {} \;

# 特殊处理：OpenGraph 和 Meta 标签
echo "  📍 更新 OpenGraph 和 Meta 标签"
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/siteName: \"Gemini Music\"/siteName: \"$NEW_BRAND\"/g" {} \;
find . -type f \( -name "*.tsx" -o -name "*.ts" \) -not -path "./node_modules/*" -not -path "./.next/*" -exec sed -i '' "s/title: \".* - Gemini Music\"/title: \"\${title} - $NEW_BRAND\"/g" {} \;

echo ""
echo "✅ 品牌信息更新完成！"
echo ""
echo "📋 更新摘要:"
echo "   域名: $NEW_DOMAIN"
echo "   品牌名: $NEW_BRAND"
echo "   邮箱: $NEW_EMAIL"
echo ""
echo "🚀 现在可以正常部署到 Cloudflare 了！"
echo "   运行: pnpm run deploy"
