# 顶部CPA横幅实现完整指南

## 📋 概述

本文档详细说明了网站顶部CPA（Cost Per Action）横幅的实现逻辑，包括智能显示策略、用户状态判断、多语言支持等完整实现方案。

## 🎯 核心功能

- **智能显示策略**: 根据用户登录状态和积分情况显示不同内容
- **轮播机制**: 未登录用户自动轮播多个横幅内容
- **Cookie控制**: 用户关闭后7天内不再显示
- **响应式设计**: 仅桌面端显示，移动端隐藏
- **多语言支持**: 完整的多语言翻译系统

## 🏗️ 技术架构

- **前端框架**: React + Next.js 15
- **样式系统**: Tailwind CSS
- **状态管理**: React Context + useState
- **国际化**: next-intl
- **API通信**: Fetch API
- **Cookie管理**: 原生 document.cookie

---

## 📁 涉及文件清单

### 1. 核心组件文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `components/blocks/top-banner-cta/index.tsx` | 顶部横幅核心组件 | 主要实现文件 |
| `components/blocks/header/index.tsx` | Header组件 | 集成横幅组件 |
| `contexts/app.tsx` | 应用上下文 | 提供用户状态和弹窗控制 |

### 2. 多语言文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `i18n/messages/en.json` | 英文翻译 | 横幅文案翻译 |
| `i18n/messages/zh.json` | 中文翻译 | 横幅文案翻译 |

### 3. API文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `app/api/get-user-credits/route.ts` | 用户积分API | 获取用户积分数据 |

---

## 🔧 详细实现

### 1. 核心组件实现

#### `components/blocks/top-banner-cta/index.tsx`

```typescript
"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";
import { Button } from "@/components/ui/button";
import { X } from "lucide-react";

const COOKIE_NAME = "top-banner-cta-dismissed";
const COOKIE_DAYS = 7;

export default function TopBannerCta() {
  const { user, setShowSignModal } = useAppContext();
  const t = useTranslations("banner");
  const [open, setOpen] = useState<boolean>(true);
  const [index, setIndex] = useState<number>(0);
  const [userCredits, setUserCredits] = useState<number | null>(null);

  // 移动端检测
  const isClient = typeof window !== "undefined";
  const isMobile = isClient ? window.matchMedia("(max-width: 767px)").matches : false;

  // Cookie检查 - 是否已关闭
  useEffect(() => {
    const dismissed = document.cookie
      .split("; ")
      .find((row) => row.startsWith(`${COOKIE_NAME}=`));
    if (dismissed) setOpen(false);
  }, []);

  // 获取用户积分
  useEffect(() => {
    const fetchCredits = async () => {
      try {
        const response = await fetch('/api/get-user-credits', { 
          method: 'POST', 
          headers: { 'Content-Type': 'application/json' } 
        });
        if (response.ok) {
          const result = await response.json();
          if (result?.code === 0) {
            setUserCredits(result.data?.left_credits ?? 0);
          } else {
            setUserCredits(0);
          }
        } else {
          setUserCredits(0);
        }
      } catch {
        setUserCredits(0);
      }
    };
    
    if (user) {
      fetchCredits();
    } else {
      setUserCredits(null);
    }
  }, [user]);

  // 轮播逻辑 - 仅未登录用户
  useEffect(() => {
    if (!open) return;
    if (user) return; // 已登录用户不轮播
    
    const timer = setInterval(() => {
      setIndex((i) => (i + 1) % 2); // 在0和1之间切换
    }, 6000); // 6秒切换一次
    
    return () => clearInterval(timer);
  }, [open, user]);

  // 移动端隐藏
  if (!open || isMobile) return null;

  // 横幅内容配置
  const items = [
    {
      id: "new-user",
      title: t("new_user_title"), // "New users get free Credits upon registration"
      cta: t("claim_now"),        // "Claim Now"
      onClick: () => setShowSignModal(true), // 打开登录弹窗
    },
    {
      id: "sale",
      title: t("annual_sale_50"), // "Annual Sale! Get 50% off"
      cta: t("claim_now"),        // "Claim Now"
      onClick: () => {
        window.location.href = "/pricing"; // 跳转定价页面
      },
    },
    {
      id: "get-more",
      title: t("get_more_credits", { default: 'Get more credits' }),
      cta: t("claim_now"),        // "Claim Now"
      onClick: () => {
        window.location.href = "/pricing"; // 跳转定价页面
      },
    },
  ];

  // 智能显示逻辑
  let current = items[index];
  if (user) {
    // 已登录用户：根据积分情况显示不同内容
    if (userCredits == null) return null; // 等待积分数据加载
    if (userCredits > 0) {
      current = items[1]; // 显示促销信息
    } else {
      current = items[2]; // 显示获取更多积分
    }
  }

  // 关闭横幅
  const handleClose = () => {
    setOpen(false);
    const d = new Date();
    d.setDate(d.getDate() + COOKIE_DAYS);
    document.cookie = `${COOKIE_NAME}=true; Path=/; SameSite=Lax; Expires=${d.toUTCString()}`;
  };

  return (
    <div className="hidden md:block">
      {/* 渐变背景横幅 */}
      <div className="h-12 w-full bg-gradient-to-r from-amber-400 via-rose-300 to-purple-300/90 shadow-[0_1px_0_rgba(255,255,255,0.35)_inset]">
        <div className="relative mx-auto max-w-[1400px] h-12">
          {/* 居中内容：文本 + CTA按钮 */}
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="flex items-center gap-3">
              <div className="text-sm font-semibold text-black">
                {current.title}
              </div>
              <Button
                size="sm"
                className="h-8 px-3 bg-black/80 text-white hover:bg-black"
                onClick={current.onClick}
              >
                {current.cta}
              </Button>
            </div>
          </div>
          {/* 右上角关闭按钮 */}
          <div className="absolute right-4 top-1/2 -translate-y-1/2">
            <button
              aria-label="close"
              className="p-1 rounded-md hover:bg-black/10"
              onClick={handleClose}
            >
              <X className="h-4 w-4 text-black" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
```

### 2. 多语言配置

#### `i18n/messages/en.json`

```json
{
  "banner": {
    "new_user_title": "New users get free Credits upon registration",
    "annual_sale_50": "Annual Sale! Get 50% off",
    "claim_now": "Claim Now",
    "get_more_credits": "Get more credits"
  }
}
```

#### `i18n/messages/zh.json`

```json
{
  "banner": {
    "new_user_title": "新用户注册即可获得免费积分",
    "annual_sale_50": "年度大促销！享受5折优惠",
    "claim_now": "立即领取",
    "get_more_credits": "获取更多积分"
  }
}
```

### 3. Header集成

#### `components/blocks/header/index.tsx`

```typescript
import TopBannerCta from "@/components/blocks/top-banner-cta";

export default function Header({ header }: { header: HeaderType }) {
  return (
    <section>
      <TopBannerCta /> {/* 顶部横幅 */}
      <div className="md:max-w-7xl mx-auto px-4 py-2 md:py-3">
        {/* 其他Header内容 */}
      </div>
    </section>
  );
}
```

### 4. 应用上下文

#### `contexts/app.tsx`

```typescript
"use client";

import { createContext, useContext, useState, ReactNode } from "react";

interface AppContextType {
  user: any;
  setShowSignModal: (show: boolean) => void;
  // 其他状态...
}

const AppContext = createContext<AppContextType | undefined>(undefined);

export function AppProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState(null);
  const [showSignModal, setShowSignModal] = useState(false);

  return (
    <AppContext.Provider value={{
      user,
      setShowSignModal,
      // 其他值...
    }}>
      {children}
    </AppContext.Provider>
  );
}

export function useAppContext() {
  const context = useContext(AppContext);
  if (context === undefined) {
    throw new Error('useAppContext must be used within an AppProvider');
  }
  return context;
}
```

---

## 🎨 显示逻辑详解

### 1. 显示条件

| 条件 | 是否显示 | 说明 |
|------|---------|------|
| 移动端 | ❌ 不显示 | `isMobile` 检测 |
| 已关闭 | ❌ 不显示 | Cookie检查 |
| 桌面端 | ✅ 显示 | `hidden md:block` |

### 2. 内容选择逻辑

#### 未登录用户
- **轮播内容**: 新用户注册 + 年度促销
- **轮播间隔**: 6秒自动切换
- **内容1**: "New users get free Credits upon registration" + "Claim Now"
- **内容2**: "Annual Sale! Get 50% off" + "Claim Now"

#### 已登录用户（有积分）
- **显示内容**: 年度促销信息
- **内容**: "Annual Sale! Get 50% off" + "Claim Now"
- **点击行为**: 跳转到定价页面

#### 已登录用户（无积分）
- **显示内容**: 获取更多积分
- **内容**: "Get more credits" + "Claim Now"
- **点击行为**: 跳转到定价页面

### 3. 交互行为

| 操作 | 行为 | 说明 |
|------|------|------|
| 点击"Claim Now" | 根据内容执行不同操作 | 新用户→登录弹窗，其他→定价页面 |
| 点击关闭按钮 | 设置7天Cookie | 期间不再显示横幅 |
| 自动轮播 | 6秒切换内容 | 仅未登录用户 |

---

## 🎨 样式设计

### 1. 横幅样式

```css
/* 渐变背景 */
.bg-gradient-to-r from-amber-400 via-rose-300 to-purple-300/90

/* 内阴影效果 */
.shadow-[0_1px_0_rgba(255,255,255,0.35)_inset]

/* 高度和宽度 */
.h-12 .w-full

/* 最大宽度限制 */
.max-w-[1400px]
```

### 2. 按钮样式

```css
/* CTA按钮 */
.h-8 .px-3 .bg-black/80 .text-white .hover:bg-black

/* 关闭按钮 */
.p-1 .rounded-md .hover:bg-black/10
```

### 3. 响应式设计

```css
/* 仅桌面端显示 */
.hidden .md:block

/* 移动端隐藏 */
@media (max-width: 767px) {
  display: none;
}
```

---

## 🔧 配置选项

### 1. Cookie配置

```typescript
const COOKIE_NAME = "top-banner-cta-dismissed"; // Cookie名称
const COOKIE_DAYS = 7; // 关闭后多少天不再显示
```

### 2. 轮播配置

```typescript
const ROTATION_INTERVAL = 6000; // 轮播间隔（毫秒）
const ROTATION_ITEMS = 2; // 轮播项目数量
```

### 3. 响应式断点

```typescript
const MOBILE_BREAKPOINT = "(max-width: 767px)"; // 移动端断点
```

---

## 🚀 部署步骤

### 1. 文件复制

将以下文件复制到新项目：

```
components/blocks/top-banner-cta/index.tsx
contexts/app.tsx (如果不存在)
i18n/messages/*.json (添加banner部分)
```

### 2. 依赖安装

```bash
npm install next-intl lucide-react
```

### 3. 样式配置

确保项目已配置Tailwind CSS：

```javascript
// tailwind.config.js
module.exports = {
  content: [
    "./components/**/*.{js,ts,jsx,tsx}",
    "./app/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {},
  },
  plugins: [],
}
```

### 4. 国际化配置

```typescript
// i18n/request.ts
import { getRequestConfig } from 'next-intl/server';

export default getRequestConfig(async ({ locale }) => ({
  messages: (await import(`./messages/${locale}.json`)).default
}));
```

### 5. 上下文提供者

```typescript
// app/layout.tsx
import { AppProvider } from '@/contexts/app';

export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <AppProvider>
          {children}
        </AppProvider>
      </body>
    </html>
  );
}
```

---

## 🧪 测试清单

### 功能测试

- [ ] **未登录用户**: 轮播显示新用户注册和促销信息
- [ ] **已登录用户（有积分）**: 显示促销信息
- [ ] **已登录用户（无积分）**: 显示获取积分信息
- [ ] **关闭功能**: 点击X按钮后7天内不再显示
- [ ] **移动端**: 横幅不显示
- [ ] **多语言**: 不同语言显示正确文案

### 交互测试

- [ ] **新用户注册**: 点击打开登录弹窗
- [ ] **促销信息**: 点击跳转到定价页面
- [ ] **获取积分**: 点击跳转到定价页面
- [ ] **轮播切换**: 6秒自动切换内容

### 性能测试

- [ ] **内存泄漏**: 组件卸载时清理定时器
- [ ] **API调用**: 避免不必要的积分查询
- [ ] **渲染性能**: 条件渲染优化

---

## 🔧 自定义配置

### 1. 修改横幅内容

```typescript
const items = [
  {
    id: "custom-1",
    title: "Your custom message",
    cta: "Your CTA text",
    onClick: () => {
      // 自定义点击行为
    },
  },
  // 添加更多内容...
];
```

### 2. 修改样式

```typescript
// 修改背景渐变
<div className="h-12 w-full bg-gradient-to-r from-blue-400 via-green-300 to-yellow-300/90">

// 修改按钮样式
<Button className="h-8 px-3 bg-red-500 text-white hover:bg-red-600">
```

### 3. 修改轮播间隔

```typescript
const timer = setInterval(() => {
  setIndex((i) => (i + 1) % 2);
}, 10000); // 改为10秒
```

---

## 📊 监控指标

### 1. 显示统计

- 横幅显示次数
- 各内容点击率
- 关闭率统计

### 2. 转化统计

- 新用户注册转化率
- 定价页面跳转率
- 积分购买转化率

### 3. 用户体验

- 页面加载时间影响
- 用户停留时间
- 跳出率变化

---

## 🐛 常见问题

### 1. 横幅不显示

**可能原因**:
- 移动端访问
- Cookie已设置关闭
- 用户已登录且积分数据未加载

**解决方法**:
```typescript
// 检查移动端检测
console.log('isMobile:', isMobile);

// 检查Cookie状态
console.log('Cookie dismissed:', document.cookie.includes(COOKIE_NAME));

// 检查用户状态
console.log('User:', user, 'Credits:', userCredits);
```

### 2. 轮播不工作

**可能原因**:
- 用户已登录（已登录用户不轮播）
- 横幅已关闭
- 定时器未正确设置

**解决方法**:
```typescript
// 检查轮播条件
console.log('Should rotate:', !user && open);

// 检查定时器
useEffect(() => {
  if (!open || user) return;
  console.log('Setting up rotation timer');
  // ...
}, [open, user]);
```

### 3. 多语言不生效

**可能原因**:
- 翻译文件未正确配置
- useTranslations hook使用错误
- 语言环境未设置

**解决方法**:
```typescript
// 检查翻译
const t = useTranslations("banner");
console.log('Translation:', t("new_user_title"));

// 检查语言环境
console.log('Locale:', locale);
```

---

## 📚 相关文档

- [Next.js 国际化文档](https://next-intl-docs.vercel.app/)
- [Tailwind CSS 文档](https://tailwindcss.com/docs)
- [React Context 文档](https://react.dev/reference/react/createContext)
- [Cookie 管理最佳实践](https://developer.mozilla.org/en-US/docs/Web/API/Document/cookie)

---

## ✅ 总结

顶部CPA横幅实现包含以下核心特性：

1. **智能显示策略**: 根据用户状态和积分情况智能选择内容
2. **轮播机制**: 未登录用户自动轮播多个营销内容
3. **Cookie控制**: 用户友好的关闭和重新显示机制
4. **响应式设计**: 仅桌面端显示，优化移动端体验
5. **多语言支持**: 完整的多语言翻译系统
6. **性能优化**: 条件渲染和内存管理

通过这个实现，您可以在新项目中快速部署一个功能完整、用户体验良好的顶部CPA横幅系统。
