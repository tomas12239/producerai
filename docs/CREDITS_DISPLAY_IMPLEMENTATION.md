# Header积分显示功能实现指南

本文档详细记录了在Next.js + next-intl项目中为header添加积分显示功能的完整实现方案。

## 1. 文件创建和修改清单

### 新建文件
- `components/blocks/credits-display/index.tsx` - 积分显示组件主文件

### 修改文件
- `i18n/messages/en.json` - 添加积分显示的多语言文案
- `components/blocks/header/index.tsx` - 在header中集成积分显示组件

## 2. 详细实现步骤

### 2.1 添加多语言文案

在 `i18n/messages/en.json` 文件的 `"user"` 部分后添加：

```json
  "header": {
    "my_creations": "My Creations",
    "credits_remaining": "{count} Credits",
    "add_credits": "Add Credits"
  },
```

**修改位置：** 第15-19行，在 `"user"` 对象后面添加。

### 2.2 创建积分显示组件

创建文件：`components/blocks/credits-display/index.tsx`

```tsx
"use client";

import { Button } from "@/components/ui/button";
import { Link } from "@/i18n/routing";
import { Plus } from "lucide-react";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { useAppContext } from "@/contexts/app";

interface UserCredits {
  left_credits: number;
}

export default function CreditsDisplay() {
  const { user } = useAppContext();
  const t = useTranslations('header');
  const [credits, setCredits] = useState<number>(0);
  const [loading, setLoading] = useState(false);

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

  useEffect(() => {
    fetchCredits();
  }, [user]);

  // 只在用户登录时显示
  if (!user) {
    return null;
  }

  return (
    <div className="flex items-center gap-1">
      <Button 
        variant="outline" 
        size="sm"
        className="bg-purple-100 border-purple-200 text-purple-800 hover:bg-purple-200 px-3 py-1.5 h-auto"
        asChild
      >
        <Link href="/pricing" className="flex items-center gap-1">
          <span className="text-sm font-medium">
            {loading ? '...' : t('credits_remaining', { count: credits })}
          </span>
          <Plus className="h-3 w-3" />
        </Link>
      </Button>
    </div>
  );
}
```

### 2.3 在Header中集成积分显示组件

修改 `components/blocks/header/index.tsx` 文件：

#### 2.3.1 添加导入语句

在文件顶部的导入区域添加：

```tsx
import CreditsDisplay from "@/components/blocks/credits-display";
```

**具体位置：** 第37行，在现有导入语句后面添加。

#### 2.3.2 在桌面端Header中添加组件

找到桌面端的按钮区域（大约第287行），在SignToggle前添加：

```tsx
            })}
            <CreditsDisplay />
            {header.show_sign && <SignToggle />}
```

**修改前：**
```tsx
            })}
            {header.show_sign && <SignToggle />}
```

**修改后：**
```tsx
            })}
            <CreditsDisplay />
            {header.show_sign && <SignToggle />}
```

#### 2.3.3 在移动端Header中添加组件

找到移动端的按钮区域（大约第490行），在SignToggle前添加：

```tsx
                    })}

                    <CreditsDisplay />
                    {header.show_sign && <SignToggle />}
```

**修改前：**
```tsx
                    })}

                    {header.show_sign && <SignToggle />}
```

**修改后：**
```tsx
                    })}

                    <CreditsDisplay />
                    {header.show_sign && <SignToggle />}
```

## 3. 功能特性

### 3.1 核心功能
- ✅ 实时显示用户剩余积分
- ✅ 仅登录用户显示（未登录用户不显示）
- ✅ 点击整个按钮跳转到定价页面
- ✅ 加载状态显示（显示"..."）
- ✅ 加号图标提示可以添加积分

### 3.2 API集成
- ✅ 调用现有的 `POST /api/get-user-credits` 接口
- ✅ 自动解析返回的 `result.data.left_credits` 字段
- ✅ 错误处理：网络失败时在控制台记录错误

### 3.3 多语言支持
- ✅ 使用next-intl的 `useTranslations('header')` 获取翻译
- ✅ 积分显示格式：`{count} Credits`
- ✅ 支持参数插值，动态显示积分数量

### 3.4 样式设计
- ✅ 浅紫色主题（与网站主色调匹配）
- ✅ 背景色：`bg-purple-100`
- ✅ 边框色：`border-purple-200`
- ✅ 文字色：`text-purple-800`
- ✅ 悬停效果：`hover:bg-purple-200`
- ✅ 小尺寸按钮：`size="sm"`
- ✅ 自定义内边距：`px-3 py-1.5 h-auto`

### 3.5 响应式设计
- ✅ 桌面端显示在header右侧，登录按钮左侧
- ✅ 移动端显示在移动菜单的按钮区域
- ✅ 使用相同的组件，自动适配不同屏幕尺寸

## 4. 技术实现细节

### 4.1 状态管理
```tsx
const [credits, setCredits] = useState<number>(0);     // 积分数量
const [loading, setLoading] = useState(false);        // 加载状态
```

### 4.2 用户状态检测
```tsx
const { user } = useAppContext();  // 从全局上下文获取用户信息

if (!user) {
  return null;  // 未登录用户不显示组件
}
```

### 4.3 API调用逻辑
```tsx
const fetchCredits = async () => {
  if (!user) return;  // 确保用户已登录
  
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
```

### 4.4 生命周期管理
```tsx
useEffect(() => {
  fetchCredits();  // 组件挂载时获取积分
}, [user]);        // 用户状态变化时重新获取
```

### 4.5 渲染逻辑
```tsx
{loading ? '...' : t('credits_remaining', { count: credits })}
```
- 加载中显示"..."
- 加载完成显示实际积分数量

## 5. 依赖项

确保项目中已安装以下依赖：
- `next-intl` - 国际化支持
- `lucide-react` - Plus图标组件
- `tailwindcss` - 样式框架
- 项目现有的 `@/components/ui/button` 组件
- 项目现有的 `@/i18n/routing` 路由组件
- 项目现有的 `@/contexts/app` 应用上下文

## 6. API依赖

### 6.1 使用的API端点
- `POST /api/get-user-credits` - 获取用户积分接口

### 6.2 API返回格式
```json
{
  "code": 0,
  "data": {
    "left_credits": 12345
  }
}
```

## 7. 文件结构

```
components/blocks/credits-display/
└── index.tsx                    # 积分显示组件

components/blocks/header/
└── index.tsx                    # Header组件（已修改）

i18n/messages/
└── en.json                      # 英文翻译文件（已修改）
```

## 8. 自定义配置

### 8.1 修改样式主题
在 `components/blocks/credits-display/index.tsx` 中修改className：

```tsx
// 当前的浅紫色主题
className="bg-purple-100 border-purple-200 text-purple-800 hover:bg-purple-200 px-3 py-1.5 h-auto"

// 其他主题示例：
// 蓝色主题
className="bg-blue-100 border-blue-200 text-blue-800 hover:bg-blue-200 px-3 py-1.5 h-auto"

// 绿色主题  
className="bg-green-100 border-green-200 text-green-800 hover:bg-green-200 px-3 py-1.5 h-auto"
```

### 8.2 修改跳转页面
在组件的Link href属性中修改：
```tsx
<Link href="/pricing">  // 当前跳转到定价页面
<Link href="/my-credits">  // 可改为跳转到积分页面
```

### 8.3 修改显示文案
在 `i18n/messages/en.json` 中修改：
```json
"credits_remaining": "{count} Credits"      // 当前格式
"credits_remaining": "{count} 积分"         // 中文格式
"credits_remaining": "{count} Pts"          // 简化格式
```

## 9. 注意事项

1. **API权限**：确保 `/api/get-user-credits` 接口需要用户登录
2. **错误处理**：网络错误时积分显示为0，不会阻塞页面
3. **性能优化**：组件只在用户登录时才渲染和调用API
4. **状态同步**：用户登录/登出时会自动重新获取积分
5. **移动端兼容**：使用相同组件确保样式一致性

## 10. 扩展建议

1. **定时刷新**：可以添加定时器定期刷新积分
2. **缓存优化**：可以添加本地缓存减少API调用
3. **动画效果**：积分变化时添加数字滚动动画
4. **提示功能**：鼠标悬停显示更多积分信息
5. **快捷充值**：添加快速充值按钮

通过这个实现方案，您可以在其他Next.js项目中快速复用积分显示功能。
