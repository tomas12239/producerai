# 定价弹窗 Tabs 无法点击问题修复指南

## 📝 问题描述

在定价弹窗中，年付/月付/一次性的 tabs 切换按钮无法点击，用户无法切换定价方案。

## 🔍 问题原因

1. **CSS pointer-events 冲突**：紧凑样式可能影响了交互元素的点击事件
2. **z-index 层级问题**：Dialog overlay 和 content 的层级可能导致点击被遮挡
3. **过度使用 !important**：某些 CSS 规则可能意外阻止了点击

## ✅ 解决方案（简单有效）

### 1. 修改弹窗组件

**文件**: `components/pricing/modal.tsx`

```typescript
// 添加 modal={true} 确保弹窗行为正确
<Dialog open={showPricingModal} onOpenChange={setShowPricingModal} modal={true}>
  {/* 添加 z-[100] 确保内容在最上层 */}
  <DialogContent className="max-w-5xl max-h-[85vh] overflow-y-auto p-4 bg-background border-border z-[100]">
    <DialogHeader className="mb-0 pb-0">
      <DialogTitle className="text-center text-lg mb-2 text-foreground">
        {t("upload.paywall_title")}
      </DialogTitle>
    </DialogHeader>
    {/* 移除不必要的 pointer-events-auto */}
    <div className="pricing-modal-compact">
      <PricingI18n />
    </div>
  </DialogContent>
</Dialog>
```

**关键修改**：
- ✅ 添加 `modal={true}` 属性（虽然默认就是 true，但显式声明更清晰）
- ✅ 添加 `z-[100]` 确保弹窗内容在最上层
- ✅ 移除多余的 `pointer-events-auto`（让浏览器自然处理）

### 2. 简化 CSS 规则

**文件**: `app/globals.css`

```css
/* 确保所有交互元素可以正常点击 */
.pricing-modal-compact * {
  pointer-events: auto !important;
}
```

**关键要点**：
- ✅ 使用通配符 `*` 确保所有元素都可点击
- ✅ 简单直接，避免复杂的选择器

### 3. 更新折扣文案

**文件**: `i18n/messages/en.json`

```json
{
  "upload": {
    "paywall_title": "Insufficient credits. Upgrade now to continue — annual plans save 50%."
  },
  "pricing": {
    "paywall_notice": "Insufficient credits. Upgrade now to continue — annual plans save 50%."
  }
}
```

**修改**：20% → 50%

## 🚀 部署到 Cloudflare

由于项目部署在 Cloudflare Pages 上，需要注意：

1. **构建缓存**：Cloudflare 会缓存构建结果，确保推送后触发新构建
2. **CSS 优化**：Cloudflare 会自动优化 CSS，`!important` 规则会被保留
3. **客户端组件**：`"use client"` 组件在 Cloudflare 上正常工作

## 🔑 核心原则

1. **保持简单**：不要过度使用 CSS hack
2. **利用浏览器默认行为**：让浏览器自然处理交互
3. **明确 z-index**：在弹窗场景下显式设置层级
4. **通配符救急**：当不确定哪个元素有问题时，用 `*` 确保全部可点击

## ✅ 测试检查清单

- [ ] 桌面端：年付/月付/一次性 tabs 可以点击切换
- [ ] 移动端：Drawer 中的 tabs 可以点击切换
- [ ] 点击购买按钮正常跳转到 Stripe 结账页
- [ ] 关闭按钮 (X) 可以正常关闭弹窗
- [ ] 点击遮罩层可以关闭弹窗
- [ ] 折扣文案显示为 "50%"

## 📊 预期效果

修复后，用户可以：
1. ✅ 正常点击切换年付/月付/一次性方案
2. ✅ 看到正确的 50% 折扣提示
3. ✅ 在弹窗中完成所有定价相关操作

---

**修改时间**: 2025-10-21  
**适用场景**: Next.js + Radix UI + Cloudflare Pages  
**解决问题**: 弹窗中 RadioGroup tabs 无法点击

