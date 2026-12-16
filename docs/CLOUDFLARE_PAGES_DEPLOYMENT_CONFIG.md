# AI Image Editor Cloudflare Pages 部署配置指南

记录从 Vercel 迁移到 Cloudflare Pages 的完整配置过程和所有代码改动。

## 📋 目录
1. [部署概述](#部署概述)
2. [配置文件修改](#配置文件修改)
3. [Edge Runtime 配置](#edge-runtime-配置)
4. [代码改动清单](#代码改动清单)
5. [构建和部署](#构建和部署)
6. [常见问题解决](#常见问题解决)
7. [最佳实践总结](#最佳实践总结)

## 🌍 部署概述

### 迁移原因
- **平台限制**：Vercel 免费计划内存不足
- **成本优化**：Cloudflare Pages 提供更慷慨的免费配额
- **性能提升**：全球 CDN 网络
- **功能扩展**：更多高级功能

### 技术栈
- **框架**：Next.js 15.2.3 + React 19 + TypeScript
- **部署平台**：Cloudflare Pages
- **构建工具**：@cloudflare/next-on-pages
- **包管理器**：pnpm

## 🔧 配置文件修改

### 1. 安装依赖包

```bash
pnpm add -D @cloudflare/next-on-pages
```

### 2. 更新 package.json 脚本

```json
{
  "scripts": {
    "cf:build": "npx @cloudflare/next-on-pages",
    "cf:preview": "pnpm cf:build && wrangler pages dev",
    "cf:deploy": "pnpm cf:build && wrangler pages deploy",
    "cf:deploy:prod": "pnpm cf:build && wrangler pages deploy --project-name=ai-image-editor",
    "cf:deploy:staging": "pnpm cf:build && wrangler pages deploy --project-name=ai-image-editor-staging"
  }
}
```

### 3. 创建 wrangler.toml

```toml
name = "ai-image-editor"
compatibility_date = "2025-01-27"
compatibility_flags = ["nodejs_compat"]
pages_build_output_dir = ".vercel/output/static"
```

### 4. 更新 next.config.mjs

```javascript
import bundleAnalyzer from "@next/bundle-analyzer";
import createNextIntlPlugin from "next-intl/plugin";
import mdx from "@next/mdx";

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === "true",
});

const withNextIntl = createNextIntlPlugin();

const withMDX = mdx({
  options: {
    remarkPlugins: [],
    rehypePlugins: [],
  },
});

/** @type {import('next').Config} */
const nextConfig = {
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  compress: true,
  pageExtensions: ["ts", "tsx", "js", "jsx", "md", "mdx"],
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*",
      },
    ],
    formats: ['image/webp', 'image/avif'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    minimumCacheTTL: 31536000, // 1 year for better performance
  },
  async redirects() {
    return [];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: [
          {
            key: 'X-Content-Type-Options',
            value: 'nosniff',
          },
          {
            key: 'X-Frame-Options',
            value: 'DENY',
          },
          {
            key: 'X-XSS-Protection',
            value: '1; mode=block',
          },
          {
            key: 'Referrer-Policy',
            value: 'strict-origin-when-cross-origin',
          },
        ],
      },
      {
        source: '/api/(.*)',
        headers: [
          {
            key: 'Cache-Control',
            value: 'no-cache, no-store, must-revalidate',
          },
        ],
      },
    ];
  },
  experimental: {
    optimizePackageImports: ['lucide-react', 'react-icons'],
  },
};

// Make sure experimental mdx flag is enabled
const configWithMDX = {
  ...nextConfig,
  experimental: {
    ...nextConfig.experimental,
    mdxRs: true,
  },
};

export default withBundleAnalyzer(withNextIntl(withMDX(configWithMDX)));
```

## ⚡ Edge Runtime 配置

### 配置要求

Cloudflare Pages 要求**所有动态路由（ƒ标记）都必须使用 Edge Runtime**：

```typescript
export const runtime = 'edge';
```

### 配置原则

1. **页面组件** - 需要添加 Edge Runtime（满足 Cloudflare Pages 要求）
2. **API 路由** - 需要添加 Edge Runtime
3. **静态生成文件** - 需要添加 Edge Runtime
4. **布局文件** - 需要添加 Edge Runtime

## 📝 代码改动清单

### 1. 布局文件 (Layouts)

#### app/[locale]/layout.tsx
```typescript
import "@/app/globals.css";
import { getMessages, getTranslations } from "next-intl/server";
import { AppContextProvider } from "@/contexts/app";
import { Inter as FontSans } from "next/font/google";
import { Metadata } from "next";
import { NextAuthSessionProvider } from "@/auth/session";
import { NextIntlClientProvider } from "next-intl";
import { ThemeProvider } from "@/providers/theme";
import { cn } from "@/lib/utils";
import { locales } from "@/i18n/locale";
import Script from "next/script";
import { buildCanonical, buildHreflang } from "@/lib/seo";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(admin)/layout.tsx
```typescript
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

export default async function AdminLayout({
  // ... 其余代码保持不变
```

#### app/(legal)/layout.tsx
```typescript
import "@/app/globals.css";
import { MdOutlineHome } from "react-icons/md";
import { Metadata } from "next";
import React from "react";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

### 2. 页面组件 (Pages)

#### app/[locale]/(default)/page.tsx
```typescript
import GardenHero from "@/components/blocks/garden-hero";
import UploadSection from "@/components/blocks/upload-section"; 
import GardenStyles from "@/components/blocks/garden-styles";
import HowItWorks from "@/components/blocks/how-it-works";
import Transformations from "@/components/blocks/transformations";
import AIFeatures from "@/components/blocks/ai-features";
import PricingI18n from "@/components/blocks/pricing-i18n";
import Testimonials from "@/components/blocks/testimonials";
import FAQ from "@/components/blocks/faq";
import { buildCanonical, buildHreflang } from "@/lib/seo";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/pricing/page.tsx
```typescript
import PricingI18n from "@/components/blocks/pricing-i18n";
import { getTranslations } from "next-intl/server";
import { buildCanonical, buildHreflang } from "@/lib/seo";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/auth/signin/page.tsx
```typescript
import { auth } from "@/auth";
import { redirect } from "next/navigation";
import Image from "next/image";
import SignForm from "@/components/sign/form";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/blog/page.tsx
```typescript
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/blog/best-ai-garden-design-tools-2025/page.tsx
```typescript
import { getTranslations } from "next-intl/server";
import BlogContentEN from "@/blog-content/best-ai-garden-design-tools-2025/en";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/posts/page.tsx
```typescript
import { getTranslations } from "next-intl/server";
import Blog from "@/components/blocks/blog";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/posts/[slug]/page.tsx
```typescript
import { PostStatus, findPostBySlug } from "@/models/post";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/(console)/my-credits/page.tsx
```typescript
import Empty from "@/components/blocks/empty";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/(console)/my-images/page.tsx
```typescript
import { getImageGenerationsByUserUuid } from "@/models/image-generation";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/(console)/my-orders/page.tsx
```typescript
import { getOrdersByPaidEmail, getOrdersByUserUuid } from "@/models/order";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(default)/i/[code]/page.tsx
```typescript
"use client";

export const runtime = 'edge';

import { CacheKey } from "@/services/constant";
// ... 其余代码保持不变
```

#### app/[locale]/pay-success/[session_id]/page.tsx
```typescript
import Stripe from "stripe";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

### 3. 管理页面组件 (Admin Pages)

#### app/[locale]/(admin)/admin/feedbacks/page.tsx
```typescript
import { TableColumn } from "@/types/blocks/table";
import { getFeedbacks } from "@/models/feedback";
import moment from "moment";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

export default async function AdminFeedbacksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations();
  // ... 其余代码保持不变
```

#### app/[locale]/(admin)/admin/users/page.tsx
```typescript
import { TableColumn } from "@/types/blocks/table";
import { getUsers } from "@/models/user";
import moment from "moment";
import Image from "next/image";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

export default async function AdminUsersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations();
  // ... 其余代码保持不变
```

#### app/[locale]/(admin)/admin/posts/page.tsx
```typescript
import Dropdown from "@/components/blocks/table/dropdown";
import { getAllPosts } from "@/models/post";
import moment from "moment";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

export default async function AdminPostsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations();
  // ... 其余代码保持不变
```

#### app/[locale]/(admin)/admin/posts/add/page.tsx
```typescript
import { PostStatus, findPostBySlug, insertPost } from "@/models/post";
import { getUuid } from "@/lib/hash";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(admin)/admin/posts/[uuid]/edit/page.tsx
```typescript
import {
  PostStatus,
  findPostBySlug,
  findPostByUuid,
  updatePost,
} from "@/models/post";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

// ... 其余代码保持不变
```

#### app/[locale]/(admin)/admin/paid-orders/page.tsx
```typescript
import { TableColumn } from "@/types/blocks/table";
import { getPaiedOrders } from "@/models/order";
import moment from "moment";
import { getTranslations } from "next-intl/server";

export const runtime = 'edge';

export default async function AdminPaidOrdersPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations();
  // ... 其余代码保持不变
```

### 4. 静态生成文件

#### app/sitemap.ts
```typescript
import { MetadataRoute } from 'next'

export const runtime = 'edge';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = 'https://www.producerai.art'
  const locales = ['en']
  
  const urls: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: '2025-01-27',
      changeFrequency: 'daily',
      priority: 1,
    }
  ]
  // ... 其余代码保持不变
```

## 🚀 构建和部署

### 1. 本地构建测试

```bash
# 测试 Cloudflare Pages 构建
pnpm cf:build

# 本地预览
pnpm cf:preview

# 部署到生产环境
pnpm cf:deploy:prod

# 部署到测试环境
pnpm cf:deploy:staging
```

### 2. 构建成功输出

```
⚡️ Build Summary (@cloudflare/next-on-pages v1.13.12)

Middleware Functions (1)
  - middleware

Edge Function Routes (38)
  ├ /[locale]
  ├ /[locale]/admin
  ├ /[locale]/admin/feedbacks
  ├ /[locale]/admin/paid-orders
  ├ /[locale]/admin/posts
  ├ /[locale]/admin/posts/[uuid]/edit
  ├ /[locale]/admin/posts/add
  ├ /[locale]/admin/users
  ├ /[locale]/auth/signin
  ├ /[locale]/blog
  ├ /[locale]/blog/best-ai-garden-design-tools-2025
  ├ /[locale]/i/[code]
  ├ /[locale]/my-credits
  ├ /[locale]/my-images
  ├ /[locale]/my-orders
  ├ /[locale]/pay-success/[session_id]
  ├ /[locale]/posts
  ├ /[locale]/posts/[slug]
  ├ /[locale]/pricing
  ├ /api/add-feedback
  ├ /api/admin/fix-credits
  ├ /api/auth/[...nextauth]
  ├ /api/checkout
  ├ /api/demo/gen-image
  ├ /api/demo/gen-stream-text
  ├ /api/demo/gen-text
  ├ /api/download-image
  ├ /api/generate
  ├ /api/get-user-credits
  ├ /api/get-user-info
  ├ /api/ping
  ├ /api/replicate-webhook
  ├ /api/stripe-notify
  ├ /api/update-invite
  ├ /api/update-invite-code
  ├ /privacy-policy
  ├ /sitemap.xml
  └ /terms-of-service

Prerendered Routes (1)
  - /robots.txt

Other Static Assets (170)
  ├ /_app.rsc.json
  ├ /_document.rsc.json
  ├ /_error.rsc.json
  └ ... 166 more
```

## ❌ 常见问题解决

### 1. Edge Runtime 配置错误

**错误信息**：
```
The following routes were not configured to run with the Edge Runtime:
  - /[locale]/admin/feedbacks
  - /[locale]/admin/paid-orders
  - /[locale]/admin/posts/[uuid]/edit
  - /[locale]/admin/posts/add
  - /[locale]/admin/posts
  - /[locale]/admin/users
  - /[locale]/admin
  - /[locale]/auth/signin
  - /[locale]/blog/best-ai-garden-design-tools-2025
  - /[locale]/blog
  - /[locale]/i/[code]
  - /[locale]/my-credits
  - /[locale]/my-images
  - /[locale]/my-orders
  - /[locale]/pay-success/[session_id]
  - /[locale]/posts/[slug]
  - /[locale]/posts
  - /[locale]/pricing
  - /[locale]
  - /privacy-policy
  - /terms-of-service
```

**解决方案**：为所有动态路由添加 `export const runtime = 'edge';`

### 2. Next.js 15 类型错误

**错误信息**：
```
Type '{ params: { locale: string; } }' does not satisfy the constraint 'PageProps'.
Types of property 'params' are incompatible.
Type '{ locale: string; }' is missing the following properties from type 'Promise<any>': then, catch, finally, [Symbol.toStringTag]
```

**解决方案**：更新类型定义，`params` 现在是 Promise 类型

```typescript
export default async function AdminFeedbacksPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  // ... 其余代码
```

### 3. next-auth 导入错误

**错误信息**：
```
Module '"next-auth"' has no exported member 'getServerSession'
```

**解决方案**：在 Next.js 15 和 next-auth v5 中使用 `auth` 函数

```typescript
import { auth } from "@/auth";
// 而不是 import { getServerSession } from "next-auth";
```

## 📊 最佳实践总结

### 1. 配置原则

- **所有动态路由必须使用 Edge Runtime**（Cloudflare Pages 要求）
- **保持配置简单**，避免复杂的实验性功能
- **使用兼容的依赖版本**，确保 Node.js 18 兼容性

### 2. SEO 影响评估

**Edge Runtime 不会显著影响 Google SEO**：

| SEO 要素 | 是否受影响 | 说明 |
|----------|------------|------|
| **页面内容** | ❌ 不受影响 | HTML 内容完整，SSR 正常工作 |
| **Meta 标签** | ❌ 不受影响 | title, description 等正常生成 |
| **结构化数据** | ❌ 不受影响 | JSON-LD 数据正常输出 |
| **页面性能** | ❌ 不受影响 | Edge Runtime 通常更快 |
| **Google 爬虫** | ❌ 不受影响 | 爬虫仍能看到完整内容 |
| **国际化 SEO** | ❌ 不受影响 | hreflang 等标签正常 |

### 3. 部署检查清单

- [ ] 安装 `@cloudflare/next-on-pages` 依赖
- [ ] 更新 `package.json` 脚本
- [ ] 创建 `wrangler.toml` 配置
- [ ] 简化 `next.config.mjs` 配置
- [ ] 为所有动态路由添加 Edge Runtime
- [ ] 为所有布局文件添加 Edge Runtime
- [ ] 为静态生成文件添加 Edge Runtime
- [ ] 测试本地构建 `pnpm cf:build`
- [ ] 测试本地预览 `pnpm cf:preview`
- [ ] 部署到 Cloudflare Pages `pnpm cf:deploy:prod`

## 🔗 相关资源

- [Cloudflare Pages Next.js SSR 文档](https://developers.cloudflare.com/pages/framework-guides/nextjs/ssr/get-started/)
- [Next.js Edge Runtime 文档](https://nextjs.org/docs/app/building-your-application/rendering/edge-and-nodejs-runtimes)
- [Cloudflare Workers 运行时](https://developers.cloudflare.com/workers/runtime-apis/)

---

**文档版本**: 1.0.0  
**最后更新**: 2025年1月27日  
**维护者**: AI Image Editor 开发团队
