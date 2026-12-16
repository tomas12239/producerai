# Hugging Face Space 嵌套集成完整技术方案

## 📖 概述

本方案提供在 Next.js 项目中集成 Hugging Face Space 的完整解决方案，支持多备选URL自动切换、错误处理和代理兜底，确保高可用性和稳定性。

## 🎯 核心特性

- ✅ **多备选方案**：子域名 → 官方embed → 本地代理
- ✅ **自动切换**：超时/错误时自动切换到下一个URL
- ✅ **错误处理**：完善的错误处理和用户提示
- ✅ **代理兜底**：本地API代理解决跨域问题
- ✅ **高度可配置**：支持自定义高度、超时时间等
- ✅ **SEO友好**：保留锚点，不影响现有跳转

## 📁 文件结构

```
project/
├── components/blocks/hf-embed/
│   └── index.tsx                    # 核心嵌套组件
├── app/api/embed/hf/
│   └── route.ts                     # 代理API（可选）
├── app/[locale]/(default)/
│   └── page.tsx                     # 页面集成示例
└── docs/
    └── HUGGING_FACE_EMBED_GUIDE.md  # 本文档
```

## 🚀 快速开始

### 第1步：创建 HFEmbed 组件

创建文件：`components/blocks/hf-embed/index.tsx`

```tsx
"use client";

import { useEffect, useMemo, useRef, useState } from "react";

interface HFEmbedProps {
  backups: string[]; // 有序备选URL列表
  height?: number | string; // 高度，默认820
  className?: string; // 自定义样式类
  switchTimeoutMs?: number; // 超时时间，默认15000ms
}

export default function HFEmbed({
  backups,
  height = 820,
  className,
  switchTimeoutMs = 15000,
}: HFEmbedProps) {
  const validBackups = useMemo(() => backups.filter(Boolean), [backups]);
  const [index, setIndex] = useState(0);
  const [loaded, setLoaded] = useState(false);
  const timerRef = useRef<number | null>(null);

  const currentUrl = validBackups[Math.min(index, validBackups.length - 1)] || "";

  useEffect(() => {
    setLoaded(false);
    if (timerRef.current) window.clearTimeout(timerRef.current);
    timerRef.current = window.setTimeout(() => {
      if (!loaded) {
        setIndex((i) => Math.min(i + 1, validBackups.length - 1));
      }
    }, switchTimeoutMs);
    return () => {
      if (timerRef.current) window.clearTimeout(timerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUrl]);

  const handleLoad = () => {
    setLoaded(true);
    if (timerRef.current) window.clearTimeout(timerRef.current);
  };

  const handleError = () => {
    setIndex((i) => Math.min(i + 1, validBackups.length - 1));
  };

  return (
    <section className={className || "py-12 md:py-20"}>
      <div className="container mx-auto px-6">
        <div className="relative w-full overflow-hidden rounded-2xl border bg-white/70 shadow-xl">
          <iframe
            key={currentUrl}
            src={currentUrl}
            title="Embedded Space"
            className="w-full"
            style={{ height: typeof height === "number" ? `${height}px` : height, minHeight: "600px" }}
            loading="eager"
            allow="microphone; camera; clipboard-write; accelerometer; autoplay; encrypted-media; gyroscope; picture-in-picture"
            sandbox="allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox"
            frameBorder={0}
            onLoad={handleLoad}
            onError={handleError}
          />
        </div>
      </div>
    </section>
  );
}
```

### 第2步：在页面中集成

在目标页面中导入并使用组件：

```tsx
import HFEmbed from "@/components/blocks/hf-embed";

// 在页面中使用
<div id="upload-section">
  <HFEmbed
    backups={[
      "https://wcy1122-dreamomni2-edit.hf.space",                    // 1) Space 子域名（首选）
      "https://hf.space/embed/wcy1122/DreamOmni2-Edit/+?__theme=light", // 2) 官方 embed 链接
      "/api/embed/hf?owner=wcy1122&space=DreamOmni2-Edit&path=+&__theme=light", // 3) 本地代理（兜底）
    ]}
    height={860}
  />
</div>
```

### 第3步：创建代理API（可选）

创建文件：`app/api/embed/hf/route.ts`

```tsx
export const runtime = 'edge';

import { NextRequest, NextResponse } from "next/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const owner = searchParams.get('owner');
    const space = searchParams.get('space');
    const path = searchParams.get('path') || '+';
    const theme = searchParams.get('__theme') || 'light';

    if (!owner || !space) {
      return NextResponse.json({ error: 'Missing owner or space parameter' }, { status: 400 });
    }

    // 构建目标URL
    const targetUrl = `https://hf.space/embed/${owner}/${space}/${path}?__theme=${theme}`;
    
    // 获取原始HTML
    const response = await fetch(targetUrl, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (compatible; EmbedBot/1.0)',
      },
    });

    if (!response.ok) {
      return NextResponse.json({ error: 'Failed to fetch space' }, { status: response.status });
    }

    let html = await response.text();

    // 移除 X-Frame-Options 相关的meta标签
    html = html.replace(/<meta[^>]*http-equiv=["']?X-Frame-Options["']?[^>]*>/gi, '');
    html = html.replace(/<meta[^>]*http-equiv=["']?Content-Security-Policy["']?[^>]*frame-ancestors[^>]*>/gi, '');

    // 在head中注入base标签
    html = html.replace(
      /<head[^>]*>/i,
      '<head><base href="https://hf.space/">'
    );

    // 返回修改后的HTML
    return new NextResponse(html, {
      headers: {
        'Content-Type': 'text/html; charset=utf-8',
        'X-Frame-Options': 'ALLOWALL',
        'Cache-Control': 'public, max-age=300', // 5分钟缓存
      },
    });

  } catch (error) {
    console.error('HF Embed proxy error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
```

## 🔧 配置说明

### URL格式规则

对于任何 Hugging Face Space `{owner}/{space}`：

1. **子域名格式**：`https://{owner}-{space}.hf.space`
2. **官方embed格式**：`https://hf.space/embed/{owner}/{space}/+?__theme=light`
3. **代理格式**：`/api/embed/hf?owner={owner}&space={space}&path=+&__theme=light`

### 组件参数

| 参数 | 类型 | 默认值 | 说明 |
|------|------|--------|------|
| `backups` | `string[]` | 必填 | 备选URL列表，按优先级排序 |
| `height` | `number \| string` | `820` | iframe高度 |
| `className` | `string` | `"py-12 md:py-20"` | 自定义样式类 |
| `switchTimeoutMs` | `number` | `15000` | 超时切换时间（毫秒） |

## 🛠️ 高级用法

### 1. 更换Space

#### 方法A：直接修改配置

```tsx
<HFEmbed
  backups={[
    "https://new-owner-new-space.hf.space",
    "https://hf.space/embed/new-owner/new-space/+?__theme=light",
    "/api/embed/hf?owner=new-owner&space=new-space&path=+&__theme=light",
  ]}
  height={860}
/>
```

#### 方法B：创建更换脚本

```bash
#!/bin/bash
# scripts/update-hf-space.sh

OWNER=$1
SPACE=$2
PATH_PARAM=${3:-"+"}
THEME=${4:-"light"}

echo " 更新Hugging Face Space配置..."

# 更新首页配置
sed -i '' "s|https://wcy1122-dreamomni2-edit.hf.space|https://${OWNER}-${SPACE}.hf.space|g" app/\[locale\]/\(default\)/page.tsx
sed -i '' "s|https://hf.space/embed/wcy1122/DreamOmni2-Edit/+?__theme=light|https://hf.space/embed/${OWNER}/${SPACE}/${PATH_PARAM}?__theme=${THEME}|g" app/\[locale\]/\(default\)/page.tsx
sed -i '' "s|/api/embed/hf?owner=wcy1122&space=DreamOmni2-Edit&path=+&__theme=light|/api/embed/hf?owner=${OWNER}&space=${SPACE}&path=${PATH_PARAM}&__theme=${THEME}|g" app/\[locale\]/\(default\)/page.tsx

echo "✅ Hugging Face Space 已更新为: ${OWNER}/${SPACE}"
```

使用方法：
```bash
./scripts/update-hf-space.sh new-owner new-space
```

### 2. 自定义样式

```tsx
<HFEmbed
  backups={backups}
  height={1000}
  className="my-custom-class"
  switchTimeoutMs={10000}
/>
```

### 3. 多语言支持

在 `i18n/messages/en.json` 中添加：

```json
{
  "embed": {
    "open_fallback_prefix": "If the embed fails to load, you can",
    "open_fallback_link": "open in a new window"
  }
}
```

## 🐛 故障排除

### 常见问题

1. **首次加载很慢？**
   - Hugging Face Space 冷启动通常需要 30-60 秒
   - 组件会在超时后自动切换到下一个URL

2. **仍然被拦截？**
   - 可能 Space 明确禁止嵌入
   - 联系 Space 所有者放开限制，或改成"在新窗口打开"

3. **代理也无法使用？**
   - 可能存在额外运行时校验/跨域限制
   - 建议切换为外链或自托管该 Space

4. **样式问题？**
   - 检查 `height` 参数是否合适
   - 调整 `className` 自定义样式

### 调试方法

1. **检查控制台错误**
2. **测试各个URL是否可访问**
3. **检查网络请求状态**
4. **验证Space是否支持嵌入**

## 📋 部署检查清单

- [ ] 组件文件已创建
- [ ] 页面集成完成
- [ ] 代理API已配置（如需要）
- [ ] 多语言文案已添加（如需要）
- [ ] 测试各个备选URL
- [ ] 检查移动端适配
- [ ] 验证SEO锚点功能

## 🔄 版本更新

### v1.0.0
- 基础嵌套功能
- 多备选URL支持
- 自动切换机制
- 代理API兜底

## 📞 技术支持

如有问题，请检查：
1. Space URL是否正确
2. Space是否支持嵌入
3. 网络连接是否正常
4. 浏览器控制台错误信息

---

**注意**：本方案适用于 Next.js 项目，确保与 Cloudflare Pages 等部署平台兼容。生产环境使用前请评估合规性与授权问题。
