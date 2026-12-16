# 智能语言切换提示功能使用指南

## 功能说明

这个功能会自动检测用户的浏览器语言，如果：
1. 用户的浏览器语言在网站支持的语言列表中
2. 用户当前访问的语言不是他们的浏览器语言
3. 用户没有之前关闭过这个提示

那么会自动弹出一个友好的提示框，询问用户是否切换到他们的母语。

## 主要特点

- ✅ **智能检测**: 自动识别用户的浏览器语言
- ✅ **仅显示支持的语言**: 只在网站支持该语言时才显示提示
- ✅ **使用目标语言**: 提示文案使用目标语言显示（如中文用户看到中文提示）
- ✅ **记住用户选择**: 30天内不再重复提示
- ✅ **优雅的UI**: 使用 shadcn/ui 组件，风格统一
- ✅ **支持多种语言**: 预置了12种语言的提示文案

## 如何添加新的语言支持

### 步骤 1: 在 `i18n/locale.ts` 中添加语言

```typescript
// 修改前
export const locales = ["en"];

export const localeNames: Record<string, string> = {
  en: "English",
};

// 修改后（添加中文支持）
export const locales = ["en", "zh"];

export const localeNames: Record<string, string> = {
  en: "English",
  zh: "中文",
};
```

### 步骤 2: 创建语言翻译文件

在 `i18n/messages/` 目录下创建对应的翻译文件，例如 `zh.json`：

```bash
cp i18n/messages/en.json i18n/messages/zh.json
```

然后翻译 `zh.json` 文件中的所有文本为中文。

### 步骤 3: 测试

1. 清除浏览器 Cookie（或使用无痕模式）
2. 将浏览器语言设置为中文
3. 访问网站的英文页面
4. 应该会看到中文的语言切换提示

## 已支持的提示语言

组件已预置以下语言的提示文案：
- 🇨🇳 中文 (zh)
- 🇬🇧 英语 (en)
- 🇯🇵 日语 (ja)
- 🇰🇷 韩语 (ko)
- 🇪🇸 西班牙语 (es)
- 🇫🇷 法语 (fr)
- 🇩🇪 德语 (de)
- 🇵🇹 葡萄牙语 (pt)
- 🇮🇹 意大利语 (it)
- 🇷🇺 俄语 (ru)
- 🇸🇦 阿拉伯语 (ar)
- 🇮🇳 印地语 (hi)

## 如何添加更多提示语言

如果您需要添加新的语言提示文案，在 `components/locale/language-switcher-prompt.tsx` 中的 `promptMessages` 对象添加：

```typescript
const promptMessages: Record<string, {
  title: string;
  description: string;
  confirm: string;
  cancel: string;
}> = {
  // ... 现有语言
  vi: {  // 越南语示例
    title: "Chuyển sang tiếng Việt?",
    description: "Chúng tôi phát hiện bạn có thể thích tiếng Việt. Bạn có muốn chuyển sang tiếng Việt không?",
    confirm: "Có",
    cancel: "Không",
  },
};
```

## Cookie 说明

- **Cookie 名称**: `language-prompt-dismissed`
- **过期时间**: 30 天
- **作用**: 记录用户已经看过/关闭过语言切换提示
- **清除方式**: 用户可以通过浏览器清除 Cookie，或等待 30 天后自动过期

## 浏览器语言映射

组件会自动处理不同的语言代码格式：
- `zh-CN`, `zh-TW`, `zh-HK` → `zh`
- `en-US`, `en-GB` → `en`
- `ja-JP` → `ja`
- 等等...

## 自定义设置

在 `components/locale/language-switcher-prompt.tsx` 中可以修改：

1. **Cookie 过期天数**:
```typescript
const COOKIE_EXPIRY_DAYS = 30; // 修改为您想要的天数
```

2. **添加新的语言映射**:
```typescript
const languageMapping: Record<string, string> = {
  // 添加新的语言代码映射
  'zh-Hans': 'zh',
  'zh-Hant': 'zh',
  // ...
};
```

## 故障排除

### 提示不显示？

检查：
1. 浏览器语言是否在 `locales` 数组中
2. 当前访问的语言是否与浏览器语言不同
3. Cookie `language-prompt-dismissed` 是否已存在
4. 浏览器控制台是否有错误

### 如何强制显示提示？

清除浏览器中的 Cookie `language-prompt-dismissed`，然后刷新页面。

## 示例：完整的中文支持流程

```bash
# 1. 修改 locale 配置
# 编辑 i18n/locale.ts，添加 "zh" 到 locales 数组

# 2. 创建中文翻译文件
cp i18n/messages/en.json i18n/messages/zh.json

# 3. 翻译内容
# 编辑 zh.json，将所有英文翻译为中文

# 4. 测试
# 设置浏览器语言为中文，访问英文页面

# 5. 部署
git add .
git commit -m "feat: add Chinese language support"
git push
```

## 技术实现

- **框架**: Next.js 14+ App Router
- **国际化**: next-intl
- **UI 组件**: shadcn/ui Dialog
- **路由**: next-intl navigation
- **状态管理**: React hooks
- **持久化**: Browser Cookies

