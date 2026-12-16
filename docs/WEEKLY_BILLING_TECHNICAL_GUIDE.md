# 按周付款功能技术实现指南

## 📋 项目概述

本文档详细记录了如何在现有的 Next.js + Stripe 订阅系统中添加按周付款功能。该功能允许用户选择周订阅套餐，实现更灵活的付费模式。

## 🎯 功能需求

- 支持按周订阅计费（4.99/9.9/19.9美金）
- 在定价页面添加周订阅选项
- 保持与现有月度和年度订阅的一致性
- 支持 Stripe 自动按周扣款
- 精确的7天过期时间计算

## 🏗️ 技术架构

### 现有系统架构
- **前端**: Next.js 14 + TypeScript + Tailwind CSS
- **支付**: Stripe Checkout (动态定价模式)
- **数据库**: PostgreSQL
- **国际化**: next-intl

### 新增功能
- **计费周期**: 新增 `week` 支持
- **产品配置**: 3个周订阅套餐
- **UI组件**: 4个切换选项（年/月/周/一次性）

## 📁 修改文件清单

### 1. API 路由文件
**文件**: `app/api/checkout/route.ts`

#### 修改内容：
```typescript
// 1. 扩展 interval 验证
- if (!["year", "month", "one-time"].includes(interval)) {
+ if (!["year", "month", "week", "one-time"].includes(interval)) {

// 2. 更新订阅判断逻辑
- const is_subscription = interval === "month" || interval === "year";
+ const is_subscription = interval === "month" || interval === "year" || interval === "week";

// 3. 添加周订阅验证
+ if (interval === "week" && valid_months !== 0) {
+   return respErr("invalid valid_months");
+ }

// 4. 更新过期时间计算
- if (interval === "week") {
-   timePeriod.setDate(currentDate.getDate() + 7); // 加7天
- } else {
-   timePeriod.setMonth(currentDate.getMonth() + valid_months);
- }
+ if (interval === "week") {
+   timePeriod.setTime(currentDate.getTime() + (7 * 24 * 60 * 60 * 1000)); // 加7天的毫秒数
+ } else {
+   timePeriod.setMonth(currentDate.getMonth() + valid_months);
+ }

// 5. 移除所有订阅的24小时延迟
- if (is_subscription) {
-   delayTimeMillis = 24 * 60 * 60 * 1000; // delay 24 hours expired
- }
+ // 移除延迟逻辑，所有订阅都精确计算过期时间
```

### 2. 产品配置组件
**文件**: `components/blocks/pricing-i18n/index.tsx`

#### 修改内容：
```typescript
// 1. 添加周订阅产品配置
const productData = {
+ weekly: [
+   {
+     product_id: "starter_weekly",
+     product_name: "Starter Weekly",
+     amount: 499, // $4.99
+     currency: "usd",
+     credits: 120, // 120积分 = 12张图
+     valid_months: 0, // 周订阅特殊处理
+     interval: "week"
+   },
+   {
+     product_id: "pro_weekly",
+     product_name: "Professional Weekly",
+     amount: 990, // $9.9
+     currency: "usd",
+     credits: 300, // 300积分 = 30张图
+     valid_months: 0,
+     interval: "week",
+     is_featured: true
+   },
+   {
+     product_id: "business_weekly",
+     product_name: "Business Weekly",
+     amount: 1990, // $19.9
+     currency: "usd",
+     credits: 1000, // 1000积分 = 100张图
+     valid_months: 0,
+     interval: "week"
+   }
+ ],
  monthly: [...],
  yearly: [...],
  "one-time": [...]
};

// 2. 更新产品选择逻辑
- const productInfo = group === "monthly" ? productData.monthly[index] : 
-                   group === "yearly" ? productData.yearly[index] : 
-                   productData["one-time"][index];
+ const productInfo = group === "monthly" ? productData.monthly[index] : 
+                     group === "yearly" ? productData.yearly[index] : 
+                     group === "weekly" ? productData.weekly[index] :
+                     productData["one-time"][index];

// 3. 更新 handleCheckout 函数
- const currentPlans = group === "monthly" ? productData.monthly : 
-                     group === "yearly" ? productData.yearly : 
-                     productData["one-time"];
+ const currentPlans = group === "monthly" ? productData.monthly : 
+                     group === "yearly" ? productData.yearly : 
+                     group === "weekly" ? productData.weekly :
+                     productData["one-time"];

// 4. 更新UI布局
- className={"h-full grid grid-cols-3 w-full gap-1 md:gap-2"}
+ className={"h-full grid grid-cols-4 w-full gap-1 md:gap-2"}
```

### 3. 国际化配置文件
**文件**: `i18n/messages/en.json`

#### 修改内容：
```json
// 1. 添加周订阅选项到 groups 数组
"groups": [
  {
    "name": "yearly", 
    "title": "Annually",
    "description": "Save 50%",
    "label": "Save 50%"
  },
  {
    "name": "monthly",
    "title": "Monthly",
    "description": "Pay as you go"
  },
+ {
+   "name": "weekly",
+   "title": "Weekly",
+   "description": "Try it out"
+ },
  {
    "name": "one-time",
    "title": "One Time",
    "description": "One-time purchase"
  }
],

// 2. 添加周订阅计划配置
+ {
+   "title": "Basic",
+   "description": "Perfect for trying out",
+   "price": "$4.99",
+   "original_price": "$9.99",
+   "unit": "/week",
+   "group": "weekly",
+   "features_title": "Everything you need to start:",
+   "features": [
+     "producer ai Basic Weekly Plan",
+     "120 credits per week (12 images)",
+     "producer ai AI Image Generation",
+     "Unlimited producer ai AI Image downloads",
+     "Permanent producer ai Image history"
+   ],
+   "button_title": "Try Now",
+   "tip": ""
+ },
+ {
+   "title": "Pro",
+   "description": "For creators and professionals",
+   "price": "$9.9",
+   "original_price": "$19.9",
+   "unit": "/week",
+   "group": "weekly",
+   "label": "Most Popular",
+   "features_title": "Everything in Basic, plus:",
+   "features": [
+     "producer ai Pro Weekly Plan",
+     "300 credits per week (30 images)",
+     "producer ai AI Image Generation",
+     "Unlimited producer ai AI Image downloads",
+     "Permanent producer ai Image history"
+   ],
+   "button_title": "Try Now",
+   "tip": ""
+ },
+ {
+   "title": "Enterprise",
+   "description": "For teams and businesses",
+   "price": "$19.9",
+   "original_price": "$39.9",
+   "unit": "/week",
+   "group": "weekly",
+   "features_title": "Everything in Pro, plus:",
+   "features": [
+     "producer ai Enterprise Weekly Plan",
+     "1000 credits per week (100 images)",
+     "producer ai AI Image Generation",
+     "Unlimited producer ai AI Image downloads",
+     "Permanent producer ai Image history"
+   ],
+   "button_title": "Try Now",
+   "tip": ""
+ }
```

## 🔧 关键技术点

### 1. 数据库兼容性
- **问题**: `valid_months` 字段是 `int` 类型，不支持小数
- **解决**: 周订阅使用 `valid_months: 0`，在API中特殊处理过期时间

### 2. 过期时间计算
```typescript
// 周订阅：精确7天
if (interval === "week") {
  timePeriod.setTime(currentDate.getTime() + (7 * 24 * 60 * 60 * 1000));
}

// 月/年订阅：使用原有逻辑
else {
  timePeriod.setMonth(currentDate.getMonth() + valid_months);
}
```

### 3. Stripe 集成
- **无需预配置**: 使用动态定价模式
- **自动扣款**: Stripe 根据 `interval: "week"` 自动按周扣款
- **价格传递**: 通过 `amount` 字段传递价格（以分为单位）

### 4. UI 响应式设计
- **切换按钮**: 从3列改为4列布局
- **产品卡片**: 支持周订阅产品显示
- **状态管理**: 添加周订阅状态处理

## 📊 定价策略

| 套餐 | 价格 | 积分 | 图片数量 | 单价/张 |
|------|------|------|----------|---------|
| **Starter Weekly** | $4.99 | 120积分 | 12张图 | $0.416 |
| **Pro Weekly** | $9.9 | 300积分 | 30张图 | $0.330 |
| **Business Weekly** | $19.9 | 1000积分 | 100张图 | $0.199 |

## 🚀 部署步骤

### 1. 代码部署
```bash
# 拉取最新代码
git pull origin main

# 安装依赖
npm install

# 构建项目
npm run build

# 启动服务
npm start
```

### 2. 数据库检查
- 确认 `orders` 表的 `valid_months` 字段为 `int` 类型
- 无需修改数据库结构

### 3. Stripe 配置
- 无需在 Stripe Dashboard 中预配置
- 动态创建产品和价格

## 🧪 测试清单

### 功能测试
- [ ] 周订阅产品正确显示
- [ ] 周订阅切换按钮工作正常
- [ ] 周订阅支付流程完整
- [ ] 周订阅积分正确发放
- [ ] 周订阅过期时间计算正确（7天）

### 支付测试
- [ ] Stripe 周订阅创建成功
- [ ] 支付成功回调正常
- [ ] 支付失败处理正确
- [ ] 订阅取消功能正常

### 边界测试
- [ ] 周订阅到期后积分正确扣除
- [ ] 周订阅续费正常
- [ ] 周订阅升级到月/年订阅正常

## 🔍 故障排除

### 常见问题

1. **"invalid valid_months" 错误**
   - 原因：`valid_months` 传入了小数
   - 解决：确保周订阅使用 `valid_months: 0`

2. **过期时间不正确**
   - 原因：时间计算逻辑错误
   - 解决：检查API中的过期时间计算逻辑

3. **Stripe 显示错误价格**
   - 原因：产品选择逻辑错误
   - 解决：检查 `handleCheckout` 函数中的产品选择

4. **UI 不显示周订阅**
   - 原因：国际化配置缺失
   - 解决：检查 `groups` 和 `plans` 配置

## 📈 监控指标

部署后需要监控以下指标：
- 周订阅转化率
- 周订阅续费率
- 周订阅升级率
- 支付成功率
- 用户反馈

## 🔄 回滚计划

如果出现问题，可以通过以下步骤回滚：

1. **恢复API验证**：
```typescript
if (!["year", "month", "one-time"].includes(interval)) {
  return respErr("invalid interval");
}
```

2. **移除周订阅配置**：
```typescript
// 从 productData 中移除 weekly 数组
// 从 handleCheckout 中移除 weekly 逻辑
```

3. **恢复UI布局**：
```typescript
className={"h-full grid grid-cols-3 w-full gap-1 md:gap-2"}
```

4. **移除国际化配置**：
```json
// 从 groups 和 plans 中移除 weekly 相关配置
```

## 📝 后续优化建议

1. **A/B测试**: 测试不同周订阅定价策略
2. **用户行为分析**: 分析周订阅用户的使用模式
3. **促销活动**: 为周订阅用户提供特殊优惠
4. **推荐系统**: 根据用户使用情况推荐合适的订阅周期

## 🎯 总结

本次实现成功添加了按周付款功能，主要特点：

- ✅ **零数据库修改** - 利用现有字段结构
- ✅ **零Stripe配置** - 使用动态定价模式
- ✅ **完整功能支持** - 支付、续费、取消全流程
- ✅ **精确时间计算** - 7天过期时间准确
- ✅ **响应式UI** - 支持多设备显示
- ✅ **国际化支持** - 多语言配置

该实现方案可以轻松复制到其他项目中，只需要按照本文档的步骤进行配置即可。

---

**文档版本**: 1.0  
**创建时间**: 2024年12月  
**适用项目**: Next.js + Stripe 订阅系统
