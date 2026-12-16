# 积分包功能实现文档

## 项目背景

**项目名称**: producer ai - Next.js音乐生成平台
**实现时间**: 2024年12月
**功能目标**: 在现有的月付和年付订阅基础上，新增一次性购买的积分包功能

### 业务需求
- 用户可以一次性购买积分，无需订阅
- 积分永不过期
- 支持4个不同规格的积分包
- 与现有订阅系统并存

## 技术架构说明

### 现有系统基础
项目使用 Next.js + TypeScript + Stripe + Supabase 架构：
- **前端**: Next.js App Router + Tailwind CSS + Shadcn UI
- **支付**: Stripe Checkout
- **数据库**: Supabase (PostgreSQL)
- **国际化**: next-intl
- **状态管理**: React Context

### 关键发现
通过分析现有代码发现：
1. **后端已支持一次性付费**: `app/api/checkout/route.ts` 第36行已包含 `"one-time"` interval 支持
2. **数据库结构完善**: credits 表的 `expired_at` 字段支持 null 值（永不过期）
3. **积分系统完整**: 已有完整的积分增减、过期管理逻辑

## 具体实现方案

### 1. 产品数据配置

**文件**: `components/blocks/pricing-i18n/index.tsx`

在现有的 `productData` 对象中新增 `"one-time"` 配置：

```typescript
const productData = {
  // ... 现有的 monthly 和 yearly 配置
  "one-time": [
    {
      product_id: "starter_pack",
      product_name: "Starter Pack",
      amount: 3000, // $30.00
      currency: "usd",
      credits: 1000,
      valid_months: null, // 永不过期
      interval: "one-time"
    },
    {
      product_id: "growth_pack",
      product_name: "Growth Pack",
      amount: 8000, // $80.00
      currency: "usd",
      credits: 2666,
      valid_months: null,
      interval: "one-time",
      is_featured: true
    },
    {
      product_id: "professional_pack",
      product_name: "Professional Pack",
      amount: 20000, // $200.00
      currency: "usd",
      credits: 6666,
      valid_months: null,
      interval: "one-time"
    },
    {
      product_id: "enterprise_pack",
      product_name: "Enterprise Pack",
      amount: 80000, // $800.00
      currency: "usd",
      credits: 26666,
      valid_months: null,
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

**文件**: `components/blocks/pricing-i18n/index.tsx`

#### 2.1 产品数据获取逻辑
```typescript
// 原代码
const currentPlans = group === "monthly" ? productData.monthly : productData.yearly;

// 修改后
const currentPlans = group === "monthly" ? productData.monthly :
                    group === "yearly" ? productData.yearly :
                    productData["one-time"];
```

#### 2.2 UI布局适配
```typescript
// 网格布局适配
<div className={`mt-0 w-full ${
  group === "one-time"
    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 max-w-7xl mx-auto"
    : `grid gap-4 md:grid-cols-${currentPlans.length} md:min-w-96`
}`}>
```

#### 2.3 积分包专用样式
```typescript
// 价格居中对齐
<div className={`flex items-end gap-2 mb-4 ${group === "one-time" ? "justify-center" : ""}`}>

// 描述文案居中
<p className={`text-slate-600 ${group === "one-time" ? "text-center" : ""}`}>

// 积分徽章居中
<div className={`mt-2 flex flex-wrap gap-2 ${group === "one-time" ? "justify-center" : ""}`}>
```

#### 2.4 条件显示逻辑
```typescript
// 隐藏"随时取消"提示
{group !== "one-time" && (
  <div className="mb-8">
    <Badge>取消订阅提示</Badge>
  </div>
)}

// 永不过期标签
{group === "one-time" && (
  <span className="inline-flex items-center rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-emerald-800 text-xs font-semibold">
    {t('credit_pack.never_expires')}
  </span>
)}
```

### 3. 国际化配置

**文件**: `i18n/messages/en.json`

#### 3.1 新增积分包选项组
```json
"groups": [
  {
    "name": "monthly",
    "title": "Monthly",
    "description": "Pay as you go"
  },
  {
    "name": "yearly",
    "title": "Yearly",
    "description": "Save 20%",
    "label": "Save 20%"
  },
  {
    "name": "one-time",
    "title": "Credit Packs",
    "description": "One-time purchase"
  }
]
```

#### 3.2 积分包专用翻译
```json
"credit_pack": {
  "credits": "{count} credits",
  "never_expires": "Never expires"
}
```

#### 3.3 积分包计划配置
```json
"plans": [
  // ... 现有月付年付计划
  {
    "title": "Starter Pack",
    "description": "Try out our AI capabilities",
    "price": "$30.00",
    "group": "one-time",
    "features_title": "Perfect for getting started:",
    "features": [
      "1000 credits included",
      "Never expires",
      "Advanced AI image features",
      "Multiple style variations",
      "HD quality downloads",
      "Email support"
    ],
    "button_title": "Buy Now",
    "tip": ""
  }
  // ... 其他3个积分包
]
```

### 4. SEO优化

**文件**: `app/[locale]/(default)/pricing/page.tsx`

#### 4.1 结构化数据更新
在现有的 offers 数组中新增积分包的 schema.org 数据：

```typescript
const pricingStructuredData = {
  // ... 现有结构
  "offers": [
    // ... 现有订阅 offers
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
        "value": "1000",
        "unitText": "credits (never expires)"
      }
    }
    // ... 其他积分包 offers
  ]
};
```

## 后端兼容性验证

### 支付流程
现有的 `app/api/checkout/route.ts` 已完全支持：

1. **间隔类型检查** (第36行):
   ```typescript
   if (!["year", "month", "one-time"].includes(interval)) {
     return respErr("invalid interval");
   }
   ```

2. **订阅模式判断** (第40行):
   ```typescript
   const is_subscription = interval === "month" || interval === "year";
   // one-time 自动为 false，触发一次性付费
   ```

3. **Stripe模式设置** (第136行):
   ```typescript
   mode: is_subscription ? "subscription" : "payment"
   // one-time 使用 "payment" 模式
   ```

### ⚠️ 重要修复：积分包过期时间处理

**问题**: 原代码在处理 `valid_months: null` 时会导致过期时间计算错误

**解决方案**: 在 `app/api/checkout/route.ts` 中添加专门的积分包处理逻辑：

```typescript
if (interval === "one-time") {
  // 积分包永不过期，设置为9999年
  const neverExpires = new Date("9999-12-31T23:59:59.999Z");
  expired_at = neverExpires.toISOString();
} else {
  // 订阅计划按原逻辑处理
  const timePeriod = new Date(currentDate);
  timePeriod.setMonth(currentDate.getMonth() + valid_months);
  // ... 原有逻辑
}
```

**效果**: 积分包的过期时间设置为 `9999-12-31T23:59:59.999Z`，实现永不过期

### 积分发放
`services/credit.ts` 中的 `updateCreditForOrder` 函数会：
1. 根据 `order.expired_at` 设置积分过期时间
2. 当 `valid_months: null` 时，积分永不过期

## 数据库影响

### 无需修改表结构
现有数据库完全支持积分包：

**orders 表**:
- `interval`: 存储 "one-time"
- `valid_months`: 存储 null
- `credits`: 存储积分数量

**credits 表**:
- `expired_at`: 设为 null 实现永不过期
- `trans_type`: 标识为积分包购买

## 测试要点

### 1. 功能测试
- [ ] 积分包选项卡正常显示
- [ ] 4个积分包价格和功能正确
- [ ] 点击购买跳转Stripe支付
- [ ] 支付成功后积分正确发放
- [ ] 积分永不过期验证

### 2. UI测试
- [ ] 移动端响应式布局
- [ ] 积分包文案居中对齐
- [ ] "随时取消"在积分包时隐藏
- [ ] "永不过期"标签显示

### 3. SEO测试
- [ ] 结构化数据验证（schema.org）
- [ ] Meta标签正确性
- [ ] 页面加载性能

## 部署清单

### 生产环境要求
1. **环境变量**: 确保Stripe密钥配置正确
2. **数据库**: Supabase连接正常
3. **CDN**: 静态资源缓存更新

### 监控指标
- 积分包转化率
- 支付成功率
- 用户积分使用情况
- 页面加载时间

## 扩展建议

### 1. 多语言支持
当前仅支持英文，后续可扩展：
- 中文翻译文件
- 其他语言支持
- 本地化定价

### 2. 营销功能
- 限时折扣
- 推荐奖励
- 批量购买优惠

### 3. 分析功能
- 积分包销售数据
- 用户行为分析
- A/B测试支持

## 总结

本次实现充分利用了现有系统架构，在不改动核心业务逻辑的前提下，成功添加了积分包功能。关键成功因素：

1. **架构设计前瞻性**: 后端已预留一次性付费支持
2. **数据结构合理性**: 数据库设计支持灵活的积分管理
3. **组件化架构**: 前端组件易于扩展和复用
4. **国际化框架**: 支持多语言的文案管理

整个实现过程没有破坏性修改，保持了系统的稳定性和可维护性。
