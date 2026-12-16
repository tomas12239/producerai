# 音乐生成器快速启动指南

## 快速开始

### 1. 启动开发服务器

```bash
pnpm dev
```

### 2. 访问音乐生成器

在浏览器中打开以下任意链接：

- **英文版**: http://localhost:3000/en/music
- **中文版**: http://localhost:3000/zh/music
- **日文版**: http://localhost:3000/ja/music

## 功能演示

### 侧边栏功能

✅ **Logo 和品牌**
- 顶部显示应用 Logo（紫色到粉色渐变）
- 显示 "SongMaker AI" 品牌名称

✅ **导航菜单**
- **Home**: 主页 - 音乐生成器
- **Explore**: 探索页面（标记为 "coming soon"）
- **Chat**: 聊天功能（标记为 "coming soon"）
- **My Creations**: 我的创作

✅ **工具菜单**
- **Generate**: 生成音乐（主要功能）
- **Extend**: 扩展音乐
- **Cover**: 翻唱歌曲
- **Add Tracks**: 添加音轨
- **Voice Cloning**: 声音克隆（标记为 "BETA"）
- **Vocal Remover**: 人声分离

✅ **社交链接**
- Email 链接
- Discord 链接

✅ **响应式设计**
- 桌面端：支持侧边栏折叠/展开（点击顶部切换按钮）
- 键盘快捷键：`Cmd/Ctrl + B` 切换侧边栏
- 移动端：自动切换为抽屉式侧边栏

### 主内容区域

✅ **标题和描述**
- 显示 "AI Music Generator & AI Song Generator"
- 功能介绍文本

✅ **功能标签页**
- Generate（生成）
- Extend（扩展）
- Cover（翻唱）
- Add Tracks（添加音轨）
- Vocal Remover（人声分离）

✅ **音乐生成表单**
- **Text to Music / Lyrics to Music** 切换
- **AI 模型选择**: Melody V3, V2, V1
- **纯音乐开关**: Instrumental 模式
- **歌词输入**: 支持最多 5000 字符
  - Random 按钮：随机生成歌词
  - AI Generate 按钮：AI 生成歌词
- **歌曲标题**: 可选输入
- **音乐风格**: 如 pop, rock, jazz 等
- **生成按钮**: 生成音乐

✅ **示例作品展示**
- 响应式网格布局（4 列）
- 音乐作品卡片：
  - 悬停显示播放按钮
  - 完成状态标记
  - 歌曲标题和时长

## 技术栈

- **Next.js 14+**: App Router
- **React 18+**: 函数式组件
- **TypeScript**: 类型安全
- **Tailwind CSS**: 样式
- **Shadcn UI**: UI 组件库
- **Lucide Icons**: 图标
- **Edge Runtime**: 边缘计算

## 项目结构

```
app/[locale]/music/          # 音乐生成器路由
├── layout.tsx              # 侧边栏布局
├── page.tsx               # 主页
└── [feature]/             # 各功能页面

components/music/           # 音乐生成器组件
├── sidebar.tsx            # 侧边栏
├── generator-form.tsx     # 生成表单
└── sample-works.tsx       # 示例作品
```

## 自定义配置

### 修改品牌名称

编辑 `components/music/sidebar.tsx`:

```typescript
<span className="truncate font-semibold">你的品牌名</span>
```

### 添加新功能

1. 在 `components/music/sidebar.tsx` 中添加导航项
2. 在 `app/[locale]/music/` 下创建新页面
3. 实现功能组件

### 修改颜色主题

编辑 `app/theme.css` 中的 CSS 变量：

```css
--sidebar: ...;
--sidebar-foreground: ...;
```

## 测试清单

- [x] 侧边栏正常显示
- [x] 导航菜单可以点击切换
- [x] 侧边栏折叠/展开功能正常
- [x] 移动端抽屉式侧边栏正常
- [x] 生成表单所有输入正常
- [x] 示例作品网格布局响应式
- [x] 所有页面路由正常
- [x] 没有 TypeScript 错误
- [x] 没有 Linter 错误
- [x] Edge Runtime 配置正确

## 下一步开发

1. **集成 AI API**: 连接实际的音乐生成 API
2. **用户认证**: 添加登录和用户管理
3. **音乐播放器**: 实现音频播放功能
4. **作品保存**: 实现数据库存储
5. **分享功能**: 添加社交分享
6. **支付集成**: 如果需要付费功能

## 常见问题

**Q: 如何更改侧边栏宽度？**

A: 编辑 `components/ui/sidebar.tsx` 中的 `SIDEBAR_WIDTH` 常量。

**Q: 如何禁用侧边栏折叠功能？**

A: 在 `MusicSidebar` 组件中，将 `collapsible="icon"` 改为 `collapsible="none"`。

**Q: 如何添加暗色/亮色主题切换？**

A: 项目已经支持主题切换，使用 ThemeProvider。可以添加主题切换按钮到侧边栏。

## 获取帮助

如有问题，请查看：
- [Shadcn UI 文档](https://ui.shadcn.com)
- [Next.js 文档](https://nextjs.org/docs)
- 项目 README.md

