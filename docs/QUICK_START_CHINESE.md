# 快速添加中文支持 - 测试语言切换功能

## 快速步骤

### 1. 修改语言配置

编辑 `i18n/locale.ts`:

```typescript
// 修改 locales 数组
export const locales = ["en", "zh"] as const;

// 添加中文显示名称
export const localeNames: Record<string, string> = {
  en: "English",
  zh: "中文",
};
```

### 2. 创建中文翻译文件

```bash
# 复制英文翻译文件
cp i18n/messages/en.json i18n/messages/zh.json
```

### 3. 简单修改几个关键翻译（用于测试）

编辑 `i18n/messages/zh.json`，修改以下几个关键字段：

```json
{
  "metadata": {
    "title": "producer ai：图像生成与创意平台",
    "description": "producer ai 可将您的文字描述即时转换为令人惊叹的视觉效果"
  },
  "hero": {
    "title": "producer ai 免费在线图像生成",
    "subtitle": "AI 图像生成 • 创意视觉平台",
    "description": "看着您的想象力变为现实...",
    "button": "免费试用 producer ai"
  }
}
```

### 4. 测试

1. 清除浏览器 Cookie 或使用无痕模式
2. 将浏览器语言设置为中文：
   - Chrome: 设置 → 语言 → 添加"中文（简体）"并移到顶部
   - Firefox: 设置 → 语言 → 添加"中文（zh-CN）"
   - Safari: 偏好设置 → 高级 → 语言
3. 访问 `http://localhost:3000`（英文页面）
4. 应该会看到中文的弹窗提示："切换到中文？"

### 5. 查看效果

- 点击"是" → 页面会跳转到中文版本 `/zh`
- 点击"否" → 弹窗关闭，30天内不再显示

## 完整的中文翻译文件示例

如果您想要完整的中文翻译，这里有一个简化版本的示例：

```json
{
  "metadata": {
    "title": "producer ai：图像生成与创意平台",
    "description": "producer ai 可将您的文字描述即时转换为令人惊叹的视觉效果。使用 producer ai 技术从简单提示创建独特图像。"
  },
  "user": {
    "sign_in": "登录",
    "sign_out": "退出",
    "credits": "积分",
    "api_keys": "API 密钥",
    "my_orders": "我的订单",
    "user_center": "用户中心",
    "admin_system": "管理系统"
  },
  "header": {
    "home": "首页",
    "my_creations": "我的创作",
    "credits_remaining": "{count} 积分",
    "add_credits": "添加积分",
    "showcase": "作品展示"
  },
  "hero": {
    "title": "producer ai 免费在线",
    "subtitle": "AI 图像生成 • 创意视觉平台",
    "description": "看着您的想象力变为现实，producer ai 将您的文字描述转换为令人惊叹的视觉效果。使用我们先进的生成平台，通过简单的提示在几秒钟内创建独特的图像。",
    "button": "免费试用 producer ai"
  }
}
```

## 测试清单

- [ ] 修改了 `i18n/locale.ts` 添加 "zh"
- [ ] 创建了 `i18n/messages/zh.json` 文件
- [ ] 清除浏览器 Cookie
- [ ] 设置浏览器语言为中文
- [ ] 访问英文页面
- [ ] 看到中文弹窗提示
- [ ] 点击"是"成功切换到中文页面
- [ ] 再次访问，30天内不再显示提示

## 开发服务器

```bash
npm run dev
# 或
yarn dev
# 或
pnpm dev
```

访问 `http://localhost:3000`

## 常见问题

**Q: 没有看到弹窗？**
A: 检查：
1. 是否清除了 Cookie `language-prompt-dismissed`
2. 浏览器语言是否设置为中文
3. 当前访问的页面是否是英文版本（不是 `/zh` 路径）

**Q: 如何重置提示？**
A: 在浏览器开发者工具中删除名为 `language-prompt-dismissed` 的 Cookie

**Q: 如何修改提示频率？**
A: 在 `components/locale/language-switcher-prompt.tsx` 中修改 `COOKIE_EXPIRY_DAYS` 的值

## 下一步

1. 完整翻译所有 JSON 文件内容
2. 添加更多语言支持（日语、韩语等）
3. 自定义提示文案和样式
4. 部署到生产环境

## 注意事项

- 确保所有翻译文件的 JSON 结构完全一致
- 翻译时注意保留变量占位符如 `{count}`
- 测试所有页面的翻译是否正确显示
- 检查 SEO 元数据的多语言版本

