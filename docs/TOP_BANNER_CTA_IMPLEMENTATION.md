# 顶部横幅CTA实现文档

## 概述
本文档详细说明了网站顶部横幅CTA（Call-to-Action）的实现方式，包括不同登录状态和积分情况下的展示逻辑、样式设计、以及相关组件的集成方式。

## 技术架构
- **前端框架**: React + Next.js 15
- **样式系统**: Tailwind CSS
- **状态管理**: React Context + useState
- **国际化**: next-intl
- **API通信**: Fetch API

## 核心实现文件

### 1. 主要组件文件

#### `components/blocks/top-banner-cta/index.tsx` - 顶部横幅核心组件
**功能**: 根据用户登录状态和积分情况显示不同的横幅内容

**关键代码段**:
```typescript
// 横幅内容配置
const items = [
  {
    id: "new-user",
    title: t("new_user_title"), // "New users get free Credits upon registration"
    cta: t("claim_now"),        // "Claim Now"
    onClick: () => setShowSignModal(true),
  },
  {
    id: "sale",
    title: t("annual_sale_50"), // "Annual Sale! Get 50% off"
    cta: t("claim_now"),        // "Claim Now"
    onClick: () => {
      window.location.href = "/pricing";
    },
  },
  {
    id: "get-more",
    title: t("get_more_credits", { default: 'Get more credits' }),
    cta: t("claim_now"),        // "Claim Now"
    onClick: () => {
      window.location.href = "/pricing";
    },
  },
];

// 显示逻辑判断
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
```

**样式实现**:
```typescript
// 渐变背景横幅
<div className="h-12 w-full bg-gradient-to-r from-amber-400 via-rose-300 to-purple-300/90 shadow-[0_1px_0_rgba(255,255,255,0.35)_inset]">
  <div className="relative mx-auto max-w-[1400px] h-12">
    {/* 居中内容区域 */}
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
    {/* 关闭按钮 */}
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
```

#### `components/blocks/credits-display/index.tsx` - 积分显示组件
**功能**: 在Header中显示用户积分，未登录时显示免费积分

**关键代码段**:
```typescript
// 积分获取逻辑
const fetchCredits = async () => {
  if (!user) return;
  
  try {
    setLoading(true);
    const response = await fetch('/api/get-user-credits', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
    });
    
    if (response.ok) {
      const result = await response.json();
      if (result.code === 0 && result.data) {
        setCredits(result.data.left_credits || 0);
      }
    }
  } catch (error) {
    console.error('Failed to fetch credits:', error);
  } finally {
    setLoading(false);
  }
};

// 显示逻辑
useEffect(() => {
  if (user) {
    // 已登录：获取用户实际积分
    fetchCredits();
  } else {
    // 未登录：显示免费积分
    setCredits(FREE_CREDITS);
  }
}, [user]);
```

#### `components/blocks/free-credits-cta/index.tsx` - 免费积分CTA组件
**功能**: 仅在未登录时显示，引导用户注册获取免费积分

**关键代码段**:
```typescript
// 仅未登录时显示
if (user) return null;

// 动画效果和样式
<div className="flex items-center gap-1">
  <span className="relative flex h-2 w-2">
    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75"></span>
    <span className="relative inline-flex rounded-full h-2 w-2 bg-amber-400"></span>
  </span>
  <Sparkles className="h-4 w-4" />
  <span className="text-xs font-semibold">{t("free_credits")}</span>
  <span className="ml-1 inline-flex items-center justify-center rounded-md bg-amber-400/20 px-1 py-0.5 text-[10px] font-bold text-amber-200">
    {FREE_CREDITS}
  </span>
</div>
```

### 2. 布局集成文件

#### `components/blocks/header/index.tsx` - Header组件
**功能**: 集成所有横幅和积分相关组件

**关键代码段**:
```typescript
// 导入横幅组件
import TopBannerCta from "@/components/blocks/top-banner-cta";
import CreditsDisplay from "@/components/blocks/credits-display";
import FreeCreditsCta from "@/components/blocks/free-credits-cta";

// 在Header中集成
return (
  <section className="py-2 md:py-3">
    <TopBannerCta />  {/* 顶部横幅 */}
    <div className="md:max-w-7xl mx-auto px-4">
      <nav className="hidden justify-between lg:flex">
        {/* 桌面端导航 */}
        <div className="flex items-center gap-6">
          {/* 品牌和导航链接 */}
        </div>
        <div className="flex items-center gap-4">
          <CreditsDisplay />      {/* 积分显示 */}
          <FreeCreditsCta />      {/* 免费积分CTA */}
          <SignToggle />          {/* 登录按钮 */}
        </div>
      </nav>
      {/* 移动端导航 */}
    </div>
  </section>
);
```

#### `app/[locale]/(default)/layout.tsx` - 页面布局
**功能**: 在默认页面布局中集成Header组件

**关键代码段**:
```typescript
export default async function DefaultLayout({
  children,
  params,
}: {
  children: ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const page = await getLandingPage(locale);

  return (
    <>
      {page.header && <Header header={page.header} />}
      <main>{children}</main>
      {page.footer && <Footer footer={page.footer} />}
    </>
  );
}
```

### 3. API接口文件

#### `app/api/get-user-credits/route.ts` - 用户积分API
**功能**: 获取当前登录用户的积分信息

**关键代码段**:
```typescript
export async function POST(req: Request) {
  try {
    const user_uuid = await getUserUuid();
    if (!user_uuid) {
      return respErr("no auth");
    }

    const credits = await getUserCredits(user_uuid);
    return respData(credits);
  } catch (e) {
    console.log("get user credits failed: ", e);
    return respErr("get user credits failed");
  }
}
```

### 4. 国际化文件

#### `i18n/messages/en.json` - 英文翻译
**功能**: 定义横幅相关的文案内容

**关键代码段**:
```json
{
  "banner": {
    "new_user_title": "New users get free Credits upon registration",
    "annual_sale_50": "Annual Sale! Get 50% off",
    "claim_now": "Claim Now",
    "get_more_credits": "Get more credits"
  },
  "header": {
    "credits_remaining": "{count} Credits",
    "free_credits": "Free Credits",
    "free_credits_tooltip_title": "Get free Credits",
    "free_credits_tooltip_desc": "Sign in to claim {count} free Credits and try producer ai now.",
    "get_more_credits_title": "Get more credits",
    "get_more_credits_desc": "Go to Pricing to add more credits",
    "claim_now": "Claim Now"
  }
}
```

### 5. 样式文件

#### `app/theme.css` - 主题样式
**功能**: 定义全局渐变色彩变量

**关键代码段**:
```css
:root {
  /* 暖黑系色彩变量 */
  --background: 40 6% 7%;
  --foreground: 40 25% 92%;
  --primary: 38 92% 50%; /* amber */
  
  /* 渐变背景定义 */
  --gradient-1: linear-gradient(135deg, #0e0d0b 0%, #15140f 35%, #1a1915 60%, #23221c 100%);
  --gradient-2: linear-gradient(45deg, #0f0e0c 0%, #17160f 40%, #23221c 100%);
  --gradient-3: linear-gradient(180deg, #0a0908 0%, #14130f 50%, #1b1a16 100%);
  --gradient-4: linear-gradient(225deg, #0e0d0b 0%, #16150f 35%, #24231d 100%);
  --hero-gradient: linear-gradient(135deg, #0a0908 0%, #14130f 25%, #1a1915 50%, #23221c 75%, #14130f 100%);
}
```

## 显示逻辑详解

### 1. 横幅显示条件

#### 基础显示条件
- ✅ 桌面端显示（`hidden md:block`）
- ✅ 用户未关闭横幅（Cookie检查）
- ✅ 横幅状态为开启（`open: true`）

#### 移动端隐藏
```typescript
const isClient = typeof window !== "undefined";
const isMobile = isClient ? window.matchMedia("(max-width: 767px)").matches : false;

if (!open || isMobile) return null;
```

### 2. 不同状态下的内容展示

#### 未登录用户
- **轮播显示**: 新用户注册 + 年度促销
- **轮播间隔**: 6秒自动切换
- **内容**:
  - "New users get free Credits upon registration" + "Claim Now"
  - "Annual Sale! Get 50% off" + "Claim Now"

#### 已登录用户（有积分）
- **显示内容**: 年度促销信息
- **内容**: "Annual Sale! Get 50% off" + "Claim Now"
- **点击行为**: 跳转到定价页面

#### 已登录用户（无积分）
- **显示内容**: 获取更多积分
- **内容**: "Get more credits" + "Claim Now"
- **点击行为**: 跳转到定价页面

### 3. 积分显示逻辑

#### 未登录状态
- **显示**: "20 Credits +"（固定显示免费积分）
- **点击行为**: 打开登录弹窗
- **样式**: 紫色背景按钮

#### 已登录状态
- **显示**: 实际积分数量 + "Credits +"
- **数据来源**: API实时获取
- **点击行为**: 跳转到定价页面
- **加载状态**: 显示"..."加载中

## 样式设计详解

### 1. 横幅样式

#### 渐变背景
```css
/* 橙色到紫色的水平渐变 */
bg-gradient-to-r from-amber-400 via-rose-300 to-purple-300/90

/* 内阴影效果 */
shadow-[0_1px_0_rgba(255,255,255,0.35)_inset]
```

#### 布局结构
- **高度**: `h-12` (48px)
- **最大宽度**: `max-w-[1400px]`
- **居中对齐**: `mx-auto`
- **内边距**: `px-4`

#### 按钮样式
```css
/* 黑色半透明按钮 */
bg-black/80 text-white hover:bg-black
/* 尺寸 */
h-8 px-3 size="sm"
```

### 2. 积分显示样式

#### 未登录状态
```css
/* 紫色主题 */
bg-purple-100 border-purple-200 text-purple-800 hover:bg-purple-200
```

#### 免费积分CTA
```css
/* 琥珀色主题 */
bg-transparent border-amber-300/40 text-amber-300 hover:bg-amber-300/10

/* 动画效果 */
animate-ping /* 脉冲动画 */
```

### 3. 响应式设计

#### 移动端适配
- 横幅在移动端完全隐藏
- 积分显示在移动端菜单中显示
- 使用 `hidden md:block` 控制显示

#### 桌面端布局
- 横幅全宽显示
- 积分显示在Header右侧
- 使用Flexbox布局对齐

## 状态管理

### 1. 组件状态

#### TopBannerCta组件
```typescript
const [open, setOpen] = useState<boolean>(true);           // 横幅开关
const [index, setIndex] = useState<number>(0);             // 轮播索引
const [userCredits, setUserCredits] = useState<number | null>(null); // 用户积分
```

#### CreditsDisplay组件
```typescript
const [credits, setCredits] = useState<number>(FREE_CREDITS); // 积分数量
const [loading, setLoading] = useState(false);                // 加载状态
```

### 2. 全局状态

#### AppContext
```typescript
const { user, setShowSignModal } = useAppContext();
// user: 当前用户信息
// setShowSignModal: 控制登录弹窗显示
```

### 3. 持久化状态

#### Cookie管理
```typescript
const COOKIE_NAME = "top-banner-cta-dismissed";
const COOKIE_DAYS = 7;

// 检查是否已关闭
const dismissed = document.cookie
  .split("; ")
  .find((row) => row.startsWith(`${COOKIE_NAME}=`));

// 设置关闭状态
const handleClose = () => {
  setOpen(false);
  const d = new Date();
  d.setDate(d.getDate() + COOKIE_DAYS);
  document.cookie = `${COOKIE_NAME}=true; Path=/; SameSite=Lax; Expires=${d.toUTCString()}`;
};
```

## 交互行为

### 1. 横幅交互

#### 关闭功能
- 点击右上角"X"按钮
- 设置7天Cookie，期间不再显示
- 立即隐藏横幅

#### 按钮点击
- **新用户注册**: 打开登录弹窗
- **促销信息**: 跳转到定价页面
- **获取积分**: 跳转到定价页面

### 2. 积分显示交互

#### 未登录状态
- 点击积分显示 → 打开登录弹窗
- 阻止默认跳转行为

#### 已登录状态
- 点击积分显示 → 跳转到定价页面
- 显示实际积分数量

### 3. 轮播逻辑

#### 自动轮播
```typescript
useEffect(() => {
  if (!open) return;
  if (user) return; // 已登录用户不轮播
  const timer = setInterval(() => {
    setIndex((i) => (i + 1) % 2); // 在0和1之间切换
  }, 6000);
  return () => clearInterval(timer);
}, [open, user]);
```

## 性能优化

### 1. 条件渲染
- 移动端不渲染横幅组件
- 未登录用户不轮播
- 积分数据加载完成前不显示

### 2. 内存管理
- 组件卸载时清理定时器
- 避免不必要的API调用
- 使用useEffect依赖数组控制更新

### 3. 用户体验
- 加载状态提示
- 平滑的动画过渡
- 响应式设计适配

## 文件结构总结

```
components/blocks/
├── top-banner-cta/
│   └── index.tsx              # 顶部横幅组件
├── credits-display/
│   └── index.tsx              # 积分显示组件
├── free-credits-cta/
│   └── index.tsx              # 免费积分CTA组件
└── header/
    └── index.tsx              # Header组件（集成所有组件）

app/
├── api/get-user-credits/
│   └── route.ts               # 用户积分API
└── [locale]/(default)/
    └── layout.tsx             # 页面布局

i18n/messages/
└── en.json                    # 国际化文案

app/
├── theme.css                  # 主题样式
└── globals.css                # 全局样式
```

## 总结

这个横幅系统实现了一个完整的用户引导和转化流程：

1. **未登录用户**: 通过免费积分吸引注册
2. **已登录有积分用户**: 通过促销信息促进购买
3. **已登录无积分用户**: 引导购买更多积分

整个系统具有良好的用户体验、响应式设计和性能优化，能够有效提升用户转化率。
