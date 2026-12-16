# 内页多语言实施指南 (Internal Pages i18n Implementation)

## 📋 概述

本文档记录了如何在 Next.js + next-intl 项目中实现内页独立翻译系统。通过本方案，每个工具页可以拥有独立的翻译文件和 SEO 元数据，同时复用全局共享组件。

**技术栈：**
- Next.js 14 (App Router)
- next-intl (国际化)
- TypeScript

**实施的第一个内页：** `/tools/ai-music-generator`

---

## 🎯 实施目标

1. ✅ 内页拥有独立的翻译文件（与首页分离）
2. ✅ 内页拥有独立的 SEO 元数据（title, description）
3. ✅ 内页可以复用全局组件（sidebar, header, footer）
4. ✅ 内页组件自动读取内页翻译文件（无需修改组件代码）
5. ✅ 方案可扩展，易于添加新内页

---

## 📁 文件结构

### 新增文件

```
i18n/messages/tools/ai-music-generator/
├── en.json          # 英文翻译
├── zh.json          # 中文翻译（未来添加）
└── de.json          # 德文翻译（未来添加）

app/[locale]/(default)/tools/ai-music-generator/
└── page.tsx         # 工具页主页面
```

### 修改的文件

```
1. i18n/messages/en.json                                  # 首页翻译文件
2. app/[locale]/(default)/page.tsx                        # 首页页面
3. components/music/sidebar.tsx                           # 侧边栏导航
4. components/blocks/transformations/index.tsx            # 恢复组件（移除临时代码）
5. components/blocks/faq/index.tsx                        # 恢复组件（移除临时代码）
6. components/blocks/powerful-features/index.tsx          # 恢复组件（移除临时代码）
```

---

## 🔧 详细实施步骤

### Step 1: 创建工具页翻译文件

**文件：** `i18n/messages/tools/ai-music-generator/en.json`

**作用：** 存储工具页的所有翻译内容，与首页翻译文件完全独立。

**结构：**
```json
{
  "metadata": {
    "title": "工具页专属标题",
    "description": "工具页专属描述"
  },
  "hero": { ... },
  "transformations": { ... },
  "powerful_features": { ... },
  "faq": { ... },
  "testimonials": { ... },
  // 其他所有需要的翻译字段
}
```

**关键点：**
- ✅ 必须包含所有页面使用的命名空间（metadata, hero, transformations, faq 等）
- ✅ 文案内容应该针对工具页定制，使用工具相关关键词
- ✅ 文件名必须与语言代码一致（en.json, zh.json, de.json）

---

### Step 2: 创建工具页页面文件

**文件：** `app/[locale]/(default)/tools/ai-music-generator/page.tsx`

**作用：** 工具页的主页面组件，负责加载工具页翻译并覆盖全局翻译。

**关键代码：**

```typescript
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from "next-intl/server";

// 1️⃣ SEO 元数据生成（使用工具页翻译）
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  
  // 从工具页翻译文件读取 metadata
  const t = await getTranslations({ 
    locale, 
    namespace: 'tools.ai-music-generator.metadata' 
  });

  return {
    title: t('title'),
    description: t('description'),
    // 注意：不要包含 keywords 字段（已过时）
    alternates: {
      canonical: buildCanonical(locale, '/tools/ai-music-generator'),
      languages: buildHreflang("/tools/ai-music-generator"),
    },
    openGraph: {
      title: t('title'),
      description: t('description'),
      // ... 其他 OG 配置
    },
  };
}

// 2️⃣ 页面组件（使用 Provider 覆盖翻译）
export default async function AIMusicGeneratorPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  
  // 动态加载工具页翻译文件
  const toolMessages = (await import(
    `@/i18n/messages/tools/ai-music-generator/${locale}.json`
  )).default;

  return (
    // 3️⃣ 用 NextIntlClientProvider 包裹，覆盖全局翻译
    <NextIntlClientProvider locale={locale} messages={toolMessages}>
      <div className="flex-1">
        {/* Hero Section */}
        <section>
          <h1>{t('hero.title')}</h1>
          {/* ... */}
        </section>

        {/* 共享组件 - 自动使用工具页翻译 */}
        <Transformations />
        <PowerfulFeatures />
        <FAQ />
        {/* ... */}
      </div>
    </NextIntlClientProvider>
  );
}
```

**技术原理：**

1. **`generateMetadata`**：服务端函数，生成 SEO 元数据
   - 使用 `getTranslations` 读取翻译
   - 命名空间指向工具页翻译文件
   
2. **动态 import**：运行时加载翻译文件
   ```typescript
   const toolMessages = (await import(
     `@/i18n/messages/tools/ai-music-generator/${locale}.json`
   )).default;
   ```
   
3. **`NextIntlClientProvider`**：next-intl 的 Context Provider
   - 为子树提供新的翻译上下文
   - 所有子组件的 `useTranslations` 自动读取新翻译
   - 不需要修改组件代码

**为什么这是标准方案：**
- ✅ next-intl 官方推荐的做法
- ✅ 大型项目（Vercel Commerce, Shopify）的通用模式
- ✅ 保持组件纯净、可复用
- ✅ 清晰的关注点分离

---

### Step 3: 修改首页（添加导航链接）

**文件：** `app/[locale]/(default)/page.tsx`

**修改前：**
```tsx
<Tabs defaultValue="generate" className="w-full">
  <TabsList>
    <TabsTrigger value="generate">Generate</TabsTrigger>
    {/* 其他 tabs */}
  </TabsList>
  {/* Tab 内容 */}
</Tabs>
```

**修改后：**
```tsx
{/* 移除 Tabs 组件，改为导航链接 */}
<div className="flex gap-2 mb-4">
  <a 
    href="/tools/ai-music-generator"
    className="flex-1 bg-primary text-primary-foreground px-4 py-2 rounded-md text-center"
  >
    AI Music Generator
  </a>
  
  {/* 其他功能显示为禁用状态 */}
  <div className="flex-1 bg-muted text-muted-foreground px-4 py-2 rounded-md text-center opacity-50">
    Extend (Coming Soon)
  </div>
  {/* ... */}
</div>
```

**修改点：**
1. ✅ "Generate" 从 `TabsTrigger` 改为 `<a>` 链接
2. ✅ 文案从 "Generate" 改为 "AI Music Generator"
3. ✅ `href` 指向 `/tools/ai-music-generator`
4. ✅ 移除 `Tabs` 组件相关代码

**SEO 元数据修改：**

```typescript
export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  
  // 从全局翻译文件读取首页 metadata
  const t = await getTranslations({ locale, namespace: 'metadata' });

  return {
    title: t('title'),
    description: t('description'),
    // ⚠️ 移除 keywords 字段（Google 已忽略此字段）
  };
}
```

---

### Step 4: 更新侧边栏导航

**文件：** `components/music/sidebar.tsx`

**修改前：**
```typescript
const toolItems = [
  { 
    title: "Generate", 
    icon: Music, 
    href: "/" 
  },
  // ...
];
```

**修改后：**
```typescript
const toolItems = [
  { 
    title: "AI Music Generator",  // ✅ 更新文案
    icon: Music, 
    href: "/tools/ai-music-generator"  // ✅ 更新链接
  },
  // ...
];
```

**修改点：**
- ✅ `title` 从 "Generate" 改为 "AI Music Generator"
- ✅ `href` 从 "/" 改为 "/tools/ai-music-generator"

---

### Step 5: 首页翻译文件清理

**文件：** `i18n/messages/en.json`

**修改内容：**

```json
{
  "metadata": {
    "title": "首页标题",
    "description": "首页描述"
    // ❌ 删除 "keywords" 字段（SEO 最佳实践）
  },
  // ... 其他首页翻译
}
```

**原因：**
- Google 从 2009 年开始忽略 `meta keywords` 标签
- 保留该字段无益于 SEO，反而增加维护成本
- 现代 SEO 依赖 title, description, 内容质量和结构化数据

---

### Step 6: 组件清理（恢复原状）

在实施过程中，我们曾尝试通过 `namespacePrefix` prop 让组件动态加载翻译，但这不是标准做法。最终采用 `NextIntlClientProvider` 方案后，这些临时代码需要移除。

**修改的组件：**
1. `components/blocks/transformations/index.tsx`
2. `components/blocks/faq/index.tsx`
3. `components/blocks/powerful-features/index.tsx`

**修改前（临时方案）：**
```typescript
interface TransformationsProps {
  namespacePrefix?: string;  // ❌ 临时添加的 prop
}

export default function Transformations({ namespacePrefix }: TransformationsProps = {}) {
  const namespace = namespacePrefix 
    ? `${namespacePrefix}.transformations` 
    : 'transformations';
  const t = useTranslations(namespace);
  // ...
}
```

**修改后（标准方案）：**
```typescript
export default function Transformations() {
  const t = useTranslations('transformations');  // ✅ 直接使用固定命名空间
  // ...
}
```

**为什么恢复：**
- ✅ `NextIntlClientProvider` 已在页面级覆盖翻译上下文
- ✅ 组件无需感知自己在哪个页面，保持纯净
- ✅ 符合 React 组件设计最佳实践

---

## 🚀 如何添加新内页

按照以下步骤添加新的工具页（例如 `/tools/ai-music-extender`）：

### 1. 创建翻译文件

```bash
mkdir -p i18n/messages/tools/ai-music-extender
```

创建 `i18n/messages/tools/ai-music-extender/en.json`：

```json
{
  "metadata": {
    "title": "AI Music Extender - Extend Your Songs Instantly",
    "description": "Extend any music track with AI..."
  },
  "hero": {
    "title": "AI Music Extender",
    "description": "..."
  },
  "transformations": { ... },
  "powerful_features": { ... },
  "faq": { ... }
  // 包含所有页面使用的命名空间
}
```

### 2. 创建页面文件

创建 `app/[locale]/(default)/tools/ai-music-extender/page.tsx`：

```typescript
import { NextIntlClientProvider } from 'next-intl';
import { getTranslations } from "next-intl/server";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations({ 
    locale, 
    namespace: 'tools.ai-music-extender.metadata'  // ⚠️ 修改命名空间
  });

  return {
    title: t('title'),
    description: t('description'),
    // ... 其他 metadata
  };
}

export default async function AIMusicExtenderPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  
  // ⚠️ 修改导入路径
  const toolMessages = (await import(
    `@/i18n/messages/tools/ai-music-extender/${locale}.json`
  )).default;

  return (
    <NextIntlClientProvider locale={locale} messages={toolMessages}>
      <div className="flex-1">
        {/* 页面内容 */}
      </div>
    </NextIntlClientProvider>
  );
}
```

### 3. 更新侧边栏导航

在 `components/music/sidebar.tsx` 中添加：

```typescript
const toolItems = [
  { 
    title: "AI Music Generator", 
    icon: Music, 
    href: "/tools/ai-music-generator" 
  },
  { 
    title: "AI Music Extender",  // ✅ 新增
    icon: Expand, 
    href: "/tools/ai-music-extender" 
  },
  // ...
];
```

### 4. 完成！

新内页自动拥有：
- ✅ 独立的翻译系统
- ✅ 独立的 SEO 元数据
- ✅ 侧边栏导航
- ✅ 所有共享组件（Header, Footer, Sidebar）

---

## ⚠️ 注意事项

### 1. 翻译文件必须完整

每个工具页的翻译文件必须包含所有使用的命名空间，即使某些内容与首页相同：

```json
{
  "metadata": { ... },       // ✅ 必须
  "hero": { ... },           // ✅ 必须
  "transformations": { ... }, // ✅ 如果页面使用了 <Transformations /> 组件
  "faq": { ... },            // ✅ 如果页面使用了 <FAQ /> 组件
  "powerful_features": { ... } // ✅ 如果页面使用了 <PowerfulFeatures /> 组件
}
```

### 2. 页面文件位置

工具页必须放在 `app/[locale]/(default)/tools/` 目录下，以继承侧边栏布局：

```
✅ app/[locale]/(default)/tools/ai-music-generator/page.tsx
❌ app/[locale]/tools/ai-music-generator/page.tsx  (会丢失侧边栏)
```

### 3. 动态导入路径

确保 import 路径与文件结构匹配：

```typescript
// ✅ 正确
const toolMessages = (await import(
  `@/i18n/messages/tools/ai-music-generator/${locale}.json`
)).default;

// ❌ 错误（路径不匹配）
const toolMessages = (await import(
  `@/i18n/messages/ai-music-generator/${locale}.json`
)).default;
```

### 4. SEO 元数据

- ✅ `title` 和 `description` 必须从翻译文件读取
- ❌ 不要硬编码 metadata
- ❌ 不要包含 `keywords` 字段（已过时）

### 5. 组件命名空间

组件内的 `useTranslations` 应使用固定命名空间：

```typescript
// ✅ 正确
const t = useTranslations('transformations');

// ❌ 错误（不要动态拼接）
const t = useTranslations(`tools.ai-music-generator.transformations`);
```

`NextIntlClientProvider` 会自动处理翻译上下文，组件无需感知。

---

## 📊 技术架构图

```
┌─────────────────────────────────────────────────────────┐
│                      用户访问                              │
└─────────────────────────────────────────────────────────┘
                          │
                          ▼
        ┌─────────────────────────────────────┐
        │    /tools/ai-music-generator        │
        │   (Next.js App Router Page)         │
        └─────────────────────────────────────┘
                          │
        ┌─────────────────┴─────────────────┐
        │                                   │
        ▼                                   ▼
┌──────────────────┐            ┌──────────────────────┐
│ generateMetadata │            │ Page Component       │
│                  │            │                      │
│ getTranslations  │            │ Dynamic Import       │
│ (Server)         │            │ toolMessages         │
└──────────────────┘            └──────────────────────┘
                                            │
                                            ▼
                        ┌──────────────────────────────────┐
                        │ NextIntlClientProvider           │
                        │ (覆盖翻译上下文)                  │
                        │                                  │
                        │ messages = toolMessages          │
                        └──────────────────────────────────┘
                                            │
                ┌───────────────────────────┼───────────────────────────┐
                │                           │                           │
                ▼                           ▼                           ▼
        ┌──────────────┐          ┌──────────────┐          ┌──────────────┐
        │Transformations│          │PowerfulFeatures│        │     FAQ      │
        │              │          │                │        │              │
        │useTranslations│          │useTranslations │        │useTranslations│
        │('transformations')       │('powerful_features')    │('faq')       │
        └──────────────┘          └──────────────┘          └──────────────┘
                │                           │                           │
                └───────────────────────────┼───────────────────────────┘
                                            ▼
                        ┌──────────────────────────────────┐
                        │ 自动读取工具页翻译文件             │
                        │                                  │
                        │ i18n/messages/tools/             │
                        │   ai-music-generator/en.json     │
                        └──────────────────────────────────┘
```

---

## 🎉 总结

### 修改的文件清单

| 文件 | 类型 | 作用 |
|------|------|------|
| `i18n/messages/tools/ai-music-generator/en.json` | 新增 | 工具页翻译文件 |
| `app/[locale]/(default)/tools/ai-music-generator/page.tsx` | 新增 | 工具页主页面 |
| `app/[locale]/(default)/page.tsx` | 修改 | 添加导航链接、更新 metadata |
| `components/music/sidebar.tsx` | 修改 | 更新导航项 |
| `i18n/messages/en.json` | 修改 | 删除 keywords 字段 |
| `components/blocks/transformations/index.tsx` | 修改 | 移除临时代码 |
| `components/blocks/faq/index.tsx` | 修改 | 移除临时代码 |
| `components/blocks/powerful-features/index.tsx` | 修改 | 移除临时代码 |

### 核心技术点

1. **`NextIntlClientProvider`**：页面级翻译覆盖的核心
2. **动态 import**：运行时加载翻译文件
3. **`generateMetadata`**：服务端生成 SEO 元数据
4. **组件纯净性**：组件无需修改即可适配不同翻译

### 可扩展性

- ✅ 添加新内页只需 3 步：翻译文件 + 页面文件 + 侧边栏
- ✅ 支持任意数量的工具页
- ✅ 所有工具页共享相同的技术架构
- ✅ 符合 Next.js 和 next-intl 最佳实践

---

**文档版本：** 1.0  
**最后更新：** 2025-11-04  
**作者：** Development Team

