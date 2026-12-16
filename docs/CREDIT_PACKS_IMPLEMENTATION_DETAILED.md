# 积分包功能详细实现文档

## 项目背景

**项目名称**: producer ai - Next.js音乐生成平台
**实现时间**: 2024年12月
**功能目标**: 在现有的月付和年付订阅基础上，新增一次性购买的积分包功能
**技术栈**: Next.js + TypeScript + Stripe + Supabase + Tailwind CSS + Shadcn UI

## 功能特点

- 用户可以一次性购买积分，无需订阅
- 积分永不过期
- 支持5个不同规格的积分包
- 与现有订阅系统并存
- 支持多种支付方式（信用卡、微信支付、支付宝）
- 完整的国际化支持
- 响应式设计

## 详细实现方案

### 1. 产品数据配置

#### 文件: `components/blocks/pricing-i18n/index.tsx`

**修改内容**: 在现有的 `productData` 对象中新增 `"one-time"` 配置

```typescript
// 在 productData 对象中添加积分包配置
const productData = {
  // ... 现有的 weekly, monthly, yearly 配置
  "one-time": [
    {
      product_id: "starter_pack",
      product_name: "Starter Pack",
      amount: 3000, // $30.00
      currency: "usd",
      credits: 500,
      valid_months: null, // Never expires
      interval: "one-time"
    },
    {
      product_id: "growth_pack",
      product_name: "Growth Pack",
      amount: 5000, // $50.00
      currency: "usd",
      credits: 1500,
      valid_months: null, // Never expires
      interval: "one-time",
      is_featured: true
    },
    {
      product_id: "professional_pack",
      product_name: "Professional Pack",
      amount: 10000, // $100.00
      currency: "usd",
      credits: 4000,
      valid_months: null, // Never expires
      interval: "one-time"
    },
    {
      product_id: "business_pack",
      product_name: "Business Pack",
      amount: 20000, // $200.00
      currency: "usd",
      credits: 10000,
      valid_months: null, // Never expires
      interval: "one-time"
    },
    {
      product_id: "enterprise_pack",
      product_name: "Enterprise Pack",
      amount: 80000, // $800.00
      currency: "usd",
      credits: 50000,
      valid_months: null, // Never expires
      interval: "one-time"
    }
  ]
};
```

**关键修改点**:
- `valid_months: null` 确保积分永不过期
- `interval: "one-time"` 触发一次性付费逻辑
- `amount` 以美分为单位（Stripe要求）

### 2. 组件逻辑更新

#### 文件: `components/blocks/pricing-i18n/index.tsx`

**修改1: 产品数据获取逻辑**

```typescript
// 原代码
const currentPlans = group === "monthly" ? productData.monthly : productData.yearly;

// 修改后
const currentPlans = group === "monthly" ? productData.monthly :
                    group === "yearly" ? productData.yearly :
                    group === "weekly" ? productData.weekly :
                    productData["one-time"];
```

**修改2: 产品信息获取逻辑**

```typescript
// 在 map 函数中更新产品信息获取
const productInfo = group === "monthly" ? productData.monthly[index] :
                  group === "yearly" ? productData.yearly[index] :
                  group === "weekly" ? productData.weekly[index] :
                  productData["one-time"][index];
```

**修改3: UI布局适配**

```typescript
// 网格布局适配
<div className={`mt-0 w-full ${
  group === "one-time"
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-3 max-w-[104rem] mx-auto"
    : "grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 max-w-[75rem] mx-auto"
}`}>
```

**修改4: 积分包专用样式**

```typescript
// 价格居中对齐
<div className={`flex items-end gap-2 mb-4 ${group === "one-time" ? "justify-center" : ""}`}>

// 描述文本居中
<p className={`text-muted-foreground ${group === "one-time" ? "text-center" : ""}`}>

// 积分信息居中
<div className={`mt-2 mb-4 flex flex-wrap gap-2 ${group === "one-time" ? "justify-center" : ""}`}>

// 特性标题居中
<p className={`mb-3 font-semibold text-foreground ${group === "one-time" ? "text-center" : ""}`}>
```

**修改5: 积分显示逻辑**

```typescript
// 积分显示逻辑
{group === "yearly"
  ? t('yearly_credits', { count: productInfo.credits })
  : group === "one-time"
  ? t('credit_pack.credits', { count: productInfo.credits })
  : `${productInfo.credits} credits/month`}

// 永不过期标签
{group === "one-time" && (
  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800 text-xs font-semibold">
    {t('credit_pack.never_expires')}
  </span>
)}
```

**修改6: 取消订阅提示逻辑**

```typescript
// 取消订阅提示 - 仅对订阅显示
{group !== "one-time" && (
  <div className="mb-8 relative z-10">
    <Badge className="bg-primary text-white px-3 py-2 font-semibold shadow-md">
      <Icon name="RiCheckboxCircleFill" className="mr-2 size-4 text-white" />
      {t('cancel_anytime')}
    </Badge>
  </div>
)}

// 一次性购买描述 - 仅对积分包显示
{group === "one-time" && (
  <div className="mb-8 relative z-10">
    <div className="inline-flex items-center rounded-full border-2 border-primary/50 bg-primary/10 px-4 py-2 text-primary font-semibold shadow-md">
      <Icon name="RiCheckboxCircleFill" className="mr-2 size-4" />
      {t('one_time_description')}
    </div>
  </div>
)}
```

### 3. 支付API更新

#### 文件: `app/api/checkout/route.ts`

**修改1: 支持一次性付费间隔**

```typescript
// 原代码
if (!["year", "month", "week"].includes(interval)) {
  return respErr("invalid interval");
}

// 修改后
if (!["year", "month", "week", "one-time"].includes(interval)) {
  return respErr("invalid interval");
}
```

**修改2: 积分包过期时间处理**

```typescript
// 新增积分包过期时间处理逻辑
if (interval === "one-time") {
  // 积分包永不过期，设置为9999年
  const neverExpires = new Date("9999-12-31T23:59:59.999Z");
  expired_at = neverExpires.toISOString();
} else {
  // 订阅计划按原逻辑处理
  const timePeriod = new Date(currentDate);

  // 根据订阅类型计算过期时间
  if (interval === "week") {
    timePeriod.setTime(currentDate.getTime() + (7 * 24 * 60 * 60 * 1000)); // 加7天的毫秒数
  } else {
    timePeriod.setMonth(currentDate.getMonth() + valid_months);
  }

  const timePeriodMillis = timePeriod.getTime();
  const newDate = new Date(timePeriodMillis);

  expired_at = newDate.toISOString();
}
```

**修改3: 订阅判断逻辑**

```typescript
// 原代码
const is_subscription = interval === "month" || interval === "year";

// 修改后
const is_subscription = interval === "month" || interval === "year" || interval === "week";
```

### 4. 国际化配置

#### 文件: `i18n/messages/en.json`

**修改内容**: 在 pricing 部分添加积分包相关文案

```json
{
  "pricing": {
    // ... 现有配置
    "credit_pack": {
      "credits": "{count} credits",
      "never_expires": "Never expires"
    },
    "one_time_description": "Pay as you go - buy credits when needed, credits never expire",
    "groups": [
      // ... 现有组
      {
        "name": "one-time",
        "title": "One Time",
        "description": "One-time purchase"
      }
    ],
    "plans": [
      // ... 现有计划
      // 积分包计划配置
      {
        "group": "one-time",
        "title": "Starter Pack",
        "description": "Perfect for trying out our service",
        "price": "$30",
        "unit": "",
        "button_title": "Buy Now",
        "tip": "One-time purchase",
        "features_title": "What's included:",
        "features": [
          "500 credits",
          "Never expires",
          "High-quality AI images",
          "All generation styles",
          "Commercial use rights"
        ]
      },
      {
        "group": "one-time",
        "title": "Growth Pack",
        "description": "Great for regular users",
        "price": "$50",
        "unit": "",
        "button_title": "Buy Now",
        "tip": "Most Popular",
        "features_title": "What's included:",
        "features": [
          "1,500 credits",
          "Never expires",
          "High-quality AI images",
          "All generation styles",
          "Commercial use rights",
          "Priority support"
        ]
      },
      {
        "group": "one-time",
        "title": "Professional Pack",
        "description": "For content creators",
        "price": "$100",
        "unit": "",
        "button_title": "Buy Now",
        "tip": "Best Value",
        "features_title": "What's included:",
        "features": [
          "4,000 credits",
          "Never expires",
          "High-quality AI images",
          "All generation styles",
          "Commercial use rights",
          "Priority support",
          "Advanced features"
        ]
      },
      {
        "group": "one-time",
        "title": "Business Pack",
        "description": "For small teams",
        "price": "$200",
        "unit": "",
        "button_title": "Buy Now",
        "tip": "Team Choice",
        "features_title": "What's included:",
        "features": [
          "10,000 credits",
          "Never expires",
          "High-quality AI images",
          "All generation styles",
          "Commercial use rights",
          "Priority support",
          "Advanced features",
          "Team collaboration"
        ]
      },
      {
        "group": "one-time",
        "title": "Enterprise Pack",
        "description": "For large organizations",
        "price": "$800",
        "unit": "",
        "button_title": "Buy Now",
        "tip": "Enterprise",
        "features_title": "What's included:",
        "features": [
          "50,000 credits",
          "Never expires",
          "High-quality AI images",
          "All generation styles",
          "Commercial use rights",
          "Priority support",
          "Advanced features",
          "Team collaboration",
          "Custom integrations"
        ]
      }
    ]
  }
}
```

### 5. 定价页面SEO优化

#### 文件: `app/[locale]/(default)/pricing/page.tsx`

**修改内容**: 在结构化数据中添加积分包信息

```typescript
// 在 pricingStructuredData 的 offers 数组中添加积分包
"offers": [
  // ... 现有订阅计划
  {
    "@type": "Offer",
    "name": "Starter Pack",
    "description": "One-time purchase, never expires",
    "price": "30.00",
    "priceCurrency": "USD",
    "priceValidUntil": "2025-12-31",
    "availability": "https://schema.org/InStock",
    "url": `${baseUrl}/pricing`,
    "eligibleQuantity": {
      "@type": "QuantitativeValue",
      "value": "500",
      "unitText": "credits (never expires)"
    }
  },
  {
    "@type": "Offer",
    "name": "Growth Pack",
    "description": "One-time purchase, never expires",
    "price": "50.00",
    "priceCurrency": "USD",
    "priceValidUntil": "2025-12-31",
    "availability": "https://schema.org/InStock",
    "url": `${baseUrl}/pricing`,
    "eligibleQuantity": {
      "@type": "QuantitativeValue",
      "value": "1500",
      "unitText": "credits (never expires)"
    }
  },
  // ... 其他积分包
]
```

### 6. 数据库设计

#### 现有表结构无需修改

**积分表** (`types/credit.d.ts`):
```typescript
export interface Credit {
  trans_no: string;
  created_at: string;
  user_uuid: string;
  trans_type: string;
  credits: number;
  order_no: string;
  expired_at?: string; // 支持 null 值，用于永不过期
}
```

**订单表** (`types/order.d.ts`):
```typescript
export interface Order {
  order_no: string;
  created_at: string;
  user_uuid: string;
  user_email: string;
  amount: number;
  interval: string; // 支持 "one-time"
  expired_at: string;
  status: string;
  stripe_session_id?: string;
  credits: number;
  currency: string;
  product_id?: string;
  product_name?: string;
  valid_months?: number; // 支持 null 值
  // ... 其他字段
}
```

### 7. 积分系统逻辑

#### 文件: `services/credit.ts`

**现有逻辑无需修改**，因为：
- `getUserValidCredits` 函数通过 `expired_at` 字段过滤有效积分
- 积分包设置 `expired_at` 为9999年，会被识别为有效积分
- `increaseCredits` 和 `decreaseCredits` 函数通用

#### 文件: `services/order.ts`

**现有逻辑无需修改**，因为：
- `updateCreditForOrder` 函数通用
- 支付成功后自动调用积分增加逻辑

## 实现效果

### 1. 用户界面
- 定价页面新增"One Time"标签页
- 积分包以5列网格布局展示
- 每个积分包显示"永不过期"标签
- 价格和描述居中对齐

### 2. 支付流程
- 用户选择积分包后点击购买
- 跳转到Stripe支付页面
- 支持信用卡、微信支付、支付宝等
- 支付成功后自动增加积分

### 3. 积分管理
- 积分包购买的积分永不过期
- 与订阅积分统一管理
- 按过期时间优先使用（FIFO）

### 4. SEO优化
- 完整的结构化数据
- 支持多语言
- 移动端友好

## 测试要点

1. **UI测试**
   - 积分包标签页切换正常
   - 布局在不同设备上正常显示
   - 积分包样式与订阅包区分明显

2. **支付测试**
   - 积分包支付流程正常
   - 支付成功后积分正确增加
   - 支付失败时订单状态正确

3. **积分测试**
   - 积分包积分永不过期
   - 积分扣除时优先使用即将过期的积分
   - 积分查询功能正常

4. **国际化测试**
   - 多语言文案正确显示
   - 货币格式正确

## 部署注意事项

1. **环境变量**
   - 确保 Stripe 密钥配置正确
   - 确保数据库连接正常

2. **数据库**
   - 确保 `credits` 表的 `expired_at` 字段支持 null 值
   - 确保 `orders` 表的 `valid_months` 字段支持 null 值

3. **缓存**
   - 清除相关页面缓存
   - 更新 CDN 缓存

## 总结

积分包功能的实现充分利用了现有的架构和代码，通过最小化的修改实现了新功能。主要修改集中在：

1. **前端组件** - 添加积分包数据和UI适配
2. **支付API** - 支持一次性支付逻辑
3. **国际化** - 添加相关文案
4. **SEO** - 更新结构化数据

这种实现方式确保了代码的可维护性和扩展性，为后续功能迭代奠定了良好基础。
