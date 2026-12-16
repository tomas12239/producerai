# 按周付款功能实现指南

## 概述

本文档详细说明如何在现有系统中添加按周付款功能，包括所有需要修改的文件、代码变更和配置说明。

## 功能需求

- 支持按周订阅计费
- 在定价页面添加周订阅选项
- 保持与现有月度和年度订阅的一致性
- 支持多语言国际化

## 技术架构

### 当前支持的计费周期
- `month` - 月度订阅
- `year` - 年度订阅  
- `one-time` - 一次性购买

### 新增计费周期
- `week` - 周度订阅

## 需要修改的文件

### 1. API 路由修改

**文件**: `app/api/checkout/route.ts`

#### 1.1 扩展 interval 验证
```typescript
// 当前代码 (第36行)
if (!["year", "month", "one-time"].includes(interval)) {
  return respErr("invalid interval");
}

// 修改为
if (!["year", "month", "week", "one-time"].includes(interval)) {
  return respErr("invalid interval");
}
```

#### 1.2 更新订阅判断逻辑
```typescript
// 当前代码 (第40行)
const is_subscription = interval === "month" || interval === "year";

// 修改为
const is_subscription = interval === "month" || interval === "year" || interval === "week";
```

#### 1.3 添加周订阅验证
```typescript
// 在第48行后添加
if (interval === "week" && valid_months !== 0.25) {
  return respErr("invalid valid_months");
}
```

#### 1.4 更新过期时间计算
```typescript
// 当前代码 (第77-94行) 需要修改过期时间计算逻辑
if (interval === "one-time") {
  // 积分包永不过期，设置为9999年
  const neverExpires = new Date("9999-12-31T23:59:59.999Z");
  expired_at = neverExpires.toISOString();
} else {
  // 订阅计划按原逻辑处理
  const timePeriod = new Date(currentDate);
  
  // 根据订阅类型计算过期时间
  if (interval === "week") {
    timePeriod.setDate(currentDate.getDate() + 7); // 加7天
  } else {
    timePeriod.setMonth(currentDate.getMonth() + valid_months);
  }

  const timePeriodMillis = timePeriod.getTime();
  let delayTimeMillis = 0;

  // subscription
  if (is_subscription) {
    delayTimeMillis = 24 * 60 * 60 * 1000; // delay 24 hours expired
  }

  const newTimeMillis = timePeriodMillis + delayTimeMillis;
  const newDate = new Date(newTimeMillis);

  expired_at = newDate.toISOString();
}
```

### 2. 产品配置修改

**文件**: `components/blocks/pricing-i18n/index.tsx`

#### 2.1 添加周订阅产品配置
```typescript
// 在 productData 对象中添加 weekly 数组 (第126行后)
const productData = {
  weekly: [
    {
      product_id: "starter_weekly",
      product_name: "Starter Weekly",
      amount: 390, // $3.9/周 (月订阅$14.9的1/4)
      currency: "usd",
      credits: 125, // 125积分 (月订阅500积分的1/4)
      valid_months: 0.25, // 1周 = 0.25个月
      interval: "week"
    },
    {
      product_id: "pro_weekly",
      product_name: "Professional Weekly",
      amount: 750, // $7.5/周 (月订阅$29.9的1/4)
      currency: "usd",
      credits: 312, // 312积分 (月订阅1250积分的1/4)
      valid_months: 0.25,
      interval: "week",
      is_featured: true
    },
    {
      product_id: "business_weekly",
      product_name: "Business Weekly",
      amount: 2000, // $20/周 (月订阅$79.9的1/4)
      currency: "usd",
      credits: 1250, // 1250积分 (月订阅5000积分的1/4)
      valid_months: 0.25,
      interval: "week"
    }
  ],
  monthly: [
    // ... 现有月度配置
  ],
  yearly: [
    // ... 现有年度配置
  ],
  "one-time": [
    // ... 现有一次性配置
  ]
};
```

#### 2.2 更新UI状态管理
```typescript
// 当前代码 (第138行)
const [group, setGroup] = useState("yearly");

// 修改为支持周订阅
const [group, setGroup] = useState("yearly"); // 保持默认年度订阅
```

#### 2.3 添加周订阅切换按钮
```typescript
// 在现有的月度/年度切换按钮后添加周订阅选项
// 需要找到 RadioGroup 部分并添加新的 RadioGroupItem
<RadioGroup value={group} onValueChange={setGroup} className="flex gap-4">
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="weekly" id="weekly" />
    <Label htmlFor="weekly">{t('weekly')}</Label>
  </div>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="monthly" id="monthly" />
    <Label htmlFor="monthly">{t('monthly')}</Label>
  </div>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="yearly" id="yearly" />
    <Label htmlFor="yearly">{t('yearly')}</Label>
  </div>
  <div className="flex items-center space-x-2">
    <RadioGroupItem value="one-time" id="one-time" />
    <Label htmlFor="one-time">{t('one-time')}</Label>
  </div>
</RadioGroup>
```

### 3. 国际化文件修改

**文件**: `i18n/messages/en.json` 和 `i18n/messages/zh.json`

#### 3.1 添加周订阅翻译
```json
{
  "pricing": {
    "groups": [
      {
        "key": "weekly",
        "label": "Weekly"
      },
      {
        "key": "monthly", 
        "label": "Monthly"
      },
      {
        "key": "yearly",
        "label": "Yearly"
      },
      {
        "key": "one-time",
        "label": "One-time"
      }
    ],
    "weekly": "Weekly",
    "monthly": "Monthly", 
    "yearly": "Yearly",
    "one-time": "One-time"
  }
}
```

#### 3.2 中文翻译
```json
{
  "pricing": {
    "groups": [
      {
        "key": "weekly",
        "label": "周订阅"
      },
      {
        "key": "monthly",
        "label": "月订阅"
      },
      {
        "key": "yearly", 
        "label": "年订阅"
      },
      {
        "key": "one-time",
        "label": "一次性"
      }
    ],
    "weekly": "周订阅",
    "monthly": "月订阅",
    "yearly": "年订阅", 
    "one-time": "一次性"
  }
}
```

### 4. 类型定义检查

**文件**: `types/order.d.ts`

当前类型定义已经足够灵活，无需修改：
```typescript
export interface Order {
  // ... 其他字段
  interval: string; // 已经支持任意字符串
  valid_months?: number; // 支持小数，可以存储 0.25
  // ... 其他字段
}
```

## 定价策略建议

### 周订阅定价原则
1. **价格**: 月订阅价格的 1/4
2. **积分**: 月订阅积分的 1/4  
3. **有效期**: 7天 (0.25个月)

### 具体定价表
| 套餐 | 周订阅价格 | 周订阅积分 | 月订阅价格 | 月订阅积分 |
|------|------------|------------|------------|------------|
| Starter | $3.9 | 125 | $14.9 | 500 |
| Professional | $7.5 | 312 | $29.9 | 1250 |
| Business | $20.0 | 1250 | $79.9 | 5000 |

## 测试清单

### 功能测试
- [ ] 周订阅产品正确显示
- [ ] 周订阅切换按钮工作正常
- [ ] 周订阅支付流程完整
- [ ] 周订阅积分正确发放
- [ ] 周订阅过期时间计算正确
- [ ] 多语言支持正常

### 支付测试
- [ ] Stripe 周订阅创建成功
- [ ] 支付成功回调正常
- [ ] 支付失败处理正确
- [ ] 订阅取消功能正常

### 边界测试
- [ ] 周订阅到期后积分正确扣除
- [ ] 周订阅续费正常
- [ ] 周订阅升级到月/年订阅正常

## 部署注意事项

1. **数据库**: 无需修改数据库结构
2. **Stripe**: 无需在 Stripe Dashboard 中配置
3. **环境变量**: 无需修改
4. **缓存**: 可能需要清理相关缓存

## 回滚计划

如果出现问题，可以通过以下步骤回滚：

1. 恢复 `app/api/checkout/route.ts` 中的 interval 验证
2. 从 `components/blocks/pricing-i18n/index.tsx` 中移除 weekly 配置
3. 从国际化文件中移除周订阅相关翻译
4. 重新部署应用

## 监控指标

部署后需要监控以下指标：
- 周订阅转化率
- 周订阅续费率
- 周订阅升级率
- 支付成功率
- 用户反馈

## 后续优化

1. **A/B测试**: 测试不同周订阅定价策略
2. **用户行为分析**: 分析周订阅用户的使用模式
3. **促销活动**: 为周订阅用户提供特殊优惠
4. **推荐系统**: 根据用户使用情况推荐合适的订阅周期

---

**创建时间**: 2024年12月
**版本**: 1.0
**状态**: 待实现
