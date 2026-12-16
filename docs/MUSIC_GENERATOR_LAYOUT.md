# 音乐生成器布局实现指南

## 概述

这个文档描述了如何实现一个类似 Meloflow.ai 的音乐生成器应用布局，包含左侧侧边栏和主内容区域。

## 功能特点

### 1. 侧边栏 (Sidebar)
- **Logo 和品牌**: 顶部显示应用 Logo 和名称
- **导航菜单**: 包含 Home、Explore、Chat、My Creations
- **工具菜单**: 包含 Generate、Extend、Cover、Add Tracks、Voice Cloning、Vocal Remover
- **社交链接**: 底部显示 Email 和 Discord 链接
- **响应式设计**: 支持图标折叠模式和移动端抽屉模式

### 2. 主内容区域
- **标题和描述**: 应用主标题和功能描述
- **功能标签页**: Generate、Extend、Cover、Add Tracks、Vocal Remover
- **生成表单**: 歌词输入、AI 模型选择、音乐风格设置
- **示例作品**: 展示生成的音乐作品

## 文件结构

```
app/[locale]/music/
├── layout.tsx              # 音乐生成器布局（包含侧边栏）
├── page.tsx               # 主页（Generate）
├── explore/
│   └── page.tsx          # 探索页面
├── chat/
│   └── page.tsx          # 聊天页面
├── creations/
│   └── page.tsx          # 我的创作页面
├── extend/
│   └── page.tsx          # 扩展音乐页面
├── cover/
│   └── page.tsx          # 翻唱页面
├── add-tracks/
│   └── page.tsx          # 添加音轨页面
├── voice-cloning/
│   └── page.tsx          # 声音克隆页面
└── vocal-remover/
    └── page.tsx          # 人声分离页面

components/music/
├── sidebar.tsx            # 侧边栏组件
├── generator-form.tsx     # 音乐生成表单组件
├── sample-works.tsx       # 示例作品组件
└── index.tsx             # 导出文件
```

## 使用方法

### 访问音乐生成器

启动应用后，访问以下 URL：

```
http://localhost:3000/en/music
```

或其他语言版本：

```
http://localhost:3000/zh/music
http://localhost:3000/ja/music
```

### 导航说明

1. **侧边栏导航**: 点击侧边栏中的菜单项可以切换不同的页面
2. **折叠侧边栏**: 点击顶部的切换按钮可以折叠/展开侧边栏
3. **移动端**: 在移动设备上，侧边栏会自动变为抽屉式

## 技术实现

### 1. 侧边栏组件 (`components/music/sidebar.tsx`)

使用 Shadcn UI 的 Sidebar 组件实现：

```typescript
import { Sidebar, SidebarContent, SidebarHeader, SidebarFooter } from "@/components/ui/sidebar";
```

主要功能：
- 使用 `usePathname()` 高亮当前活动页面
- 支持图标折叠模式 (`collapsible="icon"`)
- 使用 Tooltip 在折叠模式下显示完整标题

### 2. 布局组件 (`app/[locale]/music/layout.tsx`)

使用 `SidebarProvider` 和 `SidebarInset` 创建布局：

```typescript
<SidebarProvider>
  <MusicSidebar />
  <SidebarInset>
    <header>...</header>
    {children}
  </SidebarInset>
</SidebarProvider>
```

### 3. 生成表单 (`components/music/generator-form.tsx`)

功能包括：
- Text to Music / Lyrics to Music 切换
- AI 模型选择
- 纯音乐开关
- 歌词输入和 AI 生成
- 音乐风格设置

### 4. 示例作品 (`components/music/sample-works.tsx`)

展示音乐作品卡片：
- 响应式网格布局
- 悬停显示播放按钮
- 完成状态标记

## 自定义

### 修改品牌信息

在 `components/music/sidebar.tsx` 中修改：

```typescript
<span className="truncate font-semibold">你的品牌名</span>
```

### 添加新的导航项

在 `navItems` 或 `toolItems` 数组中添加新项：

```typescript
const navItems = [
  // ... 现有项目
  { title: "新功能", icon: YourIcon, href: "/music/new-feature", badge: null },
];
```

### 修改颜色主题

侧边栏使用 Tailwind CSS 的主题变量，可以在 `app/theme.css` 中修改：

```css
--sidebar: ...;
--sidebar-foreground: ...;
--sidebar-accent: ...;
```

## 键盘快捷键

- `Cmd/Ctrl + B`: 切换侧边栏展开/折叠状态

## 浏览器兼容性

- Chrome/Edge: ✅ 完全支持
- Firefox: ✅ 完全支持
- Safari: ✅ 完全支持
- 移动端浏览器: ✅ 完全支持

## 已知问题

1. 示例作品的图片当前使用占位背景，需要替换为实际图片
2. 某些功能页面标记为 "Coming soon"，需要进一步开发

## 未来改进

- [ ] 添加音乐播放器功能
- [ ] 实现实际的 AI 音乐生成接口
- [ ] 添加用户认证和作品保存
- [ ] 实现音乐分享功能
- [ ] 添加音乐编辑器

## 参考

- [Shadcn UI Sidebar](https://ui.shadcn.com/docs/components/sidebar)
- [Next.js App Router](https://nextjs.org/docs/app)
- [SongMaker AI](https://www.producerai.art) - 设计灵感来源

