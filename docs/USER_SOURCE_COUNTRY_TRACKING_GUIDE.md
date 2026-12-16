# 用户来源和国家统计实现完整指南

## 📋 概述

本文档详细说明了网站用户来源（UTM参数）和所属国家统计的完整实现方案，包括前端UTM参数采集、后端国家检测、数据库存储等全流程实现。

## 🎯 核心功能

- **UTM参数跟踪**: 自动采集用户首次访问的UTM来源参数
- **国家检测**: 基于Cloudflare CF-IPCountry头自动检测用户国家
- **数据持久化**: 用户注册时保存来源和国家信息
- **首次来源原则**: 保持用户首次访问的来源，避免覆盖
- **数据清洗**: 自动清洗和验证UTM参数

---

## 📁 涉及文件清单

### 1. 核心实现文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `lib/cloudflare-country.ts` | 国家检测工具 | 基于Cloudflare CF-IPCountry头 |
| `components/layout/client-layout.tsx` | UTM参数采集 | 前端UTM参数采集和Cookie存储 |
| `app/api/update-user-source/route.ts` | UTM来源更新API | 后端UTM来源更新接口 |
| `auth/config.ts` | 用户注册配置 | 注册时保存国家信息 |
| `types/user.d.ts` | 用户类型定义 | 包含国家字段定义 |

### 2. 数据库文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `data/add_country_simple.sql` | 数据库迁移 | 添加国家字段到用户表 |
| `data/install.sql` | 数据库初始化 | 完整的数据库结构 |

### 3. 模型和服务文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `models/user.ts` | 用户数据模型 | 包含UTM来源更新方法 |
| `services/user.ts` | 用户服务 | 用户保存和查询服务 |

### 4. 测试文件

| 文件路径 | 功能 | 说明 |
|---------|------|------|
| `app/api/test-country/route.ts` | 国家检测测试 | 测试国家检测功能 |

---

## 🔧 详细实现

### 1. 国家检测实现

#### `lib/cloudflare-country.ts` - 国家检测核心工具

```typescript
"use server";

import { headers } from "next/headers";

/**
 * 基于 Cloudflare CF-IPCountry 头检测用户国家
 * 这是最简单可靠的国家检测方案
 */
export async function getCountryFromCloudflare(): Promise<{
  country_code: string;
  country_name: string;
} | null> {
  try {
    const headersList = await headers();
    const countryCode = headersList.get("cf-ipcountry");
    
    if (!countryCode || countryCode === "XX") {
      return null;
    }

    // 国家代码到中文名称的映射
    const countryNames: Record<string, string> = {
      'CN': '中国',
      'US': '美国', 
      'JP': '日本',
      'KR': '韩国',
      'RU': '俄罗斯',
      'GB': '英国',
      'DE': '德国',
      'FR': '法国',
      'CA': '加拿大',
      'AU': '澳大利亚',
      'IN': '印度',
      'BR': '巴西',
      'IT': '意大利',
      'ES': '西班牙',
      'NL': '荷兰',
      'SE': '瑞典',
      'NO': '挪威',
      'DK': '丹麦',
      'FI': '芬兰',
      'CH': '瑞士',
      'AT': '奥地利',
      'BE': '比利时',
      'PL': '波兰',
      'CZ': '捷克',
      'HU': '匈牙利',
      'RO': '罗马尼亚',
      'BG': '保加利亚',
      'HR': '克罗地亚',
      'SI': '斯洛文尼亚',
      'SK': '斯洛伐克',
      'LT': '立陶宛',
      'LV': '拉脱维亚',
      'EE': '爱沙尼亚',
      'IE': '爱尔兰',
      'PT': '葡萄牙',
      'GR': '希腊',
      'CY': '塞浦路斯',
      'MT': '马耳他',
      'LU': '卢森堡',
      'SG': '新加坡',
      'MY': '马来西亚',
      'TH': '泰国',
      'VN': '越南',
      'ID': '印度尼西亚',
      'PH': '菲律宾',
      'TW': '台湾',
      'HK': '香港',
      'MO': '澳门',
      'XX': '未知'
    };

    return {
      country_code: countryCode,
      country_name: countryNames[countryCode] || countryCode
    };
  } catch (error) {
    console.error('Cloudflare国家检测失败:', error);
    return null;
  }
}

/**
 * 检查是否在Cloudflare环境中
 */
export async function isCloudflareEnvironment(): Promise<boolean> {
  try {
    const headersList = await headers();
    return headersList.get("cf-ipcountry") !== null;
  } catch {
    return false;
  }
}
```

### 2. UTM参数采集实现

#### `components/layout/client-layout.tsx` - 前端UTM采集

```typescript
"use client";

import { ReactNode } from "react";
import { useEffect } from "react";

export default function ClientLayout({ children }: { children: ReactNode }) {
  // 采集 UTM：仅首次进入时记录 utm_source 到 Cookie（本地缓存）
  useEffect(() => {
    try {
      const url = new URL(window.location.href);
      const utm = url.searchParams.get("utm_source");
      if (!utm) return;

      // 只在首次写入（若已存在则跳过）
      const has = document.cookie.includes("utm_source_first=");
      if (!has) {
        const cleaned = (utm || "")
          .toLowerCase()
          .replace(/[^a-z0-9_-]/g, "")
          .slice(0, 100);
        if (cleaned) {
          const domain = window.location.hostname;
          const expires = new Date(Date.now() + 90 * 24 * 3600 * 1000).toUTCString();
          document.cookie = `utm_source_first=${encodeURIComponent(cleaned)}; Path=/; SameSite=Lax; Expires=${expires};`;
        }
      }
    } catch (e) {
      // 忽略错误
    }
  }, []);

  return <>{children}</>;
}
```

### 3. UTM来源更新API

#### `app/api/update-user-source/route.ts` - 后端UTM更新

```typescript
export const runtime = 'edge';

import { respData, respErr, respJson } from "@/lib/resp";
import { getUserInfo } from "@/services/user";
import { updateUserUtmSource } from "@/models/user";

export async function POST(req: Request) {
  try {
    const user = await getUserInfo();
    if (!user || !user.uuid) {
      return respJson(-2, "no auth");
    }

    // 已有值则不更新，保持"首次来源"原则
    if (user.utm_source) {
      return respData({ updated: false, utm_source: user.utm_source });
    }

    // 从 Cookie 读取首次来源
    const cookie = req.headers.get("cookie") || "";
    const match = cookie.match(/utm_source_first=([^;]+)/);
    const raw = match ? decodeURIComponent(match[1]) : "";

    if (!raw) {
      return respData({ updated: false, utm_source: null });
    }

    // 清洗：小写、仅保留 a-z0-9-_、截断 100
    let cleaned = raw.toLowerCase().replace(/[^a-z0-9_-]/g, "");
    if (cleaned.length > 100) cleaned = cleaned.slice(0, 100);
    if (!cleaned) {
      return respData({ updated: false, utm_source: null });
    }

    await updateUserUtmSource(user.uuid!, cleaned);
    return respData({ updated: true, utm_source: cleaned });
  } catch (e) {
    console.log("update user source failed: ", e);
    return respErr("update user source failed");
  }
}
```

### 4. 用户注册时保存国家信息

#### `auth/config.ts` - NextAuth配置

```typescript
import { getCountryFromCloudflare } from "@/lib/cloudflare-country";

export const authOptions: NextAuthConfig = {
  // ... 其他配置
  callbacks: {
    async jwt({ token, user, account }) {
      try {
        if (user && user.email && account) {
          // 规范化邮箱地址
          const canonicalEmail = canonicalizeEmailForUniqueness(user.email);
          
          // 确定OpenID
          let signinOpenid = account.providerAccountId || user.id || "";
          
          // 使用Cloudflare检测用户国家
          const countryInfo = await getCountryFromCloudflare();
          
          const dbUser: User = {
            uuid: getUuid(),
            email: canonicalEmail,
            nickname: user.name || "",
            avatar_url: user.image || "",
            signin_type: account.type,
            signin_provider: account.provider,
            signin_openid: signinOpenid,
            created_at: getIsoTimestr(),
            signin_ip: await getClientIp(),
            // 保存国家信息
            country_code: countryInfo?.country_code,
            country_name: countryInfo?.country_name,
          };

          try {
            const savedUser = await saveUser(dbUser);
            // ... 其余代码
          } catch (e) {
            console.error("save user failed:", e);
          }
        }
        return token;
      } catch (e) {
        console.error("jwt callback error:", e);
        return token;
      }
    }
  }
};
```

### 5. 数据库结构

#### `data/add_country_simple.sql` - 数据库迁移

```sql
-- 简单添加国家字段到用户表
-- 基于Cloudflare CF-IPCountry 头的方案

ALTER TABLE users ADD COLUMN country_code VARCHAR(2);
ALTER TABLE users ADD COLUMN country_name VARCHAR(100);

-- 添加索引
CREATE INDEX idx_users_country_code ON users(country_code);
```

### 6. 用户类型定义

#### `types/user.d.ts` - 用户类型

```typescript
export interface User {
  id?: number;
  uuid?: string;
  email: string;
  created_at?: string;
  nickname: string;
  avatar_url: string;
  locale?: string;
  signin_type?: string;
  signin_ip?: string;
  signin_provider?: string;
  signin_openid?: string;
  credits?: UserCredits;
  invite_code?: string;
  invited_by?: string;
  is_affiliate?: boolean;
  utm_source?: string;
  // 国家字段
  country_code?: string;
  country_name?: string;
}
```

### 7. 用户模型方法

#### `models/user.ts` - UTM来源更新方法

```typescript
export async function updateUserUtmSource(
  user_uuid: string,
  utm_source: string
) {
  const supabase = getSupabaseClient();
  const updated_at = getIsoTimestr();
  const { data, error } = await supabase
    .from("users")
    .update({ utm_source, updated_at })
    .eq("uuid", user_uuid);

  if (error) {
    throw error;
  }

  return data;
}
```

---

## 🔄 完整流程

### 1. 用户访问流程

```mermaid
graph TD
    A[用户访问网站] --> B{URL包含UTM参数?}
    B -->|是| C[前端采集UTM参数]
    B -->|否| D[跳过UTM采集]
    C --> E[存储到Cookie]
    D --> F[用户注册/登录]
    E --> F
    F --> G[后端检测国家]
    G --> H[保存用户信息]
    H --> I[完成注册]
```

### 2. UTM参数采集流程

```mermaid
graph TD
    A[页面加载] --> B[检查URL参数]
    B --> C{存在utm_source?}
    C -->|是| D[检查Cookie是否已存在]
    C -->|否| E[跳过采集]
    D --> F{首次访问?}
    F -->|是| G[清洗UTM参数]
    F -->|否| E
    G --> H[存储到Cookie]
    H --> I[90天有效期]
```

### 3. 国家检测流程

```mermaid
graph TD
    A[用户注册] --> B[调用getCountryFromCloudflare]
    B --> C[读取CF-IPCountry头]
    C --> D{头存在且有效?}
    D -->|是| E[映射国家代码到中文名]
    D -->|否| F[返回null]
    E --> G[返回国家信息]
    F --> H[使用默认值]
    G --> I[保存到数据库]
    H --> I
```

---

## 🎯 核心特性

### 1. 首次来源原则

- **Cookie存储**: UTM参数存储在Cookie中，90天有效期
- **首次记录**: 只在首次访问时记录，避免覆盖
- **数据清洗**: 自动清洗和验证UTM参数

### 2. 国家检测优势

- **零成本**: 基于Cloudflare免费服务
- **高准确**: 基于IP地理位置检测
- **自动处理**: Cloudflare自动添加CF-IPCountry头
- **即时生效**: 用户访问时自动检测

### 3. 数据安全

- **参数清洗**: 只保留a-z0-9-_字符
- **长度限制**: 最大100字符
- **编码处理**: URL编码存储和读取

---

## 🧪 测试实现

### 1. 国家检测测试

#### `app/api/test-country/route.ts` - 测试API

```typescript
export const runtime = 'edge';

import { NextRequest, NextResponse } from "next/server";
import { getCountryFromCloudflare, isCloudflareEnvironment } from "@/lib/cloudflare-country";
import { getClientIp } from "@/lib/ip";

export async function GET(request: NextRequest) {
  try {
    const isCloudflare = await isCloudflareEnvironment();
    const clientIp = await getClientIp();
    const countryInfo = await getCountryFromCloudflare();
    
    // 本地测试：如果没有Cloudflare头，提供手动测试选项
    const testCountries = [
      { code: 'CN', name: '中国' },
      { code: 'US', name: '美国' },
      { code: 'JP', name: '日本' },
      { code: 'RU', name: '俄罗斯' },
      { code: 'GB', '英国' }
    ];
    
    return NextResponse.json({
      is_cloudflare: isCloudflare,
      client_ip: clientIp,
      country: countryInfo,
      message: isCloudflare 
        ? "Cloudflare环境检测成功" 
        : "非Cloudflare环境，无法使用CF-IPCountry头",
      local_test: !isCloudflare ? {
        message: "本地测试：您可以手动设置CF-IPCountry头来测试",
        test_countries: testCountries,
        curl_example: "curl -H 'CF-IPCountry: CN' http://localhost:3000/api/test-country"
      } : null
    });
  } catch (error) {
    console.error("国家检测测试失败:", error);
    return NextResponse.json({ 
      error: "检测失败",
      details: error instanceof Error ? error.message : "未知错误"
    }, { status: 500 });
  }
}
```

### 2. 测试方法

#### 本地测试

```bash
# 测试国家检测
curl -H 'CF-IPCountry: CN' http://localhost:3000/api/test-country

# 测试UTM参数
curl "http://localhost:3000/?utm_source=google&utm_medium=cpc&utm_campaign=test"
```

#### 生产环境测试

```bash
# 访问测试页面
https://www.producerai.art/api/test-country

# 带UTM参数访问
https://www.producerai.art/?utm_source=facebook&utm_medium=social&utm_campaign=launch
```

---

## 🚀 部署步骤

### 1. 数据库迁移

```sql
-- 执行数据库迁移
ALTER TABLE users ADD COLUMN country_code VARCHAR(2);
ALTER TABLE users ADD COLUMN country_name VARCHAR(100);
CREATE INDEX idx_users_country_code ON users(country_code);
```

### 2. 文件部署

将以下文件复制到新项目：

```
lib/cloudflare-country.ts
components/layout/client-layout.tsx
app/api/update-user-source/route.ts
app/api/test-country/route.ts
types/user.d.ts (更新)
models/user.ts (添加updateUserUtmSource方法)
```

### 3. 配置更新

#### NextAuth配置

```typescript
// auth/config.ts
import { getCountryFromCloudflare } from "@/lib/cloudflare-country";

// 在jwt callback中添加国家检测
const countryInfo = await getCountryFromCloudflare();
```

#### 前端布局

```typescript
// 确保ClientLayout被正确使用
export default function RootLayout({ children }) {
  return (
    <html>
      <body>
        <ClientLayout>
          {children}
        </ClientLayout>
      </body>
    </html>
  );
}
```

### 4. Cloudflare配置

确保网站部署在Cloudflare上，CF-IPCountry头会自动添加。

---

## 📊 数据统计

### 1. 用户来源统计

```sql
-- 按UTM来源统计用户数
SELECT 
  utm_source,
  COUNT(*) as user_count
FROM users 
WHERE utm_source IS NOT NULL 
GROUP BY utm_source 
ORDER BY user_count DESC;
```

### 2. 国家分布统计

```sql
-- 按国家统计用户数
SELECT 
  country_code,
  country_name,
  COUNT(*) as user_count
FROM users 
WHERE country_code IS NOT NULL 
GROUP BY country_code, country_name 
ORDER BY user_count DESC;
```

### 3. 来源+国家交叉统计

```sql
-- 来源和国家的交叉统计
SELECT 
  utm_source,
  country_code,
  country_name,
  COUNT(*) as user_count
FROM users 
WHERE utm_source IS NOT NULL AND country_code IS NOT NULL
GROUP BY utm_source, country_code, country_name 
ORDER BY user_count DESC;
```

---

## 🔧 自定义配置

### 1. 添加更多国家

```typescript
// lib/cloudflare-country.ts
const countryNames: Record<string, string> = {
  // 现有国家...
  'NEW': '新国家',
  // 添加更多国家
};
```

### 2. 修改UTM参数清洗规则

```typescript
// components/layout/client-layout.tsx
const cleaned = (utm || "")
  .toLowerCase()
  .replace(/[^a-z0-9_-]/g, "") // 修改允许的字符
  .slice(0, 100); // 修改长度限制
```

### 3. 修改Cookie有效期

```typescript
// components/layout/client-layout.tsx
const expires = new Date(Date.now() + 90 * 24 * 3600 * 1000).toUTCString(); // 修改天数
```

---

## 🐛 常见问题

### 1. 国家检测不工作

**可能原因**:
- 未部署在Cloudflare上
- CF-IPCountry头不存在
- 网络环境问题

**解决方法**:
```typescript
// 检查Cloudflare环境
const isCloudflare = await isCloudflareEnvironment();
console.log('Is Cloudflare:', isCloudflare);

// 检查头信息
const headersList = await headers();
console.log('CF-IPCountry:', headersList.get("cf-ipcountry"));
```

### 2. UTM参数未保存

**可能原因**:
- URL参数格式错误
- Cookie设置失败
- 参数清洗过于严格

**解决方法**:
```typescript
// 检查URL参数
const url = new URL(window.location.href);
console.log('UTM Source:', url.searchParams.get("utm_source"));

// 检查Cookie
console.log('Cookie:', document.cookie);
```

### 3. 数据库字段不存在

**可能原因**:
- 数据库迁移未执行
- 字段名不匹配
- 权限问题

**解决方法**:
```sql
-- 检查字段是否存在
SELECT column_name, data_type 
FROM information_schema.columns 
WHERE table_name = 'users' 
AND column_name IN ('country_code', 'country_name', 'utm_source');
```

---

## 📚 相关文档

- [Cloudflare CF-IPCountry 文档](https://developers.cloudflare.com/fundamentals/get-started/reference/http-request-headers/)
- [Next.js Headers API](https://nextjs.org/docs/app/api-reference/functions/headers)
- [UTM参数规范](https://en.wikipedia.org/wiki/UTM_parameters)
- [ISO 3166-1 国家代码](https://en.wikipedia.org/wiki/ISO_3166-1)

---

## ✅ 总结

用户来源和国家统计实现包含以下核心特性：

1. **UTM参数跟踪**: 前端自动采集，后端持久化存储
2. **国家检测**: 基于Cloudflare CF-IPCountry头，零成本高准确
3. **首次来源原则**: 保持用户首次访问的来源信息
4. **数据清洗**: 自动清洗和验证所有输入数据
5. **完整测试**: 提供测试API和测试方法
6. **数据统计**: 支持多维度数据分析和统计

通过这个实现，您可以在新项目中快速部署一个功能完整、数据准确的用户来源和国家统计系统。
